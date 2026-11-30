// Writes docs/engine-map/*.json from the current code (`npm run map:engine`), or with --check fails when they
// are out of date (`npm run map:check`). Paths are relative to the app folder on every platform.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyzeEngine, normalize } from './analyze.mjs'
import { cssSelectors, inventoryIdentifiers } from './inventory.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = path => readFileSync(join(root, path), 'utf8')
const ENGINE = 'src/legacy/arcana-engine.js'
const CSS = 'src/styles/arcana.css'
const BRIDGE = 'src/composables/uiBridge.js'
const OUT = 'docs/engine-map'

function listFiles(dir, pattern) {
  if (!existsSync(join(root, dir))) return []
  return readdirSync(join(root, dir), { recursive: true })
    .map(p =>
      relative(root, join(root, dir, String(p)))
        .split(sep)
        .join('/'),
    )
    .filter(p => pattern.test(p) && !p.includes('node_modules/'))
}

export function generate() {
  const engine = read(ENGINE)
  const css = read(CSS)
  const analysis = analyzeEngine(engine, { cssClasses: new Set(cssSelectors(css).classes.keys()) })
  const paths = [
    ...listFiles('src', /\.(js|vue)$/),
    ...listFiles('desktop', /\.(cjs|js)$/),
    ...listFiles('tests', /\.(cjs|js|mjs)$/),
  ].filter(p => p !== ENGINE)
  const files = Object.fromEntries(paths.sort().map(p => [p, read(p)]))
  const inventory = inventoryIdentifiers(analysis, { engine, css, bridge: read(BRIDGE), files })
  const header = {
    generatedBy: 'scripts/engine-map/run.mjs',
    source: ENGINE,
    readme: 'docs/engine-map/README.md',
  }
  return {
    'engine-analysis.json': { ...header, ...analysis },
    'identifier-inventory.json': {
      ...header,
      source: [ENGINE, CSS, BRIDGE, 'src/', 'desktop/', 'tests/'],
      ...inventory,
    },
  }
}

const serialize = value => JSON.stringify(value, null, 1) + '\n'

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check')
  const outputs = generate()
  const stale = []
  for (const [name, value] of Object.entries(outputs)) {
    const path = join(root, OUT, name)
    const next = serialize(value)
    if (check) {
      if (!existsSync(path) || normalize(readFileSync(path, 'utf8')) !== next) stale.push(`${OUT}/${name}`)
    } else {
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, next)
    }
  }
  const s = outputs['engine-analysis.json'].summary
  const i = outputs['identifier-inventory.json'].summary
  console.log(
    `engine: ${s.bindings} bindings, ${s.functionDeclarations} functions, ${s.overrides} overrides of ` +
      `${s.overriddenNames} names, ${s.effects} boot-time effects; inventory: ${i.cssClasses} CSS classes, ` +
      `${i.dataAttributes} data attributes, ${i.islandKindsRegistered} island kinds`,
  )
  if (stale.length) {
    console.error(`Engine map is out of date: ${stale.join(', ')}. Run \`npm run map:engine\` and commit the result.`)
    process.exit(1)
  }
}
