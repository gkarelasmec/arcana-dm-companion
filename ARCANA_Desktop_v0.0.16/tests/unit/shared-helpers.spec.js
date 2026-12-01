// Helpers moved from the legacy engine in step 4 (uid, zero, ready). These pin their current behavior. Made-up data
// only.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createId } from '../../src/services/ids.js'
import { isCampaignReady, sessionZeroOf } from '../../src/domain/campaign.js'

describe('createId', () => {
  afterEach(() => vi.unstubAllGlobals())

  it("uses the page's Web Crypto, looked up on each call", () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'first' })
    expect(createId()).toBe('first')
    vi.stubGlobal('crypto', { randomUUID: () => 'second' })
    expect(createId()).toBe('second')
  })

  it('falls back to a time-and-random ID without Web Crypto or randomUUID (a non-secure page)', () => {
    vi.spyOn(Date, 'now').mockReturnValue(36 ** 3)
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    try {
      vi.stubGlobal('crypto', undefined)
      expect(createId()).toBe('1000' + (0.5).toString(36).slice(2))
      vi.stubGlobal('crypto', {})
      expect(createId()).toBe('1000' + (0.5).toString(36).slice(2))
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('gives different IDs on each call', () => {
    const ids = new Set(Array.from({ length: 50 }, () => createId()))
    expect(ids.size).toBe(50)
  })
})

describe('campaign rules', () => {
  const session = (id, number, status) => ({ id, number, status })

  it('finds Session Zero, the first session numbered 0, in any order', () => {
    const campaign = {
      sessions: [session('two', 2, 'Planned'), session('zero', 0, 'Draft'), session('again', 0, 'Completed')],
    }
    expect(sessionZeroOf(campaign).id).toBe('zero')
    expect(sessionZeroOf({ sessions: [session('one', 1, 'Completed')] })).toBeUndefined()
    expect(sessionZeroOf({ sessions: [session('text', '0', 'Completed')] })).toBeUndefined()
  })

  it('is ready only when Session Zero is completed, with the exact stored status', () => {
    expect(isCampaignReady({ sessions: [session('zero', 0, 'Completed'), session('one', 1, 'Draft')] })).toBe(true)
    expect(isCampaignReady({ sessions: [session('zero', 0, 'Draft')] })).toBe(false)
    expect(isCampaignReady({ sessions: [session('zero', 0, 'completed')] })).toBe(false)
    expect(isCampaignReady({ sessions: [session('one', 1, 'Completed')] })).toBe(false)
    expect(isCampaignReady({ sessions: [] })).toBe(false)
  })

  it('throws, as before, for a campaign without a session list', () => {
    expect(() => sessionZeroOf({})).toThrow(TypeError)
    expect(() => isCampaignReady(undefined)).toThrow(TypeError)
  })
})
