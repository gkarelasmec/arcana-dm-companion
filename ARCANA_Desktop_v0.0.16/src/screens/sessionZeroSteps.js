// Saved campaigns and backups use the original IDs, independently of numbering in the UI.
const groupedSteps = {
  0: [0, 1, 2],
  5: [5, 6],
}

const groupNames = {
  0: ['Campaign, World & Tone', 'Define the campaign identity, world, and tone.'],
  5: ['Table Agreements & Logistics', 'Agree on how the group will play and meet.'],
}

export const zeroStepIds = [0, 3, 4, 5, 7, 8, 9, 10]

export function zeroStepMembers(id) {
  return groupedSteps[id] ?? [id]
}

export function normalizeZeroStep(id) {
  return zeroStepIds.find(step => zeroStepMembers(step).includes(id)) ?? id
}

export function zeroStepLabel(id, definitions) {
  return groupNames[id] ?? definitions[id]
}

export function zeroStepNumber(id) {
  return String(zeroStepIds.indexOf(id) + 1).padStart(2, '0')
}

export function createZeroSubsectionLabel(id) {
  const section = zeroStepNumber(id)
  let index = 0
  return title => `${section}.${++index} — ${title}`
}

export function zeroStepSkipped(id, skipped = []) {
  return zeroStepMembers(id).every(member => skipped.includes(member))
}

export function adjacentZeroStep(id, direction) {
  return zeroStepIds[zeroStepIds.indexOf(normalizeZeroStep(id)) + direction] ?? id
}

const campaignStoryPanels = [
  ['framework', 'Campaign Framework'],
  ['manuscript', 'Campaign Manuscript'],
  ['opening', 'Opening Scenario'],
  ['antagonists', 'Antagonists & Adversaries'],
  ['arcs', 'Story Arcs & Milestones'],
  ['secrets', 'Secrets & Revelations'],
]

export function campaignStoryHeadings({ framework = true, manuscript = true } = {}) {
  const label = createZeroSubsectionLabel(7)
  const visible = campaignStoryPanels.filter(([id]) =>
    (id !== 'framework' || framework) && (id !== 'manuscript' || manuscript))
  return Object.fromEntries(visible.map(([id, title]) => [id, label(title)]))
}
