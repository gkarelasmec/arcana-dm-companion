// Named entry points into the legacy engine, for stores and Vue code (step 4). Part of the temporary adapter: the
// engine registers them through src/legacy/adapter.js, and stores call them here, so no store imports the adapter and
// no import cycle forms. Each entry looks up the engine's current function when it's called, so later engine layers
// that replace a function still apply. Deleted with the engine in step 11.

const entries = {}

/** Called by the engine at boot with its entry points, by name. */
export function connectEngine(named) {
  Object.assign(entries, named)
}

/** The engine's entry point with this name. Throws if the engine hasn't registered it. */
export function engineEntry(name) {
  const entry = entries[name]
  if (!entry) throw Error(`The engine has no entry point "${name}".`)
  return entry
}
