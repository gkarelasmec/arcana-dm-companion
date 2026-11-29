export function sessionOpeningReference(session, source) {
  if (!source || session?.number !== 1 || session.data?.openingSourceId !== source?.id || source.number !== 0) return null
  const data = source.data
  const details = [
    ['Opening Scenario', data.opening], ['Starting Location', data.openingLocation],
    ['Opening Event', data.openingEvent], ['Adventure Hooks', data.openingHook],
    ['Initial Party Status', data.initialStatus], ['Starting Conditions', data.initialFlags],
    ['Starting Configuration', data.initialNotes], ['Formation Plan / Alternatives', data.formationNotes],
    ['Session 1 Preparation', data.prep1],
  ].flatMap(([label, value]) => {
    const text = Array.isArray(value) ? value.filter(item => typeof item === 'string').join(', ') : value
    return typeof text === 'string' && text.trim() ? [{ label, text }] : []
  })
  const formations = (Array.isArray(data.formation) ? data.formation : [])
    .map(({ title, location, description, convergence, session }) => ({ title, location, description, convergence, session }))
    .filter(row => Object.values(row).some(value => typeof value === 'string' && value.trim()))
  return { text: data.openingNarration || '', record: data.writingDocuments?.openingNarration || null, details, formations }
}

export function openingImageIsReferenced(doc, asset) {
  const stack = [doc]
  while (stack.length) {
    const node = stack.pop()
    if (node?.type === 'localImage' && node.attrs?.asset?.id === asset.id && node.attrs.asset.type === asset.type) return true
    if (Array.isArray(node?.content)) stack.push(...node.content)
  }
  return false
}
