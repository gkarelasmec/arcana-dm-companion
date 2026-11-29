export function reportPreferenceKey(sessionId, audience) {
  return 'arcana.reportStudio.sections.' + JSON.stringify([sessionId, audience])
}

export function selectedReportSections(sections, excluded) {
  const hidden = new Set(Array.isArray(excluded) ? excluded : [])
  return sections.filter(section => !section.key || !hidden.has(section.key))
}

export function readReportExclusions(storage, sessionId, audience) {
  try {
    const value = JSON.parse(storage.getItem(reportPreferenceKey(sessionId, audience)) || '[]')
    return Array.isArray(value) ? value.filter(key => typeof key === 'string') : []
  } catch {
    return []
  }
}

export function numberReportSection(section, position) {
  const heading = section.querySelector('h3')
  if (heading) heading.textContent = position + '. ' + heading.textContent
  section.querySelectorAll('[data-report-group]').forEach((group, index) => {
    const label = group.textContent.trim()
    group.textContent = position + '.' + (index + 1) + (label ? ' ' + label : '')
  })
}
