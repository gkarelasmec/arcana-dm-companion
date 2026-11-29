export const defaultBoundaryTopics = [
  ['violence', 'Graphic Violence & Gore'],
  ['body-horror', 'Body Horror'],
  ['torture', 'Torture'],
  ['sexual-content', 'Sexual Content'],
  ['sexual-violence', 'Sexual Violence'],
  ['harm-to-children', 'Harm to Children'],
  ['animal-cruelty', 'Animal Cruelty'],
  ['self-harm', 'Suicide & Self-Harm'],
]

export const boundaryChoices = ['Allowed', 'Veil', 'Line']

export function updateBoundary(records, change, newId) {
  if (!Array.isArray(records) || !change || typeof change.notes !== 'string' ||
      !['', ...boundaryChoices].includes(change.choice)) return null
  const standard = defaultBoundaryTopics.find(([id]) => id === change.id)
  const index = records.findIndex(row => row.id === change.id)
  if (change.id && !standard && index < 0) return null
  const label = standard?.[1] || (typeof change.label === 'string' ? change.label.trim() : '')
  if (!label) return null
  const row = { ...records[index], id: change.id || newId(), label, choice: change.choice, notes: change.notes }
  return index < 0 ? [...records, row] : records.map((record, i) => i === index ? row : record)
}
