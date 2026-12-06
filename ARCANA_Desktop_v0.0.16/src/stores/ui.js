// The ui store: the shell's state (step 5). It took over the engine's `help6On` (DM Guide on or off), `guideMode9` (the
// guide's detail level) and `ui10.focus` (focus mode, shared by the Session Zero and session preparation wizards) in
// pull request 1, and `route` (the screen shown) with the `go` chain in pull request 2. The first two are remembered in
// localStorage through src/services/uiPreferences.js, with unchanged keys and values; focus mode and the route last
// until a reload.
//
// Navigation is synchronous, as the engine's `go` was: `go` runs the hooks of features still in the engine, sets the
// route, and has the engine draw the screen, all before it returns. Engine code relies on that (the focus move after
// opening a campaign or session runs in the next microtask). Vue Router, whose navigation finishes later, is added
// when the first screen renders through a route component (owner's decision, December 2, 2026).
//
// The header's controls are Vue since pull request 3 (src/components/ArcanaHeader.vue and DmGuideControls.vue). It also
// holds which of them show: the engine sets that, since it follows features still in the engine.
//
// Since pull request 4 it also names the shell's own open dialog, which src/components/DialogHost.vue shows.
//
// Temporary, while what the controls change is still in the engine: the engine reads this state and updates the page
// itself (the body's `help6-off` and `focus10` classes and `data-guide-mode9`), as before. After a DM Guide change the
// store has it do so at once, through the entry points `showGuide` and `showGuideMode`.
// Read state; change it only through actions.

import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { engineEntry } from '../legacy/engineEntries.js'
import { readGuideMode, readGuideOn, writeGuideMode, writeGuideOn } from '../services/uiPreferences.js'

export const useUiStore = defineStore('ui', () => {
  /** The DM Guide is on (the engine's `help6On`). */
  const guideOn = ref(true)
  /** How much the DM Guide shows: 'full', 'focused' or 'minimal' (`guideMode9`). */
  const guideMode = ref('full')
  /** Focus mode is on in the writing wizards, Session Zero's and session preparation's (`ui10.focus`). Not stored. */
  const focusMode = ref(false)
  /**
   * The screen the engine shows (the engine's `route`): 'main', 'campaigns', 'sessions', 'welcome', 'wizard',
   * 'workspace', 'launch13', 'live13' or 'report13'.
   */
  const route = ref('campaigns')

  /** The controls the engine added to the header at boot show; the main menu button is named. Not stored. */
  const controlsReady = ref(false)
  /** The header's campaign search button shows: the DM is preparing a session. Not stored. */
  const searchAvailable = ref(false)
  /** The header's "Recover saved data" button shows: the app is in recovery mode. Not stored. */
  const recoveryAvailable = ref(false)

  /** The shell's open dialog, { id, name, props }, or null. `id` tells one opening from the next. Not stored. */
  const dialog = shallowRef(null)
  let dialogsOpened = 0

  // Code of features still in the engine that runs before each navigation (the engine's `go` layers). Not reactive.
  const navigationHooks = []

  /** Reads whether the DM Guide is on. Called once at boot, at the point the engine read it. */
  function loadGuide({ read = readGuideOn } = {}) {
    guideOn.value = read()
  }

  /** Reads the guide's detail level. Called once at boot, at the point the engine read it. */
  function loadGuideMode({ read = readGuideMode } = {}) {
    guideMode.value = read()
  }

  /** Turns the DM Guide on or off, remembers it and has the engine update the page. */
  function toggleGuide({ write = writeGuideOn } = {}) {
    guideOn.value = !guideOn.value
    write(guideOn.value)
    engineEntry('showGuide')()
  }

  /** Sets the guide's detail level, which comes from the header's dropdown, so it isn't checked. */
  function setGuideMode(mode, { write = writeGuideMode } = {}) {
    guideMode.value = mode
    write(mode)
    engineEntry('showGuideMode')()
  }

  /** Shows the header's controls. The engine calls it once at boot, where it added them. */
  function showControls() {
    controlsReady.value = true
  }

  /** Shows or hides the header's campaign search button. */
  function setSearchAvailable(available) {
    searchAvailable.value = available
  }

  /** Shows or hides the header's "Recover saved data" button. */
  function setRecoveryAvailable(available) {
    recoveryAvailable.value = available
  }

  /** Opens one of the shell's dialogs, by its name in DialogHost.vue, with that dialog's properties. */
  function openDialog(name, props) {
    dialog.value = { id: ++dialogsOpened, name, props }
  }

  function closeDialog() {
    dialog.value = null
  }

  /** Turns the writing wizards' focus mode on or off. */
  function setFocusMode(focused) {
    focusMode.value = focused
  }

  /** Sets the route without showing it. The engine calls it once at boot, before its first render. */
  function setRoute(name) {
    route.value = name
  }

  /**
   * Registers code that runs before each navigation, with the next route, while `route` still holds the current one.
   * Hooks run newest first, as the engine's `go` layers did: each layer wrapped the one before it.
   */
  function beforeNavigate(hook) {
    navigationHooks.push(hook)
  }

  /** Shows another screen: runs the hooks, sets the route, then the engine draws it and scrolls to the top. */
  function go(name) {
    for (let i = navigationHooks.length - 1; i >= 0; i--) navigationHooks[i](name)
    route.value = name
    engineEntry('showRoute')()
  }

  return {
    guideOn,
    guideMode,
    focusMode,
    route,
    controlsReady,
    searchAvailable,
    recoveryAvailable,
    dialog,
    loadGuide,
    loadGuideMode,
    toggleGuide,
    setGuideMode,
    setFocusMode,
    showControls,
    setSearchAvailable,
    setRecoveryAvailable,
    openDialog,
    closeDialog,
    setRoute,
    beforeNavigate,
    go,
  }
})
