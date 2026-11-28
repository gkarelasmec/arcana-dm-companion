// Parses the legacy engine and reports, per top-level binding, which other closure bindings it uses.
// Output: docs/engine-analysis.json  (input for choosing domain-module boundaries).
import {readFileSync, writeFileSync} from 'node:fs'
import {parseAst} from 'rollup/parseAst'
import {walk} from 'estree-walker'

const source = readFileSync('src/legacy/arcana-engine.js', 'utf8')
const ast = parseAst(source)
const lineOf = pos => source.slice(0, pos).split('\n').length

const boot = ast.body.find(n => n.type === 'ExportNamedDeclaration').declaration
let iife = boot.body.body[0].argument; while (iife.type !== "FunctionExpression") iife = iife.callee ?? iife.object
const statements = iife.body.body

const patternNames = (p, out = []) => {
  if (!p) return out
  if (p.type === 'Identifier') out.push(p.name)
  else if (p.type === 'ObjectPattern') p.properties.forEach(x => patternNames(x.value ?? x.argument, out))
  else if (p.type === 'ArrayPattern') p.elements.forEach(x => patternNames(x, out))
  else if (p.type === 'AssignmentPattern') patternNames(p.left, out)
  else if (p.type === 'RestElement') patternNames(p.argument, out)
  return out
}

// top-level bindings
const bindings = new Map()           // name -> {kind, line, node}
for (const st of statements) {
  if (st.type === 'FunctionDeclaration') bindings.set(st.id.name, {kind: 'function', line: lineOf(st.start), node: st})
  else if (st.type === 'VariableDeclaration')
    for (const d of st.declarations)
      for (const n of patternNames(d.id))
        bindings.set(n, {kind: st.kind === 'const' ? 'const' : 'mutable', line: lineOf(st.start), node: st, init: d.init})
}

// names declared anywhere inside a function (params + nested declarations): treated as local to it
const localNames = fn => {
  const s = new Set(fn.params.flatMap(p => patternNames(p)))
  if (fn.type === 'FunctionExpression' && fn.id) s.add(fn.id.name)
  walk(fn.body, {enter(n) {
    if (n.type === 'VariableDeclarator') patternNames(n.id).forEach(x => s.add(x))
    else if (n.type === 'FunctionDeclaration') s.add(n.id.name)
    else if (n.type === 'CatchClause' && n.param) patternNames(n.param).forEach(x => s.add(x))
    else if (n.type === 'ClassDeclaration') s.add(n.id.name)
  }})
  return s
}

const freeRefs = root => {
  const refs = new Set(), stack = []
  const isFn = n => /Function/.test(n.type)
  walk(root, {
    enter(n, parent, prop) {
      if (isFn(n) && n !== root) stack.push(localNames(n))
      if (n.type !== 'Identifier') return
      if ((parent?.type === 'MemberExpression' && prop === 'property' && !parent.computed) ||
          (parent?.type === 'Property' && prop === 'key' && !parent.computed && !parent.shorthand) ||
          (parent?.type === 'MethodDefinition' && prop === 'key') ||
          (parent?.type === 'LabeledStatement') || parent?.type === 'BreakStatement' || parent?.type === 'ContinueStatement') return
      if (stack.some(s => s.has(n.name))) return
      refs.add(n.name)
    },
    leave(n) { if (isFn(n) && n !== root) stack.pop() },
  })
  if (isFn(root)) { const own = localNames(root); return new Set([...refs].filter(r => !own.has(r))) }
  return refs
}

const DOM = new Set(['document', 'window', 'app', 'modal', '$', 'toast', 'localStorage', 'indexedDB', 'URL', 'Blob', 'FileReader', 'navigator', 'esc', 'sigil'])
const report = {}
for (const [name, b] of bindings) {
  const node = b.kind === 'function' ? b.node : b.init
  if (!node) { report[name] = {kind: b.kind, line: b.line, uses: []}; continue }
  const refs = [...freeRefs(node)].filter(r => r !== name || b.kind !== 'function')
  report[name] = {
    kind: b.kind, line: b.line,
    uses: refs.filter(r => bindings.has(r) && r !== name).sort(),
    usesBrowser: refs.filter(r => DOM.has(r)).sort(),
    usesMutableState: refs.filter(r => bindings.get(r)?.kind === 'mutable').sort(),
  }
}

// pure = function that (transitively) reaches no browser API and no mutable closure state
const memo = new Map()
const isPure = (n, seen = new Set()) => {
  if (memo.has(n)) return memo.get(n)
  if (seen.has(n)) return true
  seen.add(n)
  const r = report[n]
  const ok = !!r && r.kind !== 'mutable' && !r.usesBrowser?.length && !r.usesMutableState?.length && r.uses.every(u => isPure(u, seen))
  if (seen.size === 1 || ok === false) memo.set(n, ok)
  return ok
}
for (const n of Object.keys(report)) report[n].pure = report[n].kind !== 'mutable' && isPure(n)

writeFileSync('docs/engine-analysis.json', JSON.stringify(report, null, 1))
const fns = Object.values(report).filter(r => r.kind === 'function')
console.log('top-level statements:', statements.length, '| bindings:', bindings.size)
console.log('functions:', fns.length, '| transitively pure:', fns.filter(r => r.pure).length)
console.log('consts:', Object.values(report).filter(r => r.kind === 'const').length, '| mutable closure vars:', Object.values(report).filter(r => r.kind === 'mutable').length)
console.log('non-declaration top-level statements:', statements.filter(s => s.type !== 'FunctionDeclaration' && s.type !== 'VariableDeclaration').length)
