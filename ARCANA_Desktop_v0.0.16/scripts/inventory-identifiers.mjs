// Builds docs/identifier-inventory.json: every legacy identifier in the engine and CSS,
// grouped by kind, with occurrence counts. Input for docs/rename-map.json.
import {readFileSync, writeFileSync} from 'node:fs'

const engine = readFileSync('src/legacy/arcana-engine.js', 'utf8')
const css = readFileSync('src/styles/arcana.css', 'utf8')
const vue = ['LiveNavigation','PreparationNavigation','MapToolButtons','TurnTracker','TurnResources','SpellResources','Spellbook','AudioMiniPlayer','ArcanaHeader','ArcanaFooter']
  .map(n => readFileSync(`src/components/${n}.vue`, 'utf8')).join('\n')

const count = (text, re) => {
  const m = new Map()
  for (const [x] of text.matchAll(re)) m.set(x, (m.get(x) || 0) + 1)
  return Object.fromEntries([...m].sort((a, b) => b[1] - a[1]))
}

const all = engine + '\n' + vue
const inventory = {
  functions: count(engine, /(?<=function\s)[A-Za-z_$][\w$]*/g),
  dataAttributes: count(all, /data-[a-z][a-z0-9-]*/g),
  cssClassesInCss: count(css, /(?<=\.)[A-Za-z][\w-]*/g),
  suffixedIdentifiers: count(engine, /\b[A-Za-z_$][A-Za-z_$]*\d{1,2}\b/g),
  storageKeys: count(engine, /['"]arcana\.[\w.]+['"]/g),
}
writeFileSync('docs/identifier-inventory.json', JSON.stringify(inventory, null, 1))
for (const [k, v] of Object.entries(inventory)) console.log(k, Object.keys(v).length)
