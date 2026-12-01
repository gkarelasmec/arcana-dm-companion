// The sessions store: the open campaign's sessions (step 4). Getters read the records in the storage store's
// database; actions call the engine through the adapter's entry points, because the current session (`sid`), the
// preparation step and the route stay in the engine during step 4. It holds no current session yet.
//
// Getters return fresh copies (a new array, a new top-level object) each time the database is saved or another
// campaign opens, so screens see changes made in place. Read them; change data only through actions.

import { defineStore } from 'pinia'
import { computed } from 'vue'
import { isCampaignReady } from '../domain/campaign.js'
import { engineEntry } from '../legacy/engineEntries.js'
import { useCampaignsStore } from './campaigns.js'
import { useStorageStore } from './storage.js'

export const useSessionsStore = defineStore('sessions', () => {
  const storage = useStorageStore()
  const campaigns = useCampaignsStore()

  // The open campaign's stored record. Reading `revision` makes getters recompute after each save request.
  function openCampaign() {
    void storage.revision
    return storage.database?.campaigns.find(campaign => campaign.id === campaigns.currentId)
  }

  /** The open campaign's sessions, in stored order (Session Zero included). Empty when no campaign is open. */
  const list = computed(() => [...(openCampaign()?.sessions ?? [])])
  /** The open campaign's Session Zero, or null. */
  const sessionZero = computed(() => {
    const zero = list.value.find(session => session.number === 0)
    return zero ? { ...zero } : null
  })
  /** Session Zero is completed, so sessions can be added. False when no campaign is open. */
  const isReady = computed(() => {
    const campaign = openCampaign()
    return campaign ? isCampaignReady(campaign) : false
  })

  /** Adds the next session through the engine's dialog (it checks Session Zero and asks how to start). */
  function create() {
    return engineEntry('newSession')()
  }

  /** Opens a session of the open campaign through the engine, which picks the screen. */
  function open(id) {
    return engineEntry('openSession')(id)
  }

  return { list, sessionZero, isReady, create, open }
})
