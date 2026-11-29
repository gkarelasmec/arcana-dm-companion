const sectionFields = {
  0: 'campaignName tagline description cover setting era region year worldNotes worldFiles11 worldMapFiles genre tone themes inspirations balance',
  3: 'edition level progression sources houseRules',
  4: 'partySize members partyNotes players',
  5: 'expectations tableRules safety lines veils boundaries contentBoundaries frequency days startTime duration format location minimum absence breaks logistics',
  7: 'campaignType adventureTitles adventureTitle concept premise premiseNotes conflict conflictNotes scale focus stakes synopsis objectives structure structureNotes opening openingLocation openingLocationId openingEvent openingHook openingNarration storyFiles antagonists arcs secretEntries',
  8: 'relationships connections motivations hooks',
  9: 'zeroDate actualDuration actualLocation attendance initialStatus initialFlags initialNotes knowledge briefings formation customTopics hiddenTopics checklist journalNotes decisionEntries tasks recap conclusions prep1 publicSummary',
}

// Store a change detector, not a second copy of private campaign content.
export function completionFingerprint(data, id) {
  const values = sectionFields[id].split(' ').map(key => data[key])
  if (id === 7) values.push(data.writingDocuments?.concept?.doc)
  const source = JSON.stringify(values, (_key, value) => {
    // Import remaps blob IDs without editing the attachment.
    if (value?.id && typeof value.name === 'string' && Number.isFinite(value.size)) {
      const { id: blobId, mapId, ...metadata } = value
      return metadata
    }
    return value
  })
  let first = 2166136261
  let second = 5381
  for (let i = 0; i < source.length; i++) {
    const code = source.charCodeAt(i)
    first = Math.imul(first ^ code, 16777619)
    second = Math.imul(second, 33) ^ code
  }
  return [source.length, first >>> 0, second >>> 0].join('-')
}
