// Campaign rules, moved from the legacy engine in step 4 (zero, ready, the new campaign record, and what the library,
// the main menu and the sessions screen show). They touch no storage or page: they read the campaign passed in, or build a new one with IDs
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

/** Campaign readiness and the most relevant adventure from the saved campaign record. */
export function summarizeForHome(campaign) {
  const adventures = campaign.sessions.filter(session => session.number > 0).sort((a, b) => a.number - b.number)
  const ready = isCampaignReady(campaign)
  const next =
    ready &&
    (adventures.findLast(session => session.data?.live13 && ['In Progress', 'Paused'].includes(session.status)) ||
      adventures.findLast(session => session.status === 'Draft') ||
      adventures.find(session => session.status === 'Planned' && !session.data?.report13))
  return {
    id: campaign.id,
    name: campaign.name,
    sessionCount: adventures.length,
    ready,
    ...(next && { nextSession: { number: next.number, title: next.title, status: next.status } }),
  }
}

/**
 * What the sessions screen shows for a session (step 4; the screen read the stored record before). `live` and
 * `hasReport` say whether the session has live play and a report. `lifecycle` is what `SessionLifecycleActions`
 * reads, in the record's shape, as a new object each time, so the component updates after a change in place.
 */
export const summarizeForSessionList = s => ({
  id: s.id,
  number: s.number,
  title: s.title,
  status: s.status,
  live: Boolean(s.data.live13),
  hasReport: Boolean(s.data.report13),
  ...(s.number > 0 &&
    (s.data.date || s.data.startTime || s.data.duration) && {
      schedule: { date: s.data.date, time: s.data.startTime, duration: s.data.duration },
    }),
  lifecycle: {
    id: s.id,
    status: s.status,
    data: { live13: s.data.live13, playSnapshot13: s.data.playSnapshot13, runHistory14: s.data.runHistory14 },
  },
})
