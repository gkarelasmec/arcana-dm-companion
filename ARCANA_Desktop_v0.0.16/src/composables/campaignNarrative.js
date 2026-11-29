const narrativeFields = [
  ['premise', 'Campaign Premise'],
  ['premiseNotes', 'Premise Details'],
  ['conflict', 'Central Conflict'],
  ['conflictNotes', 'Conflict Details'],
  ['stakes', 'Campaign Stakes'],
  ['synopsis', 'Story Synopsis'],
  ['objectives', 'Campaign Objectives'],
  ['focus', 'Narrative Focus'],
  ['structure', 'Story Structure'],
  ['structureNotes', 'Structure Notes'],
]

export function campaignNarrativeContext(data) {
  return narrativeFields.flatMap(([key, label]) => {
    const value = data?.[key]
    const entries = (Array.isArray(value) ? value : [value])
      .filter(entry => typeof entry === 'string' && entry.trim())
    return entries.length ? [{ key, label, entries }] : []
  })
}
