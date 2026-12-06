const assert = require('node:assert/strict')
const { test } = require('node:test')
const { registerCampaignBackup } = require('../desktop/campaign-backup.cjs')

function fixture({ cancel, fail } = {}) {
  const handlers = new Map()
  const sender = {}
  const events = []
  registerCampaignBackup({
    ipcMain: { handle: (channel, cb) => handlers.set(channel, cb) },
    authorizedWindow: event => event.sender === sender ? {} : null,
    dialog: { showSaveDialog: async () => ({ canceled: cancel, filePath: 'Campaign.arcana' }) },
    shell: { showItemInFolder: path => events.push(path) },
    saveFile: async (_path, contents) => {
      if (fail) throw new Error('Write failed')
      events.push(contents)
    },
  })
  return {
    events,
    export: (event = { sender }) => handlers.get('arcana:save-campaign-backup')(event, 'Campaign', '{"format":"ARCANA-DM"}'),
    reveal: (id, event = { sender }) => handlers.get('arcana:reveal-campaign-backup')(event, id),
  }
}

test('native backup success and location receipt require an authorized completed write', async () => {
  const backup = fixture()
  assert.equal((await backup.export({ sender: {} })).status, 'error')
  const result = await backup.export()
  assert.equal(result.status, 'saved')
  assert.equal(result.filename, 'Campaign.arcana')
  assert.ok(Number.isFinite(Date.parse(result.savedAt)))
  assert.equal(backup.reveal(result.id, { sender: {} }), false)
  assert.equal(backup.reveal(result.id), true)
  assert.deepEqual(backup.events, ['{"format":"ARCANA-DM"}', 'Campaign.arcana'])
})

test('native backup cancellation and write failure return no receipt', async () => {
  assert.deepEqual(await fixture({ cancel: true }).export(), { status: 'canceled' })
  assert.deepEqual(await fixture({ fail: true }).export(), { status: 'error' })
})

test('session continuity import validates legacy packages, rolls back failed writes and protects existing runs', async () => {
  const { readFileSync } = require('node:fs')
  const { runInNewContext } = require('node:vm')
  const engine = readFileSync(require.resolve('../src/legacy/arcana-engine.js'), 'utf8')
  // object9, id9 and safeTree9 moved out of the engine in step 3; the sandbox gets them under those names.
  const { movedEngineCode } = await import('./support/moved-engine-code.mjs')
  const { object9, id9, safeTree9 } = await movedEngineCode()
  const code = engine.split(/\r?\n/).filter(line => /^(?:async )?function (importReport18)\(/.test(line)).join('\n')
  const campaign = { id: 'campaign', sessions: [] }
  const controls = Object.fromEntries(['import18', 'importStatus18', 'importApply18'].map(id => [id, {}]))
  const modal = { open: false, showModal() { this.open = true }, close() { this.open = false } }
  let saved = false
  let exported
  const session = { number: 1, data: {} }
  let click
  const exportHandler = engine.split(/\r?\n/).find(line => line.includes("case 'reportExport':return downloadBlob"))
  const activate = runInNewContext(code + '\n' + exportHandler + '\nimportReport18', {
    object9, id9, safeTree9,
    document: { addEventListener: (_event, callback) => { click = callback } },
    session: () => session, Blob, downloadBlob: (blob, filename) => { exported = { blob, filename } },
    cp: () => campaign, modal, $: selector => controls[selector.slice(1)], storage: { available: true, conflict: false },
    all4: () => [{ id: 'resource' }], roster: () => [{ id: 'pc' }], save: async () => saved,
    clone: structuredClone, render() {}, toast() {},
  })
  const report = { format: 'ARCANA-SESSION', version: 1, campaignId: 'campaign', sessionId: 'session', number: 1,
    title: '\u03a9 Session', ended: '2026-11-29T12:00:00Z', events: [], attendance: [],
    time: { totalMs: 1, activeMs: 1, breakMs: 0, scenes: [], breaks: [] },
    actual: { recap: '\u03a9', resources: { resource: { status: 'Open' }, missing: { status: 'Open' } } },
  }
  session.data.report13 = report
  click({ target: { closest: () => ({ dataset: { l13: 'reportExport' } }) }, preventDefault() {}, stopImmediatePropagation() {} })
  assert.equal(exported.filename, 'Session_1.arcana-session')
  const exportedText = await exported.blob.text()
  activate()
  const load = async text => {
    controls.import18.files = [{ size: text.length, text: async () => text }]
    await controls.import18.onchange()
  }
  await load('{')
  assert.equal(controls.importApply18.disabled, true)
  await load(exportedText)
  assert.equal(controls.importApply18.disabled, false)
  await controls.importApply18.onclick()
  assert.equal(campaign.sessions.length, 0)
  assert.match(controls.importStatus18.textContent, /Save failed/)
  saved = true
  await controls.importApply18.onclick()
  const restored = campaign.sessions[0]
  assert.equal(restored.id, 'session')
  assert.equal(restored.data.recap, '\u03a9')
  assert.deepEqual(Object.keys(restored.data.actual5.resources), ['resource'])
  activate()
  await load(exportedText)
  assert.equal(controls.importApply18.disabled, true)
  assert.match(controls.importStatus18.textContent, /No changes made/)
  assert.equal(campaign.sessions[0], restored)
})
