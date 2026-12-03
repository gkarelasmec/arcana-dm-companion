// The campaign search (step 5, pull request 4): its ranking rule and the Vue dialog with its host. The browser behavior
// is in tests/e2e/campaign-search.spec.js; these cover what a browser can't set up easily. Made-up data only.
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createVuetify } from 'vuetify'
import DialogHost from '../../src/components/DialogHost.vue'
import { rankResources } from '../../src/domain/campaignSearch.js'
import { connectEngine } from '../../src/legacy/engineEntries.js'
import { useUiStore } from '../../src/stores/ui.js'

// Vuetify's overlays read visualViewport and ResizeObserver, which jsdom lacks.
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

const row = (id, name, { type = 'Scene', notes = '', kind = 'scene' } = {}) => ({ id, name, type, notes, kind })

describe('ranking', () => {
  const rows = [
    row('notes', 'Quiet hall', { notes: 'A bell tolls.' }),
    row('type', 'Chimes', { type: 'Bell choir' }),
    row('words', 'Tower of the old bell', { type: 'Location', kind: 'location' }),
    row('inside', 'The bell tower'),
    row('start', 'Bell tower stairs'),
    row('exact', 'Bell Tower'),
    row('none', 'Cellar'),
  ]
  const ids = (...args) => rankResources(rows, ...args).map(found => found.id)

  it('keeps every row, in the order given, without a query', () => {
    expect(ids('')).toEqual(rows.map(({ id }) => id))
    expect(ids('   ')).toEqual(rows.map(({ id }) => id))
    expect(rankResources(rows, '')).not.toBe(rows)
  })

  it('puts an exact name first, then a start, a part, all words in the name, in the type, then the rest', () => {
    expect(ids('bell tower')).toEqual(['exact', 'start', 'inside', 'words'])
    expect(ids('bell')).toEqual(['start', 'exact', 'words', 'inside', 'type', 'notes'])
    expect(ids('  BELL   Tower ')).toEqual(['exact', 'start', 'inside', 'words'])
  })

  it('matches every word, anywhere in the name, type or notes', () => {
    expect(ids('quiet tolls')).toEqual(['notes'])
    expect(ids('quiet bell tower')).toEqual([])
  })

  it('ignores case and accents in any script', () => {
    const greek = [row('g', 'Φάρος του Βορρά'), row('f', 'Crème brûlée')]
    expect(rankResources(greek, 'ΦΑΡΟΣ').map(({ id }) => id)).toEqual(['g'])
    expect(rankResources(greek, 'creme BRULEE').map(({ id }) => id)).toEqual(['f'])
  })

  it('limits by kind and by a set of ids', () => {
    expect(ids('', 'location')).toEqual(['words'])
    expect(ids('bell', 'all', new Set(['inside', 'none']))).toEqual(['inside'])
    expect(ids('', 'location', new Set(['inside']))).toEqual([])
  })
})

const entries = ['linkFromSearch', 'openFromSearch', 'searchClosed']
let calls
let linkResult
let wrapper
let pinia
let opener

const data = {
  rows: [row('a', 'Bell Tower'), row('b', 'Ember Hall', { type: 'Location', kind: 'location' })],
  kinds: [{ value: 'location', title: 'Location' }],
  inSession: new Set(['b']),
}

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  calls = []
  linkResult = new Set(['a', 'b'])
  const record = (name, ...args) => calls.push([name, ...args, document.activeElement.id, Boolean(useUiStore().dialog)])
  connectEngine({
    linkFromSearch: id => (record('link', id), linkResult),
    openFromSearch: (id, changed) => record('open', id, changed),
    searchClosed: changed => record('closed', changed),
  })
  opener = document.body.appendChild(document.createElement('button'))
  opener.id = 'opener'
  wrapper = mount(DialogHost, { attachTo: document.body, global: { plugins: [createVuetify(), pinia] } })
})

afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ''
  connectEngine(Object.fromEntries(entries.map(name => [name, undefined])))
})

async function open() {
  opener.focus()
  useUiStore().openDialog('campaign-search', data)
  await flushPromises()
}

const button = text => [...document.querySelectorAll('button')].find(element => element.textContent.trim() === text)
const rowButton = (name, text) =>
  [
    ...[...document.querySelectorAll('.resrow4')]
      .find(found => found.textContent.includes(name))
      .querySelectorAll('button'),
  ].find(element => element.textContent.trim() === text)
async function press(element) {
  element.click()
  await flushPromises()
}

describe('dialog', () => {
  it('opens with the focus in the search field and is named by its title', async () => {
    await open()
    expect(document.activeElement.id).toBe('query7')
    expect(document.querySelector('#campaignSearchTitle').textContent).toBe('Campaign search')
    expect(document.querySelector('[aria-labelledby="campaignSearchTitle"]')).not.toBeNull()
  })

  it('returns the focus before telling the engine it closed, and says whether anything was linked', async () => {
    await open()
    await press(button('Close'))
    expect(calls).toEqual([['closed', false, 'opener', false]])

    calls = []
    await open()
    await press(rowButton('Bell Tower', '+ Use'))
    await press(button('Close'))
    expect(calls).toEqual([
      ['link', 'a', 'query7', true],
      ['closed', true, 'opener', false],
    ])
  })

  it('opens a resource after closing, without also reporting the close', async () => {
    await open()
    await press(rowButton('Bell Tower', 'Open'))
    expect(calls).toEqual([['open', 'a', false, 'opener', false]])
  })

  it('follows what is linked in the buttons, but not in the label or the filter', async () => {
    await open()
    expect(rowButton('Ember Hall', 'In session').disabled).toBe(true)
    await press(rowButton('Bell Tower', '+ Use'))
    expect(rowButton('Bell Tower', 'In session').disabled).toBe(true)
    // Today's behavior, reported as a bug: only what was linked at opening.
    const labels = [...document.querySelectorAll('.resrow4 p')].map(element => element.textContent.trim())
    expect(labels).toEqual(['Scene', 'Location · In session'])
  })

  it('records nothing when the engine refuses to link', async () => {
    linkResult = null
    await open()
    await press(rowButton('Bell Tower', '+ Use'))
    expect(rowButton('Bell Tower', '+ Use').disabled).toBe(false)
    await press(button('Close'))
    expect(calls.at(-1)).toEqual(['closed', false, 'opener', false])
  })

  it("leaves Escape to a dialog of the engine's above it", async () => {
    await open()
    const native = document.body.appendChild(document.createElement('dialog'))
    native.setAttribute('open', '')
    const escape = () =>
      document.querySelector('#query7').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    escape()
    await flushPromises()
    expect(useUiStore().dialog).not.toBeNull()
    native.remove()
    escape()
    await flushPromises()
    expect(useUiStore().dialog).toBeNull()
    expect(calls).toEqual([['closed', false, 'opener', false]])
  })
})
