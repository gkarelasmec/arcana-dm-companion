// The active transaction owns its outcome. A deadline only changes the status.
export function createSaveQueue({ snapshot, write, onState, onEvent = () => {}, overdueMs = 5000 }) {
  let revision = 0
  let confirmed = 0
  let active = null
  let pending = null

  function request() {
    revision++
    if (!pending) {
      let resolve
      const promise = new Promise(done => { resolve = done })
      pending = { promise, resolve }
    }
    pending.revision = revision
    const result = pending.promise
    onEvent('save-request', 0, revision, active ? 2 : 1)
    if (!active) {
      // Reserve the slot before starting so requests in the same turn share a snapshot.
      active = {}
      onState('saving')
      queueMicrotask(drain)
    } else if (!active.delayed) onState('saving')
    return result
  }

  async function drain() {
    const batch = pending
    active = batch
    pending = null
    const start = performance.now()
    const timer = setTimeout(() => {
      active.delayed = true
      onEvent('save-overdue', performance.now() - start, batch.revision, pending ? 2 : 1)
      onState('delayed')
    }, overdueMs)
    let saved = false
    try {
      await write(snapshot(), batch.revision)
      confirmed = batch.revision
      saved = true
    } catch {
      // A failed write leaves the current data dirty for retry.
    } finally {
      clearTimeout(timer)
      batch.resolve(saved)
      active = null
      onEvent(saved ? 'save-confirmed' : 'save-failed', performance.now() - start, batch.revision, pending ? 1 : 0)
      if (pending) {
        active = {}
        onState('saving')
        // Let callers roll back failed operations before an unsent snapshot is taken.
        setTimeout(drain, 0)
      } else onState(saved ? 'saved' : 'failed')
    }
  }

  return { request, isDirty: () => revision !== confirmed }
}
