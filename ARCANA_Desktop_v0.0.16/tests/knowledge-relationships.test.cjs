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

test('network entity focus can include second-degree edges without altering graph records', async () => {
  const { filterRelationshipGraph } = await import('../src/composables/relationshipFilters.js')
  const graph = {
    nodes: ['a', 'b', 'c', 'd'].map(id => ({ id, name: id, kind: 'NPC' })),
    edges: [{ a: 'a', b: 'b' }, { a: 'b', b: 'c' }, { a: 'c', b: 'd' }],
  }
  const normalize = value => value.toLowerCase()
  assert.deepEqual(filterRelationshipGraph(graph, { entity: 'a' }, [], normalize).nodes.map(n => n.id), ['a', 'b'])
  assert.deepEqual(filterRelationshipGraph(graph, { entity: 'a', secondDegree: true }, [], normalize).nodes.map(n => n.id), ['a', 'b', 'c'])
  assert.deepEqual(filterRelationshipGraph(graph, { location: 'inn' }, [{ resourceId: 'b' }], normalize).nodes.map(n => n.id), ['b'])
  assert.equal(graph.edges.length, 3)
})

test('advanced edge filters and layout preview leave saved positions and edges untouched', async () => {
  const { filterRelationshipGraph } = await import('../src/composables/relationshipFilters.js')
  const graph = {
    nodes: [{ id: 'a', xy: [1, 2] }, { id: 'b', xy: [3, 4] }, { id: 'c', xy: [5, 6] }],
    edges: [{ a: 'a', b: 'b', status: 'Active' }, { a: 'a', b: 'c', status: 'Former' }],
  }
  const view = filterRelationshipGraph(graph, { status: 'Active', autoLayout: true }, [], x => x)
  assert.deepEqual(view.nodes.map(n => n.id), ['a', 'b'])
  assert.notDeepEqual(view.nodes[0].xy, graph.nodes[0].xy)
  assert.deepEqual(graph.nodes[0].xy, [1, 2])
  assert.equal(graph.edges.length, 2)
})

test('Session 1 references approved briefings and authorized per-character knowledge without private fields', async () => {
  const { openingBriefings } = await import('../src/composables/knowledgeMatrix.js')
  const source = {
    briefings: { a: { approved: 'Yes', location: 'Inn', instructions: 'private-a' }, b: { location: 'unapproved-b' } },
    knowledge: [{ title: 'Clue', visibility: 'Individual', recipients: ['a'], truth: 'dm-truth',
      states: { a: { state: 'Known', version: 'clue-a' }, b: { state: 'Known', version: 'clue-b' } } }],
  }
  assert.deepEqual(openingBriefings(source, [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]), [
    { id: 'a', label: 'A', lines: [{ label: 'Location', text: 'Inn' }, { label: 'Clue', text: 'clue-a' }] },
  ])
  assert.equal(source.briefings.a.instructions, 'private-a')
})

test('story list edits isolate milestone and clue records from story status and siblings', async () => {
  const { readFileSync } = require('node:fs')
  const vm = require('node:vm')
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const fn = source.slice(source.indexOf('async function updateStoryRecord11'), source.indexOf('function privateStoryWriting11'))
  for (const [kind, field] of [['arcs', 'milestones'], ['secretEntries', 'clues']]) {
    const row = { id: 'story', status: 'Hidden', [field]: [{ id: 'a', title: 'Old', done: true }, { id: 'b', title: 'Sibling' }] }
    const target = { id: 'zero', number: 0, data: { [kind]: [row] } }
    let persist = false
    const edit = vm.runInNewContext(fn + '\nupdateStoryRecord11', {
      session: () => target, step: 7, privateStoryFields11: { [kind]: true }, storyListFields11: { [kind]: [field] },
      redraw() {}, save: async () => persist,
    })
    const update = (operation, value) => edit('zero', { kind, id: 'story', operation, value })
    assert.equal(await update('renameItem', { id: 'a', title: 'New' }), false)
    assert.equal(target.data[kind][0], row)
    persist = true
    assert.equal(await update('renameItem', { id: 'a', title: 'New' }), true)
    assert.equal(target.data[kind][0][field][0].title, 'New')
    assert.equal(target.data[kind][0][field][0].done, true)
    assert.equal(await update('deleteItem', { id: 'a' }), true)
    assert.equal(target.data[kind][0][field][0].id, 'b')
    assert.equal(target.data[kind][0].status, 'Hidden')
  }
})

test('secret links reuse a knowledge ID without inheriting any recipients or reveal state', async () => {
  const { linkSecretKnowledge } = await import('../src/composables/knowledgeMatrix.js')
  const secret = { id: 'secret', status: 'Draft', visibility: 'DM Only' }
  const entry = { id: 'entry', recipients: ['pc'], states: { pc: { state: 'Known' } } }
  assert.deepEqual(linkSecretKnowledge(secret, [entry], 'entry'), { ...secret, knowledgeId: 'entry' })
  assert.equal(linkSecretKnowledge(secret, [entry], 'missing'), null)
  assert.deepEqual(linkSecretKnowledge({ ...secret, knowledgeId: 'entry' }, [entry], null), secret)
  assert.deepEqual(entry.recipients, ['pc'])
})

test('linked revelations persist once against the knowledge ID and roll back independently of permissions', async () => {
  const { recordRevelation } = await import('../src/composables/knowledgeMatrix.js')
  const knowledge = [{ id: 'knowledge', recipients: ['pc-a'], visibility: 'Individual', states: { 'pc-a': { state: 'Unknown' } } }]
  const initial = structuredClone(knowledge)
  const secret = { id: 'secret', knowledgeId: 'knowledge', status: 'Draft' }
  const live = { tools18: { resources: { secret: { status: 'Unrevealed' } } }, events: [{ id: 'legacy', type: 'resource', ref: 'secret' }] }
  const before = structuredClone(live)
  const event = { id: 'new', at: '2026-11-29T12:00:00.000Z' }
  assert.equal(await recordRevelation(live, secret, knowledge, event, async () => false), false)
  assert.deepEqual(live, before)
  assert.equal(await recordRevelation(live, secret, knowledge, event, async () => true), true)
  const restored = JSON.parse(JSON.stringify(live))
  assert.equal(await recordRevelation(restored, secret, knowledge, { id: 'duplicate' }, async () => assert.fail()), true)
  assert.deepEqual(restored, live)
  assert.equal(live.events[1].ref, 'knowledge')
  assert.equal(live.events[1].secretId, 'secret')
  assert.deepEqual(knowledge, initial)
  assert.equal(secret.status, 'Draft')
})

test('relationship portraits reuse existing artwork or token IDs and survive asset remapping', async () => {
  const { relationshipPortraitId } = await import('../src/composables/relationshipHistory.js')
  const node = {
    id: 'pc',
    portrait: [{ id: 'unsupported', type: 'application/pdf' }],
    artwork: [{ id: 'art', type: 'image/webp' }],
    token: [{ id: 'art', type: 'image/webp' }],
  }
  const original = structuredClone(node)
  assert.equal(relationshipPortraitId(node), 'art')
  assert.equal(relationshipPortraitId({ token: [{ id: 'legacy', name: 'Token.png' }] }), 'legacy')
  assert.equal(relationshipPortraitId({}, null), null)
  assert.deepEqual(node, original)
  const restored = JSON.parse(JSON.stringify(node))
  restored.artwork[0].id = restored.token[0].id = 'restored-art'
  assert.equal(relationshipPortraitId(restored), 'restored-art')
})

test('location role and arc filters combine with subtree, Unicode search and second-degree focus', async () => {
  const { filterRelationshipGraph } = await import('../src/composables/relationshipFilters.js')
  const { locationConnectionRows } = await import('../src/composables/campaignLocations.js')
  const locations = [
    { id: 'realm', resourceIds: ['legacy'] },
    { id: 'city', parentLocationId: 'realm', resourceIds: ['a', 'b', 'c'], resourceRoles: { a: 'Origin', b: 'Origin', c: 'Residence' } },
  ]
  const graph = {
    nodes: ['a', 'b', 'c', 'legacy'].map(id => ({ id, name: 'Athena', kind: 'NPC', xy: [1, 2] })),
    edges: [{ a: 'a', b: 'c', visibility: 'DM Only' }, { a: 'c', b: 'b' }, { a: 'a', b: 'b' }],
  }
  const original = structuredClone({ graph, locations })
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const scope = locationConnectionRows(locations, [], 'realm', true)
  const filters = { location: 'realm', locationRole: 'Origin', arc: 'arc', query: 'athena', entityType: 'NPC', entity: 'c', secondDegree: true }
  const result = filterRelationshipGraph(graph, filters, scope, normalize, ['a', 'b', 'legacy'])
  assert.deepEqual(result.nodes.map(row => row.id), ['a', 'b'])
  assert.deepEqual(result.edges, [graph.edges[2]])
  const root = locationConnectionRows(locations, [], 'realm', false)
  assert.deepEqual(filterRelationshipGraph(graph, filters, root, normalize, ['a', 'b']).nodes, [])
  assert.deepEqual(filterRelationshipGraph(graph, { location: 'realm' }, root, normalize).nodes.map(row => row.id), ['legacy'])
  assert.deepEqual(filterRelationshipGraph(graph, {}, [], normalize), graph)
  assert.deepEqual({ graph, locations }, original)
})

test('briefing publication is explicit and preserves rich content and private character isolation', async () => {
  const { briefingKnowledge, openingBriefings, saveBriefingPublication } = await import('../src/composables/knowledgeMatrix.js')
  const roster = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]
  const foundation = { briefings: { a: {
    situation: '**Legacy**', instructions: 'DM SECRET',
    writingDocuments: { situation: { version: 1, doc: { type: 'doc' } } },
  } }, knowledge: [{ id: 'topic', title: 'Rumor', states: { a: { state: 'Known', version: 'A ONLY' } } }] }
  const original = structuredClone(foundation)
  assert.deepEqual(briefingKnowledge(foundation, 'b'), [])
  assert.equal(briefingKnowledge(foundation, 'a')[0].version, 'A ONLY')
  assert.deepEqual(openingBriefings(foundation, roster), [])
  assert.equal(await saveBriefingPublication(foundation, 'a', true, async () => false), false)
  assert.deepEqual(foundation, original)
  assert.equal(await saveBriefingPublication(foundation, 'a', true, async () => true), true)
  assert.deepEqual(foundation.briefings.a, { ...original.briefings.a, approved: 'Yes' })
  assert.deepEqual(openingBriefings(foundation, roster), [{ id: 'a', label: 'A', lines: [{ label: 'Situation', text: '**Legacy**' }] }])
  const empty = {}
  assert.equal(await saveBriefingPublication(empty, 'b', true, async () => false), false)
  assert.deepEqual(empty, {})
  assert.equal(await saveBriefingPublication(foundation, 'a', false, async () => true), true)
  assert.deepEqual(openingBriefings(foundation, roster), [])
})
