// The sessions store: the open campaign's sessions (step 4). Getters read the records in the storage store's
// database. Actions call the engine through the adapter's entry points, because the current session (`sid`), the
// preparation step and the route stay in the engine during step 4, and the dialogs and screens they open belong to
// other features (preparation, live play, the report). It holds no current session yet.
//
// Getters return fresh copies of the top level only (a new array, a new Session Zero object) each time the database is
// saved or another campaign opens, so a screen that reads them sees changes made in place. The sessions in `list` and
// the nested data of `sessionZero` are the stored objects and keep their identity after a change. Vue doesn't
// re-render a child component whose prop is the same object, so don't pass a nested stored record to a child as a
// prop; pass values, or an object built from them. Read getters; change data only through actions.
//
// Pinia wraps actions: when the engine function returns a promise (opening or resuming a session in progress or paused
// does), the action returns a promise that settles a few microtasks later than the engine's.

import { defineStore } from 'pinia'
import { computed } from 'vue'
import { isCampaignReady, summarizeForSessionList } from '../domain/campaign.js'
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

  /** What the sessions screen shows for each session, in stored order. */
  const listSummaries = computed(() => list.value.map(summarizeForSessionList))

  /** Adds the next session through the engine's dialog (it checks Session Zero and asks how to start). */
  function create() {
    return engineEntry('newSession')()
  }

  /** Opens a session of the open campaign through the engine, which picks the screen. */
  function open(id) {
    return engineEntry('openSession')(id)
  }

  /**
   * Returns a planned session to Draft so its plan can be edited again (moved from the engine's preparation handler);
   * the engine then saves and shows the screen again. Other statuses are left as they are.
   */
  function returnToDraft(id) {
    const session = openCampaign().sessions.find(s => s.id === id)
    if (session?.status === 'Planned') {
      session.status = 'Draft'
      engineEntry('saveAndRender')()
    }
  }

  /** Starts a planned session: the engine's launch screen (live play) checks it and asks how to run it. */
  function start(id) {
    return engineEntry('startSession')(id)
  }

  /** Resumes a session in progress or paused through the engine (live play). */
  function resume(id) {
    return engineEntry('resumeSession')(id)
  }

  /** Shows a session's report through the engine. */
  function showReport(id) {
    return engineEntry('showReport')(id)
  }

  return { list, sessionZero, isReady, listSummaries, create, open, returnToDraft, start, resume, showReport }
})
