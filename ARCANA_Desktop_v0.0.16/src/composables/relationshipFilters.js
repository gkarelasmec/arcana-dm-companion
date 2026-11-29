export function filterRelationshipGraph(graph, filters, locationRows, normalize, arcIds = []) {
  let nodes = graph.nodes
  const edgeFields = ['type', 'status', 'visibility']
  const edges = graph.edges.filter(edge => edgeFields.every(field => !filters[field] || edge[field] === filters[field]))
  if (edgeFields.some(field => filters[field])) {
    const connected = new Set(edges.flatMap(edge => [edge.a, edge.b]))
    nodes = nodes.filter(node => connected.has(node.id))
  }
  if (filters.location) {
    const ids = new Set(locationRows.filter(row => !filters.locationRole || row.role === filters.locationRole).map(row => row.resourceId))
    nodes = nodes.filter(node => ids.has(node.id))
  }
  if (filters.arc) {
    const members = new Set(arcIds)
    nodes = nodes.filter(node => members.has(node.id))
  }
  if (filters.entityType) nodes = nodes.filter(node => node.kind === filters.entityType)
  if (filters.entity) {
    const neighbors = new Set([filters.entity])
    for (let i = 0; i < (filters.secondDegree ? 2 : 1); i++) {
      const current = new Set(neighbors)
      for (const edge of edges) {
        if (current.has(edge.a)) neighbors.add(edge.b)
        if (current.has(edge.b)) neighbors.add(edge.a)
      }
    }
    nodes = nodes.filter(node => neighbors.has(node.id))
  }
  const query = normalize(filters.query || '').trim()
  if (query) nodes = nodes.filter(node => normalize(node.name + ' ' + node.kind).includes(query))
  const shown = new Set(nodes.map(node => node.id))
  if (filters.autoLayout) {
    const columns = Math.max(1, Math.ceil(Math.sqrt(nodes.length)))
    nodes = nodes.map((node, index) => ({
      ...node, xy: [120 + (index % columns) * 190, 100 + Math.floor(index / columns) * 130],
    }))
  }
  return { nodes, edges: edges.filter(edge => shown.has(edge.a) && shown.has(edge.b)) }
}
