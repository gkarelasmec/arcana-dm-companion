// The ui store: the shell's display preferences (step 5). It took over the engine's `help6On` (DM Guide on or off),
// `guideMode9` (the guide's detail level) and `ui10.focus` (focus mode, shared by the Session Zero and session
// preparation wizards). The first two are remembered in localStorage through src/services/uiPreferences.js, with
// unchanged keys and values; focus mode lasts until a reload.
//
// Temporary, while the controls and what they change are still in the engine: the engine reads this state, calls the
// actions from its own control handlers, and updates the page itself (the toggle's label, the body's `help6-off` and
// `focus10` classes and `data-guide-mode9`), as before. The header's controls move to Vue in step 5, pull request 3.
// Read state; change it only through actions.

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { readGuideMode, readGuideOn, writeGuideMode, writeGuideOn } from '../services/uiPreferences.js'

export const useUiStore = defineStore('ui', () => {
  /** The DM Guide is on (the engine's `help6On`). */
  const guideOn = ref(true)
  /** How much the DM Guide shows: 'full', 'focused' or 'minimal' (`guideMode9`). */
  const guideMode = ref('full')
  /** Focus mode is on in the writing wizards, Session Zero's and session preparation's (`ui10.focus`). Not stored. */
  const focusMode = ref(false)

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

  return { guideOn, guideMode, focusMode, loadGuide, loadGuideMode, toggleGuide, setGuideMode, setFocusMode }
})
