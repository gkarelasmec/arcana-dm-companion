// Record IDs, moved from the legacy engine (uid) in step 4. Uses the page's Web Crypto when it is there, looked up
// on each call, and otherwise a time-and-random ID, as before.

/** Returns a new unique ID for a campaign, session or other record. */
export const createId = () =>
  globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2)
