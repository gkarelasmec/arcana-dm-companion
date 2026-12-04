// The main menu (src/features/library/CampaignHome.vue). Since step 4, pull request 4, it reads the campaigns store and
// opens campaigns and the New Campaign dialog itself; "Open Campaign" and "Import Campaign" still go to the engine
// through `data-action`. Made-up data only.
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { markRaw } from 'vue'
import { createVuetify } from 'vuetify'
import CampaignHome from '../../src/features/library/CampaignHome.vue'
import { connectEngine } from '../../src/legacy/engineEntries.js'
import { useCampaignsStore } from '../../src/stores/campaigns.js'
import { useStorageStore } from '../../src/stores/storage.js'

const record = (id, name, status) => ({
  id,
  name,
  description: '',
  cover: '',
  sessions: [{ id: id + '-0', number: 0, title: 'Session Zero', status, data: {} }],
})

// Vuetify's dialogs read visualViewport and ResizeObserver, which jsdom lacks.
globalThis.visualViewport ??= Object.assign(new EventTarget(), {
  width: 1024,
  height: 768,
  offsetLeft: 0,
  offsetTop: 0,
  scale: 1,
})
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let storage
let campaigns
let calls
let wrapper
beforeEach(() => {
  const pinia = createPinia()
  setActivePinia(pinia)
  storage = useStorageStore()
  storage.database = markRaw({ campaigns: [] })
  campaigns = useCampaignsStore()
  calls = []
  connectEngine({ showCampaign: () => calls.push(['showCampaign', campaigns.currentId]) })
})
afterEach(() => {
  wrapper?.unmount()
  connectEngine({ showCampaign: undefined })
})

const render = () =>
  (wrapper = mount(CampaignHome, { attachTo: document.body, global: { plugins: [createVuetify()] } }))

describe('CampaignHome', () => {
  it('leaves Open Campaign and Import Campaign to the engine, and opens the New Campaign dialog itself', async () => {
    const home = render()

    const actions = home.findAll('.home10-grid button').map(button => button.attributes('data-action'))
    expect(actions).toEqual(['openLibrary', undefined, 'importCampaign'])
    expect(home.text()).toContain('0 local campaigns')
    expect(home.text()).toContain('Create your first campaign')
    expect(home.find('.home10-recent').exists()).toBe(false)

    await home.findAll('.home10-grid button')[1].trigger('click')
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain('New Campaign')
  })

  it('shows the last opened campaign and its readiness, and continues it through the store', async () => {
    storage.database.campaigns.push(record('made-up-id', 'Lantern Coast', 'Draft'))
    campaigns.loadRecent({ read: () => 'made-up-id' })
    const home = render()

    const button = home.find('[data-open-c]')
    expect(button.attributes('data-open-c')).toBe('made-up-id')
    expect(home.text()).toContain('0 adventure sessions · Foundation in progress')
    expect(home.text()).toContain('1 local campaign')
    expect(home.text()).not.toContain('Create your first campaign')

    storage.database.campaigns[0].sessions[0].status = 'Completed'
    storage.database.campaigns[0].sessions.push({
      id: 'planned',
      number: 1,
      title: 'The Lantern Council',
      status: 'Planned',
      data: {},
    })
    storage.revision++
    await flushPromises()
    expect(home.text()).toContain('Campaign ready')
    expect(home.text()).toContain('Session 01 The Lantern Council')
    expect(home.text()).toContain('Planned')
    expect(button.text()).toContain('Open campaign overview')
    expect(calls).toEqual([])

    await button.trigger('click')
    expect(calls).toEqual([['showCampaign', 'made-up-id']])
  })
})
