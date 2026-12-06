// Character sheet rules, moved from the legacy engine (mergePools25, mergeSheet25) in step 3. Pure.

// Same copy as the engine uses: a JSON round trip.
const cloneData = x => JSON.parse(JSON.stringify(x))

export function mergeSlotPools(old = [], incoming = []) {
  let pools = old.map(p => cloneData(p))
  for (let p of incoming) {
    let existing = pools.find(q => q.kind === p.kind && q.level === p.level)
    if (!existing) pools.push(cloneData(p))
    else if (existing.used === null && existing.total === p.total && Number.isInteger(p.used)) existing.used = p.used
  }
  return pools
}

export function mergeImportedSheet(old = {}, f) {
  let spells = Array.isArray(old.spells) && old.spells.length ? cloneData(old.spells) : cloneData(f.spells || []),
    slots = mergeSlotPools(old.slots || [], f.slots || [])
  return {
    ...cloneData(old),
    speed: old.speed ?? f.speed ?? null,
    spells,
    slots,
    source:
      old.source && old.source !== 'DM confirmed'
        ? old.source
        : f.spells?.length || f.slots?.length || f.speed !== undefined
          ? 'Character sheet · auto'
          : 'DM confirmed',
  }
}
