// Catalog projections expose existing identities without creating entities or granting access.
export function campaignResourceCatalog(groups) {
  const entries = new Map()
  for (const group of groups) {
    for (const item of group.rows) {
      if (typeof item.id !== 'string' || !item.id || entries.has(item.id)) continue
      entries.set(item.id, { id: item.id, label: group.label(item), type: group.type(item) })
    }
  }
  return entries
}
