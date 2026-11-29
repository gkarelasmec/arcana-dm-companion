export function relationshipHistory(previous, next, at) {
  const events = previous?.history || []
  const fields = ['type', 'visibility', 'status']
  const changes = Object.fromEntries(fields.filter(key => previous?.[key] !== next[key])
    .map(key => [key, { from: previous?.[key] ?? '', to: next[key] ?? '' }]))
  if (previous && !Object.keys(changes).length) return events
  return [...events, { at, action: previous ? 'updated' : 'created', changes }]
}
