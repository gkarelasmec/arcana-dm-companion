const assert = require('node:assert/strict')
const { test } = require('node:test')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')

function deferred() {
  let resolve, reject
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail })
  return { promise, resolve, reject }
}

test('rapid editing keeps one active write and one shared latest batch; overdue is never success or failure', async () => {
  const { createSaveQueue } = await import('../src/composables/saveQueue.js')
  const states = []
  const writes = []
  const started = deferred()
  const delayed = deferred()
  let text = 'first'
  let snapshots = 0
  const queue = createSaveQueue({
    overdueMs: 10, snapshot: () => { snapshots++; return text },
    write(raw, revision) {
      const result = deferred()
      writes.push({ raw, revision, result })
      if (writes.length === 2) started.resolve()
      return result.promise
    },
    onState(state) { states.push(state); if (state === 'delayed') delayed.resolve() },
  })
  const first = queue.request()
  await Promise.resolve()
  let latest
  for (let i = 0; i < 500; i++) {
    text = 'edit ' + i
    const previous = latest
    latest = queue.request()
    if (previous) assert.equal(latest, previous)
  }
  let acknowledged = false
  latest.then(() => { acknowledged = true })
  await delayed.promise
  assert.equal(acknowledged, false)
  assert.equal(queue.isDirty(), true)
  assert.equal(writes.length, 1)
  assert.equal(snapshots, 1)
  assert.equal(states.at(-1), 'delayed')
  writes[0].result.resolve()
  assert.equal(await first, true)
  await started.promise
  assert.equal(writes[1].raw, 'edit 499')
  assert.equal(writes[1].revision, 501)
  assert.equal(queue.isDirty(), true)
  writes[1].result.resolve()
  assert.equal(await latest, true)
  assert.equal(queue.isDirty(), false)
  assert.equal(snapshots, 2)
  assert.equal(states.at(-1), 'saved')
})

test('abort leaves the latest revision dirty and waits for rollback before taking a retry snapshot', async () => {
  const { createSaveQueue } = await import('../src/composables/saveQueue.js')
  const tx = deferred()
  const writes = []
  let text = 'unconfirmed'
  const queue = createSaveQueue({ snapshot: () => text, onState() {}, write(raw) {
    writes.push(raw)
    return writes.length === 1 ? tx.promise : Promise.resolve()
  } })
  const first = queue.request()
  await Promise.resolve()
  const closeSave = queue.request()
  tx.reject(Error('Aborted'))
  assert.equal(await first, false)
  assert.equal(queue.isDirty(), true)
  text = 'rolled back other changes; unsaved narrative retained'
  assert.equal(await closeSave, true)
  assert.deepEqual(writes, ['unconfirmed', text])
  assert.equal(queue.isDirty(), false)
})

test('actual IndexedDB write waits for terminal abort after an error and acknowledges only completion', async () => {
  let tx, request, deadline, abortRequests = 0
  const events = []
  // Since step 4, the engine's metaWrite13 is the campaign repository's save (src/services/campaignRepository.js). The
  // storage store passes it the same callbacks the engine's wrapper did; `scope` keeps the engine's names for the last
  // saved text and the conflict flag. The repository opens its connection first, with one read.
  const { createCampaignRepository } = await import('../src/services/campaignRepository.js')
  const scope = { savedRaw9: 'initial', conflict9: false }
  const connection = { transaction() {
    request = { result: scope.savedRaw9 }
    tx = { abort() { abortRequests++; throw Error('Transaction is committing') }, objectStore: () => ({ get: () => request, put() {} }) }
    return tx
  } }
  const repository = createCampaignRepository({ key: 'test', open: async () => connection,
    onEvent: name => events.push(name), schedule: callback => { deadline = callback }, cancel() {},
    now: () => performance.now() })
  const loading = repository.load()
  while (!tx) await Promise.resolve()
  tx.oncomplete()
  await loading
  const write = (raw, revision) => repository.save(raw, revision, {
    expected: () => scope.savedRaw9,
    onCommit: () => { scope.savedRaw9 = raw },
    onCollision: () => { scope.conflict9 = true },
  })
  let settled = false
  const failed = write('failed', 1)
  failed.catch(() => { settled = true })
  request.onsuccess()
  tx.onerror()
  await Promise.resolve()
  assert.equal(settled, false)
  assert.equal(scope.savedRaw9, 'initial')
  tx.onabort()
  await assert.rejects(failed, /aborted/)
  const success = write('confirmed', 2)
  request.onsuccess()
  deadline()
  assert.equal(abortRequests, 1)
  assert.equal(scope.savedRaw9, 'initial')
  tx.oncomplete()
  await success
  assert.equal(scope.savedRaw9, 'confirmed')
  assert.deepEqual(events, ['transaction-start', 'transaction-error', 'transaction-abort', 'transaction-start', 'transaction-abort-requested', 'transaction-complete'])
})

test('close handler refuses an acknowledgement while a newer revision remains unconfirmed', async () => {
  const source = readFileSync(require.resolve('../src/legacy/arcana-engine.js'), 'utf8')
  const line = source.split(/\r?\n/).find(line => line.startsWith('desktop.onPrepareClose('))
  // Desktop calls go through src/services/desktop.js since step 3; the sandbox gets it over a stand-in bridge.
  const { createDesktop } = await import('../src/services/desktop.js')
  let handler, dirty = true, closed = 0
  runInNewContext(line, {
    desktop: createDesktop(() => ({ onPrepareClose: value => { handler = value } })),
    launchBusy13: false, session: () => null, ui: { route: 'wizard' }, persistenceEvent() {},
    // The save queue is the storage store's since step 4; the engine asks it through storage.persistence.
    save: async () => true, storage: { persistence: { isDirty: () => dirty } },
    closePlayer13: () => { closed++ }, stopAll16() {},
  })
  assert.equal(await handler(), false)
  assert.equal(closed, 0)
  dirty = false
  assert.equal(await handler(), true)
  assert.equal(closed, 1)
})

test('bounded save batches preserve edits made across repeated synthetic navigation', async () => {
  const { createSaveQueue } = await import('../src/composables/saveQueue.js')
  const tx = deferred()
  const states = []
  const data = { campaigns: [{ sessions: [{ concept: '' }, { concept: '' }] }] }
  let active = 0
  const sessions = data.campaigns[0].sessions
  const queue = createSaveQueue({
    snapshot: () => JSON.stringify(data),
    write(raw) {
      states.push(JSON.parse(raw))
      return states.length === 1 ? tx.promise : Promise.resolve()
    },
    onState() {},
  })
  queue.request()
  await Promise.resolve()
  let latest
  for (let i = 0; i < 50; i++) {
    sessions[active].concept = 'Edit ' + i
    active = 1 - active
    latest = queue.request()
  }
  tx.resolve()
  assert.equal(await latest, true)
  assert.equal(states.length, 2)
  assert.deepEqual(states[1].campaigns[0].sessions, [{ concept: 'Edit 48' }, { concept: 'Edit 49' }])
})
