// @vitest-environment node
// The storage store (src/stores/storage.js) and the campaign repository (src/services/campaignRepository.js), which
// took over the engine's storage state, boot loading and save queue in step 4. A small in-memory IndexedDB stand-in
// completes transactions on the next task unless a test scripts another outcome. The real database is covered by the
// browser tests (tests/e2e/storage-protection.spec.js: second window, recovery mode, old localStorage data).
// Made-up data only.
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { isReactive, toRaw } from 'vue'
import { CAMPAIGN_METADATA_KEY, createCampaignRepository } from '../../src/services/campaignRepository.js'
import { useStorageStore } from '../../src/stores/storage.js'

const later = () => new Promise(resolve => setTimeout(resolve, 0))
async function settle() {
  for (let i = 0; i < 10; i++) await later()
}

function memoryDatabase({ stored = null, readFails = false } = {}) {
  const db = { stored, outcomes: [], keys: [], closed: 0 }
  db.connection = {
    close: () => db.closed++,
    transaction(_store, mode) {
      const outcome = mode === 'readonly' ? (readFails ? 'error' : 'complete') : (db.outcomes.shift() ?? 'complete')
      const tx = { abort: () => (tx.aborted = true) }
      tx.objectStore = () => ({
        get(key) {
          db.keys.push(key)
          const request = {}
          setTimeout(() => {
            if (outcome === 'conflict') db.stored = 'changed by another window'
            request.result = db.stored
            request.onsuccess?.()
            setTimeout(() => {
              if (tx.aborted) return tx.onabort()
              if (outcome === 'error') {
                tx.error = Error('Read failed')
                return tx.onerror()
              }
              if (outcome === 'abort') {
                tx.error = Error('Aborted by the browser')
                return tx.onabort()
              }
              if ('value' in tx) db.stored = tx.value
              tx.oncomplete()
            })
          })
          return request
        },
        put: value => (tx.value = value),
      })
      return tx
    },
  }
  return db
}

const quiet = { onEvent() {}, schedule: () => null, cancel() {}, now: () => 0 }
const legacyStore = (value, reads = []) => ({
  getItem: key => {
    reads.push(key)
    if (value instanceof Error) throw value
    return value
  },
})
const failing = (name, message) => Object.assign(Error(message), { name })
const sample = JSON.stringify({
  campaigns: [{ id: 'c1', name: 'Φάρος · 灯台', sessions: [{ id: 's0', number: 0, status: 'Completed', data: {} }] }],
})

describe('campaign repository', () => {
  it('reads the unchanged key, and reads older localStorage data on each call', async () => {
    const db = memoryDatabase({ stored: 'stored text' })
    const reads = []
    let lookups = 0
    const repository = createCampaignRepository({
      ...quiet,
      open: async () => db.connection,
      legacyStorage: () => (lookups++, legacyStore('older text', reads)),
    })
    expect(repository.connected).toBe(false)
    await expect(repository.load()).resolves.toBe('stored text')
    expect(repository.connected).toBe(true)
    expect(db.keys).toEqual([CAMPAIGN_METADATA_KEY])
    expect(CAMPAIGN_METADATA_KEY).toBe('arcana.dm.prototype.v002')
    expect(repository.loadLegacy()).toBe('older text')
    expect(repository.loadLegacy()).toBe('older text')
    expect([lookups, reads]).toEqual([2, [CAMPAIGN_METADATA_KEY, CAMPAIGN_METADATA_KEY]])
  })

  it('passes on the original error and drops the connection when opening or reading fails', async () => {
    const error = failing('UnknownError', 'Open failed')
    const closed = createCampaignRepository({ ...quiet, open: async () => Promise.reject(error) })
    await expect(closed.load()).rejects.toBe(error)
    expect(closed.connected).toBe(false)

    const unreadable = createCampaignRepository({
      ...quiet,
      open: async () => memoryDatabase({ readFails: true }).connection,
    })
    await expect(unreadable.load()).rejects.toThrow('Read failed')
    expect(unreadable.connected).toBe(false)
  })

  it('closes the connection and tells subscribers when another window upgrades the database', async () => {
    const db = memoryDatabase()
    const repository = createCampaignRepository({ ...quiet, open: async () => db.connection })
    const heard = []
    const stop = repository.subscribe(() => heard.push('first'))
    repository.subscribe(() => heard.push('second'))
    await repository.load()
    stop()
    db.connection.onversionchange()
    expect([repository.connected, db.closed, heard]).toEqual([false, 1, ['second']])
  })

  it('saves only over the text the caller last saved, and reports a conflict', async () => {
    const db = memoryDatabase({ stored: 'mine' })
    const repository = createCampaignRepository({ ...quiet, open: async () => db.connection })
    await repository.load()
    let saved = 'mine'
    let conflict = false
    const save = text =>
      repository.save(text, 1, {
        expected: () => saved,
        onCommit: () => (saved = text),
        onCollision: () => (conflict = true),
      })
    await save('next')
    expect([db.stored, saved]).toEqual(['next', 'next'])
    db.outcomes.push('conflict')
    await expect(save('lost')).rejects.toThrow('Another editing window changed the metadata')
    expect([db.stored, saved, conflict]).toEqual(['changed by another window', 'next', true])
  })
})

describe('storage store', () => {
  let store
  beforeEach(() => {
    setActivePinia(createPinia())
    store = useStorageStore()
  })

  async function load(db, { legacy = null, legacyReads, states = [], closed = [] } = {}) {
    let id = 0
    const repository = createCampaignRepository({
      ...quiet,
      open: async () => (db instanceof Error ? Promise.reject(db) : db.connection),
      legacyStorage: () => legacyStore(legacy, legacyReads),
    })
    await store.persistence.load({
      repository,
      newId: () => 'id-' + ++id,
      onEvent() {},
      onState: state => states.push(state),
      onClosed: message => closed.push(message),
    })
    return repository
  }

  it('loads the stored database as the one raw object, not a reactive copy', async () => {
    await load(memoryDatabase({ stored: sample }))
    expect(store.database.campaigns[0].name).toBe('Φάρος · 灯台')
    expect(isReactive(store.database)).toBe(false)
    expect(toRaw(store.database)).toBe(store.database)
    expect(store.database).toBe(store.database)
    expect([store.available, store.conflict, store.recoveryText, store.savedText, store.errorMessage]).toEqual([
      true,
      false,
      null,
      sample,
      '',
    ])
  })

  it('starts an empty database with the example campaign and saves nothing until asked', async () => {
    const db = memoryDatabase()
    await load(db)
    const [example] = store.database.campaigns
    expect([example.id, example.name, example.demo]).toEqual(['id-1', 'Crimson House', true])
    expect(example.sessions.map(session => [session.id, session.number, session.status])).toEqual([
      ['id-2', 0, 'Completed'],
      ['id-3', 1, 'Completed'],
      ['id-4', 2, 'Planned'],
    ])
    expect(db.stored).toBe(null)
    expect(store.persistence.hasUnsavedChanges()).toBe(true)
  })

  it('loads data an older version left in localStorage and saves it to IndexedDB only', async () => {
    const db = memoryDatabase()
    const reads = []
    await load(db, { legacy: sample, legacyReads: reads })
    expect(store.database.campaigns[0].id).toBe('c1')
    expect(reads).toEqual([CAMPAIGN_METADATA_KEY])
    await expect(store.persistence.save()).resolves.toBe(true)
    expect(db.stored).toBe(sample)
  })

  it('opens recovery mode for unreadable data, keeps it untouched, and replaces it only when asked', async () => {
    const db = memoryDatabase({ stored: '{"campaigns":' })
    const states = []
    await load(db, { states })
    expect([store.recoveryText, store.available]).toEqual(['{"campaigns":', false])
    expect(store.database.campaigns[0].name).toBe('Crimson House')
    await expect(store.persistence.save()).resolves.toBe(false)
    expect([db.stored, store.errorMessage, states.at(-1)]).toEqual([
      '{"campaigns":',
      'Error: Storage unavailable or conflict',
      'failed',
    ])

    const kept = store.leaveRecovery()
    db.outcomes.push('abort')
    await expect(store.persistence.save()).resolves.toBe(false)
    store.restoreRecovery(kept)
    expect([store.recoveryText, db.stored]).toEqual(['{"campaigns":', '{"campaigns":'])

    store.leaveRecovery()
    await expect(store.persistence.save()).resolves.toBe(true)
    expect([store.recoveryText, store.available, JSON.parse(db.stored).campaigns[0].name]).toEqual([
      null,
      true,
      'Crimson House',
    ])
  })

  it('opens recovery mode for data that parses but is not a valid database, and keeps it untouched', async () => {
    // A campaigns array whose entries fail validation (an unsafe ID): only the validity check catches this.
    const invalid = '{"campaigns":[{"id":"bad id!"}]}'
    const db = memoryDatabase({ stored: invalid })
    await load(db)
    expect([store.recoveryText, store.available, store.database.campaigns[0].name]).toEqual([
      invalid,
      false,
      'Crimson House',
    ])
    await expect(store.persistence.save()).resolves.toBe(false)
    expect(db.stored).toBe(invalid)
  })

  it('reports why storage is unavailable, including a blocked localStorage', async () => {
    await load(failing('UnknownError', 'Open failed'), { legacy: failing('SecurityError', 'Access denied') })
    expect([store.available, store.errorMessage]).toEqual([false, 'UnknownError: Open failed; Access denied'])
    await expect(store.persistence.save()).resolves.toBe(false)
  })

  it('refuses every later save once another window changed the stored data', async () => {
    const db = memoryDatabase({ stored: sample })
    await load(db)
    db.outcomes.push('conflict')
    await expect(store.persistence.save()).resolves.toBe(false)
    expect([store.conflict, store.available]).toEqual([true, false])
    await expect(store.persistence.save()).resolves.toBe(false)
    expect(db.stored).toBe('changed by another window')

    // Even if the other window puts back the text this window last saved, saving stays refused.
    db.stored = store.savedText
    store.database.campaigns[0].name = 'Changed after the conflict'
    await expect(store.persistence.save()).resolves.toBe(false)
    expect([db.stored, store.errorMessage]).toEqual([sample, 'Error: Storage unavailable or conflict'])
  })

  it('stops saving when another window closes the database', async () => {
    const db = memoryDatabase({ stored: sample })
    const closed = []
    await load(db, { closed })
    db.connection.onversionchange()
    expect([store.available, store.errorMessage, closed]).toEqual([
      false,
      'Metadata database closed by version change',
      ['Metadata database closed by version change'],
    ])
    store.database.campaigns[0].name = 'Changed after closing'
    await expect(store.persistence.save()).resolves.toBe(false)
    expect([db.stored, store.errorMessage]).toEqual([sample, 'Error: Storage unavailable or conflict'])
  })

  it('tracks unsaved changes made in place, and counts save requests', async () => {
    await load(memoryDatabase({ stored: sample }))
    expect(store.persistence.hasUnsavedChanges()).toBe(false)
    store.database.campaigns[0].name = 'Renamed'
    expect(store.persistence.hasUnsavedChanges()).toBe(true)
    const first = store.persistence.save()
    expect([store.revision, store.persistence.isDirty()]).toEqual([1, true])
    await first
    expect([store.persistence.isDirty(), store.persistence.hasUnsavedChanges()]).toEqual([false, false])
  })

  it("returns the save queue's own promise, so callers resume exactly as before", async () => {
    await load(memoryDatabase({ stored: sample }))
    // Requests in one turn share the queue's batch promise. A Pinia action would hand out a new promise each time.
    const first = store.persistence.save()
    expect(store.persistence.save()).toBe(first)
    await expect(first).resolves.toBe(true)
    await settle()
  })

  it('refuses to save before the database is loaded', () => {
    expect(() => store.persistence.save()).toThrow('Load the campaign database before saving.')
  })
})
