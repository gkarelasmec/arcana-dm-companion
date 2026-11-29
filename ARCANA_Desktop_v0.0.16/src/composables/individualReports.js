export function individualReportSnapshots(roster, project) {
  const seen = new Set()
  const snapshots = []
  for (const character of roster) {
    if (typeof character.id !== 'string' || !character.id || ['dm', 'public'].includes(character.id) || seen.has(character.id)) continue
    seen.add(character.id)
    const safeName = String(character.name || 'Character').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 60)
    snapshots.push({
      filename: String(snapshots.length + 1).padStart(2, '0') + ' - ' + (safeName || 'Character') + '.docx',
      audience: character.id,
      html: project(character.id),
    })
  }
  return snapshots
}
