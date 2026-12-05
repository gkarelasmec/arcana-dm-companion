// The sessions screen (src/features/library/CampaignSessions.vue). Since step 4, pull request 5, it reads the campaigns
// and sessions stores instead of props, and its buttons call sessions store actions, which reach the engine through
// entry points (stand-ins here). Made-up data only.
import { createVuetify } from 'vuetify'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { markRaw } from 'vue'
import CampaignSessions from '../../src/features/library/CampaignSessions.vue'
import { connectEngine } from '../../src/legacy/engineEntries.js'
import { useCampaignsStore } from '../../src/stores/campaigns.js'
import { useStorageStore } from '../../src/stores/storage.js'

const session = (number, title, status, data = {}) => ({ id: `s${number}`, number, title, status, data })
const entries = [
  'showCampaign',
  'openSession',
  'newSession',
  'saveAndRender',
  'startSession',
  'resumeSession',
  'showReport',
]

let storage
let calls
let wrapper
beforeEach(() => {
  setActivePinia(createPinia())
  storage = useStorageStore()
  storage.database = markRaw({
    campaigns: [
      {
        id: 'c1',
        name: 'Lantern Coast',
        description: 'A made-up coast.',
        cover: '',
        sessions: [
          session(3, 'The Last Lamp', 'Draft'),
          session(0, 'Session Zero', 'Completed'),
          session(2, 'Low Tide', 'Paused', { live13: {}, playSnapshot13: {}, runHistory14: [{}, {}] }),
          session(1, 'Arrival', 'Planned'),
          session(4, 'Ebb', 'Completed', { report13: {} }),
          session(5, 'Slack Water', 'Paused'),
          session(6, 'Neap', 'Planned', { report13: {} }),
        ],
      },
    ],
  })
  calls = []
  connectEngine(Object.fromEntries(entries.map(name => [name, (...args) => calls.push([name, ...args])])))
  useCampaignsStore().open('c1', { write() {} })
  calls = []
})
afterEach(() => {
  wrapper?.unmount()
  connectEngine(Object.fromEntries(entries.map(name => [name, undefined])))
})

const render = () => (wrapper = mount(CampaignSessions, { global: { plugins: [createVuetify()] } }))
const titles = screen => screen.findAll('.sessionrow h3').map(heading => heading.text())
const row = (screen, title) => screen.findAll('.sessionrow').find(item => item.find('h3').text() === title)
const button = (scope, name) => scope.findAll('button').find(item => item.text().includes(name))
const zero = () => storage.database.campaigns[0].sessions[1]

describe('CampaignSessions', () => {
  it('shows the open campaign and orders its sessions by number', () => {
    const screen = render()
    expect(screen.find('h1').text()).toBe('Lantern Coast')
    expect(screen.text()).toContain('A made-up coast.')
    expect(titles(screen)).toEqual([
      'Session Zero',
      'Arrival',
      'Low Tide',
      'The Last Lamp',
      'Ebb',
      'Slack Water',
      'Neap',
    ])
  })

  it('blocks new sessions until the campaign foundation is ready, and follows a change after a save', async () => {
    zero().status = 'Draft'
    storage.revision++
    const screen = render()

    expect(button(screen, 'New Session').element.disabled).toBe(true)
    expect(screen.text()).toContain('Complete Session Zero before creating Session 1.')

    zero().status = 'Completed'
    storage.revision++
    await flushPromises()

    expect(button(screen, 'New Session').element.disabled).toBe(false)
    await button(screen, 'New Session').trigger('click')
    expect(calls).toEqual([['newSession']])
  })

  it('shows a planned session when there is no adventure draft and never starts it on display', async () => {
    const screen = render()
    const campaign = storage.database.campaigns[0]
    campaign.sessions = campaign.sessions.filter(session => session.status !== 'Draft')
    storage.revision++
    await flushPromises()
    expect(screen.text()).toContain('5 adventure sessions')
    const summary = screen.get('[aria-label="Session preparation summary"]')
    expect(summary.text()).toContain('Next planned session')
    expect(summary.text()).toContain('Arrival')
    await button(summary, 'Review session plan').trigger('click')
    expect(calls).toContainEqual(['openSession', 's1'])
  })

  it('offers start, resume, report and replay according to the session state', () => {
    const screen = render()
    const arrival = row(screen, 'Arrival')
    const tide = row(screen, 'Low Tide')
    const lamp = row(screen, 'The Last Lamp')
    const ebb = row(screen, 'Ebb')

    expect([button(arrival, 'Start Session'), button(arrival, 'Return to Draft')].every(Boolean)).toBe(true)
    expect(arrival.find('[data-draft5="s1"]').exists()).toBe(true)
    expect(button(tide, 'Resume Session')).toBeTruthy()
    expect(tide.find('[data-replay14="s2"]').exists()).toBe(true)
    expect(button(tide, 'Run history (2)')).toBeTruthy()
    expect(tide.find('[data-open-s="s2"]').attributes('hidden')).toBeDefined()
    expect([button(lamp, 'Start Session'), button(lamp, 'Resume Session')]).toEqual([undefined, undefined])
    expect(button(ebb, 'Session Report')).toBeTruthy()
    expect(button(ebb, 'Recorded recap').classes()).not.toContain('primary')
    // Paused without live play: nothing to resume, and the session opens as usual.
    const slack = row(screen, 'Slack Water')
    expect(button(slack, 'Resume Session')).toBeUndefined()
    expect(slack.find('[data-open-s="s5"]').attributes('hidden')).toBeUndefined()
    // A report on a session that isn't completed: its preparation opens as the main action.
    expect(button(row(screen, 'Neap'), 'View preparation').classes()).toContain('primary')
  })

  it('opens, returns to Draft, starts, resumes and shows the report through the sessions store', async () => {
    const screen = render()
    await button(row(screen, 'The Last Lamp'), 'Continue Preparation').trigger('click')
    await button(screen.get('[aria-label="Session preparation summary"]'), 'Continue preparation').trigger('click')
    await button(row(screen, 'Arrival'), 'Start Session').trigger('click')
    await button(row(screen, 'Low Tide'), 'Resume Session').trigger('click')
    await button(row(screen, 'Ebb'), 'Session Report').trigger('click')
    await button(row(screen, 'Arrival'), 'Return to Draft').trigger('click')

    expect(calls).toEqual([
      ['openSession', 's3'],
      ['openSession', 's3'],
      ['startSession', 's1'],
      ['resumeSession', 's2'],
      ['showReport', 's4'],
      ['saveAndRender'],
    ])
    expect(storage.database.campaigns[0].sessions[3].status).toBe('Draft')
  })

  it('updates the lifecycle buttons after a change in place and a save', async () => {
    const screen = render()
    const tide = storage.database.campaigns[0].sessions[2]
    expect(button(row(screen, 'Low Tide'), 'Run history (2)')).toBeTruthy()

    tide.data.runHistory14.push({})
    tide.status = 'Completed'
    storage.revision++
    await flushPromises()

    expect(button(row(screen, 'Low Tide'), 'Run history (3)')).toBeTruthy()
    expect(row(screen, 'Low Tide').find('[data-reopen14="s2"]').exists()).toBe(true)
  })

  it('filters by status and by number or title', async () => {
    const screen = render()

    await screen.find('#sessionState10').setValue('Paused')
    expect(titles(screen)).toEqual(['Low Tide', 'Slack Water'])
    expect(screen.find('#sessionCount10').text()).toBe('2 / 7 sessions')

    await screen.find('#sessionState10').setValue('')
    await screen.find('#sessionQuery10').setValue('03')
    expect(titles(screen)).toEqual(['The Last Lamp'])

    await screen.find('#sessionQuery10').setValue('no such session')
    expect(screen.text()).toContain('No sessions match.')
  })
})
