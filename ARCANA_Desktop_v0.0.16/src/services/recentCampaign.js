// The last opened campaign, which the main menu offers to reopen (moved from the engine's `ui10.recent` in
// step 4). Stored as the campaign ID under its own localStorage key, unchanged. A blocked localStorage reads as
// nothing remembered and skips the write, as before.

export const RECENT_CAMPAIGN_KEY = 'arcana.ui10.recent'

/** The remembered campaign ID, or null. */
export function readRecentCampaign(storage = () => localStorage) {
  try {
    return storage().getItem(RECENT_CAMPAIGN_KEY)
  } catch {
    return null
  }
}

/** Remembers the campaign ID. */
export function writeRecentCampaign(id, storage = () => localStorage) {
  try {
    storage().setItem(RECENT_CAMPAIGN_KEY, id)
  } catch {
    // Kept for this run only (the store still holds it); forgotten after a restart.
  }
}
