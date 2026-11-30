// One root app: screens, islands and the clock mount in its context, share Vuetify and Pinia, and appear immediately.
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { defineComponent, h, inject, onUnmounted, watch } from 'vue'
import { defineStore } from 'pinia'
import { VBtn } from 'vuetify/components/VBtn'
import { VTextField } from 'vuetify/components/VTextField'
import { createArcanaApp, mountInRoot, pinia } from '../../src/designSystem.js'
import { createUIBridge } from '../../src/composables/uiBridge.js'
import { createScreenOutlet } from '../../src/screens/screenOutlet.js'
import { createChronometerBridge } from '../../src/composables/chronometerBridge.js'

const useCounter = defineStore('test-counter', { state: () => ({ count: 0 }) })

// What parts did, so the tests can check that unmounting really stops them.
const unmounted = []
const seenCounts = []

// A part that needs the root's Pinia, Vuetify and app-level provides.
const Part = defineComponent({
  props: { label: String },
  setup(props) {
    const counter = useCounter()
    const fromRoot = inject('made-up-root-value', 'missing')
    watch(
      () => counter.count,
      count => seenCounts.push(`${props.label}:${count}`),
    )
    onUnmounted(() => unmounted.push(props.label))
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
    // Vuetify comes from the root: the button gets the root's theme.
    expect(first.querySelector('.v-btn.v-theme--arcana')).not.toBeNull()
    expect(first.hasAttribute('data-v-app')).toBe(true)
    expect(first.querySelector('.part-state').textContent).toBe('0 shared')

    first.querySelector('.part-button').click()
    await Promise.resolve()
    expect(second.querySelector('.part-state').textContent).toBe('1 shared')
    expect(useCounter(pinia).count).toBe(1)
    expect(seenCounts).toEqual(['First:1', 'Second:1'])

    a.unmount()
    b.unmount()
    expect(first.textContent).toBe('')
    expect(second.textContent).toBe('')
    expect(unmounted).toEqual(['First', 'Second'])

    // Their watchers stopped with them.
    useCounter(pinia).count++
    await Promise.resolve()
    expect(seenCounts).toEqual(['First:1', 'Second:1'])
  })

  // Known limit, found in the step 2 review: each mounted part numbers generated ids from the start, as separate apps
  // did before. Fields without an explicit id can collide. This goes away when parts join one component tree.
  it('still lets two parts generate the same field id', () => {
    const ids = [host(), host()].map(element => {
      mountInRoot(VTextField, { label: 'Made-up field' }, element)
      return element.querySelector('input').id
    })
    expect(ids[0]).toBe(ids[1])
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

  // render() keeps the mounted tree on its element as _vnode; it is cleared when the part is unmounted.
  it('unmounts an island when its host is removed or changes kind before the next flush', () => {
    const element = host()
    const model = JSON.stringify({
      id: 'x-time',
      kind: 'time',
      path: 'time',
      sessionId: 's1',
      label: 'Start',
      value: '',
    })
    element.innerHTML = ['a', 'b']
      .map(key => `<div data-key="${key}" data-vue-island="schedule" data-vue-model='${model}'></div>`)
      .join('')
    const bridge = createUIBridge()
    bridge.start(() => true)
    const [removed, changed] = element.querySelectorAll('[data-vue-island]')
    expect(removed._vnode).toBeTruthy()
    expect(changed._vnode).toBeTruthy()

    removed.remove()
    changed.dataset.vueIsland = 'made-up-unknown-kind'
    bridge.flush()

    expect(removed._vnode).toBeFalsy()
    expect(changed._vnode).toBeFalsy()
    expect(changed.textContent).toBe('')
    bridge.stop()
  })

  it('shows a Vue screen immediately and replaces it with legacy HTML', () => {
    const element = host()
    const outlet = createScreenOutlet(element)

    outlet.show('home', { campaignCount: 0 })
    expect(element.textContent).toContain('Your adventure awaits.')

    expect(element._vnode).toBeTruthy()

    outlet.showLegacy('<p>legacy</p>')
    expect(element.innerHTML).toBe('<p>legacy</p>')
    // The Vue screen was unmounted, not only overwritten.
    expect(element._vnode).toBeFalsy()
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
