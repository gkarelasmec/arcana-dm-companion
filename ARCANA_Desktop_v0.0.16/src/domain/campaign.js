// Campaign rules, moved from the legacy engine (zero, ready) in step 4. Pure: they only read the campaign passed in.

/** The campaign's Session Zero (the session numbered 0), or undefined. */
export const sessionZeroOf = c => c.sessions.find(s => s.number === 0)

/** Whether the campaign's Session Zero is completed. Until then the campaign opens on Session Zero and can't add sessions. */
export const isCampaignReady = c => sessionZeroOf(c)?.status === 'Completed'
