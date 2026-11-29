export async function reviewReferenceIssues(attachmentGroups, edges, endpoints, loadAsset) {
  const results = new Map()
  const issues = []
  for (const { ids, step, label } of attachmentGroups) {
    for (const id of ids) {
      if (!results.has(id)) results.set(id, Promise.resolve().then(() => loadAsset(id)).then(Boolean, () => false))
      if (!await results.get(id)) issues.push({ label: label + ' attachment unavailable (' + id + ')', step })
    }
  }
  for (const { id, a, b } of edges) {
    if (!endpoints.has(a) || !endpoints.has(b)) issues.push({ label: 'Relationship endpoint unavailable (' + id + ')', step: 8 })
  }
  return issues
}
