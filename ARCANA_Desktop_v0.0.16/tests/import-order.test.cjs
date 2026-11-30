// The data-safety rule of a backup import: the attachments are stored before the campaign is added and saved, so a
// failed attachment write never leaves a saved campaign that points to missing files. Runs the engine's
// importCampaign line in a sandbox with the moved step-3 code and a scripted attachment transaction. Made-up data only.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const vm = require('node:vm')

const madeUpPackage = () =>
  JSON.stringify({
    format: 'ARCANA-DM',
    version: 2,
    campaign: {
      id: 'old-campaign',
      name: 'Made-up Ember Vale',
      sessions: [
        {
          id: 'old-session',
          number: 0,
          status: 'Completed',
          data: { worldMapFiles: [{ id: 'old-file', name: 'Vale.png', size: 5, type: 'image/png' }] },
        },
      ],
    },
    assets: { 'old-file': 'data:image/png;base64,AAAAAAA=' },
  })

async function importer(outcome) {
  const { movedEngineCode } = await import('./support/moved-engine-code.mjs')
  const engine = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const implementation = engine.split('\n').find(line => line.startsWith('async function importCampaign'))
  const existing = { id: 'existing', name: 'Made-up Existing', sessions: [] }
  const events = [],
    toasts = []
  const quota = Object.assign(Error('The quota has been exceeded.'), { name: 'QuotaExceededError' })
  const context = {
    ...(await movedEngineCode()),
    importing8: false,
    db: { campaigns: [existing] },
    uid: (() => {
      let n = 0
      return () => 'new-' + ++n
    })(),
    storageOK: true,
    fetch,
    save: async () => (events.push('save'), true),
    go: route => events.push('go ' + route),
    toast: message => toasts.push(message),
    openAssets: async () => ({
      transaction: () => {
        const transaction = {
          objectStore: () => ({
            put: (blob, key) => {
              events.push('put ' + key)
              queueMicrotask(() => {
                if (outcome === 'complete') return transaction.oncomplete()
                transaction.error = quota
                transaction['on' + outcome]()
              })
            },
          }),
        }
        return transaction
      },
    }),
  }
  const importCampaign = vm.runInNewContext(implementation + '\nimportCampaign', context)
  return { context, existing, events, toasts, run: () => importCampaign({ text: async () => madeUpPackage() }) }
}

for (const outcome of ['abort', 'error']) {
  test(`a failed attachment write (${outcome}) stops the import before the campaign is added or saved`, async () => {
    const { context, existing, events, toasts, run } = await importer(outcome)
    const campaigns = context.db.campaigns
    await run()
    assert.deepEqual(events, ['put new-3'])
    assert.equal(context.db.campaigns, campaigns)
    assert.deepEqual(context.db.campaigns, [existing])
    assert.equal(toasts.length, 1)
    assert.match(toasts[0], /^Import failed:/)
    assert.equal(toasts[0], 'Import failed: The quota has been exceeded.')
    assert.equal(context.importing8, false)
  })
}

test('a successful import stores the attachments before it saves the campaign', async () => {
  const { context, events, toasts, run } = await importer('complete')
  await run()
  assert.deepEqual(events, ['put new-3', 'save', 'go campaigns'])
  assert.equal(context.db.campaigns.length, 2)
  assert.equal(context.db.campaigns[1].sessions[0].data.worldMapFiles[0].id, 'new-3')
  assert.match(toasts[0], /^Imported Made-up Ember Vale/)
  assert.equal(context.importing8, false)
})
