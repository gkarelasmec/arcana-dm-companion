// Campaign metadata in IndexedDB, moved from the legacy engine in step 3 (metaOpen13, metaRead13, metaWrite13).
// The database, store and key are unchanged: database `arcana.dm.metadata.v001`, store `metadata`, key
// `arcana.dm.prototype.v002`, holding all campaign metadata as one JSON string.
// This module holds no state. The caller owns the connection, the last saved text and the conflict flag (the engine
// until a store takes them over) and passes them in.

export const METADATA_DATABASE = 'arcana.dm.metadata.v001'
export const METADATA_STORE = 'metadata'

/** Opens the metadata database, creating its store on first use. */
export function openMetadataDatabase(factory) {
  return new Promise((resolve, reject) => {
    // The global is named inside the promise, as before, so a missing IndexedDB rejects with
    // "indexedDB is not defined" rather than throwing.
    let r = (factory ?? indexedDB).open(METADATA_DATABASE, 1)
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(METADATA_STORE)) r.result.createObjectStore(METADATA_STORE)
    }
    r.onerror = () => reject(r.error)
    r.onblocked = () => reject(Error('Metadata database blocked by another window'))
    r.onsuccess = () => resolve(r.result)
  })
}

/** Reads the stored metadata text, or null when there is none. */
export function readMetadata(connection, key) {
  return new Promise((resolve, reject) => {
    let t = connection.transaction(METADATA_STORE, 'readonly'),
      q = t.objectStore(METADATA_STORE).get(key)
    t.oncomplete = () => resolve(q.result ?? null)
    t.onabort = t.onerror = () => reject(t.error || Error('Metadata read failed'))
  })
}

/**
 * Writes `raw` in one transaction, but only if the stored text is still `expected()`; otherwise another window
 * changed it, and the transaction is aborted as a conflict. Resolves only when the transaction completes.
 * A transaction that hasn't finished after 12 seconds is asked to abort; only its final event decides the result.
 * @param {object} options
 * @param {() => string|null} options.expected the text the caller last saved, read when the stored value arrives
 * @param {() => void} [options.onCommit] runs when the transaction completes, before the promise resolves
 * @param {() => void} [options.onCollision] runs on a conflict, before the promise rejects
 * @param {(name: string, ms: number, revision: number) => void} [options.onEvent] diagnostics
 */
export function writeMetadata(
  connection,
  key,
  raw,
  revision,
  {
    expected,
    onCommit = () => {},
    onCollision = () => {},
    onEvent = () => {},
    schedule = setTimeout,
    cancel = clearTimeout,
    now = () => performance.now(),
    timeoutMs = 12000,
  },
) {
  return new Promise((resolve, reject) => {
    const started = now()
    const tx = connection.transaction(METADATA_STORE, 'readwrite')
    onEvent('transaction-start', 0, revision)
    const store = tx.objectStore(METADATA_STORE)
    const request = store.get(key)
    let collision = false
    const abortTimer = schedule(() => {
      onEvent('transaction-abort-requested', now() - started, revision)
      try {
        tx.abort()
      } catch {
        // A committing transaction may reject abort. Only its terminal event confirms the result.
      }
    }, timeoutMs)
    request.onsuccess = () => {
      const saved = expected()
      if ((request.result ?? null) !== saved) {
        collision = true
        tx.abort()
      } else if (raw !== saved) store.put(raw, key)
    }
    tx.oncomplete = () => {
      cancel(abortTimer)
      onCommit()
      onEvent('transaction-complete', now() - started, revision)
      resolve()
    }
    tx.onerror = () => onEvent('transaction-error', now() - started, revision)
    tx.onabort = () => {
      cancel(abortTimer)
      onEvent('transaction-abort', now() - started, revision)
      if (collision) onCollision()
      reject(
        collision ? Error('Another editing window changed the metadata') : tx.error || Error('Metadata write aborted'),
      )
    }
  })
}
