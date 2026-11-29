const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const { runInNewContext } = require('node:vm')

test('antagonist lifecycle reuses NPC and attachment IDs and preserves private content', async () => {
  const engine = readFileSync(require.resolve('../src/legacy/arcana-engine.js'), 'utf8')
  const start = engine.indexOf('async function updateStoryRecord11(')
  const end = engine.indexOf('function privateStoryWriting11(', start)
  const original = { id: 'story', name: 'Rival', notes: 'Private Ω', visibility: 'dm', attachmentId: 'asset' }
  const target = { id: 'zero', number: 0, data: { antagonists: [original] } }
  let persists = true
  let referenced = true
  const update = runInNewContext(engine.slice(start, end) + '\nupdateStoryRecord11', {
    session: () => target, step: 7, privateStoryFields11: { antagonists: [] }, storyListFields11: {},
    antagonistNpcChoices11: () => [{ id: 'npc' }], clone: structuredClone, uid: () => 'copy',
    save: async () => persists, hasIncomingReference: () => referenced, campaign: () => ({}), redraw() {},
  })
  const edit = (operation, value, id = 'story') => update('zero', { operation, value, id, kind: 'antagonists' })
  assert.equal(await edit('linkNpc', 'unknown'), false)
  persists = false
  assert.equal(await edit('linkNpc', 'npc'), false)
  assert.equal(target.data.antagonists[0], original)
  persists = true
  assert.equal(await edit('linkNpc', 'npc'), true)
  assert.equal(await edit('duplicate'), true)
  const [linked, copy] = target.data.antagonists
  assert.equal(linked.npcId, 'npc')
  assert.equal(copy.npcId, undefined)
  assert.equal(copy.id, 'copy')
  assert.equal(copy.notes, original.notes)
  assert.equal(copy.visibility, original.visibility)
  assert.equal(copy.attachmentId, original.attachmentId)
  assert.equal(await edit('delete'), false)
  assert.equal(await edit('archive'), true)
  assert.equal(await edit('delete'), false)
  referenced = false
  assert.equal(await edit('delete'), true)
  assert.equal(target.data.antagonists[0], copy)
})
