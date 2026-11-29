export function editKnowledgeState(entry, characterId, state, allowed) {
  if (!allowed.includes(state)) return null
  return {
    ...entry,
    states: {
      ...entry.states,
      [characterId]: { ...entry.states?.[characterId], state },
    },
  }
}

export function openingBriefings(foundation, roster) {
  const fields = ['location', 'situation', 'motivation', 'known', 'rumors', 'objectives', 'narration']
  return roster.flatMap(character => {
    const briefing = foundation.briefings?.[character.id]
    const lines = briefing?.approved === 'Yes'
      ? fields.flatMap(field => typeof briefing[field] === 'string' && briefing[field].trim()
        ? [{ label: field[0].toUpperCase() + field.slice(1), text: briefing[field] }] : [])
      : []
    for (const item of foundation.knowledge || []) {
      const state = item.states?.[character.id]
      if (item.recipients?.includes(character.id) &&
          ['Selected Players', 'Selected Characters', 'Individual', 'All Players'].includes(item.visibility) &&
          ['Known', 'Partial', 'Suspected', 'Misled'].includes(state?.state) && state.version?.trim()) {
        lines.push({ label: item.title || 'Approved knowledge', text: state.version })
      }
    }
    return lines.length ? [{ id: character.id, label: character.label, lines }] : []
  })
}

export function linkSecretKnowledge(secret, knowledge, id) {
  if (id != null && !knowledge.some(entry => entry.id === id)) return null
  const next = { ...secret }
  if (id == null) delete next.knowledgeId
  else next.knowledgeId = id
  return next
}

export async function recordRevelation(live, resource, knowledge, event, save) {
  if (!resource?.knowledgeId || !knowledge.some(entry => entry.id === resource.knowledgeId)) return false
  const resources = live.tools18.resources
  const previous = resources[resource.id]
  if (previous?.status === 'Revealed') return true
  if (live.events.some(item => item.type === 'revelation' && item.secretId === resource.id && item.ref === resource.knowledgeId)) return true
  const next = { ...previous, status: 'Revealed' }
  const revelation = { ...event, type: 'revelation', ref: resource.knowledgeId, secretId: resource.id }
  resources[resource.id] = next
  live.events.push(revelation)
  try {
    if (await save()) return true
  } catch {
    // Restore the unsaved change below.
  }
  if (resources[resource.id] === next) {
    if (previous === undefined) delete resources[resource.id]
    else resources[resource.id] = previous
  }
  const index = live.events.indexOf(revelation)
  if (index !== -1) live.events.splice(index, 1)
  return false
}

export function briefingKnowledge(foundation, id) {
  return (foundation.knowledge || []).flatMap(entry => {
    const state = entry.states?.[id]
    return state?.state ? [{ id: entry.id, title: entry.title, state: state.state, version: state.version }] : []
  })
}

export async function saveBriefingPublication(foundation, id, approved, save) {
  const previous = foundation.briefings
  const next = { ...previous, [id]: { ...previous?.[id], approved: approved ? 'Yes' : 'No' } }
  foundation.briefings = next
  let saved = false
  try {
    saved = await save()
    return saved
  } finally {
    if (!saved && foundation.briefings === next) {
      if (previous === undefined) delete foundation.briefings
      else foundation.briefings = previous
    }
  }
}
