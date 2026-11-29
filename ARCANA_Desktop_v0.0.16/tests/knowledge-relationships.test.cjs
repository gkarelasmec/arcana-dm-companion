const assert = require('node:assert/strict')
const { test } = require('node:test')

test('knowledge edits preserve publication fields and other character versions', async () => {
  const { editKnowledgeState } = await import('../src/composables/knowledgeMatrix.js')
  const original = { id: 'topic', visibility: 'DM Only', recipients: [], states: {
    a: { state: 'Unknown', version: 'Private text' }, b: { state: 'Partial' },
  } }
  const updated = editKnowledgeState(original, 'a', 'Known', ['Unknown', 'Known'])
  assert.equal(updated.visibility, 'DM Only')
  assert.deepEqual(updated.recipients, [])
  assert.equal(updated.states.a.version, 'Private text')
  assert.equal(updated.states.b.state, 'Partial')
  assert.equal(original.states.a.state, 'Unknown')
})

test('relationship timeline records semantic changes and keeps older events', async () => {
  const { relationshipHistory } = await import('../src/composables/relationshipHistory.js')
  const original = { type: 'Mentor', visibility: 'DM Only', notes: '', history: [{ action: 'created' }] }
  assert.equal(relationshipHistory(original, { ...original, notes: 'Changed' }, 'today'), original.history)
  const result = relationshipHistory(original, { ...original, type: 'Ally' }, 'today')
  assert.deepEqual(result.at(-1).changes, { type: { from: 'Mentor', to: 'Ally' } })
  assert.equal(original.history.length, 1)
})
