// The campaign library and its dialogs (src/features/library/). Since step 4, pull request 4, the library reads the
// campaigns store, and opening, creating and deleting are store actions; the New Campaign and Delete dialogs are
// Vuetify. Made-up data only.
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { markRaw } from 'vue'
import { VSelect } from 'vuetify/components/VSelect'
import { createVuetify } from 'vuetify'
import CampaignLibrary from '../../src/features/library/CampaignLibrary.vue'
import { connectEngine } from '../../src/legacy/engineEntries.js'
import { useCampaignsStore } from '../../src/stores/campaigns.js'
import { useStorageStore } from '../../src/stores/storage.js'

const record = (id, name, { status = 'Draft', description = '', sessions = 0, demo } = {}) => ({
  id,
  name,
  description,
  cover: '',
  sessions: [
    { id: id + '-0', number: 0, title: 'Session Zero', status, data: {} },
    ...Array.from({ length: sessions }, (_, i) => ({ id: `${id}-${i + 1}`, number: i + 1, status: 'Draft', data: {} })),
  ],
  ...(demo ? { demo } : {}),
})
const names = library => library.findAll('article h3').map(heading => heading.text())
const dialog = () => document.querySelector('[role="dialog"]')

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
  setActivePinia(createPinia())
  storage = useStorageStore()
  storage.database = markRaw({
    campaigns: [
      record('a', 'Lantern Coast'),
      record('b', 'Φάρος του Βορρά', { status: 'Completed', description: 'Made-up.', sessions: 4, demo: true }),
    ],
  })
  campaigns = useCampaignsStore()
  calls = []
  const ids = () => storage.database.campaigns.map(campaign => campaign.id).join()
  connectEngine({
    showCampaign: () => calls.push(['showCampaign', campaigns.currentId]),
    showNewCampaign: id => calls.push(['showNewCampaign', id, campaigns.currentId, ids()]),
    saveAndRender: () => calls.push(['saveAndRender', ids()]),
  })
})
afterEach(() => {
  wrapper?.unmount()
  document.body.replaceChildren()
  connectEngine({ showCampaign: undefined, showNewCampaign: undefined, saveAndRender: undefined })
})

const render = () =>
  (wrapper = mount(CampaignLibrary, { attachTo: document.body, global: { plugins: [createVuetify()] } }))

describe('CampaignLibrary', () => {
  it('lists campaigns with their state and actions', () => {
    const library = render()
    const [first, second] = library.findAll('article')

    expect(library.text()).toContain('2 locally stored campaigns')
    expect(first.text()).toContain('No description yet.')
    expect(first.text()).toContain('Under Preparation')
    expect(first.text()).toContain('0 sessions')
    expect(first.find('[data-open-c="a"]').text()).toContain('Continue Setup')
    expect(first.find('button[aria-label="Actions for Lantern Coast"]').exists()).toBe(true)
    expect(second.text()).toContain('EXAMPLE CAMPAIGN')
    expect(second.text()).toContain('4 sessions')
    expect(second.find('[data-open-c="b"]').text()).toContain('Open Campaign')
  })

  it('falls back to the ARCANA emblem for an unreadable cover and displays its replacement', async () => {
    const campaign = storage.database.campaigns[0]
    campaign.cover = 'data:image/png;base64,AAAA'
    storage.revision++
    const library = render()
    const card = library.find('article')
    const before = campaign.cover

    await card.get('img[alt="Campaign cover"]').trigger('error')
    expect(card.find('img').exists()).toBe(false)
    expect(card.get('.cover .sigil').isVisible()).toBe(true)
    expect(campaign.cover).toBe(before)

    campaign.cover = 'data:image/png;base64,BBBB'
    storage.revision++
    await flushPromises()
    expect(card.get('img[alt="Campaign cover"]').attributes('src')).toBe(campaign.cover)
  })

  it('filters by name without regard to case, including non-Latin text', async () => {
    const library = render()
    const search = library.find('#search')

    await search.setValue('LANTERN')
    expect(names(library)).toEqual(['Lantern Coast'])

    await search.setValue('φάρος')
    expect(names(library)).toEqual(['Φάρος του Βορρά'])

    await search.setValue('nothing matches')
    expect(names(library)).toEqual([])
    expect(library.find('.newcard').exists()).toBe(true)
  })

  it('combines status and search and sorts without changing stored order', async () => {
    const library = render()
    const [status, order] = library.findAllComponents(VSelect)
    await order.vm.$emit('update:modelValue', 'Most sessions')
    expect(library.findAll('article')[0].text()).toContain('4 sessions')
    expect(storage.database.campaigns.map(c => c.id)).toEqual(['a', 'b'])
    await status.vm.$emit('update:modelValue', 'Under Preparation')
    expect(names(library)).toEqual(['Lantern Coast'])
    await library.get('#search').setValue('absent')
    expect(library.get('[role="status"]').text()).toContain('No campaigns match')
    await library.get('#search').setValue('')
    await status.vm.$emit('update:modelValue', 'All campaigns')
    await order.vm.$emit('update:modelValue', 'Library order')
    expect(names(library)[0]).toBe('Lantern Coast')
  })

  it('opens a campaign through the store', async () => {
    const library = render()
    await library.find('[data-open-c="b"]').trigger('click')
    expect(calls).toEqual([['showCampaign', 'b']])
  })

  it('deletes a campaign only after confirmation', async () => {
    const library = render()
    const deleteFirst = async () => {
      await library.get('button[aria-label="Actions for Lantern Coast"]').trigger('click')
      await flushPromises()
      const item = [...document.querySelectorAll('[role="menuitem"]')].find(item =>
        item.textContent.includes('Delete campaign'),
      )
      expect(item).toBeTruthy()
      item.click()
    }

    await deleteFirst()
    await flushPromises()
    expect(dialog().textContent).toContain('Delete campaign?')
    expect(dialog().textContent).toContain('This removes Lantern Coast and all of its sessions')
    ;[...dialog().querySelectorAll('button')].find(button => button.textContent.trim() === 'Cancel').click()
    await flushPromises()
    expect(storage.database.campaigns).toHaveLength(2)
    expect(calls).toEqual([])

    await deleteFirst()
    await flushPromises()
    document.querySelector('#confirmDelete').click()
    await flushPromises()
    expect(storage.database.campaigns.map(campaign => campaign.id)).toEqual(['b'])
    expect(calls).toEqual([['saveAndRender', 'b']])
  })

  it('creates a campaign with the trimmed title and description, and refuses a blank title', async () => {
    const library = render()
    await library.find('.newcard').trigger('click')
    await flushPromises()
    expect(dialog().textContent).toContain('Start with a title.')
    const name = document.querySelector('#newName')
    const description = document.querySelector('#newDescription')
    expect([name.required, name.maxLength, name.placeholder]).toEqual([true, 120, 'Enter campaign name'])

    name.value = '   '
    name.dispatchEvent(new Event('input'))
    await flushPromises()
    document.querySelector('#createForm').requestSubmit()
    await flushPromises()
    expect(dialog().textContent).toContain('Enter a campaign title.')
    expect(calls).toEqual([])

    name.value = '  Ακτή Φανών  '
    name.dispatchEvent(new Event('input'))
    description.value = '  A made-up coast.  '
    description.dispatchEvent(new Event('input'))
    await flushPromises()
    document.querySelector('#createForm').requestSubmit()
    await flushPromises()
    const created = storage.database.campaigns.at(-1)
    expect([created.name, created.description, created.sessions[0].data.campaignName]).toEqual([
      'Ακτή Φανών',
      'A made-up coast.',
      'Ακτή Φανών',
    ])
    expect(calls).toEqual([['showNewCampaign', created.sessions[0].id, created.id, 'a,b,' + created.id]])
  })

  it('starts the New Campaign dialog empty each time it opens, as before', async () => {
    const library = render()
    const open = async () => {
      await library.find('.newcard').trigger('click')
      await flushPromises()
    }
    await open()
    const fields = () => [document.querySelector('#newName'), document.querySelector('#newDescription')]
    for (const field of fields()) {
      field.value = '   '
      field.dispatchEvent(new Event('input'))
    }
    await flushPromises()
    document.querySelector('#createForm').requestSubmit()
    await flushPromises()
    expect(dialog().textContent).toContain('Enter a campaign title.')
    ;[...dialog().querySelectorAll('button')].find(button => button.textContent.trim() === 'Cancel').click()
    await flushPromises()

    await open()
    expect(fields().map(field => field.value)).toEqual(['', ''])
    expect(dialog().textContent).not.toContain('Enter a campaign title.')
  })

  // Returning focus to the opener is checked in the browser test (tests/e2e/campaigns.spec.js): jsdom doesn't move focus
  // into the dialog, so it can't show it here.
  it('closes a dialog with Escape', async () => {
    const library = render()
    library.find('.newcard').element.click()
    await flushPromises()
    expect(dialog()).not.toBe(null)

    document.querySelector('#newName').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    await new Promise(resolve => setTimeout(resolve, 400))
    await flushPromises()
    expect(dialog()?.closest('.v-overlay--active') ?? null).toBe(null)
  })
})
