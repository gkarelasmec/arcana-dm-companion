const capacity = 128
const events = []
let enabled = false

export function enablePersistenceDiagnostics() {
  if (enabled) return
  enabled = true
  let previous = performance.now()
  setInterval(() => {
    const now = performance.now()
    const delay = now - previous - 1000
    previous = now
    if (delay >= 100) persistenceEvent('renderer-delay', delay)
  }, 1000)
  Object.defineProperty(window, 'arcanaPersistenceDiagnostics', {
    value: () => events.map(event => ({ ...event })),
  })
}

export function persistenceEvent(event, duration = 0, revision = 0, depth = 0) {
  if (!enabled) return
  if (events.length === capacity) events.shift()
  const entry = { event, ms: Math.round(duration), revision, depth, at: Math.round(performance.now()) }
  events.push(entry)
}

export function measurePersistence(event, operation) {
  if (!enabled) return operation()
  const start = performance.now()
  try {
    return operation()
  } finally {
    persistenceEvent(event, performance.now() - start)
  }
}
