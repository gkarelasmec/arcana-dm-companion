const assert = require('node:assert/strict')
const { test } = require('node:test')

test('manuscript planning context reads legacy text and current options without altering narrative or permissions', async () => {
  const { campaignNarrativeContext } = await import('../src/composables/campaignNarrative.js')
  const foundation = {
    premise: '**Legacy premise**\nSecond line',
    conflict: ['Custom conflict', ''],
    structure: 'Parallel Storylines',
    structureNotes: 'Narrative architecture',
    concept: 'Manuscript',
    writingDocuments: { concept: { doc: { type: 'doc' } } },
    visibility: 'DM Only',
    published: false,
  }
  const original = structuredClone(foundation)
  const first = campaignNarrativeContext(foundation)
  assert.deepEqual(first.map(row => row.key), ['premise', 'conflict', 'structure', 'structureNotes'])
  assert.deepEqual(first[0].entries, [foundation.premise])
  assert.deepEqual(first[1].entries, ['Custom conflict'])
  assert.deepEqual(campaignNarrativeContext(foundation), first)
  assert.deepEqual(foundation, original)
  foundation.conflict = ['Updated in framework']
  assert.deepEqual(campaignNarrativeContext(foundation)[1].entries, foundation.conflict)
  assert.deepEqual(campaignNarrativeContext({}), [])
})
