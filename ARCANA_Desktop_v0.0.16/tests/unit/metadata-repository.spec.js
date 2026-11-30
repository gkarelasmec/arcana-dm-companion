// @vitest-environment node
// The campaign metadata repository (src/services/metadataRepository.js), moved out of the legacy engine in step 3.
// A small scripted IndexedDB stand-in lets each test fire the transaction events it needs. The real database is
// covered by the browser tests (reload, backups) and the desktop tests (save before close).
import { describe, expect, it } from 'vitest'
import {
  METADATA_DATABASE,
  METADATA_STORE,
  openMetadataDatabase,
  readMetadata,
  writeMetadata,
} from '../../src/services/metadataRepository.js'

function fakeConnection(stored, { abortThrows = false } = {}) {
  const calls = []
  let tx, request
  const connection = {
    transaction(store, mode) {
      calls.push(`transaction ${store} ${mode}`)
      request = { result: stored }
      tx = {
        abort() {
          calls.push('abort')
          if (abortThrows) throw Error('Transaction is committing')
        },
        objectStore: () => ({ get: () => request, put: (value, key) => calls.push(`put ${key}=${value}`) }),
      }
      return tx
    },
  }
  return { connection, calls, tx: () => tx, request: () => request }
}

function writeWith(world, raw, saved) {
  const state = { saved, conflict: false, events: [], timer: null, delay: null }
  const promise = writeMetadata(world.connection, 'made-up-key', raw, 3, {
    expected: () => state.saved,
    onCommit: () => (state.saved = raw),
    onCollision: () => (state.conflict = true),
    onEvent: name => state.events.push(name),
    schedule: (fn, ms) => ((state.timer = fn), (state.delay = ms), 'timer'),
    cancel: () => state.events.push('timer-cleared'),
    now: () => 0,
  })
  return { state, promise }
}

describe('openMetadataDatabase', () => {
  const opener = ({ hasStore }) => {
    const created = []
    const request = {}
    const factory = { open: (name, version) => ((request.opened = `${name} v${version}`), request) }
    const promise = openMetadataDatabase(factory)
    request.result = { objectStoreNames: { contains: () => hasStore }, createObjectStore: n => created.push(n) }
    return { request, promise, created }
  }

  it('opens the unchanged database and creates its store only when missing', async () => {
    const first = opener({ hasStore: false })
    first.request.onupgradeneeded()
    first.request.onsuccess()
    await expect(first.promise).resolves.toBe(first.request.result)
    expect(first.request.opened).toBe('arcana.dm.metadata.v001 v1')
    expect(first.created).toEqual(['metadata'])
    expect([METADATA_DATABASE, METADATA_STORE]).toEqual(['arcana.dm.metadata.v001', 'metadata'])

    const again = opener({ hasStore: true })
    again.request.onupgradeneeded()
    again.request.onsuccess()
    await again.promise
    expect(again.created).toEqual([])
  })

  it('reports another window blocking the database, and open errors', async () => {
    const blocked = opener({ hasStore: true })
    blocked.request.onblocked()
    await expect(blocked.promise).rejects.toThrow('Metadata database blocked by another window')
    const failed = opener({ hasStore: true })
    failed.request.error = Error('quota exceeded')
    failed.request.onerror()
    await expect(failed.promise).rejects.toThrow('quota exceeded')
  })
})

describe('readMetadata', () => {
  const reader = result => {
    const t = { objectStore: () => ({ get: () => q }) }
    const q = { result }
    return { t, promise: readMetadata({ transaction: () => t }, 'made-up-key') }
  }

  it('resolves the stored text, or null when nothing is stored', async () => {
    const stored = reader('{"campaigns":[]}')
    stored.t.oncomplete()
    await expect(stored.promise).resolves.toBe('{"campaigns":[]}')
    const empty = reader(undefined)
    empty.t.oncomplete()
    await expect(empty.promise).resolves.toBeNull()
  })

  it('rejects with the transaction error, or a fallback message', async () => {
    const failed = reader('x')
    failed.t.error = Error('disk error')
    failed.t.onerror()
    await expect(failed.promise).rejects.toThrow('disk error')
    const aborted = reader('x')
    aborted.t.onabort()
    await expect(aborted.promise).rejects.toThrow('Metadata read failed')
  })
})

describe('writeMetadata', () => {
  it('writes changed text and confirms only on completion', async () => {
    const world = fakeConnection('old')
    const { state, promise } = writeWith(world, 'new', 'old')
    world.request().onsuccess()
    expect(world.calls).toContain('put made-up-key=new')
    expect(state.saved).toBe('old')
    world.tx().oncomplete()
    await promise
    expect(state.saved).toBe('new')
    expect(state.events).toEqual(['transaction-start', 'timer-cleared', 'transaction-complete'])
  })

  it('skips the write when the text is unchanged', async () => {
    const world = fakeConnection('same')
    const { promise } = writeWith(world, 'same', 'same')
    world.request().onsuccess()
    world.tx().oncomplete()
    await promise
    expect(world.calls.filter(c => c.startsWith('put'))).toEqual([])
  })

  it('treats a stored value changed by another window as a conflict', async () => {
    const world = fakeConnection('changed elsewhere')
    const { state, promise } = writeWith(world, 'new', 'old')
    world.request().onsuccess()
    expect(world.calls).toContain('abort')
    expect(world.calls.filter(c => c.startsWith('put'))).toEqual([])
    world.tx().onabort()
    await expect(promise).rejects.toThrow('Another editing window changed the metadata')
    expect(state).toMatchObject({ conflict: true, saved: 'old' })
  })

  it('waits for the final abort after an error, and reports it', async () => {
    const world = fakeConnection('old')
    const { state, promise } = writeWith(world, 'new', 'old')
    let settled = false
    promise.catch(() => (settled = true))
    world.request().onsuccess()
    world.tx().onerror()
    await Promise.resolve()
    expect(settled).toBe(false)
    world.tx().onabort()
    await expect(promise).rejects.toThrow('Metadata write aborted')
    expect(state.conflict).toBe(false)
    expect(state.events).toEqual(['transaction-start', 'transaction-error', 'timer-cleared', 'transaction-abort'])
  })

  it('asks a slow transaction to abort, tolerating a refusal, and still accepts its completion', async () => {
    const world = fakeConnection('old', { abortThrows: true })
    const { state, promise } = writeWith(world, 'new', 'old')
    world.request().onsuccess()
    expect(state.delay).toBe(12000)
    expect(() => state.timer()).not.toThrow()
    expect(world.calls).toContain('abort')
    world.tx().oncomplete()
    await promise
    expect(state.saved).toBe('new')
    expect(state.events).toEqual([
      'transaction-start',
      'transaction-abort-requested',
      'timer-cleared',
      'transaction-complete',
    ])
  })

  // The save status shows this error: "Local save failed — QuotaExceededError: …".
  it("keeps the database's own error when a write is aborted", async () => {
    const world = fakeConnection('old')
    const { state, promise } = writeWith(world, 'new', 'old')
    world.request().onsuccess()
    const quota = Object.assign(Error('The quota has been exceeded.'), { name: 'QuotaExceededError' })
    world.tx().error = quota
    world.tx().onerror()
    world.tx().onabort()
    await expect(promise).rejects.toBe(quota)
    expect(state.conflict).toBe(false)
  })
})
