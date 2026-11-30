// Combat rules, moved from the legacy engine (sorted18, nextCombat21, resetTurn23, advanceTurn24, damageCalc23)
// in step 3. Pure: they read and update the combat object passed in. Stored property names (economy23,
// lastTurnRound24) are kept as they are, because saved sessions use them.

export function sortByInitiative(c) {
  return [...c.units].sort((a, b) => (b.initiative ?? -999) - (a.initiative ?? -999))
}

export function findNextCombatant(c) {
  let ordered = sortByInitiative(c),
    i = ordered.findIndex(u => u.id === c.turn)
  if (!ordered.length) return null
  for (let step = 1; step <= ordered.length; step++) {
    let index = (i + step) % ordered.length,
      u = ordered[index]
    if (!u.defeated) return { unit: u, wrap: i >= 0 && i + step >= ordered.length }
  }
  return null
}

export function resetTurnEconomy(c, id) {
  let u = c.units.find(x => x.id === id)
  if (u) {
    u.economy23 = { action: false, bonus: false, reaction: false, moved: 0 }
    u.lastTurnRound24 = c.round
  }
}

export function advanceTurn(c, next, manual = false) {
  let old = c.units.find(x => x.id === c.turn)
  if (manual && old?.id === next.unit.id) return false
  if (old && old.lastTurnRound24 === undefined) old.lastTurnRound24 = c.round
  if (next.wrap) c.round++
  let u = c.units.find(x => x.id === next.unit.id)
  if (!u) return false
  if (!manual || u.lastTurnRound24 !== c.round) resetTurnEconomy(c, u.id)
  c.turn = u.id
  return true
}

export function applyHitPointChange(c, n, damage) {
  let temp = Math.max(0, c.temp || 0)
  if (!damage) return { hp: Math.min(c.maxHP, c.hp + n), temp }
  let used = Math.min(temp, n)
  return { hp: Math.max(0, c.hp - (n - used)), temp: temp - used }
}
