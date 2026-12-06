// Attachment files in IndexedDB, moved from the legacy engine in step 3 (assetDB, openAssets, assetOp, and the batch
// write in importCampaign). Database `arcana.dm.assets.v002` and store `files` are unchanged: each file is stored as a
// Blob under its attachment ID, and Session Zero snapshots under `snapshot:<campaign ID>`.
// Campaign metadata only refers to these files by ID (see metadataRepository.js).

export const ATTACHMENT_DATABASE = 'arcana.dm.assets.v002'
export const ATTACHMENT_STORE = 'files'

/**
 * Returns a function that opens the attachment database once and reuses the connection. A failed open, or another
 * window upgrading the database, clears the cached connection so the next call opens it again.
 */
export function attachmentDatabaseOpener(factory) {
  let assetDB
  return function openAttachmentDatabase() {
    if (assetDB) return assetDB
    assetDB = new Promise((resolve, reject) => {
      // The global is named inside the promise, as before, so a missing IndexedDB rejects rather than throwing.
      const r = (factory ?? indexedDB).open(ATTACHMENT_DATABASE, 1)
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains(ATTACHMENT_STORE)) r.result.createObjectStore(ATTACHMENT_STORE)
      }
      r.onsuccess = () => {
        let a = r.result
        a.onversionchange = () => {
          a.close()
          assetDB = null
        }
        resolve(a)
      }
      r.onerror = () => reject(r.error || Error('Attachment store unavailable'))
      r.onblocked = () => reject(Error('Attachment store blocked by another window'))
    }).catch(e => {
      assetDB = null
      throw e
    })
    return assetDB
  }
}

/** The page's attachment database connection, opened on first use. */
export const openAttachmentDatabase = attachmentDatabaseOpener()

/**
 * Reads (`mode` 'readonly') or writes (any other mode) one file in its own transaction. Resolves when the transaction
 * completes: with the stored Blob, or undefined when there is none, for a read; with the ID for a write.
 */
export function attachmentOperation(connection, mode, id, blob) {
  return new Promise((resolve, reject) => {
    const tx = connection.transaction(ATTACHMENT_STORE, mode),
      s = tx.objectStore(ATTACHMENT_STORE)
    const q = mode === 'readonly' ? s.get(id) : s.put(blob, id)
    tx.oncomplete = () => resolve(q.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

/** Writes several files in one transaction, all or none. `entries` is a list of [ID, Blob] pairs. */
export function storeAttachments(connection, entries) {
  return new Promise((resolve, reject) => {
    let tx = connection.transaction(ATTACHMENT_STORE, 'readwrite')
    tx.oncomplete = resolve
    tx.onabort = tx.onerror = () => reject(tx.error || Error('Attachment transaction failed'))
    for (let [id, b] of entries) tx.objectStore(ATTACHMENT_STORE).put(b, id)
  })
}
