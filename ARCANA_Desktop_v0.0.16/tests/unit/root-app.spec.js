// One root app: screens, islands and the clock mount in its context, share Vuetify and Pinia, and appear immediately.
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { defineComponent, h, inject } from 'vue'
import { defineStore } from 'pinia'
import { VBtn } from 'vuetify/components/VBtn'
import { createArcanaApp, mountInRoot, pinia } from '../../src/designSystem.js'
import { createUIBridge } from '../../src/composables/uiBridge.js'
import { createScreenOutlet } from '../../src/screens/screenOutlet.js'
import { createChronometerBridge } from '../../src/composables/chronometerBridge.js'

const useCounter = defineStore('test-counter', { state: () => ({ count: 0 }) })

// A part that needs the root's Pinia, Vuetify and app-level provides.
const Part = defineComponent({
  props: { label: String },
  setup(props) {
    const counter = useCounter()
    const fromRoot = inject('made-up-root-value', 'missing')
    return () =>
      h('div', [
        h(VBtn, { class: 'part-button', onClick: () => counter.count++ }, () => props.label),
        h('span', { class: 'part-state' }, `${counter.count} ${fromRoot}`),
      ])
  },
})

let rootElement
beforeAll(() => {
  rootElement = document.createElement('div')
  document.body.append(rootElement)
  createArcanaApp(defineComponent({ render: () => h('p', 'root') }))
    .provide('made-up-root-value', 'shared')
    .mount(rootElement)
})

const hosts = []
function host() {
  const element = document.createElement('div')
  document.body.append(element)
  hosts.push(element)
  return element
}
afterEach(() => hosts.splice(0).forEach(element => element.remove()))

describe('the root app', () => {
  it('exists once', () => {
    expect(() => createArcanaApp(Part)).toThrow(/already exists/)
  })

  it('mounts parts immediately, in its context, sharing one Pinia', async () => {
    const first = host()
    const second = host()
    first.textContent = 'old placeholder content'

    const a = mountInRoot(Part, { label: 'First' }, first)
    const b = mountInRoot(Part, { label: 'Second' }, second)

    // No await: the engine relies on parts existing as soon as the call returns.
    expect(first.textContent).toContain('First')
    expect(first.textContent).not.toContain('old placeholder')
    expect(first.querySelector('.v-btn')).not.toBeNull()
    expect(first.hasAttribute('data-v-app')).toBe(true)
    expect(first.querySelector('.part-state').textContent).toBe('0 shared')

    first.querySelector('.part-button').click()
    await Promise.resolve()
    expect(second.querySelector('.part-state').textContent).toBe('1 shared')
    expect(useCounter(pinia).count).toBe(1)

    a.unmount()
    b.unmount()
    expect(first.textContent).toBe('')
    expect(second.textContent).toBe('')
  })

  it('renders an island as soon as the bridge flushes, and sends its actions to the engine', () => {
    const element = host()
    const model = {
      id: 'x-date',
      kind: 'date',
      path: 'date',
      sessionId: 's1',
      label: 'Session Date',
      value: '2026-03-04',
    }
    element.innerHTML = `<div data-vue-island="schedule" data-vue-model='${JSON.stringify(model)}'></div>`
    const actions = []
    const bridge = createUIBridge()
    bridge.start((...args) => (actions.push(args), true))

    const input = element.querySelector('input')
    expect(input.value).toBe('3/4/2026')

    input.value = '12/31/2026'
    input.dispatchEvent(new Event('input'))
    input.dispatchEvent(new Event('blur'))
    bridge.stop()

    expect(actions).toEqual([['schedule', 's1', { path: 'date', kind: 'date', value: '2026-12-31' }]])
    expect(element.querySelector('input')).toBeNull()
  })

  it('shows a Vue screen immediately and replaces it with legacy HTML', () => {
    const element = host()
    const outlet = createScreenOutlet(element)

    outlet.show('home', { campaignCount: 0 })
    expect(element.textContent).toContain('Your adventure awaits.')

    outlet.showLegacy('<p>legacy</p>')
    expect(element.innerHTML).toBe('<p>legacy</p>')
  })

  it('mounts the clock into the root context and disposes it', () => {
    const element = host()
    const clock = createChronometerBridge()

    clock.mount(element, { active: 0, breakMs: 0, scene: 0 }, false)
    expect(element.textContent).not.toBe('')

    clock.dispose()
    expect(element.textContent).toBe('')
  })
})
