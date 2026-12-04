// @vitest-environment node
// The campaigns and sessions stores (src/stores/campaigns.js, src/stores/sessions.js), the new campaign record
// (src/domain/campaign.js) and the last opened campaign (src/services/recentCampaign.js), which took over the engine's
// `cid`, `ui10.recent`, the campaign part of `setCampaign` and `newCampaign`'s record in step 4. Made-up data only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { computed, markRaw } from 'vue'
import {
  createCampaignRecord,
  summarizeForHome,
  summarizeForLibrary,
  summarizeForSessionList,
} from '../../src/domain/campaign.js'
import { connectEngine, engineEntry } from '../../src/legacy/engineEntries.js'
import { RECENT_CAMPAIGN_KEY, readRecentCampaign, writeRecentCampaign } from '../../src/services/recentCampaign.js'
import { useCampaignsStore } from '../../src/stores/campaigns.js'
import { useSessionsStore } from '../../src/stores/sessions.js'
import { useStorageStore } from '../../src/stores/storage.js'

const counter = () => {
  let n = 0
  return () => 'id-' + ++n
}

function memoryStorage(values = {}) {
  const calls = []
  return {
    calls,
    getItem: key => (calls.push(['get', key]), key in values ? values[key] : null),
    setItem: (key, value) => (calls.push(['set', key, value]), (values[key] = String(value))),
  }
}
const blocked = () => {
  throw Object.assign(Error('Access denied'), { name: 'SecurityError' })
}

// Stand-ins for the engine entry points the campaigns store's actions finish with (step 4, pull request 4). Each call is
// recorded with the open and remembered campaign and the stored campaign IDs at that moment.
function recordEngine(campaigns, storage) {
  const calls = []
  const state = () => [campaigns.currentId, campaigns.recentId, storage.database.campaigns.map(c => c.id).join()]
  connectEngine({
    showCampaign: () => calls.push(['showCampaign', ...state()]),
    showNewCampaign: id => calls.push(['showNewCampaign', id, ...state()]),
    saveAndRender: () => calls.push(['saveAndRender', ...state()]),
  })
  return calls
}
const disconnectEngine = () =>
  connectEngine({ showCampaign: undefined, showNewCampaign: undefined, saveAndRender: undefined })

const campaignRecord = (id, name, sessions) => ({ id, name, description: '', cover: '', sessions })
const sessionRecord = (id, number, status) => ({ id, number, title: 'Session ' + number, status, data: {} })

describe('new campaign record', () => {
  it('builds the campaign and its Session Zero as the engine did, campaign ID first', () => {
    const { campaign, session } = createCampaignRecord({ name: 'Φάρος · 灯台', description: 'Ένα νησί' }, counter())
    expect(campaign.sessions).toEqual([session])
    expect(campaign.sessions[0]).toBe(session)
    // Same keys in the same order as the engine's object literals, so the stored JSON is unchanged.
    expect(JSON.stringify(campaign)).toBe(
      '{"id":"id-1","name":"Φάρος · 灯台","description":"Ένα νησί","cover":"","sessions":[{"id":"id-2","number":0,' +
        '"title":"Session Zero","status":"Draft","data":{"campaignName":"Φάρος · 灯台","description":"Ένα νησί",' +
        '"edition":"D&D 2024"},"step":0,"visited":[]}]}',
    )
  })
})

describe('what the library and the main menu show', () => {
  const campaign = {
    id: 'c1',
    name: 'Φάρος · 灯台',
    description: 'Ένα νησί',
    cover: '',
    sessions: [sessionRecord('s0', 0, 'Completed'), sessionRecord('s1', 1, 'Draft'), sessionRecord('s2', 2, 'Planned')],
  }

  it('builds the library summary as the engine did: sessions without Session Zero, in the same key order', () => {
    expect(JSON.stringify(summarizeForLibrary({ ...campaign, demo: true }))).toBe(
      '{"id":"c1","name":"Φάρος · 灯台","cover":"","description":"Ένα νησί","demo":true,"ready":true,"sessionCount":2}',
    )
    expect(summarizeForLibrary(campaign)).toHaveProperty('demo', undefined)
  })

  it('builds the main menu summary from adventure sessions and exposes only the relevant session context', () => {
    const summary = summarizeForHome(campaign)
    expect(summary).toEqual({
      id: 'c1',
      name: campaign.name,
      sessionCount: 2,
      ready: true,
      nextSession: { number: 1, title: campaign.sessions[1].title, status: 'Draft' },
    })
    expect(Object.keys(summary)).toEqual(['id', 'name', 'sessionCount', 'ready', 'nextSession'])
    const paused = { ...sessionRecord('s3', 3, 'Paused'), data: { live13: { elapsed: 10 } } }
    expect(summarizeForHome({ ...campaign, sessions: [...campaign.sessions, paused] }).nextSession).toEqual({
      number: 3,
      title: paused.title,
      status: 'Paused',
    })
  })

  it('builds the sessions screen summary from the record, with what the lifecycle buttons read as a new object', () => {
    const live = { clock: {} }
    const snapshot = { resources: [] }
    const history = [{}]
    const record = sessionRecord('s2', 2, 'Paused')
    record.data = { live13: live, playSnapshot13: snapshot, runHistory14: history, report13: { recap: '' } }
    const summary = summarizeForSessionList(record)
    expect(summary).toEqual({
      id: 's2',
      number: 2,
      title: 'Session 2',
      status: 'Paused',
      live: true,
      hasReport: true,
      lifecycle: {
        id: 's2',
        status: 'Paused',
        data: { live13: live, playSnapshot13: snapshot, runHistory14: history },
      },
    })
    expect(summary.lifecycle).not.toBe(record)
    expect(summary.lifecycle.data).not.toBe(record.data)
    expect(summarizeForSessionList(sessionRecord('s3', 3, 'Draft'))).toMatchObject({ live: false, hasReport: false })
  })
})

describe('last opened campaign', () => {
  it('reads and writes the unchanged key', () => {
    const storage = memoryStorage({ [RECENT_CAMPAIGN_KEY]: 'c1' })
    expect(RECENT_CAMPAIGN_KEY).toBe('arcana.ui10.recent')
    expect(readRecentCampaign(() => storage)).toBe('c1')
    writeRecentCampaign('c2', () => storage)
    expect(storage.calls).toEqual([
      ['get', 'arcana.ui10.recent'],
      ['set', 'arcana.ui10.recent', 'c2'],
    ])
    expect(readRecentCampaign(() => memoryStorage())).toBe(null)
  })

  it('reads nothing and skips the write when localStorage is blocked', () => {
    expect(readRecentCampaign(blocked)).toBe(null)
    expect(() => writeRecentCampaign('c1', blocked)).not.toThrow()
  })

  // Reading the `localStorage` global itself throws when the browser blocks storage, so the default looks it up on
  // each call, inside the try.
  it('looks up localStorage on each call by default, and treats a blocked global as blocked', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    const use = value => Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...value })
    try {
      const first = memoryStorage({ [RECENT_CAMPAIGN_KEY]: 'c1' })
      use({ value: first })
      expect(readRecentCampaign()).toBe('c1')
      const second = memoryStorage({ [RECENT_CAMPAIGN_KEY]: 'c2' })
      use({ value: second })
      expect(readRecentCampaign()).toBe('c2')
      writeRecentCampaign('c3')
      expect([first.calls.length, second.calls.at(-1)]).toEqual([1, ['set', RECENT_CAMPAIGN_KEY, 'c3']])
      use({ get: blocked })
      expect(readRecentCampaign()).toBe(null)
      expect(() => writeRecentCampaign('c4')).not.toThrow()
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
      else delete globalThis.localStorage
    }
  })
})

describe('campaigns store', () => {
  let storage
  let campaigns
  let engine
  beforeEach(() => {
    setActivePinia(createPinia())
    storage = useStorageStore()
    storage.database = markRaw({
      campaigns: [
        campaignRecord('c1', 'Harbor', [sessionRecord('s0', 0, 'Completed'), sessionRecord('s1', 1, 'Draft')]),
        campaignRecord('c2', 'Mire', [sessionRecord('z0', 0, 'Draft')]),
      ],
    })
    campaigns = useCampaignsStore()
    engine = recordEngine(campaigns, storage)
  })
  afterEach(disconnectEngine)

  it('starts with no open or remembered campaign, and loads the remembered one when asked', () => {
    expect([campaigns.currentId, campaigns.recentId, campaigns.current, campaigns.recent]).toEqual([
      null,
      null,
      null,
      null,
    ])
    campaigns.loadRecent({ read: () => 'c2' })
    expect([campaigns.recentId, campaigns.recent?.name]).toEqual(['c2', 'Mire'])
  })

  it('opens a campaign: remembers it, resets the engine views first, makes it current, then lets the engine show it', () => {
    const writes = []
    const seen = []
    campaigns.setOpenHook(id => seen.push([id, campaigns.currentId, campaigns.recentId]))
    campaigns.open('c2', { write: id => writes.push(id) })
    expect([campaigns.currentId, campaigns.recentId, writes, seen]).toEqual(['c2', 'c2', ['c2'], [['c2', null, 'c2']]])
    expect(engine).toEqual([['showCampaign', 'c2', 'c2', 'c1,c2']])
    expect(campaigns.current.name).toBe('Mire')
  })

  it("doesn't remember a campaign that isn't in the database, but still opens it", () => {
    const writes = []
    const seen = []
    campaigns.setOpenHook(id => seen.push(id))
    campaigns.open('missing', { write: id => writes.push(id) })
    expect([campaigns.currentId, campaigns.recentId, writes, seen, campaigns.current]).toEqual([
      'missing',
      null,
      [],
      ['missing'],
      null,
    ])
    expect(engine).toEqual([['showCampaign', 'missing', null, 'c1,c2']])
  })

  it('creates a campaign with Session Zero, makes it current without remembering it, then lets the engine show it', () => {
    const { campaign, session } = campaigns.create({ name: 'New', description: 'Short' }, { newId: counter() })
    expect(storage.database.campaigns.at(-1)).toBe(campaign)
    expect([campaign.id, session.id, session.number, campaigns.currentId, campaigns.recentId]).toEqual([
      'id-1',
      'id-2',
      0,
      'id-1',
      null,
    ])
    expect(engine).toEqual([['showNewCampaign', 'id-2', 'id-1', null, 'c1,c2,id-1']])
  })

  it('removes a campaign, leaves the current and remembered IDs as they are, then lets the engine save and show', () => {
    campaigns.open('c1', { write() {} })
    const database = storage.database
    campaigns.remove('c1')
    expect(engine.at(-1)).toEqual(['saveAndRender', 'c1', 'c1', 'c2'])
    expect(storage.database).toBe(database)
    expect(storage.database.campaigns.map(campaign => campaign.id)).toEqual(['c2'])
    expect([campaigns.currentId, campaigns.recentId, campaigns.current, campaigns.recent]).toEqual([
      'c1',
      'c1',
      null,
      null,
    ])
  })

  it('removes every campaign with the ID, as the filter did', () => {
    storage.database.campaigns.push(campaignRecord('c1', 'Harbor copy', []))
    campaigns.remove('c1')
    expect(storage.database.campaigns.map(campaign => campaign.name)).toEqual(['Mire'])
  })

  it('gives screens fresh copies after each save request, so changes made in place show', () => {
    campaigns.open('c1', { write() {} })
    const name = computed(() => campaigns.current?.name)
    const count = computed(() => campaigns.list.length)
    expect([name.value, count.value]).toEqual(['Harbor', 2])
    storage.database.campaigns[0].name = 'Harbor renamed'
    storage.database.campaigns.push(campaignRecord('c3', 'Third', []))
    storage.revision++
    expect([name.value, count.value]).toEqual(['Harbor renamed', 3])
    expect(campaigns.current).not.toBe(storage.database.campaigns[0])
    expect(campaigns.list).not.toBe(storage.database.campaigns)
    // Only the top level is copied: the records inside are the stored objects (see the store's header comment).
    expect(campaigns.list[0]).toBe(storage.database.campaigns[0])
    expect(campaigns.current.sessions).toBe(storage.database.campaigns[0].sessions)
  })

  it('gives the screens summaries built from the stored records, updated after each save request', () => {
    const library = computed(() => campaigns.libraryList.map(campaign => campaign.name + ':' + campaign.sessionCount))
    const home = computed(() => campaigns.homeRecent)
    expect([library.value, home.value]).toEqual([['Harbor:1', 'Mire:0'], null])
    campaigns.loadRecent({ read: () => 'c2' })
    expect(home.value).toEqual({ id: 'c2', name: 'Mire', sessionCount: 0, ready: false })
    storage.database.campaigns[1].sessions[0].status = 'Completed'
    storage.database.campaigns[1].sessions.push(sessionRecord('z1', 1, 'Draft'))
    storage.revision++
    expect([library.value, home.value.ready, home.value.sessionCount]).toEqual([['Harbor:1', 'Mire:1'], true, 1])
    storage.database.campaigns = storage.database.campaigns.filter(campaign => campaign.id !== 'c2')
    storage.revision++
    expect([library.value, home.value]).toEqual([['Harbor:1'], null])
  })
})

describe('sessions store', () => {
  let storage
  let campaigns
  let sessions
  beforeEach(() => {
    setActivePinia(createPinia())
    storage = useStorageStore()
    storage.database = markRaw({
      campaigns: [
        campaignRecord('c1', 'Harbor', [sessionRecord('s0', 0, 'Completed'), sessionRecord('s1', 1, 'Draft')]),
        campaignRecord('c2', 'Mire', [sessionRecord('z0', 0, 'Draft')]),
      ],
    })
    campaigns = useCampaignsStore()
    sessions = useSessionsStore()
    recordEngine(campaigns, storage)
  })
  afterEach(() => {
    connectEngine({ newSession: undefined, openSession: undefined })
    disconnectEngine()
  })

  it("reads the open campaign's sessions, Session Zero and readiness", () => {
    expect([sessions.list, sessions.sessionZero, sessions.isReady]).toEqual([[], null, false])
    campaigns.open('c1', { write() {} })
    expect(sessions.list.map(session => session.id)).toEqual(['s0', 's1'])
    expect([sessions.sessionZero.id, sessions.isReady]).toEqual(['s0', true])
    campaigns.open('c2', { write() {} })
    expect([sessions.list.length, sessions.sessionZero.id, sessions.isReady]).toEqual([1, 'z0', false])
  })

  it('follows changes made in place after a save request', () => {
    campaigns.open('c2', { write() {} })
    const ready = computed(() => sessions.isReady)
    const count = computed(() => sessions.list.length)
    expect([ready.value, count.value]).toEqual([false, 1])
    const campaign = storage.database.campaigns[1]
    campaign.sessions[0].status = 'Completed'
    campaign.sessions.push(sessionRecord('z1', 1, 'Draft'))
    storage.revision++
    expect([ready.value, count.value, sessions.sessionZero.status]).toEqual([true, 2, 'Completed'])
  })

  it('gives a fresh Session Zero copy after a save request, so a screen reading it sees the change', () => {
    campaigns.open('c2', { write() {} })
    const status = computed(() => sessions.sessionZero?.status)
    expect(status.value).toBe('Draft')
    const zero = storage.database.campaigns[1].sessions[0]
    zero.status = 'Completed'
    storage.revision++
    expect(status.value).toBe('Completed')
    expect(sessions.sessionZero).not.toBe(zero)
    // Only the top level is copied: the sessions in the list are the stored objects (see the store's header comment).
    expect(sessions.list[0]).toBe(zero)
  })

  it("calls the engine's current entry points to add and open sessions", () => {
    const calls = []
    connectEngine({ newSession: () => calls.push(['new']), openSession: id => calls.push(['open', id]) })
    sessions.create()
    sessions.open('s1')
    connectEngine({ openSession: id => calls.push(['open again', id]) })
    sessions.open('s1')
    expect(calls).toEqual([['new'], ['open', 's1'], ['open again', 's1']])
  })

  it('starts, resumes and shows the report through the engine, passing on what the engine returns', async () => {
    const calls = []
    connectEngine({
      startSession: id => calls.push(['start', id]),
      resumeSession: async id => (calls.push(['resume', id]), 'resumed'),
      showReport: id => calls.push(['report', id]),
    })
    sessions.start('s1')
    expect(await sessions.resume('s2')).toBe('resumed')
    sessions.showReport('s3')
    expect(calls).toEqual([
      ['start', 's1'],
      ['resume', 's2'],
      ['report', 's3'],
    ])
    connectEngine({ startSession: undefined, resumeSession: undefined, showReport: undefined })
  })

  it('returns only a planned session to Draft, then lets the engine save and show the screen', () => {
    const calls = []
    connectEngine({ saveAndRender: () => calls.push(campaigns.current.sessions.map(s => s.status).join()) })
    campaigns.open('c1', { write() {} })
    const harbor = storage.database.campaigns[0]
    harbor.sessions.push(sessionRecord('s2', 2, 'Planned'))
    sessions.returnToDraft('s1')
    sessions.returnToDraft('missing')
    expect(calls).toEqual([])
    sessions.returnToDraft('s2')
    expect(calls).toEqual(['Completed,Draft,Draft'])
    expect(harbor.sessions[2].status).toBe('Draft')
  })

  it('lists the summaries for the sessions screen, updated after each save request', () => {
    campaigns.open('c2', { write() {} })
    const statuses = computed(() => sessions.listSummaries.map(s => s.id + ':' + s.status))
    expect(statuses.value).toEqual(['z0:Draft'])
    storage.database.campaigns[1].sessions[0].status = 'Completed'
    storage.revision++
    expect(statuses.value).toEqual(['z0:Completed'])
  })

  it("throws a clear error when the engine hasn't registered an entry point", () => {
    expect(() => sessions.create()).toThrow('The engine has no entry point "newSession".')
    expect(() => engineEntry('openSession')).toThrow('The engine has no entry point "openSession".')
  })
})
