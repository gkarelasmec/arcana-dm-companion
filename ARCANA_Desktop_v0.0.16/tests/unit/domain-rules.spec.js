// @vitest-environment node
// Rules moved from the legacy engine to src/domain in step 3. These pin their current behavior, including edge cases
// the older tests/engine-regression.test.cjs doesn't cover. Made-up data only.
import { describe, expect, it } from 'vitest'
import {
  advanceTurn,
  applyHitPointChange,
  findNextCombatant,
  resetTurnEconomy,
  sortByInitiative,
} from '../../src/domain/combat.js'
import { advanceSessionClock, sessionClockTotals } from '../../src/domain/sessionClock.js'
import { mergeImportedSheet, mergeSlotPools } from '../../src/domain/characterSheet.js'

const unit = (id, initiative, extra = {}) => ({ id, initiative, ...extra })

describe('combat', () => {
  it('sorts by initiative, highest first, units without initiative last, without changing the input', () => {
    const units = [unit('a', 5), unit('b'), unit('c', 18)]
    const combat = { units }
    expect(sortByInitiative(combat).map(u => u.id)).toEqual(['c', 'a', 'b'])
    expect(units.map(u => u.id)).toEqual(['a', 'b', 'c'])
  })

  it('finds the next combatant, skipping defeated ones and reporting a new round', () => {
    const combat = { turn: 'c', units: [unit('a', 20), unit('b', 15, { defeated: true }), unit('c', 10)] }
    expect(findNextCombatant(combat)).toEqual({ unit: combat.units[0], wrap: true })
    expect(findNextCombatant({ ...combat, turn: 'a' }).unit.id).toBe('c')
    expect(findNextCombatant({ turn: null, units: [] })).toBeNull()
    expect(findNextCombatant({ turn: 'a', units: [unit('a', 5, { defeated: true })] })).toBeNull()
  })

  it('resets the turn economy and records the round', () => {
    const combat = { round: 3, units: [unit('a', 5, { economy23: { action: true, moved: 30 } })] }
    resetTurnEconomy(combat, 'a')
    expect(combat.units[0]).toMatchObject({
      economy23: { action: false, bonus: false, reaction: false, moved: 0 },
      lastTurnRound24: 3,
    })
    expect(() => resetTurnEconomy(combat, 'missing')).not.toThrow()
  })

  it('does not advance manually to the unit whose turn it is', () => {
    const combat = { round: 1, turn: 'a', units: [unit('a', 20)] }
    expect(advanceTurn(combat, { unit: combat.units[0], wrap: false }, true)).toBe(false)
    expect(combat.round).toBe(1)
  })

  it('applies damage through temporary hit points and caps healing at the maximum', () => {
    expect(applyHitPointChange({ hp: 5, maxHP: 20, temp: 0 }, 9, true)).toEqual({ hp: 0, temp: 0 })
    expect(applyHitPointChange({ hp: 18, maxHP: 20, temp: 3 }, 9, false)).toEqual({ hp: 20, temp: 3 })
    expect(applyHitPointChange({ hp: 10, maxHP: 20, temp: -4 }, 2, true)).toEqual({ hp: 8, temp: 0 })
  })
})

describe('session clock', () => {
  const live = mode => ({
    scene: 's1',
    clock: { mode, anchor: 1000, checkpoint: 0, active: 100, breakMs: 50, scenes: {}, breaks: [{ ms: 0 }] },
  })

  it('adds elapsed time to active play and the current scene while running', () => {
    const l = live('running')
    advanceSessionClock(l, 4000)
    expect(l.clock).toMatchObject({ active: 3100, anchor: 4000, checkpoint: 4000, scenes: { s1: 3000 } })
  })

  it('adds elapsed time to the break and its last entry during a break', () => {
    const l = live('break')
    advanceSessionClock(l, 2000)
    expect(l.clock).toMatchObject({ active: 100, breakMs: 1050, breaks: [{ ms: 1000 }] })
  })

  it('ignores time while suspended, and never counts backwards', () => {
    const suspended = live('suspended')
    advanceSessionClock(suspended, 9000)
    expect(suspended.clock.active).toBe(100)
    const early = live('running')
    advanceSessionClock(early, 500)
    expect(early.clock.active).toBe(100)
  })

  it('reports totals without changing the state', () => {
    const l = live('running')
    expect(sessionClockTotals(l, 1500)).toEqual({ active: 600, breakMs: 50, scene: 500 })
    expect(l.clock.active).toBe(100)
  })
})

describe('character sheet merge', () => {
  it('fills an unknown used count from the import but keeps a known one', () => {
    const old = [
      { kind: 'Spell', level: 1, total: 4, used: null },
      { kind: 'Spell', level: 2, total: 3, used: 2 },
    ]
    const incoming = [
      { kind: 'Spell', level: 1, total: 4, used: 1 },
      { kind: 'Spell', level: 2, total: 3, used: 0 },
      { kind: 'Pact', level: 1, total: 2, used: 0 },
    ]
    expect(mergeSlotPools(old, incoming).map(p => p.used)).toEqual([1, 2, 0])
    expect(old[0].used).toBeNull()
  })

  it('marks the source as imported only when the sheet brought data, and keeps a DM-set source', () => {
    expect(mergeImportedSheet({}, { spells: [{ name: 'Light' }] }).source).toBe('Character sheet · auto')
    expect(mergeImportedSheet({}, {}).source).toBe('DM confirmed')
    expect(mergeImportedSheet({ source: 'Imported by DM' }, { speed: 30 }).source).toBe('Imported by DM')
  })
})
