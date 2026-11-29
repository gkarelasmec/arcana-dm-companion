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
  assert.equal(backup.reveal(result.id, { sender: {} }), false)
  assert.equal(backup.reveal(result.id), true)
  assert.deepEqual(backup.events, ['{"format":"ARCANA-DM"}', 'Campaign.arcana'])
})

test('native backup cancellation and write failure return no receipt', async () => {
  assert.deepEqual(await fixture({ cancel: true }).export(), { status: 'canceled' })
  assert.deepEqual(await fixture({ fail: true }).export(), { status: 'error' })
})
