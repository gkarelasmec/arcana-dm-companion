const assert = require('node:assert/strict')
const { test } = require('node:test')
const { registerIndividualReportExport } = require('../desktop/individual-reports.cjs')

test('bulk save authorizes renderer, handles cancel and only confirms after write', async () => {
  let handle, mode = 'cancel', written = 0
  registerIndividualReportExport({
    ipcMain: { handle: (_channel, handler) => { handle = handler } },
    authorizedWindow: event => event.authorized,
    dialog: { showSaveDialog: async () => ({ canceled: mode === 'cancel', filePath: 'Reports.zip' }) },
    saveFile: async () => { if (mode === 'fail') throw Error('Disk error'); written++ },
  })
  const bytes = Uint8Array.from([80, 75, 3, 4, ...new Array(20).fill(0)])
  assert.deepEqual(await handle({}, bytes), { status: 'error' })
  assert.deepEqual(await handle({ authorized: true }, bytes), { status: 'canceled' })
  mode = 'fail'
  assert.deepEqual(await handle({ authorized: true }, bytes), { status: 'error' })
  mode = 'save'
  assert.deepEqual(await handle({ authorized: true }, bytes), { status: 'saved', filename: 'Reports.zip' })
  assert.equal(written, 1)
})
