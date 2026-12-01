// Campaign rules, moved from the legacy engine in step 4 (zero, ready, the new campaign record, and what the library
// and the main menu show). They touch no storage or page: they read the campaign passed in, or build a new one with IDs
// from the caller.

/** The campaign's Session Zero (the session numbered 0), or undefined. */
export const sessionZeroOf = c => c.sessions.find(s => s.number === 0)

/** Whether the campaign's Session Zero is completed. Until then the campaign opens on Session Zero and can't add sessions. */
export const isCampaignReady = c => sessionZeroOf(c)?.status === 'Completed'

/**
 * A new campaign with its mandatory Session Zero, as the New Campaign dialog creates it (moved from the engine's
 * `newCampaign` in step 4). IDs come from `newId`: the campaign's first, then the session's.
 * @param {{ name: string, description: string }} fields the trimmed title and description
 * @param {() => string} newId
 */
export function createCampaignRecord({ name, description }, newId) {
  const campaign = { id: newId(), name, description, cover: '', sessions: [] }
  const session = {
    id: newId(),
    number: 0,
    title: 'Session Zero',
    status: 'Draft',
    data: { campaignName: name, description: campaign.description, edition: 'D&D 2024' },
    step: 0,
    visited: [],
  }
  campaign.sessions.push(session)
  return { campaign, session }
}

/**
 * What the campaign library shows for a campaign (moved from the engine's `campaignScreen` in step 4). Session Zero
 * isn't counted as a session.
 */
export const summarizeForLibrary = c => ({
  id: c.id,
  name: c.name,
  cover: c.cover,
  description: c.description,
  demo: c.demo,
  ready: isCampaignReady(c),
  sessionCount: c.sessions.filter(s => s.number > 0).length,
})

/**
 * What the main menu shows for the last opened campaign (moved from the engine's `mainScreen` in step 4). Its count
 * includes Session Zero ("recorded session entries").
 */
export const summarizeForHome = c => ({
  id: c.id,
  name: c.name,
  sessionCount: c.sessions.length,
  ready: isCampaignReady(c),
})
