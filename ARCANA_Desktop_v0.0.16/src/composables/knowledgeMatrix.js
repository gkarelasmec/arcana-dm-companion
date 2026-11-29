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
