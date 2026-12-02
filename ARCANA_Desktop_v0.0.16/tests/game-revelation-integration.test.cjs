const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')
const { webcrypto } = require('node:crypto')
const { test } = require('node:test')

test('Game Mode dispatch preserves linked revelation and character state through campaign export and restore', async () => {
  const engine = readFileSync(require.resolve('../src/legacy/arcana-engine.js'), 'utf8')
  const { editKnowledgeState, recordRevelation } = await import('../src/composables/knowledgeMatrix.js')
  const { preserveMapKeys } = await import('../src/composables/worldMaps.js')
  const secret = { id: 'secret', title: 'Hidden gate', kind4: 'secret', knowledgeId: 'knowledge', status: 'Planned', clues: [{ id: 'clue', done: false }] }
  const knowledge = { id: 'knowledge', recipients: ['pc-a'], visibility: 'Individual', states: {
    'pc-a': { state: 'Unknown', version: 'Authorized version' },
    'pc-b': { state: 'Suspected', version: 'Private version' },
  } }
  const live = { tools18: { resources: {}, knowledge: {}, playerKnowledge: {} }, events: [] }
  const zero = { id: 'zero', number: 0, status: 'Completed', data: { secretEntries: [secret], knowledge: [knowledge] } }
  const session = { id: 'one', number: 1, status: 'In Progress', data: { openingSourceId: 'zero', live13: live } }
  const campaign = { id: 'campaign', name: 'Gate', sessions: [zero, session] }
  const db = { campaigns: [campaign] }
  const snapshot = { resources: [structuredClone(secret)], party: [{ id: 'pc-a', name: 'A' }, { id: 'pc-b', name: 'B' }] }
  let activeLive = live
  let foundation = zero.data
  const listeners = new Map()
  // Desktop calls go through src/services/desktop.js since step 3; the sandbox gets it over a stand-in bridge.
  const { createDesktop } = await import('../src/services/desktop.js')
  let nextId = 0
  let persists = false
  let contents
  const scope = {
    db, ui: { route: 'live13' }, storage: { available: true, conflict: false }, launchBusy13: false,
    state18: () => activeLive, snap18: () => snapshot, kind4: row => row.kind4, label4: row => row.title,
    zdata: () => foundation, knowledge18: ['Unknown', 'Known'], statuses18: { secret: ['Discovered', 'Revealed'] },
    recordRevelation, editKnowledgeState, liveSave13: async () => persists, liveScreen13() {},
    uid: () => 'new-' + ++nextId, toast() {}, go() {}, save: async () => persists,
    campaign: () => campaign, clone: structuredClone, preserveMapKeys, Blob, crypto: webcrypto, TextEncoder,
    desktop: createDesktop(() => ({ async saveCampaignBackup(_name, value) { contents = value; return { status: 'saved' } } })),
    document: { addEventListener: (type, handler) => listeners.set(type, handler) },
  }
  // The backup validators moved out of the engine in step 3; the sandbox gets them under their engine names.
  const { movedEngineCode } = await import('./support/moved-engine-code.mjs')
  Object.assign(scope, await movedEngineCode())
  const slice = (start, end) => engine.slice(engine.indexOf(start), engine.indexOf(end, engine.indexOf(start)))
  const helpers = engine.split(/\r?\n/).filter(line =>
    /^(?:async )?function (tools18|log13)\(/.test(line))
  const api = runInNewContext([
    ...helpers,
    slice('async function pack(c)', '\n'),
    slice('async function exportCampaign()', 'let importing8='),
    'let importing8=false;',
    engine.split(/\r?\n/).find(line => line.startsWith('async function importCampaign(')),
    slice('const pendingRevelations18', "document.addEventListener('input',e=>{if(ui.route!=='live13')"),
    '({ action18, exportCampaign, importCampaign })',
  ].join('\n'), scope)
  const reveal = () => api.action18({ tool18: 'resource', ref18: 'secret', value18: 'Revealed' })
  await reveal()
  assert.equal(live.events.length, 0)
  assert.equal(live.tools18.resources.secret, undefined)
  persists = true
  await reveal()
  await reveal()
  assert.equal(live.events.length, 1)
  assert.equal(live.events[0].ref, 'knowledge')
  assert.equal(live.events[0].secretId, 'secret')
  const learn = () => listeners.get('change')({ target: { dataset: { know18: 'secret', pc18: 'pc-a' }, value: 'Known' } })
  persists = false
  await learn()
  assert.equal(zero.data.knowledge[0].states['pc-a'].state, 'Unknown')
  assert.equal(live.events.length, 1)
  persists = true
  await learn()
  assert.equal(zero.data.knowledge[0].states['pc-a'].state, 'Known')
  assert.equal((await api.exportCampaign()).status, 'saved')
  await api.importCampaign({ text: async () => contents })
  assert.equal(db.campaigns.length, 2)
  const restored = db.campaigns[1]
  assert.notEqual(restored.id, campaign.id)
  assert.notEqual(restored.sessions[0].id, zero.id)
  assert.equal(restored.sessions[1].data.openingSourceId, restored.sessions[0].id)
  assert.deepEqual(structuredClone(restored.sessions[0].data.secretEntries), zero.data.secretEntries)
  assert.deepEqual(structuredClone(restored.sessions[0].data.knowledge[0]), {
    ...knowledge, states: { ...knowledge.states, 'pc-a': { ...knowledge.states['pc-a'], state: 'Known' } },
  })
  assert.deepEqual(structuredClone(restored.sessions[1].data.live13), JSON.parse(JSON.stringify(live)))
  activeLive = restored.sessions[1].data.live13
  foundation = restored.sessions[0].data
  await reveal()
  await learn()
  assert.equal(activeLive.events.length, 2)
  assert.equal(db.campaigns[0], campaign)
})

test('five-node graph and dossier share private edge edits through campaign recovery', async () => {
  const engine = readFileSync(require.resolve('../src/legacy/arcana-engine.js'), 'utf8')
  const { relationshipHistory, relationshipPortraitId } = await import('../src/composables/relationshipHistory.js')
  const { preserveMapKeys } = await import('../src/composables/worldMaps.js')
  const lines = engine.split(/\r?\n/)
  const slice = (start, end) => engine.slice(engine.indexOf(start), engine.indexOf(end, engine.indexOf(start)))
  const members = ['pc-a', 'pc-b', 'pc-c'].map(id => ({ id, name: id }))
  const asset = { id: 'art', name: 'Art.png', type: 'image/png', size: 3 }
  members[0].artwork = [{ ...asset }]
  members[0].token = [{ ...asset }]
  const oldEvent = { at: '2024-01-01T00:00:00.000Z', action: 'created', changes: {} }
  const owner = { id: 'npc-a', name: 'Guide', history: 'Old dossier', timeline: [
    { id: 'old', title: 'First meeting', description: 'Private notes', at: oldEvent.at },
  ], links: { 'pc-a': { type: 'Contact', visibility: 'DM Only', notes: 'Private', recipients: ['pc-a'], history: [oldEvent] } } }
  const foundation = { id: 'zero', number: 0, status: 'Completed', data: {
    members, relationships: [owner, { id: 'npc-b', name: 'Watcher' }], graphPositions: { 'npc-a': [40, 80] },
  } }
  let current = foundation
  const campaign = { id: 'original', name: 'Network', sessions: [foundation] }
  const db = { campaigns: [campaign] }
  let nextId = 0, contents, model, persists = true, metadataWrites = 0
  const files = new Map([['art', new Blob(['png'], { type: 'image/png' })]])
  const listeners = new Map()
  // Desktop calls go through src/services/desktop.js since step 3; the sandbox gets it over a stand-in bridge.
  const { createDesktop } = await import('../src/services/desktop.js')
  const modal = { open: false, showModal() { this.open = true }, close() { this.open = false } }
  const scope = {
    db, modal, ui: { route: 'wizard' }, step: 8, vueUI: { flush() {} }, relTypes: [],
    session: () => current, members: () => current.data.members, data: () => current.data,
    array: key => current.data[key] || [], lib4: () => [], cname: row => row.name, nxEntityKind: () => 'NPC',
    relationshipHistory, relationshipPortraitId, networkFilters11: new WeakMap(), viewMode: 'Campaign View',
    nxSelected: '', uid: () => 'fixture-' + ++nextId, island26(_name, value) { model = value; return '' },
    save: async () => { metadataWrites++; return persists }, redraw() {}, toast() {}, go() {}, campaign: () => campaign,
    preserveMapKeys, clone: structuredClone, TextEncoder, crypto: webcrypto, fetch,
    assetOp: (_mode, id) => files.get(id),
    FileReader: class { async readAsDataURL(blob) {
      this.result = 'data:' + blob.type + ';base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64')
      this.onload()
    } },
    openAssets: async () => ({ transaction() {
      const tx = { objectStore: () => ({ put(blob, id) { files.set(id, blob) } }) }
      queueMicrotask(() => tx.oncomplete())
      return tx
    } }),
    desktop: createDesktop(() => ({ async saveCampaignBackup(_name, value) { contents = value; return { status: 'saved' } } })),
    document: { addEventListener: (type, listener) => listeners.set(type, listener) },
  }
  // The backup validators moved out of the engine in step 3; the sandbox gets them under their engine names.
  const { movedEngineCode } = await import('./support/moved-engine-code.mjs')
  Object.assign(scope, await movedEngineCode())
  const helpers = lines.filter(line =>
    /^(?:async )?function (pack|importCampaign)\(/.test(line))
  const dossier = lines.find(line => line.includes("relationshipDossiers: step === 8")).trim()
  const api = runInNewContext([
    ...helpers, 'let importing8=false;',
    slice('async function exportCampaign()', 'let importing8='),
    slice('function relationshipDossiers11(', 'function relationshipFilterModel11('),
    slice('function nxBuild(', 'function nxPortraitId('),
    slice('function nxPortraitId(', 'function nxPortraitMarkup('),
    slice('let pendingRelationship11', 'const nxOriginalWizard'),
    'let nxModel; const graph = () => nxModel = nxBuild();',
    'const dossiers = () => ({' + dossier + '}).relationshipDossiers;',
    lines.find(line => line.startsWith("document.addEventListener('pointerdown',e=>{let svg=e.target.closest('#nxsvg')")),
    '({ graph, dossiers, editRelationship11, exportCampaign, importCampaign, loadRelationshipPortrait11 })',
  ].join('\n'), scope)
  const graph = api.graph()
  assert.equal(graph.nodes.length, 5)
  const edgeId = graph.edges[0].id
  const clickEdge = () => listeners.get('pointerdown')({ button: 0, target: {
    closest: selector => ({ '#nxsvg': {}, '[data-nxedge]': { dataset: { nxedge: edgeId } } })[selector],
  } })
  clickEdge()
  assert.equal(model.legacyHistory.notes, owner.history)
  assert.equal(model.history[0].at, oldEvent.at)
  persists = false
  assert.equal(await api.editRelationship11(model.token, { ...model.values, type: 'Failed' }), false)
  assert.equal(api.dossiers()[0].type, 'Contact')
  persists = true
  assert.equal(await api.editRelationship11(model.token, { ...model.values, type: 'Ally' }), true)
  assert.equal(api.dossiers()[0].type, 'Ally')
  api.dossiers()[0].edit()
  await api.editRelationship11(model.token, { ...model.values, type: 'Trusted Ally' })
  assert.equal(api.graph().edges[0].type, 'Trusted Ally')
  api.dossiers()[0].edit()
  await api.editRelationship11(model.token, { ...model.values })
  assert.equal(api.graph().edges[0].history.length, 3)
  assert.equal((await api.loadRelationshipPortrait11('zero', { nodeId: 'pc-a', id: 'art' })).size, 3)
  await api.exportCampaign()
  const tampered = JSON.parse(contents)
  tampered.integrity9.art = '0'.repeat(64)
  const writesBefore = metadataWrites
  await api.importCampaign({ text: async () => JSON.stringify(tampered) })
  assert.equal(metadataWrites, writesBefore)
  assert.equal(files.size, 1)
  assert.equal(db.campaigns.length, 1)
  await api.importCampaign({ text: async () => contents })
  assert.equal(db.campaigns.length, 2)
  current = db.campaigns[1].sessions[0]
  assert.notEqual(current.id, foundation.id)
  const restored = api.graph()
  assert.equal(restored.edges[0].id, edgeId)
  assert.equal(restored.edges[0].visibility, 'DM Only')
  assert.equal(restored.edges[0].notes, 'Private')
  assert.deepEqual(structuredClone(restored.nodes.find(node => node.id === 'npc-a').xy), [40, 80])
  assert.deepEqual(structuredClone(current.data.relationships[0].timeline), owner.timeline)
  assert.deepEqual(structuredClone(current.data.relationships[0].links['pc-a'].recipients), ['pc-a'])
  const pc = current.data.members[0]
  assert.notEqual(pc.artwork[0].id, 'art')
  assert.equal(pc.artwork[0].id, pc.token[0].id)
  assert.equal(files.size, 2)
  assert.equal((await api.loadRelationshipPortrait11(current.id, { nodeId: pc.id, id: pc.token[0].id })).size, 3)
  api.dossiers()[0].edit()
  assert.equal(await api.editRelationship11(model.token, { ...model.values, remove: true }), true)
  assert.equal(api.graph().edges.length, 0)
  assert.equal(api.dossiers().length, 0)
  assert.equal(current.data.relationships[0].history, owner.history)
  assert.equal(foundation.data.relationships[0].links['pc-a'].type, 'Trusted Ally')
})
