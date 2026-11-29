export const worldMapAccept = '.png,.jpg,.jpeg,.webp,.pdf'
export const mapKey = map => map.mapId || map.id
export const isWorldMap = file => file && file.size > 0 && /\.(png|jpe?g|webp|pdf)$/i.test(file.name)

// Restored campaigns get fresh blob IDs. Keep logical map IDs local to the campaign.
export function preserveMapKeys(campaign) {
  for (const session of campaign.sessions) {
    const maps = session.data?.worldMapFiles
    if (!Array.isArray(maps)) continue
    for (const map of maps) {
      if (map && typeof map.id === 'string' && !map.mapId) map.mapId = map.id
    }
  }
}

// The attachment ID addresses immutable bytes. A map keeps its own identity when those bytes change.
export async function editWorldMap(data, key, change, { store, save }) {
  const previous = data.worldMapFiles
  if (!Array.isArray(previous)) return null
  const index = previous.findIndex(map => mapKey(map) === key)
  if (index < 0) return null
  const current = previous[index]
  const next = previous.slice()

  if (change.type === 'remove') {
    next.splice(index, 1)
  } else if (change.type === 'details') {
    const mapName = change.name.trim()
    if (!mapName) return null
    next[index] = { ...current, mapName, category: change.category.trim() }
  } else if (change.type === 'replace' && isWorldMap(change.file)) {
    const attachment = await store(change.file)
    if (data.worldMapFiles !== previous) return null
    next[index] = { ...current, ...attachment, mapId: key, mapName: current.mapName || current.name }
  } else {
    return null
  }

  data.worldMapFiles = next
  let saved = false
  try {
    saved = await save()
    return saved ? next : null
  } finally {
    if (!saved && data.worldMapFiles === next) data.worldMapFiles = previous
  }
}

// Preparation retains the attachment revision chosen by the DM. Multiple sessions
// select the same campaign resource, and the file still points at the same blob.
export async function assignWorldMap({ library, sessionData, map, newId, save }) {
  if (!map || !isWorldMap(map) || /\.pdf$/i.test(map.name)) return null
  const key = mapKey(map)
  let resource = library.find(row => row.kind === 'map' && row.worldMapId === key && row.files?.[0]?.id === map.id)
  const created = !resource
  if (created) {
    const { id, name, type, size } = map
    resource = {
      id: newId(), kind: 'map', worldMapId: key, name: map.mapName || name,
      type: 'Battle Map', notes: '', links: [], details: {}, files: [{ id, name, type, size }],
    }
    library.push(resource)
  }
  const previous = sessionData.selected4
  const excluded = sessionData.excluded7
  const rejected = sessionData.carryRejected5
  sessionData.selected4 = [...new Set([...(previous || []), resource.id])]
  sessionData.excluded7 = (excluded || []).filter(id => id !== resource.id)
  sessionData.carryRejected5 = (rejected || []).filter(id => id !== resource.id)
  let saved = false
  try {
    saved = await save()
    return saved ? resource : null
  } finally {
    if (!saved) {
      if (created) library.splice(library.indexOf(resource), 1)
      for (const [key, value] of Object.entries({ selected4: previous, excluded7: excluded, carryRejected5: rejected })) {
        if (value === undefined) delete sessionData[key]
        else sessionData[key] = value
      }
    }
  }
}
