// The repository for campaign metadata: the one way the storage store reaches stored campaign data (step 4). It wraps
// the step 3 services and keeps the IndexedDB connection, which used to be the engine's `metaDB13`. Everything it reads
// and writes is unchanged: database `arcana.dm.metadata.v001`, store `metadata`, key `arcana.dm.prototype.v002`, all
// campaign metadata as one JSON string, and the same key in `localStorage` for data saved by older versions, which is
// only read.
// It holds no campaign data or storage state; the storage store (src/stores/storage.js) owns those. A server
// implementation could later offer the same methods (see "Long-term target" in VUE_MIGRATION_PLAN.md).

import { openMetadataDatabase, readMetadata, writeMetadata } from './metadataRepository.js'
import { persistenceEvent } from '../composables/persistenceDiagnostics.js'

export const CAMPAIGN_METADATA_KEY = 'arcana.dm.prototype.v002'

/**
 * @param {object} [options] stand-ins for tests; the defaults are what the app uses
 * @param {() => Promise<IDBDatabase>} [options.open] opens the metadata database
 * @param {() => Storage} [options.legacyStorage] the `localStorage` older versions saved to, looked up on each read
 * @param {(name: string, ms: number, revision: number) => void} [options.onEvent] diagnostics
 */
export function createCampaignRepository({
  key = CAMPAIGN_METADATA_KEY,
  open = openMetadataDatabase,
  legacyStorage = () => localStorage,
  onEvent = persistenceEvent,
  schedule = setTimeout,
  cancel = clearTimeout,
  now = () => performance.now(),
} = {}) {
  let connection = null
  const listeners = new Set()

  return {
    /** Whether the database is open. */
    get connected() {
      return connection !== null
    },

    /**
     * Opens the database and reads the stored text (null when there is none). On failure the connection is dropped
     * and the error is passed on. If another window upgrades the database later, the connection is closed and every
     * subscriber is told.
     */
    async load() {
      try {
        connection = await open()
        // As in the engine, the handler reads the current connection: if a failed read dropped it, closing throws.
        connection.onversionchange = () => {
          connection.close()
          connection = null
          listeners.forEach(listener => listener())
        }
        return await readMetadata(connection, key)
      } catch (error) {
        connection = null
        throw error
      }
    },

    /** Reads the text an older version saved in `localStorage`, or null. Throws when the browser blocks access. */
    loadLegacy() {
      return legacyStorage().getItem(key)
    },

    /**
     * Saves `text` if the stored text is still `expected()`; see writeMetadata. Resolves only when the transaction
     * completes.
     */
    save(text, revision, { expected, onCommit, onCollision }) {
      return writeMetadata(connection, key, text, revision, {
        expected,
        onCommit,
        onCollision,
        onEvent,
        schedule,
        cancel,
        now,
      })
    },

    /** Calls `listener` when another window closes this window's connection. Returns a function that unsubscribes. */
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
