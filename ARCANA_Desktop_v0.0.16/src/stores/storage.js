// The storage store: the one owner of the saved campaign database and of the storage state (step 4). It took over the
// engine's `db`, `storageOK`, `conflict9`, `recovery8`, `savedRaw9`, `storageError13` and the save queue, and the boot
// lines that load the database and decide recovery mode. The lines were moved without changing what they do.
//
// Temporary (see "Long-term target" in VUE_MIGRATION_PLAN.md): `database` is the single saved object, marked raw, not a
// reactive copy. Features still in the engine change it in place and call `persistence.save()`. `revision` counts save
// requests, so getters that read the database can depend on it.
//
// Protections kept from the engine: a write is refused after another window changed the stored data (conflict), when
// the database isn't open, and in recovery mode (stored data that couldn't be read is kept untouched until the DM
// replaces it).

import { defineStore } from 'pinia'
import { markRaw, ref, shallowRef } from 'vue'
import { createSaveQueue } from '../composables/saveQueue.js'
import { measurePersistence, persistenceEvent } from '../composables/persistenceDiagnostics.js'
import { isValidDatabase } from '../domain/backupValidation.js'
import { createCampaignRepository } from '../services/campaignRepository.js'
import { createId } from '../services/ids.js'

export const useStorageStore = defineStore('storage', () => {
  /** The saved campaign database (`{ campaigns: [...] }`), or null before `load()`. */
  const database = shallowRef(null)
  /** The last save succeeded and the database is open (the engine's `storageOK`). */
  const available = ref(false)
  /** Another window changed the stored data; saving stays refused (`conflict9`). */
  const conflict = ref(false)
  /** The stored text that couldn't be read, kept for download while in recovery mode, or null (`recovery8`). */
  const recoveryText = ref(null)
  /** The text this window last read or saved, compared before each write (`savedRaw9`). */
  const savedText = ref(null)
  /** Why storage is unavailable, or '' (`storageError13`). */
  const errorMessage = ref('')
  /** Increases with every save request. */
  const revision = ref(0)

  let repository = null
  let queue = null

  /**
   * Opens storage and loads the database, as the engine's boot did: the IndexedDB data, else data an older version
   * left in `localStorage`, else the example campaign. Unreadable data opens recovery mode.
   * @param {object} options
   * @param {(state: string) => void} options.onState save state changes: 'saving', 'delayed', 'saved', 'failed'
   * @param {(message: string) => void} options.onClosed another window closed the database
   * @param {object} [options.repository] a repository from createCampaignRepository (tests pass stand-ins)
   * @param {() => string} [options.newId] IDs for the example campaign
   * @param {(event: string, duration?: number, revision?: number, depth?: number) => void} [options.onEvent] save
   *   queue diagnostics, persistenceEvent by default (tests pass stand-ins)
   */
  async function load({
    onState,
    onClosed,
    repository: source = createCampaignRepository(),
    newId = createId,
    onEvent = persistenceEvent,
  }) {
    repository = source
    repository.subscribe(() => {
      available.value = false
      errorMessage.value = 'Metadata database closed by version change'
      onClosed(errorMessage.value)
    })
    try {
      savedText.value = await repository.load()
      available.value = true
    } catch (e) {
      errorMessage.value = (e?.name || 'Error') + ': ' + (e?.message || 'IndexedDB unavailable')
      available.value = false
    }
    let initialText = savedText.value
    if (initialText === null) {
      try {
        initialText = repository.loadLegacy()
      } catch (e) {
        if (!repository.connected) errorMessage.value += '; ' + e.message
      }
    }
    let db
    try {
      db = JSON.parse(initialText || 'null')
      if (initialText && !isValidDatabase(db)) throw Error('Invalid saved metadata')
    } catch {
      recoveryText.value = initialText
      db = null
      available.value = false
    }
    if (!db || !Array.isArray(db.campaigns)) db = { campaigns: [exampleCampaign(newId)] }
    database.value = markRaw(db)
    queue = createSaveQueue({ snapshot, write, onEvent, onState })
  }

  function snapshot() {
    try {
      return measurePersistence('metadata-serialization', () => JSON.stringify(database.value))
    } catch {
      available.value = false
      errorMessage.value = 'Campaign metadata could not be serialized'
      throw Error(errorMessage.value)
    }
  }

  async function write(text, saveRevision) {
    try {
      if (conflict.value || !repository.connected || recoveryText.value !== null)
        throw Error('Storage unavailable or conflict')
      await repository.save(text, saveRevision, {
        expected: () => savedText.value,
        onCommit: () => {
          savedText.value = text
        },
        onCollision: () => {
          conflict.value = true
        },
      })
      available.value = true
      errorMessage.value = ''
    } catch (error) {
      available.value = false
      errorMessage.value = (error?.name || 'Error') + ': ' + (error?.message || 'Metadata write failed')
      throw error
    }
  }

  /** Asks for the database to be saved. Resolves to true once this and every earlier change is stored. */
  function save() {
    if (!queue) throw Error('Load the campaign database before saving.')
    revision.value++
    return queue.request()
  }

  /** A requested save hasn't been confirmed yet. */
  function isDirty() {
    return queue.isDirty()
  }

  /** Something in memory isn't stored: a save is pending, or the database differs from the stored text. */
  function hasUnsavedChanges() {
    return queue.isDirty() || JSON.stringify(database.value) !== savedText.value
  }

  /** Leaves recovery mode so the next save may replace the unreadable data. Returns that data for restoreRecovery. */
  function leaveRecovery() {
    const text = recoveryText.value
    recoveryText.value = null
    return text
  }

  /** Returns to recovery mode with the unreadable data, after replacing it failed. */
  function restoreRecovery(text) {
    recoveryText.value = text
  }

  return {
    database,
    available,
    conflict,
    recoveryText,
    savedText,
    errorMessage,
    revision,
    leaveRecovery,
    restoreRecovery,
    // Not Pinia actions: Pinia wraps an action's promise in two more promise steps, so `await save()` would resume
    // later than it did in the engine, which awaits saves at exact points (closing, recovery). Marked raw so the store
    // doesn't wrap the object either.
    persistence: markRaw({ load, save, isDirty, hasUnsavedChanges }),
  }
})

// The example campaign a new or empty database starts with. Text and structure are unchanged from the engine.
function exampleCampaign(newId) {
  const demo = {
    id: newId(),
    name: 'Crimson House',
    description: 'Illustrative campaign — explore the interface without affecting any real character data.',
    demo: true,
    cover: '',
    sessions: [],
  }
  demo.sessions = [
    {
      id: newId(),
      number: 0,
      title: 'Session Zero',
      status: 'Completed',
      data: {
        campaignName: demo.name,
        description: demo.description,
        edition: 'D&D 2024',
        tone: 'Gothic mystery',
        setting: 'Illustrative setting',
      },
      step: 0,
      visited: [0],
      updated: new Date().toISOString(),
    },
    {
      id: newId(),
      number: 1,
      title: 'The Arrival',
      status: 'Completed',
      data: { title: 'The Arrival', recap: 'Sample session for interface testing.' },
      step: 0,
      visited: [0],
    },
    {
      id: newId(),
      number: 2,
      title: 'Shadows of the Past',
      status: 'Planned',
      data: { title: 'Shadows of the Past' },
      step: 0,
      visited: [0],
    },
  ]
  return demo
}
