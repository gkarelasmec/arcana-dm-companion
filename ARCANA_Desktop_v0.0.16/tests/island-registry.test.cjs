// Every Vue island the engine emits must be registered in the island bridge, otherwise it silently
// renders as an empty element (this happened when two edits to the registry line were merged).
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')

const BS = String.fromCharCode(92)
const engine = fs.readFileSync('src/legacy/arcana-engine.js', 'utf8')
const bridge = fs.readFileSync('src/composables/uiBridge.js', 'utf8')

const emitted = new Set([
  ...[...engine.matchAll(new RegExp('island26' + BS + "('(" + BS + 'w+)' + "'", 'g'))].map(m => m[1]),
  ...[...engine.matchAll(new RegExp("vueIsland='(" + BS + 'w+)' + "'", 'g'))].map(m => m[1]),
])
const registryBody = bridge.match(new RegExp('const components=' + BS + '{([^}]*)' + BS + '}'))[1]
const registered = new Set(registryBody.split(',').map(entry => entry.split(':')[0].trim()).filter(Boolean))

test('the engine emits islands', () => {
  assert.ok(emitted.size >= 8, 'found only ' + [...emitted].join(', '))
})

test('every emitted island kind is registered in uiBridge', () => {
  const missing = [...emitted].filter(kind => !registered.has(kind))
  assert.deepEqual(missing, [], 'unregistered island kinds: ' + missing.join(', '))
})

test('every registered island is imported', () => {
  const imports = new Set([...bridge.matchAll(new RegExp('^import (' + BS + 'w+) from', 'gm'))].map(m => m[1]))
  const used = registryBody.split(',').map(entry => entry.split(':')[1]?.trim()).filter(Boolean)
  assert.deepEqual(used.filter(name => !imports.has(name)), [])
})
