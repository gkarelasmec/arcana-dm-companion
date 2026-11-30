// Cross-reference of identifiers shared by the engine, the stylesheet, Vue files, desktop code and tests.
// Input: the result of analyzeEngine and the text of the other files. Read docs/engine-map/README.md first.
import { parseAst } from 'vite'
import { normalize, walk } from './analyze.mjs'

const sorted = values => [...new Set(values)].sort()
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const token = name => new RegExp(`(?<![\\w-])${escape(name)}(?![\\w-])`)
const countOf = (text, name) => (text.match(new RegExp(token(name).source, 'g')) || []).length

/** Class names and data attributes in selectors of a stylesheet. Comments, strings and url() are ignored. */
export function cssSelectors(rawCss) {
  const css = normalize(rawCss)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/url\([^)]*\)/g, 'url()')
    .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""')
  const classes = new Map()
  const dataAttributes = new Map()
  // Text right before each `{` is a selector or an at-rule prelude; declarations never precede `{`.
  for (const [, selector] of css.matchAll(/([^{};]*)\{/g)) {
    if (selector.trim().startsWith('@')) continue
    for (const [, c] of selector.matchAll(/(?<![\w-])\.(-?[_a-zA-Z][\w-]*)/g)) classes.set(c, (classes.get(c) || 0) + 1)
    for (const [, d] of selector.matchAll(/\[(data-[a-z][a-z0-9-]*)/g))
      dataAttributes.set(d, (dataAttributes.get(d) || 0) + 1)
  }
  return { classes, dataAttributes }
}

/** Island kinds registered in uiBridge.js, with the component file each one mounts. */
export function bridgeIslands(rawBridge) {
  const source = normalize(rawBridge)
  const ast = parseAst(source)
  const importPath = new Map()
  for (const d of ast.body)
    if (d.type === 'ImportDeclaration') for (const s of d.specifiers) importPath.set(s.local.name, d.source.value)
  let registry = null
  walk(ast, n => {
    if (n.type === 'VariableDeclarator' && n.id.name === 'components' && n.init?.type === 'ObjectExpression')
      registry = n.init
    if (n.type === 'VariableDeclarator' && n.init?.type === 'CallExpression') {
      // const X = defineAsyncComponent(() => import('...'))
      walk(n.init, m => {
        if (m.type === 'ImportExpression' && m.source.type === 'Literal') importPath.set(n.id.name, m.source.value)
      })
    }
  })
  if (!registry) throw new Error('uiBridge.js layout changed: expected `const components = { kind: Component, ... }`')
  const islands = {}
  for (const p of registry.properties) {
    const kind = p.key.name ?? p.key.value
    const component = p.value.name
    islands[kind] = { component, file: importPath.get(component) ?? null }
  }
  return islands
}

/** Words in a test's string, template and regular-expression literals. Falls back to the raw text. */
function literalWords(text) {
  const words = new Set()
  const add = s => {
    for (const [w] of String(s).matchAll(/[A-Za-z_$][\w$]*/g)) words.add(w)
  }
  try {
    walk(parseAst(text), n => {
      if (n.type === 'Literal' && n.regex) add(n.regex.pattern)
      else if (n.type === 'Literal' && typeof n.value === 'string') add(n.value)
      else if (n.type === 'TemplateElement') add(n.value.raw)
    })
  } catch {
    add(text)
  }
  return words
}

/**
 * @param {ReturnType<import('./analyze.mjs').analyzeEngine>} analysis
 * @param {{engine: string, css: string, bridge: string, files: Record<string, string>}} inputs
 *   files: other source, desktop and test files by path relative to the app folder, with `/` separators
 */
export function inventoryIdentifiers(analysis, { engine, css, bridge, files }) {
  const engineText = normalize(engine)
  const paths = Object.keys(files).sort()
  const text = Object.fromEntries(paths.map(p => [p, normalize(files[p])]))
  const vueFiles = paths.filter(p => p.endsWith('.vue'))
  const sourceFiles = paths.filter(p => p.startsWith('src/') || p.startsWith('desktop/'))
  const testFiles = paths.filter(p => p.startsWith('tests/'))

  // Every place in the engine map that has usage fields, named by its binding or '(boot)' for boot-time effects.
  const usages = []
  for (const [name, b] of Object.entries(analysis.bindings)) {
    usages.push([name, b])
    for (const o of b.overrides ?? []) usages.push([name, o])
  }
  for (const e of analysis.effects) usages.push(['(boot)', e])
  const usedBy = field => {
    const map = new Map()
    for (const [name, u] of usages)
      for (const value of u[field] ?? []) map.set(value, sorted([...(map.get(value) ?? []), name]))
    return map
  }

  // CSS classes.
  const { classes, dataAttributes: cssData } = cssSelectors(css)
  const classUsers = usedBy('cssClasses')
  const cssClasses = {}
  const notFoundInCode = []
  for (const name of [...classes.keys()].sort()) {
    const re = token(name)
    const inEngineText = countOf(engineText, name)
    const inFiles = sourceFiles.filter(p => re.test(text[p]))
    const entry = { selectors: classes.get(name) }
    if (classUsers.has(name)) entry.engine = classUsers.get(name)
    if (inEngineText) entry.engineMentions = inEngineText
    if (inFiles.length) entry.files = inFiles
    if (!inEngineText && !inFiles.length) notFoundInCode.push(name)
    cssClasses[name] = entry
  }

  // Data attributes.
  const dataUsers = usedBy('dataAttributes')
  const dataHandlers = usedBy('handles')
  const allData = sorted([...dataUsers.keys(), ...cssData.keys()])
  const dataAttributes = {}
  const vueUsesEngineHandled = {}
  for (const attr of allData) {
    const camel = attr.slice(5).replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())
    const inFiles = sourceFiles.filter(
      p => token(attr).test(text[p]) || new RegExp(`dataset\\??\\.${escape(camel)}\\b`).test(text[p]),
    )
    const entry = {}
    if (dataUsers.has(attr)) entry.engine = dataUsers.get(attr)
    if (dataHandlers.has(attr)) entry.engineHandles = dataHandlers.get(attr)
    if (cssData.has(attr)) entry.cssSelectors = cssData.get(attr)
    if (inFiles.length) entry.files = inFiles
    dataAttributes[attr] = entry
    const vue = inFiles.filter(p => p.endsWith('.vue'))
    if (dataHandlers.has(attr) && vue.length) vueUsesEngineHandled[attr] = vue
  }
  // Attributes that Vue files write and only the engine reads, found by name in Vue templates.
  for (const p of vueFiles) {
    for (const [attr] of text[p].matchAll(/(?<![\w-])data-[a-z][a-z0-9-]*/g)) {
      if (!dataAttributes[attr]) dataAttributes[attr] = { files: sourceFiles.filter(f => token(attr).test(text[f])) }
    }
  }

  // Vue islands.
  const registered = bridgeIslands(bridge)
  const islandUsers = usedBy('islands')
  const islands = {}
  for (const kind of sorted([...Object.keys(registered), ...islandUsers.keys()])) {
    islands[kind] = { ...(registered[kind] ?? { component: null, file: null }) }
    if (islandUsers.has(kind)) islands[kind].engine = islandUsers.get(kind)
    if (!registered[kind]) islands[kind].registered = false
  }

  // New modules the engine imports, and which engine code uses each imported name.
  const importUsers = usedBy('imports')
  const modules = {}
  for (const [path, names] of Object.entries(analysis.imports).sort()) {
    modules[path] = Object.fromEntries(names.sort().map(n => [n, importUsers.get(n) ?? []]))
  }

  // Storage keys, database names and desktop channels: `arcana.` and `arcana:` string literals.
  const storageKeys = {}
  const desktopChannels = {}
  const keyFiles = [['src/legacy/arcana-engine.js', engineText], ...sourceFiles.map(p => [p, text[p]])]
  for (const [path, t] of keyFiles) {
    for (const [, key] of t.matchAll(/['"`](arcana[.:][A-Za-z0-9._:-]*)['"`]/g)) {
      const target = key.startsWith('arcana:') ? desktopChannels : storageKeys
      target[key] = sorted([...(target[key] ?? []), path])
    }
  }

  // Top-level names grouped by their numeric suffix, which marks the patch layer that added them.
  const patchLayers = {}
  for (const name of Object.keys(analysis.bindings)) {
    const m = name.match(/^[A-Za-z_$][A-Za-z_$]*?(\d{1,2})$/)
    if (m) (patchLayers[m[1]] ||= []).push(name)
  }
  const patchLayersSorted = Object.fromEntries(
    Object.entries(patchLayers)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([k, v]) => [k, v.sort()]),
  )

  // Tests that read the engine source, and the engine names they look for.
  const bindingNames = new Set(Object.keys(analysis.bindings))
  const engineTests = {}
  for (const p of testFiles) {
    if (!/arcana-engine/.test(text[p])) continue
    const names = [...literalWords(text[p])].filter(w => bindingNames.has(w) && w.length > 2).sort()
    engineTests[p] = {
      lineStartLookup: /startsWith\(\s*['"`]function |['"`]\^function|\/\^function/.test(text[p]),
      names,
    }
  }

  return {
    summary: {
      vueFiles: vueFiles.length,
      sourceFiles: sourceFiles.length,
      testFiles: testFiles.length,
      testFilesReadingEngine: Object.keys(engineTests).length,
      cssClasses: classes.size,
      cssClassesNotFoundInCode: notFoundInCode.length,
      dataAttributes: Object.keys(dataAttributes).length,
      dataAttributesHandledByEngineInVue: Object.keys(vueUsesEngineHandled).length,
      islandKindsRegistered: Object.keys(registered).length,
      islandKindsUsedByEngine: islandUsers.size,
      storageKeys: Object.keys(storageKeys).length,
      desktopChannels: Object.keys(desktopChannels).length,
    },
    islands,
    modules,
    storageKeys,
    desktopChannels,
    vueUsesEngineHandled,
    dataAttributes: Object.fromEntries(Object.entries(dataAttributes).sort((a, b) => a[0].localeCompare(b[0]))),
    cssClasses,
    cssClassesNotFoundInCode: notFoundInCode,
    patchLayers: patchLayersSorted,
    engineTests,
  }
}
