const assert = require('node:assert/strict')
const { test } = require('node:test')

test('opening handoff projects a live private reference with rich marks and local image IDs', async () => {
  const { openingImageIsReferenced, sessionOpeningReference } = await import('../src/composables/sessionOpening.js')
  const image = { id: 'image', type: 'image/webp' }
  const source = { id: 'zero', number: 0, data: {
    openingNarration: '**Opening**',
    writingDocuments: { openingNarration: { doc: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Opening', marks: [{ type: 'bold' }] }] },
      { type: 'localImage', attrs: { asset: image } },
    ] } } },
    formation: [{ title: 'Docks', recipients: ['private-pc'] }, { location: 'Inn', description: 'Start separately' }],
    publicSummary: 'Permission sentinel',
  } }
  const session = { number: 1, data: { openingSourceId: 'zero', storyNotes: 'Independent notes' } }
  const original = structuredClone({ session, source })
  const projection = sessionOpeningReference(session, source)
  assert.equal(projection.record, source.data.writingDocuments.openingNarration)
  assert.equal(openingImageIsReferenced(projection.record.doc, image), true)
  assert.equal(openingImageIsReferenced(projection.record.doc, { ...image, id: 'unrelated' }), false)
  assert.equal(projection.formations.length, 2)
  assert.equal(projection.formations[1].location, 'Inn')
  assert.doesNotMatch(JSON.stringify(projection), /private-pc|Permission sentinel/)
  assert.deepEqual(sessionOpeningReference(session, source), projection)
  assert.deepEqual({ session, source }, original)
  assert.equal(sessionOpeningReference({ number: 1, data: {} }, source), null)
  assert.equal(sessionOpeningReference({ ...session, number: 2 }, source), null)
  const restored = structuredClone({ session, source })
  restored.session.data.openingSourceId = restored.source.id = 'restored-zero'
  assert.deepEqual(sessionOpeningReference(restored.session, restored.source), projection)
  assert.deepEqual(sessionOpeningReference(session, { ...source, data: {} }), {
    text: '', record: null, details: [], formations: [],
  })
})

test('filtered report sections number structural groups in visible order without touching narrative headings', async () => {
  const { numberReportSection } = await import('../src/composables/reportPreferences.js')
  const title = { textContent: 'Campaign' }
  const first = { textContent: '' }
  const second = { textContent: 'Optional Group' }
  const narrative = { textContent: 'A handwritten heading' }
  const section = {
    querySelector: () => title,
    querySelectorAll: selector => selector === '[data-report-group]' ? [second, first] : [narrative],
  }
  numberReportSection(section, 2)
  assert.deepEqual([title, second, first, narrative].map(node => node.textContent), [
    '2. Campaign', '2.1 Optional Group', '2.2', 'A handwritten heading',
  ])
})
