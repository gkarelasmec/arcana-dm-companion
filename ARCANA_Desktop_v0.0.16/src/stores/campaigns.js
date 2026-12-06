// The campaigns store: which campaign is open and which was opened last, and opening, creating and removing campaigns
// (step 4). It took over the engine's `cid`, `ui10.recent`, `setCampaign` (with its layers), `newCampaign` and the
// delete dialog's action. The campaign records stay in the storage store's database.
//
// Temporary, while features are still in the engine: actions change the database in place, then call the engine
// through its entry points to save and show the next screen, as the engine's own code did. The route is in the ui
// store since step 5; the open campaign's session (`sid`) and step stay in the engine.
//
// Getters return fresh copies of the top level only (a new array, a new campaign object) each time the database is
// saved or the current or recent campaign changes, so a screen that reads them sees changes made in place. The records
// inside are the stored objects: the campaigns in `list` and the sessions of `current` keep their identity after a
// change. Vue doesn't re-render a child component whose prop is the same object, so don't pass a nested stored record
// to a child as a prop; pass values, or an object built from them. Screens read the summaries (`libraryList`,
// `homeRecent`), which are built for them. Read getters; change data only through actions.

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { createCampaignRecord, summarizeForHome, summarizeForLibrary } from '../domain/campaign.js'
import { engineEntry } from '../legacy/engineEntries.js'
import { createId } from '../services/ids.js'
import { readRecentCampaign, writeRecentCampaign } from '../services/recentCampaign.js'
import { useStorageStore } from './storage.js'

export const useCampaignsStore = defineStore('campaigns', () => {
  const storage = useStorageStore()

  /** The open campaign's ID, or null (the engine's `cid`). */
  const currentId = ref(null)
  /** The last opened campaign's ID, or null (`ui10.recent`). */
  const recentId = ref(null)

  let openHook = () => {}

  // The stored campaign records. Reading `revision` makes getters recompute after each save request.
  function records() {
    void storage.revision
    return storage.database?.campaigns ?? []
  }
  const find = id => records().find(campaign => campaign.id === id)
  const copy = campaign => (campaign ? { ...campaign } : null)

  /** All campaigns, in stored order. */
  const list = computed(() => [...records()])
  /** The open campaign, or null. */
  const current = computed(() => copy(find(currentId.value)))
  /** The last opened campaign, or null if there is none or it was deleted. */
  const recent = computed(() => copy(find(recentId.value)))
  /** What the campaign library shows: one summary per campaign, in stored order. */
  const libraryList = computed(() => records().map(summarizeForLibrary))
  /** What the main menu shows for the last opened campaign, or null. */
  const homeRecent = computed(() => {
    const campaign = find(recentId.value)
    return campaign ? summarizeForHome(campaign) : null
  })

  /** Reads the remembered last opened campaign. Called once at boot. */
  function loadRecent({ read = readRecentCampaign } = {}) {
    recentId.value = read()
  }

  /**
   * Sets what opening a campaign resets in features still in the engine (story graph view, open panels, party
   * member). Called once at boot.
   */
  function setOpenHook(hook) {
    openHook = hook
  }

  /**
   * Opens a campaign: remembers it as the last opened one if it exists, resets the engine's views, makes it current,
   * and has the engine pick the session and the screen (Session Zero's welcome or wizard, or the sessions).
   */
  function open(id, { write = writeRecentCampaign } = {}) {
    if (records().some(campaign => campaign.id === id)) {
      recentId.value = id
      write(id)
    }
    openHook(id)
    currentId.value = id
    engineEntry('showCampaign')()
  }

  /**
   * Adds a campaign with its Session Zero and makes it current; the engine then saves and shows Session Zero's
   * welcome. It isn't remembered as the last opened campaign.
   * @param {{ name: string, description: string }} fields the trimmed title and description
   * @returns {{ campaign: object, session: object }} the stored records
   */
  function create({ name, description }, { newId = createId } = {}) {
    const created = createCampaignRecord({ name, description }, newId)
    storage.database.campaigns.push(created.campaign)
    currentId.value = created.campaign.id
    engineEntry('showNewCampaign')(created.session.id)
    return created
  }

  /**
   * Removes a campaign and its sessions from the database; the engine then saves and shows the screen again. Its
   * attachments stay (an open question), and the current and last opened IDs are left as they are.
   */
  function remove(id) {
    storage.database.campaigns = storage.database.campaigns.filter(campaign => campaign.id !== id)
    engineEntry('saveAndRender')()
  }

  return {
    currentId,
    recentId,
    list,
    current,
    recent,
    libraryList,
    homeRecent,
    loadRecent,
    setOpenHook,
    open,
    create,
    remove,
  }
})
