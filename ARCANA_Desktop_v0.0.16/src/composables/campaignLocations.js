export function validLocationParent(rows, id, parentId) {
  const parents = new Map(rows.map(row => [row.id, row.parentLocationId]))
  const visited = new Set([id])
  for (let current = parentId; current; current = parents.get(current)) {
    if (!parents.has(current) || visited.has(current)) return false
    visited.add(current)
  }
  return true
}

export function applyLocationHandoff(data, foundation, locations) {
  const location = locations.find(row => row.id === foundation.openingLocationId)
  if (!location || data.selected4?.includes(location.id)) return
  data.selected4 = [...(data.selected4 || []), location.id]
}

export function hasIncomingReference(root, record) {
  const pending = [root]
  const visited = new Set([record])
  while (pending.length) {
    const value = pending.pop()
    if (value === record.id) return true
    if (!value || typeof value !== 'object' || visited.has(value)) continue
    visited.add(value)
    if (Object.hasOwn(value, record.id)) return true
    for (const field of Object.values(value)) pending.push(field)
  }
  return false
}

export function assignMissingStoryIds(data, newId) {
  let changed = false
  for (const key of ['antagonists', 'arcs', 'secretEntries', 'knowledge', 'tasks', 'journalNotes', 'decisionEntries']) {
    if (!Array.isArray(data[key])) continue
    for (const row of data[key]) {
      if (!row || typeof row !== 'object' || row.id) continue
      row.id = newId()
      changed = true
    }
  }
  return changed
}

export function locationConnectionRows(locations, resources, rootId, includeChildren) {
  const scope = new Set(rootId ? [rootId] : locations.map(location => location.id))
  if (rootId && includeChildren) {
    const children = new Map()
    for (const location of locations) {
      const rows = children.get(location.parentLocationId) || []
      rows.push(location.id)
      children.set(location.parentLocationId, rows)
    }
    for (const id of scope) {
      for (const child of children.get(id) || []) scope.add(child)
    }
  }
  const catalog = new Map(resources.map(resource => [resource.id, resource]))
  return locations.filter(location => scope.has(location.id)).flatMap(location =>
    [...new Set(location.resourceIds || [])].map(id => ({
      locationId: location.id,
      location: location.label,
      resourceId: id,
      ...(location.resourceRoles?.[id] ? { role: location.resourceRoles[id] } : {}),
      resource: catalog.get(id)?.label || 'Unavailable resource',
      type: catalog.get(id)?.type || '',
    })),
  )
}

export function attendanceSuggestion(foundation, roster) {
  if (!foundation.attendanceConfirmed) return null
  const present = new Set(foundation.attendance || [])
  return roster.filter(character => present.has(character.id)).map(character => character.id)
}

export async function saveMapLocations(locations, mapId, locationIds, save) {
  const selected = new Set(locationIds)
  if ([...selected].some(id => !locations.some(row => row.id === id && (!row.archived || row.mapIds?.includes(mapId))))) return false
  const changes = []
  for (const row of locations) {
    const previous = row.mapIds
    const existing = previous || []
    const ids = existing.filter((id, index) => id !== mapId || (selected.has(row.id) && existing.indexOf(id) === index))
    if (selected.has(row.id) && !ids.includes(mapId)) ids.push(mapId)
    if (ids.length === (previous || []).length && ids.every((id, index) => id === previous[index])) continue
    row.mapIds = ids
    changes.push({ row, previous, ids })
  }
  if (!changes.length) return true
  let saved = false
  try {
    saved = await save()
    return saved
  } finally {
    if (!saved) for (const { row, previous, ids } of changes) {
      if (row.mapIds !== ids) continue
      if (previous === undefined) delete row.mapIds
      else row.mapIds = previous
    }
  }
}

export function suggestedActualLogistics(data) {
  return Object.fromEntries([
    ['actualStartTime', data.startTime],
    ['actualDuration', data.duration],
    ['actualLocation', data.location],
  ].filter(([key, value]) => !String(data[key] ?? '').trim() && typeof value === 'string' && value.trim()))
}

export async function applyActualLogistics(data, save) {
  const suggestions = Object.entries(suggestedActualLogistics(data))
  if (!suggestions.length) return true
  const previous = new Map(suggestions.map(([key]) => [key, Object.hasOwn(data, key) ? [data[key]] : []]))
  for (const [key, value] of suggestions) data[key] = value
  let saved = false
  try {
    saved = await save()
    return saved
  } finally {
    if (!saved) {
      for (const [key, value] of suggestions) {
        if (data[key] !== value) continue
        const original = previous.get(key)
        if (original.length) data[key] = original[0]
        else delete data[key]
      }
    }
  }
}
