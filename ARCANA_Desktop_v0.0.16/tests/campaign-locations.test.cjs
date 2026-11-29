const assert = require('node:assert/strict')
const { test } = require('node:test')

test('location hierarchy rejects missing parents and direct or indirect cycles', async () => {
  const { validLocationParent } = await import('../src/composables/campaignLocations.js')
  const rows = [{ id: 'inn', parentLocationId: 'city' }, { id: 'city', parentLocationId: 'realm' }, { id: 'realm' }]
  assert.equal(validLocationParent(rows, 'realm', 'inn'), false)
  assert.equal(validLocationParent(rows, 'city', 'city'), false)
  assert.equal(validLocationParent(rows, 'inn', 'missing'), false)
  assert.equal(validLocationParent(rows, 'inn', 'realm'), true)
  assert.equal(validLocationParent(rows, 'realm', null), true)
})

test('opening location handoff adds a stable ID once while keeping existing selections and text', async () => {
  const { applyLocationHandoff } = await import('../src/composables/campaignLocations.js')
  const locations = [{ id: 'inn' }]
  const foundation = { openingLocationId: 'inn', openingLocation: 'Old district' }
  const data = { selected4: ['scene'], storyNotes: 'Unicode \u0391' }
  applyLocationHandoff(data, foundation, locations)
  applyLocationHandoff(data, foundation, locations)
  assert.deepEqual(data, { selected4: ['scene', 'inn'], storyNotes: 'Unicode \u0391' })
  assert.equal(foundation.openingLocation, 'Old district')
})

test('safe deletion sees hierarchy, session and keyed references without counting the record itself', async () => {
  const { hasIncomingReference } = await import('../src/composables/campaignLocations.js')
  const location = { id: 'castle', name: 'Castle' }
  const root = { library4: [location], sessions: [] }
  assert.equal(hasIncomingReference(root, location), false)
  root.library4.push({ id: 'inn', parentLocationId: 'castle' })
  assert.equal(hasIncomingReference(root, location), true)
  root.library4.pop()
  root.sessions.push({ data: { graph: { castle: { x: 5 } } } })
  assert.equal(hasIncomingReference(root, location), true)
})

test('legacy migration adds IDs once without modifying narrative or permissions', async () => {
  const { assignMissingStoryIds } = await import('../src/composables/campaignLocations.js')
  const data = { antagonists: [{ id: 'known' }], secretEntries: [{ description: 'private', visibility: 'DM Only' }] }
  assert.equal(assignMissingStoryIds(data, () => 'new'), true)
  assert.deepEqual(data.secretEntries[0], { description: 'private', visibility: 'DM Only', id: 'new' })
  assert.equal(assignMissingStoryIds(data, () => 'other'), false)
  assert.equal(data.antagonists[0].id, 'known')
})

test('reciprocal connections derive labels and sublocations without duplicate or permission changes', async () => {
  const { locationConnectionRows } = await import('../src/composables/campaignLocations.js')
  const locations = [
    { id: 'city', label: 'City' },
    { id: 'inn', label: 'Inn', parentLocationId: 'city', resourceIds: ['npc', 'npc'] },
  ]
  const resources = [{ id: 'npc', label: 'Keeper', type: 'NPC', visibility: 'DM Only' }]
  assert.deepEqual(locationConnectionRows(locations, resources, 'city', false), [])
  assert.deepEqual(locationConnectionRows(locations, resources, 'city', true), [
    { locationId: 'inn', location: 'Inn', resourceId: 'npc', resource: 'Keeper', type: 'NPC' },
  ])
  assert.deepEqual(locations[1].resourceIds, ['npc', 'npc'])
  assert.equal(resources[0].visibility, 'DM Only')
})

test('Session Zero attendance handoff requires confirmation and only suggests current roster IDs', async () => {
  const { attendanceSuggestion } = await import('../src/composables/campaignLocations.js')
  const roster = [{ id: 'current' }, { id: 'new' }]
  const foundation = { attendance: ['former', 'current'] }
  assert.equal(attendanceSuggestion(foundation, roster), null)
  assert.deepEqual(attendanceSuggestion({ ...foundation, attendanceConfirmed: true }, roster), ['current'])
  assert.deepEqual(foundation, { attendance: ['former', 'current'] })
})

test('reverse map editing reuses canonical links, preserves other references and rolls back', async () => {
  const { saveMapLocations } = await import('../src/composables/campaignLocations.js')
  const rows = [
    { id: 'inn', parentLocationId: 'city', mapIds: ['map', 'other'], files: [{ id: 'blob' }] },
    { id: 'city', mapIds: ['other'] },
    { id: 'archived', archived: true, mapIds: ['map'] },
  ]
  const original = rows[0].mapIds
  assert.equal(await saveMapLocations(rows, 'map', ['missing'], () => assert.fail('Invalid selection must not save')), false)
  assert.equal(await saveMapLocations(rows, 'map', ['city', 'archived'], async () => false), false)
  assert.equal(rows[0].mapIds, original)
  assert.deepEqual(rows[1].mapIds, ['other'])
  assert.equal(await saveMapLocations(rows, 'map', ['city', 'city', 'archived'], async () => true), true)
  assert.deepEqual(rows.map(row => row.mapIds), [['other'], ['other', 'map'], ['map']])
  assert.equal(rows[0].files[0].id, 'blob')
  assert.equal(rows[0].parentLocationId, 'city')
  assert.equal(await saveMapLocations(rows, 'map', ['city', 'archived'], () => assert.fail('No redundant write')), true)
  assert.equal(await saveMapLocations(rows, 'other', ['archived'], () => assert.fail('Cannot add to archived location')), false)
})

test('actual logistics are applied explicitly to blanks and survive backup without confirming attendance', async () => {
  const { applyActualLogistics, attendanceSuggestion, suggestedActualLogistics } = await import('../src/composables/campaignLocations.js')
  const data = { startTime: '19:30', duration: '3 hours', location: 'Athens', actualDuration: '2 hours', actualLocation: '',
    attendance: ['former-pc', 'present-pc'], attendanceConfirmed: false }
  const original = structuredClone(data)
  assert.deepEqual(suggestedActualLogistics(data), { actualStartTime: '19:30', actualLocation: 'Athens' })
  assert.equal(await applyActualLogistics(data, async () => false), false)
  assert.deepEqual(data, original)
  let serialized
  assert.equal(await applyActualLogistics(data, async () => {
    serialized = JSON.stringify({ format: 'ARCANA-DM', version: 2, campaign: { sessions: [{ number: 0, data }] } })
    return true
  }), true)
  const restored = JSON.parse(serialized).campaign.sessions[0].data
  assert.deepEqual(restored, { ...original, actualStartTime: '19:30', actualLocation: 'Athens' })
  assert.equal(attendanceSuggestion(restored, [{ id: 'present-pc' }, { id: 'new-pc' }]), null)
  assert.equal(await applyActualLogistics(restored, async () => assert.fail('No write expected')), true)
})
