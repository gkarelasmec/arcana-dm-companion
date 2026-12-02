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
// Temporary, while the controls and what they change are still in the engine: the engine reads this state, calls the
// actions from its own control handlers, and updates the page itself (the toggle's label, the body's `help6-off` and
// `focus10` classes and `data-guide-mode9`), as before. The header's controls move to Vue in step 5, pull request 3.
// Read state; change it only through actions.

import { defineStore } from 'pinia'
import { ref } from 'vue'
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

  /** Turns the DM Guide on or off and remembers it. */
  function toggleGuide({ write = writeGuideOn } = {}) {
    guideOn.value = !guideOn.value
    write(guideOn.value)
  }

  /** Sets the guide's detail level and remembers it. The value is the header select's, so it isn't checked. */
  function setGuideMode(mode, { write = writeGuideMode } = {}) {
    guideMode.value = mode
    write(mode)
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
    loadGuide,
    loadGuideMode,
    toggleGuide,
    setGuideMode,
    setFocusMode,
    setRoute,
    beforeNavigate,
    go,
  }
})
