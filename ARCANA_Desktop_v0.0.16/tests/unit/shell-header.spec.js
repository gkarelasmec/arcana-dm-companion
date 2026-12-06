// The Vue header, toast and notification panel (step 5, pull request 3). The browser behavior they keep is in
// tests/e2e/shell-header.spec.js; these cover the cases a browser can't set up easily. Made-up data only.
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createVuetify } from 'vuetify'
import ArcanaHeader from '../../src/components/ArcanaHeader.vue'
import ArcanaNotifications from '../../src/components/ArcanaNotifications.vue'
import ArcanaToast from '../../src/components/ArcanaToast.vue'
import { notifications, recordNotification, showToast, toast } from '../../src/composables/notifications.js'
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

const entries = ['openMainMenu', 'openSearch', 'openRecovery', 'showGuide', 'showGuideMode']
let calls
let mounted = []
let pinia

function render(component) {
  const wrapper = mount(component, { attachTo: document.body, global: { plugins: [createVuetify(), pinia] } })
  mounted.push(wrapper)
  return wrapper
}

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  calls = []
  connectEngine(Object.fromEntries(entries.map(name => [name, () => calls.push(name)])))
  notifications.value = []
})

afterEach(() => {
  mounted.forEach(wrapper => wrapper.unmount())
  mounted = []
  document.body.innerHTML = ''
  connectEngine(Object.fromEntries(entries.map(name => [name, undefined])))
  vi.useRealTimers()
})

const button = text => [...document.querySelectorAll('button')].find(element => element.textContent.trim() === text)
const shown = element => Boolean(element) && element.style.display !== 'none'

describe('header', () => {
  it('shows only the start-up button, which does nothing, until the engine is ready', async () => {
    render(ArcanaHeader)
    expect(button('Campaigns').id).toBe('homeBtn')
    expect(button('Main Menu')).toBeUndefined()
    expect(button('Search · Ctrl+K')).toBeUndefined()
    expect(button('Recover saved data')).toBeUndefined()
    expect(document.querySelector('#help6Toggle')).toBeNull()
    expect(document.querySelector('.guide-level')).toBeNull()
    button('Campaigns').click()
    expect(calls).toEqual([])
  })

  it('shows the controls the engine asks for and sends their clicks to it', async () => {
    const ui = useUiStore()
    render(ArcanaHeader)
    ui.showControls()
    await flushPromises()
    expect(button('Campaigns')).toBeUndefined()
    expect(shown(button('Search · Ctrl+K'))).toBe(false)

    ui.setSearchAvailable(true)
    ui.setRecoveryAvailable(true)
    await flushPromises()
    expect(shown(button('Search · Ctrl+K'))).toBe(true)
    button('Main Menu').click()
    button('Search · Ctrl+K').click()
    button('Recover saved data').click()
    expect(calls).toEqual(['openMainMenu', 'openSearch', 'openRecovery'])

    // The recovery button comes first, before the save status.
    expect(document.querySelector('.topright').firstElementChild.textContent.trim()).toBe('Recover saved data')
  })

  // The engine still writes the save status. Vue renders it once, so a later render must leave the engine's text alone.
  it('never renders the save status again', async () => {
    const ui = useUiStore()
    render(ArcanaHeader)
    const status = document.querySelector('#saveStatus')
    status.textContent = 'Saved locally · IndexedDB'
    status.classList.add('problem10')
    ui.showControls()
    ui.setRecoveryAvailable(true)
    ui.setSearchAvailable(true)
    await flushPromises()
    expect(document.querySelector('#saveStatus')).toBe(status)
    expect(status.textContent).toBe('Saved locally · IndexedDB')
    expect(status.className).toBe('status problem10')
  })

  it('shows the DM Guide state and turns it off through the store', async () => {
    const ui = useUiStore()
    render(ArcanaHeader)
    ui.showControls()
    await flushPromises()
    const toggle = document.querySelector('#help6Toggle')
    const level = () => document.querySelector('#guideLevel')
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.getAttribute('aria-label')).toBe('DM Guide on — toggle help')
    expect(toggle.classList.contains('on')).toBe(true)
    expect(level().value).toBe('Guide: Full')
    expect(level().disabled).toBe(false)
    expect(level().closest('[data-suppress-help]')).not.toBeNull()

    toggle.click()
    await flushPromises()
    expect(ui.guideOn).toBe(false)
    expect(calls).toEqual(['showGuide'])
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(toggle.getAttribute('aria-label')).toBe('DM Guide off — toggle help')
    expect(toggle.classList.contains('off')).toBe(true)
    expect(toggle.textContent.replace(/\s+/g, ' ').trim()).toBe('DM Guide: OFF')
    expect(level().disabled).toBe(true)
  })
})

describe('toast', () => {
  it('records the message and hides it after three and a half seconds, counted from the newest one', () => {
    vi.useFakeTimers()
    showToast('First')
    vi.advanceTimersByTime(3000)
    showToast('Second')
    expect(toast.value).toEqual({ message: 'Second', visible: true })
    vi.advanceTimersByTime(3499)
    expect(toast.value.visible).toBe(true)
    vi.advanceTimersByTime(1)
    expect(toast.value).toEqual({ message: 'Second', visible: false })
    expect(notifications.value.map(entry => entry.message)).toEqual(['Second', 'First'])
  })

  it('has the status region in the page before the first message, and shows the text', async () => {
    vi.useFakeTimers()
    toast.value = { message: '', visible: false }
    render(ArcanaToast)
    await flushPromises()
    const element = document.querySelector('#toast')
    expect(shown(element)).toBe(false)
    expect(element.querySelector('[role="status"]')).not.toBeNull()

    showToast('Made-up message')
    await flushPromises()
    expect(shown(element)).toBe(true)
    expect(element.textContent).toBe('Made-up message')
  })
})

describe('notification panel', () => {
  const dialog = () => document.querySelector('[role="dialog"]')
  const unread = () => document.querySelector('.notification-count')?.textContent
  const items = () =>
    [...document.querySelectorAll('li .v-list-item__content > span')].map(element => element.textContent)

  async function openPanel() {
    document.querySelector('.notification-button').click()
    await flushPromises()
  }
  const escape = () => dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  const isOpen = wrapper => wrapper.findComponent({ name: 'VDialog' }).props('modelValue')

  it('counts a message that arrives while it is open as read', async () => {
    render(ArcanaNotifications)
    recordNotification('Before opening')
    await flushPromises()
    expect(unread()).toBe('1')

    await openPanel()
    expect(unread()).toBeUndefined()
    recordNotification('While open')
    await flushPromises()
    expect(items()).toEqual(['While open', 'Before opening'])
    expect(unread()).toBeUndefined()
  })

  it('keeps the thirty newest messages', async () => {
    render(ArcanaNotifications)
    for (let i = 1; i <= 31; i++) recordNotification(`Message ${i}`)
    await openPanel()
    expect(items()).toHaveLength(30)
    expect([items()[0], items()[29]]).toEqual(['Message 31', 'Message 2'])
  })

  it('leaves Escape to a native dialog opened over it', async () => {
    const wrapper = render(ArcanaNotifications)
    await openPanel()
    const native = document.body.appendChild(document.createElement('dialog'))
    native.setAttribute('open', '')
    escape()
    await flushPromises()
    expect(isOpen(wrapper)).toBe(true)

    native.remove()
    escape()
    await flushPromises()
    expect(isOpen(wrapper)).toBe(false)
  })
})
