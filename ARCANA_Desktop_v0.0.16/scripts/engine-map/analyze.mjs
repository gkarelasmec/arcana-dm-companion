// Static map of the legacy engine for the Vue migration (plan step 1).
// It parses source text and never runs the engine. Results are approximate where noted;
// read docs/engine-map/README.md before relying on a field.
import { parseAst } from 'vite'

/** Line endings are normalized to LF so offsets match on every platform. */
export const normalize = text => text.replace(/\r\n?/g, '\n')

const isFunction = n =>
  n?.type === 'FunctionDeclaration' || n?.type === 'FunctionExpression' || n?.type === 'ArrowFunctionExpression'

function childEntries(node) {
  const out = []
  for (const key in node) {
    if (key === 'start' || key === 'end') continue
    const value = node[key]
    if (Array.isArray(value)) {
      for (const child of value) if (child && typeof child.type === 'string') out.push([key, child])
    } else if (value && typeof value.type === 'string') out.push([key, value])
  }
  return out
}

/** Visits every node in source order. Returning false from `enter` skips the node's children. */
export function walk(node, enter, parent = null, key = null) {
  if (enter(node, parent, key) === false) return
  for (const [childKey, child] of childEntries(node)) walk(child, enter, node, childKey)
}

export function patternNames(pattern, out = []) {
  if (!pattern) return out
  if (pattern.type === 'Identifier') out.push(pattern.name)
  else if (pattern.type === 'ObjectPattern')
    for (const p of pattern.properties) patternNames(p.type === 'RestElement' ? p.argument : p.value, out)
  else if (pattern.type === 'ArrayPattern') for (const p of pattern.elements) patternNames(p, out)
  else if (pattern.type === 'AssignmentPattern') patternNames(pattern.left, out)
  else if (pattern.type === 'RestElement') patternNames(pattern.argument, out)
  return out
}

function lexicalNames(statements, out = []) {
  for (const s of statements) {
    const d = s.type === 'ExportNamedDeclaration' ? s.declaration : s
    if (!d) continue
    if (d.type === 'VariableDeclaration' && d.kind !== 'var') for (const x of d.declarations) patternNames(x.id, out)
    else if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) out.push(d.id.name)
  }
  return out
}

function varNames(body, out = []) {
  walk(body, n => {
    if (isFunction(n)) return false
    if (n.type === 'VariableDeclaration' && n.kind === 'var') for (const x of n.declarations) patternNames(x.id, out)
  })
  return out
}

function scopeNames(node, parent) {
  if (isFunction(node)) {
    const names = node.params.flatMap(p => patternNames(p))
    if (node.type === 'FunctionExpression' && node.id) names.push(node.id.name)
    if (node.body.type === 'BlockStatement') names.push(...varNames(node.body), ...lexicalNames(node.body.body))
    return names
  }
  if ((node.type === 'BlockStatement' && !isFunction(parent)) || node.type === 'StaticBlock')
    return lexicalNames(node.body)
  if (node.type === 'ForStatement' && node.init?.type === 'VariableDeclaration' && node.init.kind !== 'var')
    return node.init.declarations.flatMap(d => patternNames(d.id))
  if (
    (node.type === 'ForInStatement' || node.type === 'ForOfStatement') &&
    node.left.type === 'VariableDeclaration' &&
    node.left.kind !== 'var'
  )
    return node.left.declarations.flatMap(d => patternNames(d.id))
  if (node.type === 'CatchClause') return patternNames(node.param)
  if (node.type === 'SwitchStatement') return lexicalNames(node.cases.flatMap(c => c.consequent))
  if (node.type === 'ClassExpression' && node.id) return [node.id.name]
  return null
}

const MUTATORS = new Set([
  'push',
  'pop',
  'shift',
  'unshift',
  'splice',
  'sort',
  'reverse',
  'fill',
  'copyWithin',
  'set',
  'add',
  'delete',
  'clear',
])

const unwrap = n => (n?.type === 'ChainExpression' ? n.expression : n)

/** The identifier at the root of a member chain, such as `state` in `state.items[0].name`. */
export function memberRoot(node) {
  let n = unwrap(node)
  while (n && (n.type === 'MemberExpression' || n.type === 'ChainExpression')) n = unwrap(n.object ?? n.expression)
  return n?.type === 'Identifier' ? n.name : null
}

/**
 * Names that `root` reads or writes without declaring them itself.
 * reads: name -> count; writes: names assigned; memberWrites: roots of mutated objects.
 */
export function freeReferences(root) {
  const reads = new Map()
  const writes = new Set()
  const memberWrites = new Set()
  const stack = []
  const bound = name => stack.some(s => s.has(name))
  const read = name => {
    if (!bound(name)) reads.set(name, (reads.get(name) || 0) + 1)
  }
  const memberWrite = target => {
    const r = memberRoot(target)
    if (r && !bound(r)) memberWrites.add(r)
  }

  function assignTarget(p) {
    p = unwrap(p)
    if (!p) return
    if (p.type === 'Identifier') {
      if (!bound(p.name)) writes.add(p.name)
    } else if (p.type === 'MemberExpression') {
      memberWrite(p)
      visit(p)
    } else if (p.type === 'ObjectPattern') {
      for (const prop of p.properties) {
        if (prop.type === 'RestElement') assignTarget(prop.argument)
        else {
          if (prop.computed) visit(prop.key)
          assignTarget(prop.value)
        }
      }
    } else if (p.type === 'ArrayPattern') p.elements.forEach(assignTarget)
    else if (p.type === 'AssignmentPattern') {
      assignTarget(p.left)
      visit(p.right)
    } else if (p.type === 'RestElement') assignTarget(p.argument)
  }

  // Binding positions declare names; only defaults and computed keys inside them are references.
  function bindingPattern(p) {
    if (!p || p.type === 'Identifier') return
    if (p.type === 'ObjectPattern') {
      for (const prop of p.properties) {
        if (prop.type === 'RestElement') bindingPattern(prop.argument)
        else {
          if (prop.computed) visit(prop.key)
          bindingPattern(prop.value)
        }
      }
    } else if (p.type === 'ArrayPattern') p.elements.forEach(bindingPattern)
    else if (p.type === 'AssignmentPattern') {
      bindingPattern(p.left)
      visit(p.right)
    } else if (p.type === 'RestElement') bindingPattern(p.argument)
  }

  function visit(node, parent = null) {
    if (!node) return
    const names = scopeNames(node, parent)
    if (names) stack.push(new Set(names))
    switch (node.type) {
      case 'Identifier':
        read(node.name)
        break
      case 'MemberExpression':
        visit(node.object, node)
        if (node.computed) visit(node.property, node)
        break
      case 'Property':
      case 'MethodDefinition':
      case 'PropertyDefinition':
        if (node.computed) visit(node.key, node)
        visit(node.value, node)
        break
      case 'LabeledStatement':
        visit(node.body, node)
        break
      case 'BreakStatement':
      case 'ContinueStatement':
      case 'MetaProperty':
        break
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression':
        node.params.forEach(bindingPattern)
        visit(node.body, node)
        break
      case 'ClassDeclaration':
      case 'ClassExpression':
        visit(node.superClass, node)
        visit(node.body, node)
        break
      case 'VariableDeclarator':
        bindingPattern(node.id)
        visit(node.init, node)
        break
      case 'CatchClause':
        bindingPattern(node.param)
        visit(node.body, node)
        break
      case 'AssignmentExpression':
        if (node.operator !== '=') visit(node.left, node)
        assignTarget(node.left)
        visit(node.right, node)
        break
      case 'UpdateExpression':
        visit(node.argument, node)
        assignTarget(node.argument)
        break
      case 'UnaryExpression':
        if (node.operator === 'delete') memberWrite(node.argument)
        visit(node.argument, node)
        break
      case 'ForInStatement':
      case 'ForOfStatement':
        if (node.left.type === 'VariableDeclaration') node.left.declarations.forEach(d => bindingPattern(d.id))
        else assignTarget(node.left)
        visit(node.right, node)
        visit(node.body, node)
        break
      case 'CallExpression': {
        const callee = unwrap(node.callee)
        if (callee.type === 'MemberExpression' && !callee.computed && MUTATORS.has(callee.property.name))
          memberWrite(callee.object)
        if (
          callee.type === 'MemberExpression' &&
          memberRoot(callee.object) === 'Object' &&
          callee.property.name === 'assign' &&
          node.arguments[0]
        )
          memberWrite(node.arguments[0])
        for (const [, child] of childEntries(node)) visit(child, node)
        break
      }
      default:
        for (const [, child] of childEntries(node)) visit(child, node)
    }
    if (names) stack.pop()
  }

  visit(root)
  return { reads, writes, memberWrites }
}

// Globals that don't touch the page, storage or the desktop bridge. `console` is listed but ignored for purity.
const LANGUAGE_GLOBALS = new Set(
  (
    'Object Array String Number Boolean Symbol BigInt Math JSON Date RegExp Error TypeError RangeError SyntaxError ' +
    'ReferenceError Map Set WeakMap WeakSet WeakRef Promise Reflect Proxy Intl ArrayBuffer DataView Uint8Array ' +
    'Uint16Array Uint32Array Int8Array Int16Array Int32Array Float32Array Float64Array Uint8ClampedArray ' +
    'parseInt parseFloat isNaN isFinite NaN Infinity undefined encodeURIComponent decodeURIComponent encodeURI ' +
    'decodeURI structuredClone TextEncoder TextDecoder AbortController queueMicrotask console arguments'
  ).split(' '),
)
const STORAGE_GLOBALS = new Set(['indexedDB', 'localStorage', 'sessionStorage'])
const IDB_METHODS = new Set(['put', 'add', 'delete', 'clear', 'get', 'getAll', 'getAllKeys', 'openCursor', 'count'])
const SELECTOR_METHODS = new Set(['querySelector', 'querySelectorAll', 'closest', 'matches'])
const CLASS_METHODS = new Set(['add', 'remove', 'toggle', 'contains', 'replace'])

const DATA_ATTRIBUTE = /(?<![\w-])data-[a-z][a-z0-9-]*/g
const HTML_TAG = /<([a-z][a-z0-9-]*)(?=[\s>/])/g
const SELECTOR_CLASS = /(?<![\w-])\.(-?[_a-zA-Z][\w-]*)/g
const MARKUP_CLASS = /\bclass=\\?["']([^"'\\]*)/g
const ISLAND_KIND = /data-vue-island=\\?["']?([A-Za-z][\w-]*)/g

const kebab = name => name.replace(/[A-Z]/g, c => '-' + c.toLowerCase())
const sorted = set => [...set].sort()

function lineIndex(source) {
  const starts = [0]
  for (let i = 0; i < source.length; i++) if (source.charCodeAt(i) === 10) starts.push(i + 1)
  return pos => {
    let lo = 0
    let hi = starts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (starts[mid] <= pos) lo = mid
      else hi = mid - 1
    }
    return lo + 1
  }
}

/** Strings found in `node`, split into CSS-selector arguments and everything else (markup, class names, text). */
function stringsIn(node, selectorHelpers) {
  const selectors = []
  const markup = []
  const classTokens = []
  const add = (text, isSelector, isClass) => {
    if (isClass) classTokens.push(...text.split(/\s+/).filter(Boolean))
    else (isSelector ? selectors : markup).push(text)
  }
  const literalTexts = n =>
    n?.type === 'Literal' && typeof n.value === 'string'
      ? [n.value]
      : n?.type === 'TemplateLiteral'
        ? n.quasis.map(q => q.value.cooked ?? q.value.raw)
        : []
  const claimed = new Set()
  walk(node, n => {
    if (n.type === 'CallExpression') {
      const callee = unwrap(n.callee)
      const method = callee.type === 'MemberExpression' && !callee.computed ? callee.property.name : null
      const first = n.arguments[0]
      const isSelector =
        SELECTOR_METHODS.has(method) || (callee.type === 'Identifier' && selectorHelpers.has(callee.name))
      const isClass =
        CLASS_METHODS.has(method) &&
        callee.object?.type === 'MemberExpression' &&
        callee.object.property?.name === 'classList'
      if (isSelector && first) {
        literalTexts(first).forEach(t => add(t, true, false))
        claimed.add(first)
      }
      if (isClass) {
        for (const arg of n.arguments) {
          literalTexts(arg).forEach(t => add(t, false, true))
          claimed.add(arg)
        }
      }
      if (method === 'setAttribute' && n.arguments[0]?.value === 'class' && n.arguments[1]) {
        literalTexts(n.arguments[1]).forEach(t => add(t, false, true))
        claimed.add(n.arguments[1])
      }
    }
    if (
      n.type === 'AssignmentExpression' &&
      n.left.type === 'MemberExpression' &&
      !n.left.computed &&
      n.left.property.name === 'className'
    ) {
      literalTexts(n.right).forEach(t => add(t, false, true))
      claimed.add(n.right)
    }
    if ((n.type === 'Literal' || n.type === 'TemplateLiteral') && !claimed.has(n))
      literalTexts(n).forEach(t => add(t, false, false))
  })
  return { selectors, markup, classTokens }
}

function describe(node, ctx) {
  const { reads, writes, memberWrites } = freeReferences(node)
  const uses = new Set()
  const imports = new Set()
  const vue = new Set()
  const globals = new Set()
  for (const name of reads.keys()) {
    if (ctx.bindings.has(name)) uses.add(name)
    else if (ctx.imports.has(name)) imports.add(name)
    else if (ctx.bootParams.has(name)) vue.add(name)
    else globals.add(name)
  }
  const state = new Set([...writes].filter(n => ctx.bindings.has(n)))
  const mutates = new Set([...memberWrites].filter(n => ctx.bindings.has(n)))
  const writesGlobals = new Set([...writes, ...memberWrites].filter(n => !ctx.bindings.has(n) && !ctx.imports.has(n)))

  const listeners = new Set()
  const storage = new Set()
  const desktop = new Set()
  const isDesktopWrapper = name =>
    !ctx.bindings.has(name) && /\/services\/desktop\.js$/.test(ctx.imports.get(name) ?? '')
  const windowWrites = new Set()
  const islands = new Set()
  let innerHTML = 0
  let insertAdjacentHTML = 0
  let showModal = 0
  let usesIdb = false
  const idbCalls = new Set()
  // `el.dataset.x = ...` writes data-x; reading `el.dataset.x`, also through `let d = el.dataset` or
  // `let {x} = el.dataset`, is how delegated handlers find their target, so it counts as handling data-x.
  const datasetWrites = new Set()
  const datasetReads = new Set()
  const isDataset = e => {
    e = unwrap(e)
    return e?.type === 'MemberExpression' && !e.computed && e.property.name === 'dataset'
  }
  const datasetVars = new Set()
  walk(node, n => {
    if (n.type === 'VariableDeclarator' && isDataset(n.init)) {
      if (n.id.type === 'Identifier') datasetVars.add(n.id.name)
      else if (n.id.type === 'ObjectPattern')
        for (const p of n.id.properties)
          if (p.type === 'Property' && !p.computed) datasetReads.add('data-' + kebab(p.key.name ?? String(p.key.value)))
    }
    if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && isDataset(n.right))
      datasetVars.add(n.left.name)
  })
  walk(node, (n, parent, key) => {
    if (n.type === 'MemberExpression' && !n.computed) {
      const object = unwrap(n.object)
      if (isDataset(object) || (object.type === 'Identifier' && datasetVars.has(object.name))) {
        const isWrite = parent?.type === 'AssignmentExpression' && key === 'left'
        ;(isWrite ? datasetWrites : datasetReads).add('data-' + kebab(n.property.name))
      }
    }
  })
  walk(node, n => {
    if (n.type === 'MemberExpression' && !n.computed) {
      const object = unwrap(n.object)
      const prop = n.property.name
      if (prop === 'showModal') showModal++
      if (object.type === 'Identifier' && STORAGE_GLOBALS.has(object.name) && !ctx.bindings.has(object.name))
        storage.add(`${object.name}.${prop}`)
      if (
        object.type === 'MemberExpression' &&
        !object.computed &&
        object.property.name === 'arcanaDesktop' &&
        memberRoot(object) === 'window'
      )
        desktop.add(prop)
      // Since step 3 the engine reaches the bridge through the desktop wrapper: `desktop.x` and `desktop.has('x')`.
      if (object.type === 'Identifier' && isDesktopWrapper(object.name) && prop !== 'has') desktop.add(prop)
      if (object.type === 'Identifier' && ctx.bootParams.has(object.name)) vue.add(`${object.name}.${prop}`)
    }
    if (n.type === 'AssignmentExpression') {
      const left = unwrap(n.left)
      if (left.type === 'MemberExpression' && !left.computed) {
        if (left.property.name === 'innerHTML' || left.property.name === 'outerHTML') innerHTML++
        if (unwrap(left.object).type === 'Identifier' && unwrap(left.object).name === 'window')
          windowWrites.add(left.property.name)
        if (/^on[a-z]+$/.test(left.property.name))
          listeners.add(`${ctx.text(left.object).slice(0, 60)}:${left.property.name.slice(2)}`)
      }
    }
    if (n.type === 'CallExpression') {
      const callee = unwrap(n.callee)
      if (callee.type === 'MemberExpression' && !callee.computed) {
        const method = callee.property.name
        if (method === 'addEventListener') {
          const event = n.arguments[0]?.type === 'Literal' ? n.arguments[0].value : '?'
          listeners.add(`${ctx.text(callee.object).slice(0, 60)}:${event}`)
        }
        if (method === 'insertAdjacentHTML') insertAdjacentHTML++
        if (method === 'transaction' || method === 'objectStore') usesIdb = true
        if (IDB_METHODS.has(method)) idbCalls.add(method)
        const target = unwrap(callee.object)
        if (method === 'has' && target.type === 'Identifier' && isDesktopWrapper(target.name)) {
          const first = n.arguments[0]
          desktop.add(first?.type === 'Literal' ? String(first.value) : '?')
        }
      }
      if (callee.type === 'Identifier' && ctx.islandHelpers.has(callee.name)) {
        const first = n.arguments[0]
        islands.add(first?.type === 'Literal' ? String(first.value) : '?')
      }
    }
  })
  if (usesIdb) for (const m of idbCalls) storage.add(`idb.${m}`)

  const { selectors, markup, classTokens } = stringsIn(node, ctx.selectorHelpers)
  const dataAttributes = new Set(datasetWrites)
  const handles = new Set(datasetReads)
  const classes = new Set()
  let htmlTags = 0
  for (const text of selectors) {
    for (const [m] of text.matchAll(DATA_ATTRIBUTE)) handles.add(m)
    for (const [, c] of text.matchAll(SELECTOR_CLASS)) classes.add(c)
    for (const [, k] of text.matchAll(ISLAND_KIND)) islands.add(k)
  }
  for (const text of markup) {
    for (const [m] of text.matchAll(DATA_ATTRIBUTE)) dataAttributes.add(m)
    for (const [, value] of text.matchAll(MARKUP_CLASS)) value.split(/\s+/).forEach(c => c && classes.add(c))
    for (const [, k] of text.matchAll(ISLAND_KIND)) islands.add(k)
    htmlTags += [...text.matchAll(HTML_TAG)].length
  }
  classTokens.forEach(c => classes.add(c))
  for (const h of handles) dataAttributes.add(h)

  const out = {}
  const put = (key, value) => {
    if (value instanceof Set ? value.size : value) out[key] = value instanceof Set ? sorted(value) : value
  }
  put('uses', uses)
  put('imports', imports)
  put('vue', vue)
  put('globals', globals)
  put('writes', state)
  put('mutates', mutates)
  put('writesGlobals', writesGlobals)
  put('windowWrites', windowWrites)
  put('desktop', desktop)
  put('storage', storage)
  put('listeners', listeners)
  put('innerHTML', innerHTML)
  put('insertAdjacentHTML', insertAdjacentHTML)
  put('showModal', showModal)
  put('htmlTags', htmlTags)
  put('islands', islands)
  put('dataAttributes', dataAttributes)
  put('handles', handles)
  put('cssClasses', ctx.cssClasses ? new Set([...classes].filter(c => ctx.cssClasses.has(c))) : classes)
  return out
}

function findBootFunction(ast) {
  const exported = ast.body.find(
    n => n.type === 'ExportNamedDeclaration' && n.declaration?.type === 'FunctionDeclaration',
  )
  const boot = exported?.declaration
  let fn = boot?.body.body[0]?.argument
  while (fn && !isFunction(fn)) fn = fn.callee ?? fn.object
  if (!boot || !fn)
    throw new Error('Engine layout changed: expected `export function boot(...) { return (async function(){...})() }`')
  return { boot, inner: fn }
}

/** Assignments and declarations that run when the engine boots, outside any function body. */
function topLevelEvents(statements) {
  const events = []
  for (const statement of statements) {
    walk(statement, (n, parent) => {
      if (isFunction(n) && n !== statement) return false
      if (n.type === 'FunctionDeclaration') return false
      if (n.type === 'AssignmentExpression' && unwrap(n.left).type === 'Identifier')
        events.push({
          kind: 'assign',
          node: n,
          statement,
          direct: parent === statement || parent?.type === 'SequenceExpression',
        })
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init?.type === 'Identifier')
        events.push({ kind: 'alias', node: n, statement })
    })
  }
  return events.sort((a, b) => a.node.start - b.node.start)
}

/**
 * Maps the engine's top-level bindings, override chains and boot-time effects.
 * @param {string} rawSource the engine source
 * @param {{cssClasses?: Set<string>}} [options] keep only these class names in `cssClasses`
 */
export function analyzeEngine(rawSource, options = {}) {
  const source = normalize(rawSource)
  const ast = parseAst(source)
  const lineOf = lineIndex(source)
  const text = n => source.slice(n.start, n.end).replace(/\s+/g, ' ')
  const span = n => ({ line: lineOf(n.start), endLine: lineOf(n.end), start: n.start, end: n.end })

  const imports = new Map()
  const importsByModule = {}
  for (const d of ast.body.filter(n => n.type === 'ImportDeclaration')) {
    for (const s of d.specifiers) {
      imports.set(s.local.name, d.source.value)
      ;(importsByModule[d.source.value] ||= []).push(s.local.name)
    }
  }
  const { boot, inner } = findBootFunction(ast)
  const bootParams = new Set(boot.params.flatMap(p => patternNames(p)))
  // A top-level `if (x) { ... }` that declares things is a conditional patch layer: map its statements one by one.
  const conditionOf = new Map()
  const conditionalBlocks = []
  const statements = inner.body.body.flatMap(s => {
    const block =
      s.type === 'IfStatement' && !s.alternate && s.consequent.type === 'BlockStatement' ? s.consequent : null
    if (!block?.body.some(x => x.type === 'VariableDeclaration' || x.type === 'FunctionDeclaration')) return [s]
    const condition = text(s.test)
    for (const x of block.body) conditionOf.set(x, condition)
    conditionalBlocks.push({ condition, ...span(s), statements: block.body.length })
    return block.body
  })
  const withCondition = (s, entry) =>
    conditionOf.has(s) ? Object.assign(entry, { condition: conditionOf.get(s) }) : entry

  // Bindings in source order. Function declarations are hoisted, so they are always version 0.
  const bindings = new Map()
  for (const s of statements) {
    if (s.type === 'FunctionDeclaration') bindings.set(s.id.name, { kind: 'function', node: s, decl: s, statement: s })
    else if (s.type === 'VariableDeclaration') {
      for (const d of s.declarations) {
        const names = patternNames(d.id)
        let kind = s.kind === 'const' ? 'const-computed' : 'let'
        if (kind !== 'let' && d.id.type === 'Identifier') {
          const init = d.init
          if (isFunction(init)) kind = 'const-function'
          else if (init?.type === 'Identifier') kind = 'alias'
          else if (['ObjectExpression', 'ArrayExpression', 'NewExpression'].includes(init?.type)) kind = 'const-object'
          else if (init?.type === 'Literal' || (init?.type === 'TemplateLiteral' && !init.expressions.length))
            kind = 'const-value'
          else kind = 'const-computed'
        }
        for (const name of names) bindings.set(name, { kind, node: d.init ?? d, decl: d, statement: s })
      }
    }
  }

  // Helpers such as `$ = s => document.querySelector(s)`: their first argument is a CSS selector.
  const isSelectorHelper = fn => {
    if (!isFunction(fn) || fn.params[0]?.type !== 'Identifier') return false
    let body = fn.body
    if (body.type === 'BlockStatement' && body.body.length === 1 && body.body[0].type === 'ReturnStatement')
      body = body.body[0].argument
    const call = unwrap(body)
    const callee = call?.type === 'CallExpression' ? unwrap(call.callee) : null
    return (
      callee?.type === 'MemberExpression' &&
      !callee.computed &&
      ['querySelector', 'querySelectorAll'].includes(callee.property.name) &&
      call.arguments[0]?.type === 'Identifier' &&
      call.arguments[0].name === fn.params[0].name
    )
  }
  const selectorHelpers = new Set([...bindings].filter(([, b]) => isSelectorHelper(b.node)).map(([n]) => n))
  const islandHelpers = new Set(
    [...bindings].filter(([, b]) => isFunction(b.node) && /data-vue-island="\$\{/.test(text(b.node))).map(([n]) => n),
  )
  const ctx = { bindings, imports, bootParams, text, selectorHelpers, islandHelpers, cssClasses: options.cssClasses }

  // Override chains: each `name = function(){}` at boot time adds a version; aliases capture the current one.
  const versionsOf = new Map()
  const aliasVersion = new Map()
  const overrideStatements = new Set()
  const otherAssignments = []
  for (const event of topLevelEvents(statements)) {
    if (event.kind === 'alias') {
      const target = event.node.init.name
      const b = bindings.get(target)
      if (b && (b.kind === 'function' || versionsOf.has(target)))
        aliasVersion.set(event.node.id.name, { name: target, version: versionsOf.get(target)?.length ?? 0 })
      continue
    }
    const name = unwrap(event.node.left).name
    if (bindings.has(name) && isFunction(event.node.right) && event.node.operator === '=') {
      const list = versionsOf.get(name) ?? []
      list.push(event)
      versionsOf.set(name, list)
      if (event.direct) overrideStatements.add(event.statement)
    } else otherAssignments.push(event)
  }
  // A statement that only holds overrides isn't a separate effect.
  for (const s of [...overrideStatements]) {
    let onlyOverrides = true
    const exprs = s.expression?.type === 'SequenceExpression' ? s.expression.expressions : [s.expression]
    for (const e of exprs) if (!(e?.type === 'AssignmentExpression' && isFunction(e.right))) onlyOverrides = false
    if (!onlyOverrides || s.type !== 'ExpressionStatement') overrideStatements.delete(s)
  }

  const result = {}
  for (const [name, b] of bindings) {
    const entry = withCondition(b.statement, { kind: b.kind, ...span(b.decl) })
    if (b.kind === 'alias' && aliasVersion.has(name)) entry.aliasOf = aliasVersion.get(name)
    const usage = describe(b.kind === 'function' ? b.node : b.decl, ctx)
    if (usage.uses) usage.uses = usage.uses.filter(u => u !== name)
    if (!usage.uses?.length) delete usage.uses
    Object.assign(entry, usage)
    const versions = versionsOf.get(name)
    if (versions) {
      entry.overrides = versions.map((event, i) => {
        const fn = event.node.right
        const layer = withCondition(event.statement, { ...span(event.node) })
        if (!event.direct) layer.nested = event.statement.type
        const own = describe(fn, ctx)
        const calls = (own.uses ?? [])
          .map(u => aliasVersion.get(u))
          .filter(a => a?.name === name)
          .map(a => a.version)
        layer.calls = [...new Set(calls)].sort((x, y) => x - y)
        layer.callsPrevious = layer.calls.includes(i)
        if (own.uses) own.uses = own.uses.filter(u => u !== name)
        if (!own.uses?.length) delete own.uses
        return Object.assign(layer, own)
      })
      const aliases = [...aliasVersion].filter(([, a]) => a.name === name)
      if (aliases.length) entry.aliases = Object.fromEntries(aliases.map(([alias, a]) => [alias, a.version]))
    }
    result[name] = entry
  }

  // Shared state: let/var bindings, and objects that some code mutates.
  const mutated = new Set()
  const allUsages = name => [result[name], ...(result[name].overrides ?? [])]
  for (const name of Object.keys(result))
    for (const u of allUsages(name)) (u.mutates ?? []).forEach(m => mutated.add(m))
  const effects = []
  for (const s of statements) {
    if (s.type === 'FunctionDeclaration' || s.type === 'VariableDeclaration' || overrideStatements.has(s)) continue
    let e = s.type === 'ExpressionStatement' ? unwrap(s.expression) : null
    if (e?.type === 'AwaitExpression') e = unwrap(e.argument)
    let kind = 'other'
    if (e?.type === 'CallExpression') {
      const c = unwrap(e.callee)
      kind =
        c.type === 'MemberExpression' && !c.computed && c.property.name === 'addEventListener' ? 'listener' : 'call'
    } else if (e?.type === 'AssignmentExpression') kind = 'assignment'
    else if (e?.type === 'Literal') kind = 'directive'
    else if (s.type !== 'ExpressionStatement') kind = 'block'
    effects.push(withCondition(s, { kind, ...span(s), summary: text(s).slice(0, 120), ...describe(s, ctx) }))
  }
  for (const e of effects) (e.mutates ?? []).forEach(m => mutated.add(m))
  for (const e of otherAssignments) mutated.add(unwrap(e.node.left).name)

  // Which versions can still run: the last one, versions a running version calls through an alias, and
  // versions captured by aliases that other code uses. A version that can't run is listed in `unreachableVersions`.
  const aliasUsers = new Map()
  const noteUsers = (owner, usage) => {
    for (const u of usage.uses ?? []) if (aliasVersion.has(u)) aliasUsers.set(u, [...(aliasUsers.get(u) ?? []), owner])
  }
  for (const name of Object.keys(result)) allUsages(name).forEach(u => noteUsers(name, u))
  effects.forEach(e => noteUsers('(boot)', e))
  for (const [name, entry] of Object.entries(result)) {
    if (!entry.overrides) continue
    const live = new Set([entry.overrides.length])
    for (const [alias, a] of aliasVersion)
      if (a.name === name && (aliasUsers.get(alias) ?? []).some(user => user !== name)) live.add(a.version)
    const queue = [...live]
    while (queue.length) {
      const v = queue.pop()
      const calls = v === 0 ? [] : entry.overrides[v - 1].calls
      for (const c of calls) if (!live.has(c)) live.add(c) && queue.push(c)
    }
    const dead = [...Array(entry.overrides.length + 1).keys()].filter(v => !live.has(v))
    if (dead.length) entry.unreachableVersions = dead
  }

  for (const [name, entry] of Object.entries(result)) {
    entry.sharedState = entry.kind === 'let' || (mutated.has(name) && entry.kind !== 'function')
    if (!entry.sharedState) delete entry.sharedState
  }
  const isState = n => result[n]?.sharedState

  // Pure: neither it nor anything it reaches touches page, storage or desktop globals or shared state.
  const impure = new Set()
  const directlyImpure = u =>
    (u.globals ?? []).some(g => !LANGUAGE_GLOBALS.has(g)) ||
    (u.vue ?? []).length ||
    (u.imports ?? []).length ||
    (u.writes ?? []).length ||
    (u.mutates ?? []).some(isState) ||
    (u.uses ?? []).some(isState)
  for (const name of Object.keys(result)) {
    if (result[name].sharedState || allUsages(name).some(directlyImpure)) impure.add(name)
  }
  for (let changed = true; changed;) {
    changed = false
    for (const name of Object.keys(result)) {
      if (impure.has(name)) continue
      if (allUsages(name).some(u => (u.uses ?? []).some(x => impure.has(x)))) {
        impure.add(name)
        changed = true
      }
    }
  }
  for (const [name, entry] of Object.entries(result)) entry.pure = !impure.has(name)

  // Summary figures, used to recheck the plan.
  const entries = Object.values(result)
  const overridden = entries.filter(e => e.overrides)
  const overrideCount = overridden.reduce((n, e) => n + e.overrides.length, 0)
  const byKind = {}
  for (const e of entries) byKind[e.kind] = (byKind[e.kind] || 0) + 1
  const effectKinds = {}
  for (const e of effects) effectKinds[e.kind] = (effectKinds[e.kind] || 0) + 1
  const statementTypes = {}
  for (const s of inner.body.body) statementTypes[s.type] = (statementTypes[s.type] || 0) + 1
  let listenerCalls = 0
  let innerHTMLAssignments = 0
  walk(ast, n => {
    if (n.type === 'CallExpression') {
      const c = unwrap(n.callee)
      if (c.type === 'MemberExpression' && !c.computed && c.property.name === 'addEventListener') listenerCalls++
    }
    if (n.type === 'AssignmentExpression') {
      const l = unwrap(n.left)
      if (l.type === 'MemberExpression' && !l.computed && l.property.name === 'innerHTML') innerHTMLAssignments++
    }
  })
  const lines = source.split('\n')
  const chains = Object.fromEntries(
    Object.entries(result)
      .filter(([, e]) => e.overrides)
      .map(([name, e]) => [name, e.overrides.length])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  )

  return {
    summary: {
      bytes: Buffer.byteLength(source),
      lines: source.endsWith('\n') ? lines.length - 1 : lines.length,
      longestLine: Math.max(...lines.map(l => l.length)),
      imports: imports.size,
      bootParameters: sorted(bootParams),
      topLevelStatements: inner.body.body.length,
      conditionalBlocks,
      statementTypes,
      bindings: bindings.size,
      bindingKinds: byKind,
      functionDeclarations: byKind.function ?? 0,
      namedFunctionsByPattern: (source.match(/\bfunction\s+[A-Za-z_$][\w$]*\s*\(/g) || []).length,
      overriddenNames: overridden.length,
      overrides: overrideCount,
      overridesNotCallingPrevious: overridden.reduce((n, e) => n + e.overrides.filter(o => !o.callsPrevious).length, 0),
      overridesPerName: chains,
      aliases: aliasVersion.size,
      sharedState: entries.filter(e => e.sharedState).length,
      pureFunctions: entries.filter(e => e.kind === 'function' && e.pure).length,
      effects: effects.length,
      effectKinds,
      addEventListenerCalls: listenerCalls,
      innerHTMLAssignments,
      showModalMentions: (source.match(/showModal/g) || []).length,
      selectorHelpers: sorted(selectorHelpers),
      islandHelpers: sorted(islandHelpers),
    },
    imports: importsByModule,
    bindings: result,
    effects,
  }
}
