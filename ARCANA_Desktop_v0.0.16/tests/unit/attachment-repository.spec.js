// @vitest-environment node
// Attachment storage (src/services/attachmentRepository.js), moved out of the legacy engine in step 3. A small
// scripted IndexedDB stand-in lets each test fire the events it needs. The real database is covered by the browser
// tests (attachments, backups) and the desktop tests.
import { describe, expect, it } from 'vitest'
import {
  ATTACHMENT_DATABASE,
  ATTACHMENT_STORE,
  attachmentDatabaseOpener,
  attachmentOperation,
  storeAttachments,
} from '../../src/services/attachmentRepository.js'

function fakeFactory({ hasStore = true } = {}) {
  const requests = []
  const created = []
  const factory = {
    open(name, version) {
      const request = { opened: `${name} v${version}` }
      request.result = {
        objectStoreNames: { contains: () => hasStore },
        createObjectStore: n => created.push(n),
        closed: false,
        close() {
          this.closed = true
        },
      }
      requests.push(request)
      return request
    },
  }
  return { factory, requests, created }
}

describe('attachmentDatabaseOpener', () => {
  it('opens the unchanged database once, creating its store only when missing', async () => {
    const world = fakeFactory({ hasStore: false })
    const open = attachmentDatabaseOpener(world.factory)
    const first = open()
    expect(open()).toBe(first)
    world.requests[0].onupgradeneeded()
    world.requests[0].onsuccess()
    await expect(first).resolves.toBe(world.requests[0].result)
    expect(world.requests).toHaveLength(1)
    expect(world.requests[0].opened).toBe('arcana.dm.assets.v002 v1')
    expect(world.created).toEqual(['files'])
    expect([ATTACHMENT_DATABASE, ATTACHMENT_STORE]).toEqual(['arcana.dm.assets.v002', 'files'])
  })

  it('opens again after another window upgrades the database', async () => {
    const world = fakeFactory()
    const open = attachmentDatabaseOpener(world.factory)
    const first = open()
    world.requests[0].onsuccess()
    const connection = await first
    connection.onversionchange()
    expect(connection.closed).toBe(true)
    const second = open()
    expect(second).not.toBe(first)
    expect(world.requests).toHaveLength(2)
  })

  it('reports failures and tries again on the next call', async () => {
    const world = fakeFactory()
    const open = attachmentDatabaseOpener(world.factory)
    const blocked = open()
    world.requests[0].onblocked()
    await expect(blocked).rejects.toThrow('Attachment store blocked by another window')
    const failed = open()
    world.requests[1].onerror()
    await expect(failed).rejects.toThrow('Attachment store unavailable')
    const quota = open()
    world.requests[2].error = Error('quota exceeded')
    world.requests[2].onerror()
    await expect(quota).rejects.toThrow('quota exceeded')
    open()
    expect(world.requests).toHaveLength(4)
  })
})

function fakeConnection(stored) {
  const calls = []
  let tx
  const connection = {
    transaction(store, mode) {
      calls.push(`transaction ${store} ${mode}`)
      tx = {
        objectStore: () => ({
          get: id => (calls.push(`get ${id}`), { result: stored }),
          put: (blob, id) => (calls.push(`put ${id}=${blob}`), { result: id }),
        }),
      }
      return tx
    },
  }
  return { connection, calls, tx: () => tx }
}

describe('attachmentOperation', () => {
  it('reads a file once its transaction completes', async () => {
    const world = fakeConnection('made-up bytes')
    const read = attachmentOperation(world.connection, 'readonly', 'file-1')
    world.tx().oncomplete()
    await expect(read).resolves.toBe('made-up bytes')
    expect(world.calls).toEqual(['transaction files readonly', 'get file-1'])
  })

  it('writes a file, and rejects with the database error when the write fails', async () => {
    const world = fakeConnection()
    const write = attachmentOperation(world.connection, 'readwrite', 'snapshot:c1', 'json')
    world.tx().oncomplete()
    await expect(write).resolves.toBe('snapshot:c1')
    expect(world.calls).toEqual(['transaction files readwrite', 'put snapshot:c1=json'])

    const failing = attachmentOperation(world.connection, 'readwrite', 'file-2', 'bytes')
    world.tx().error = Object.assign(Error('The quota has been exceeded.'), { name: 'QuotaExceededError' })
    world.tx().onabort()
    await expect(failing).rejects.toThrow('The quota has been exceeded.')
  })
})

describe('storeAttachments', () => {
  it('writes every file in one transaction', async () => {
    const world = fakeConnection()
    const done = storeAttachments(world.connection, [
      ['a', 'one'],
      ['b', 'two'],
    ])
    world.tx().oncomplete()
    await done
    expect(world.calls).toEqual(['transaction files readwrite', 'put a=one', 'put b=two'])
  })

  it('rejects when the transaction fails, with a fallback message', async () => {
    const world = fakeConnection()
    const failed = storeAttachments(world.connection, [['a', 'one']])
    world.tx().onabort()
    await expect(failed).rejects.toThrow('Attachment transaction failed')
  })

  it('rejects with the database error when the transaction has one', async () => {
    const world = fakeConnection()
    const failed = storeAttachments(world.connection, [['a', 'one']])
    const quota = Object.assign(Error('The quota has been exceeded.'), { name: 'QuotaExceededError' })
    world.tx().error = quota
    world.tx().onerror()
    await expect(failed).rejects.toBe(quota)
  })
})
