// The temporary adapter: the only link between the legacy engine and the new stores (VUE_MIGRATION_PLAN.md, "Target
// architecture"). The engine reaches stores only through here; stores and Vue code reach the engine only through here,
// by the entry points the engine registers with connectEngine (kept in ./engineEntries.js so stores can call them
// without importing this file). It grows with each feature that moves and is deleted with the engine in step 11.

import { pinia } from '../designSystem.js'
import { useCampaignsStore } from '../stores/campaigns.js'
import { useStorageStore } from '../stores/storage.js'
import { useUiStore } from '../stores/ui.js'

export { connectEngine } from './engineEntries.js'

/** The storage store, for the engine: the saved campaign database, the storage state and saving. */
export function storageForEngine() {
  return useStorageStore(pinia)
}

/** The campaigns store, for the engine: the open and last opened campaign; opening, creating and removing campaigns. */
export function campaignsForEngine() {
  return useCampaignsStore(pinia)
}

/**
 * The ui store, for the engine: the DM Guide's on/off state and detail level, the writing wizards' focus mode, and the
 * route with navigation (`go`, navigation hooks).
 */
export function uiForEngine() {
  return useUiStore(pinia)
}
