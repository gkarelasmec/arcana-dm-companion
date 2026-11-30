// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { analyzeEngine, freeReferences, normalize } from '../../scripts/engine-map/analyze.mjs'
import { bridgeIslands, cssSelectors, inventoryIdentifiers } from '../../scripts/engine-map/inventory.mjs'
import { assignFeatures } from '../../scripts/engine-map/assign.mjs'
import { featuresMarkdown } from '../../scripts/engine-map/report.mjs'
import { parseAst } from 'vite'

// The engine path is built in two parts so the inventory doesn't list this file as a test that reads the engine.
const ENGINE_PATH = 'src/legacy/arcana' + '-engine.js'

// A made-up engine with the same layout as the real one.
const engine = `import { createSaveQueue } from '../composables/saveQueue.js';
export function bootArcana(vueClock, vueUI, screens) {
  return (async function boot(){
'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const storageKey='arcana.test.v001';
let route='home';
const ui={open:false};
const table={a:1};
function add(a,b){return a+b}
function total(list){return list.reduce((n,x)=>add(n,x),0)}
function view(){app.innerHTML='<div class="card"><button data-open-c="1">Open</button></div>';screens.show('home')}
function render(){view()}
function island(kind,model){return \`<div data-vue-island="\${kind}" data-vue-model="\${JSON.stringify(model)}"></div>\`}
function persist(){localStorage.setItem(storageKey,'x');window.arcanaDesktop?.saveCampaignBackup()}
const firstRender=render;render=function(){firstRender();ui.open=true};
render=function(){app.innerHTML=island('nav',{route})};
document.addEventListener('click',e=>{let d=e.target.closest('[data-open-c]')?.dataset;if(d)route=d.openC;render()});
if(vueUI){ const secondRender=render;render=function(){secondRender();vueUI.flush()}; }
await persist();
})();
}
`

describe('analyzeEngine', () => {
  const map = analyzeEngine(engine, { cssClasses: new Set(['card']) })
  const b = map.bindings

  it('records each binding with offsets into the LF-normalized source', () => {
    expect(Object.keys(b)).toEqual(
      expect.arrayContaining(['$', 'app', 'storageKey', 'route', 'ui', 'table', 'add', 'render', 'firstRender']),
    )
    expect(engine.slice(b.total.start, b.total.end)).toBe('function total(list){return list.reduce((n,x)=>add(n,x),0)}')
    expect(b.total.line).toBe(11)
    expect(b.render.overrides[0].line).toBe(16)
  })

  it('gives the same offsets for CRLF line endings', () => {
    const crlf = analyzeEngine(engine.replace(/\n/g, '\r\n'), { cssClasses: new Set(['card']) })
    expect(crlf.bindings.render).toEqual(b.render)
    expect(normalize('a\r\nb\rc')).toBe('a\nb\nc')
  })

  it('traces the override chain, including layers inside a top-level if block', () => {
    const layers = b.render.overrides
    expect(layers).toHaveLength(3)
    expect(layers.map(l => l.calls)).toEqual([[0], [], [2]])
    expect(layers.map(l => l.callsPrevious)).toEqual([true, false, true])
    expect(layers[2].condition).toBe('vueUI')
    expect(b.render.aliases).toEqual({ firstRender: 0, secondRender: 2 })
    expect(b.firstRender.aliasOf).toEqual({ name: 'render', version: 0 })
    expect(b.secondRender.condition).toBe('vueUI')
    // The second layer drops versions 0 and 1, and nothing else calls them after boot.
    expect(b.render.unreachableVersions).toEqual([0, 1])
    expect(map.summary.overrides).toBe(3)
    expect(map.summary.overriddenNames).toBe(1)
    expect(map.summary.overridesNotCallingPrevious).toBe(1)
  })

  it('separates shared state from constant data and marks pure functions', () => {
    expect(b.route.sharedState).toBe(true)
    expect(b.ui.sharedState).toBe(true) // a const object that a layer mutates
    expect(b.table.sharedState).toBeUndefined()
    expect(b.add.pure).toBe(true)
    expect(b.total.pure).toBe(true)
    expect(b.view.pure).toBe(false)
    expect(b.render.overrides[0].mutates).toEqual(['ui'])
  })

  it('records page, storage, desktop and Vue access', () => {
    expect(b.view).toMatchObject({
      innerHTML: 1,
      htmlTags: 2,
      vue: ['screens', 'screens.show'],
      dataAttributes: ['data-open-c'],
      cssClasses: ['card'],
    })
    expect(b.persist.storage).toEqual(['localStorage.setItem'])
    expect(b.persist.desktop).toEqual(['saveCampaignBackup'])
    expect(b.render.overrides[1].islands).toEqual(['nav'])
    expect(map.summary.islandHelpers).toEqual(['island'])
    expect(map.summary.selectorHelpers).toEqual(['$'])
    expect(map.imports).toEqual({ '../composables/saveQueue.js': ['createSaveQueue'] })
  })

  it('records desktop calls made through the desktop wrapper', () => {
    const wrapped = analyzeEngine(`import { desktop } from '../services/desktop.js';
export function bootArcana(vueClock, vueUI, screens) {
  return (async function boot(){
function backup(){if(desktop.has('saveCampaignBackup'))return desktop.saveCampaignBackup('a','b')}
function close(){desktop.onPrepareClose(()=>true)}
})();
}
`)
    expect(wrapped.bindings.backup.desktop).toEqual(['saveCampaignBackup'])
    expect(wrapped.bindings.close.desktop).toEqual(['onPrepareClose'])
  })

  it('maps boot-time effects such as delegated listeners', () => {
    const listener = map.effects.find(e => e.kind === 'listener')
    expect(listener).toMatchObject({
      line: 18,
      listeners: ['document:click'],
      handles: ['data-open-c'],
      writes: ['route'],
      uses: ['render'],
    })
    expect(map.effects.map(e => e.kind)).toEqual(['directive', 'listener', 'call'])
  })
})

describe('freeReferences', () => {
  const fn = src => freeReferences(parseAst(src).body[0])

  it('ignores names the function declares, at any depth', () => {
    const r = fn('function f(a,{b=c}){let d=a;for(const e of d)g(e);try{}catch(h){h}class K{m(){return x}};return K}')
    expect([...r.reads.keys()].sort()).toEqual(['c', 'g', 'x'])
  })

  it('separates reads, writes and object mutation', () => {
    const r = fn(
      'function f(){count++;total=1;list.push(1);delete cache.a;Object.assign(opts,{});obj.x.y=2;return {count}}',
    )
    expect([...r.writes].sort()).toEqual(['count', 'total'])
    expect([...r.memberWrites].sort()).toEqual(['cache', 'list', 'obj', 'opts'])
  })
})

describe('inventory helpers', () => {
  it('reads class names and data attributes only from selectors', () => {
    const css =
      '/* .gone */ .a, .b:hover > [data-x="1"] { background: url(img.png); width: 1.5rem; content: ".c" }' +
      '@media (min-width: 1px) { .d { color: red } }'
    const { classes, dataAttributes } = cssSelectors(css)
    expect([...classes.keys()].sort()).toEqual(['a', 'b', 'd'])
    expect([...dataAttributes.keys()]).toEqual(['data-x'])
  })

  it('lists the island kinds registered in the bridge', () => {
    const bridge = `import Nav from '../components/Nav.vue'
const Studio = defineAsyncComponent(() => import('../components/Studio.vue'))
const components = { nav: Nav, studio: Studio }`
    expect(bridgeIslands(bridge)).toEqual({
      nav: { component: 'Nav', file: '../components/Nav.vue' },
      studio: { component: 'Studio', file: '../components/Studio.vue' },
    })
  })

  it('cross-references the engine with Vue files, the stylesheet and tests', () => {
    const map = analyzeEngine(engine, { cssClasses: new Set(['card']) })
    const inventory = inventoryIdentifiers(map, {
      engine,
      css: '.card{} .unused{}',
      bridge: "import Nav from './Nav.vue'\nconst components = { nav: Nav }",
      files: {
        'src/components/Opener.vue': '<template><v-btn data-open-c="1" class="card" /></template>',
        'tests/engine.test.cjs': `const s = readFileSync('${ENGINE_PATH}'); s.includes('function total(')`,
      },
    })
    expect(inventory.vueUsesEngineHandled).toEqual({ 'data-open-c': ['src/components/Opener.vue'] })
    expect(inventory.cssClasses.card).toMatchObject({
      selectors: 1,
      engine: ['view'],
      files: ['src/components/Opener.vue'],
    })
    expect(inventory.cssClassesNotFoundInCode).toEqual(['unused'])
    expect(inventory.islands.nav).toMatchObject({ component: 'Nav', engine: ['render'] })
    expect(inventory.storageKeys).toEqual({ 'arcana.test.v001': [ENGINE_PATH] })
    expect(inventory.engineTests['tests/engine.test.cjs'].names).toEqual(['total'])
    expect(inventory.modules['../composables/saveQueue.js']).toEqual({ createSaveQueue: [] })
  })
})

describe('assignFeatures', () => {
  const map = analyzeEngine(engine, { cssClasses: new Set(['card']) })
  const inventory = inventoryIdentifiers(map, {
    engine,
    css: '.card{}',
    bridge: "import Nav from './Nav.vue'\nconst components = { nav: Nav }",
    files: { 'src/components/Opener.vue': '<template><v-btn data-open-c="1" /></template>' },
  })
  const rules = [
    { id: 'storage', step: 3, title: 'Storage', names: ['persist', 'storageKey'] },
    { id: 'library', step: 4, title: 'Library', names: ['view', 'missing', 'storageKey'] },
    { id: 'shell', step: 5, title: 'Shell', names: ['render', 'route'] },
    { id: 'ui', step: 6, title: 'Islands', names: [], patterns: [/^isl/] },
  ]
  const result = assignFeatures(map, inventory, rules)
  const f = result.features

  it('reports rule names that are missing or listed twice', () => {
    expect(result.problems).toEqual({ unknownNames: ['missing'], duplicateNames: ['storageKey: storage, library'] })
  })

  it('assigns by name, pattern, alias and callers, and flags shared and unused code', () => {
    expect(f.shell.own).toEqual(expect.arrayContaining(['render', 'firstRender', 'secondRender', 'ui']))
    expect(f.ui.own).toEqual(['island'])
    // `app` is used by `view` (library) and by a `render` layer (shell); `$` only by `app`.
    expect(f.shell.shared).toEqual({ $: ['library', 'shell'], app: ['library', 'shell'] })
    expect(result.unused).toEqual(['table', 'add', 'total'])
    expect(result.summary.assignedBy).toEqual({ named: 5, pattern: 1, alias: 2, callers: 3, unused: 3 })
  })

  it('collects entry points, dependencies and override chains per feature', () => {
    expect(f.storage.entryPoints).toEqual({ persist: ['(boot)'] })
    expect(f.library.entryPoints).toEqual({ view: ['shell'] })
    expect(f.shell.dependsOn).toEqual({ library: ['view'], ui: ['island'] })
    expect(f.shell.overrideChains).toEqual([
      {
        name: 'render',
        versions: 4,
        replacedBy: [2],
        unreachableVersions: [0, 1],
        conditionalVersions: [3],
        layersReach: { 2: ['ui'] },
      },
    ])
    expect(f.storage.storage).toEqual(['localStorage.setItem'])
    expect(f.storage.desktop).toEqual(['saveCampaignBackup'])
  })

  it('credits a boot-time handler to the one feature it reaches, with the Vue files that use it', () => {
    expect(f.shell.effects).toEqual(
      expect.arrayContaining([
        { line: 18, kind: 'listener', features: ['shell'], listeners: ['document:click'], handles: ['data-open-c'] },
      ]),
    )
    expect(f.shell.vueDependents).toEqual({ 'data-open-c': ['src/components/Opener.vue'] })
    expect(result.crossFeatureEffects).toEqual([])
  })

  it('renders a section per feature', () => {
    const markdown = featuresMarkdown(result, map)
    expect(markdown).toContain('## shell (step 5)')
    expect(markdown).toContain('**Rule problems:**')
    expect(markdown).toContain('| `render` | 4 | 2 | 0, 1 | 3 | v2: ui |')
  })
})
