export function relationshipHistory(previous, next, at) {
  const events = previous?.history || []
  const fields = ['type', 'visibility', 'status']
  const changes = Object.fromEntries(fields.filter(key => previous?.[key] !== next[key])
    .map(key => [key, { from: previous?.[key] ?? '', to: next[key] ?? '' }]))
  if (previous && !Object.keys(changes).length) return events
  return [...events, { at, action: previous ? 'updated' : 'created', changes }]
}

export function relationshipPortraitId(...records) {
  return records.flatMap(record => ['portrait', 'artwork', 'token'].flatMap(field => record?.[field] || []))
    .find(file => file?.id && (/^image\/(png|jpeg|webp|gif)$/i.test(file.type) ||
      (!file.type && /\.(png|jpe?g|webp|gif)$/i.test(file.name))))?.id ?? null
}
