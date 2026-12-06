// Session clock rules, moved from the legacy engine (clockTick13, timeView13) in step 3. Pure: they read and
// update the live state object passed in, and take the current time as an argument.

export function advanceSessionClock(l, now = Date.now()) {
  let c = l.clock
  if (!['running', 'break'].includes(c.mode)) return
  let t = Math.max(c.anchor, now),
    dt = t - c.anchor
  if (c.mode === 'running') {
    c.active += dt
    if (l.scene) c.scenes[l.scene] = (c.scenes[l.scene] || 0) + dt
  } else {
    c.breakMs += dt
    if (c.breaks.length) c.breaks[c.breaks.length - 1].ms += dt
  }
  c.anchor = t
  c.checkpoint = t
}

export function sessionClockTotals(l, now = Date.now()) {
  let c = l.clock,
    dt = ['running', 'break'].includes(c.mode) ? Math.max(0, now - c.anchor) : 0
  return {
    active: c.active + (c.mode === 'running' ? dt : 0),
    breakMs: c.breakMs + (c.mode === 'break' ? dt : 0),
    scene: (c.scenes[l.scene] || 0) + (c.mode === 'running' && l.scene ? dt : 0),
  }
}
