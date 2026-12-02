// The DM Guide preferences the header's controls remember: whether the guide is on and how much detail it shows
// (moved from the engine's `help6On` and `guideMode9` in step 5). Stored under their own localStorage keys, with the
// same values as before. A blocked or failing localStorage reads as the defaults and skips the write, as before.

export const GUIDE_ON_KEY = 'arcana.help6'
export const GUIDE_MODE_KEY = 'arcana.guideMode9'
export const GUIDE_MODES = ['full', 'focused', 'minimal']

/** Whether the DM Guide is on: only a stored 'off' turns it off. */
export function readGuideOn(storage = () => localStorage) {
  let on = true
  try {
    on = storage().getItem(GUIDE_ON_KEY) !== 'off'
  } catch {
    // The default stays.
  }
  return on
}

/** Remembers whether the DM Guide is on, as 'on' or 'off'. */
export function writeGuideOn(on, storage = () => localStorage) {
  try {
    storage().setItem(GUIDE_ON_KEY, on ? 'on' : 'off')
  } catch {
    // Kept for this run only (the store still holds it).
  }
}

/** The guide's detail level: 'full', 'focused' or 'minimal'. Anything else reads as 'full'. */
export function readGuideMode(storage = () => localStorage) {
  let mode = 'full'
  try {
    mode = storage().getItem(GUIDE_MODE_KEY) || 'full'
  } catch {
    // The default stays.
  }
  if (!GUIDE_MODES.includes(mode)) mode = 'full'
  return mode
}

/** Remembers the guide's detail level. */
export function writeGuideMode(mode, storage = () => localStorage) {
  try {
    storage().setItem(GUIDE_MODE_KEY, mode)
  } catch {
    // Kept for this run only (the store still holds it).
  }
}
