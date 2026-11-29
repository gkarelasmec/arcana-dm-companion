const evidence = {
  'Campaign introduction': ['campaignName', 'concept'],
  'World & setting presentation': ['worldNotes', 'region'],
  'Theme & tone discussion': ['tone', 'theme'],
  'Ruleset & allowed sources': ['edition'],
  'Character introductions': ['members'],
  'Party connections established': ['relationships'],
  'Content boundaries established': ['contentBoundaries'],
  'Session schedule agreed': ['startTime', 'days', 'location'],
  'Campaign premise introduced': ['premise', 'premiseNotes'],
  'Opening scenario discussed': ['opening', 'openingNarration'],
  'Session 1 preparation': ['tasks', 'prep1'],
}

export function discussionTopics(data, defaults) {
  return [...new Set([...defaults, ...(data.customTopics || [])])]
    .filter(title => !(data.hiddenTopics || []).includes(title))
    .map(title => ({
      title,
      discussed: (data.discussionDone || []).includes(title),
      available: (evidence[title] || []).some(key =>
        Array.isArray(data[key]) ? data[key].length > 0 : typeof data[key] === 'string' && Boolean(data[key].trim())),
    }))
}

export function reviseWorkspaceTask(tasks, action, value) {
  const task = tasks.find(row => row.id === value?.id)
  if (!task) return null
  if (action === 'deleteTask') return tasks.filter(row => row !== task)
  if (action === 'toggleTask') return tasks.map(row => row === task ? { ...row, status: value.done ? 'Completed' : 'Pending' } : row)
  if (action !== 'editTask' || typeof value.title !== 'string' || !value.title.trim()) return null
  const metadata = Object.fromEntries(['owner', 'due', 'priority'].filter(key => typeof value[key] === 'string').map(key => [key, value[key]]))
  return tasks.map(row => row === task ? { ...row, ...metadata, title: value.title.trim() } : row)
}
