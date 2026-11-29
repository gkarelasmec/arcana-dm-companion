const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')
const vm = require('node:vm')

const source = fs.readFileSync(path.join(__dirname, '../src/legacy/arcana-engine.js'), 'utf8')
const handler = source.match(/updateCompletion: (async \(id, done\) => \{[\s\S]*?\n  \}),/)[1]

test('explicit completion uses stable section IDs and preserves visit and skip history', async () => {
  const s = { visited: [7], data: { skipped: [3] } }
  let current = s
  let accepted = true
  const update = vm.runInNewContext(handler, {
    s, completionRevision: { value: 0 }, fingerprint: id => 'digest-' + id, session: () => current, zeroStepIds: [0, 7, 3, 10],
    save: async () => accepted, toast: () => {},
  })

  assert.equal(await update(10, true), false)
  assert.equal(s.data.sectionCompletion, undefined)
  assert.equal(await update(3, true), true)
  assert.equal(s.data.sectionCompletion[3], 'digest-3')
  assert.equal(s.data.sectionCompletion[7], undefined)
  assert.deepEqual(s.visited, [7])
  assert.deepEqual(s.data.skipped, [3])

  accepted = false
  assert.equal(await update(3, false), false)
  assert.equal(s.data.sectionCompletion[3], 'digest-3')
  accepted = true
  assert.equal(await update(3, false), true)
  assert.equal(s.data.sectionCompletion[3], undefined)

  current = {}
  assert.equal(await update(7, true), false)
})

test('material edit detection ignores navigation and remapped blobs', async () => {
  const { completionFingerprint } = await import('../src/screens/sectionCompletion.js')
  const data = { worldNotes: 'A map', worldMapFiles: [{ id: 'old', name: 'map.png', size: 2 }] }
  const baseline = completionFingerprint(data, 0)
  data.skipped = [0]
  data.worldMapFiles[0].id = 'restored'
  data.progression = 'Milestone'
  assert.equal(completionFingerprint(data, 0), baseline)
  data.worldNotes = 'Updated world'
  assert.notEqual(completionFingerprint(data, 0), baseline)
})

test('attachment revisions detect same-name replacement while retaining backup compatibility', async () => {
  const { completionFingerprint } = await import('../src/screens/sectionCompletion.js')
  const original = { id: 'first', name: 'map.png', size: 4, revisionId: 'first' }
  const fingerprint = map => completionFingerprint({ worldMapFiles: [map] }, 0)
  assert.equal(fingerprint(original), fingerprint({ ...original, id: 'restored' }))
  assert.notEqual(fingerprint(original), fingerprint({ ...original, id: 'replacement', revisionId: 'replacement' }))
})
