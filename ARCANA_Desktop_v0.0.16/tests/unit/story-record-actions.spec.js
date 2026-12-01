import { flushPromises, mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { expect, it, vi } from 'vitest'
import StoryRecordActions from '../../src/components/StoryRecordActions.vue'

it('keeps canonical arc links optional and dispatches the existing archive action', async () => {
  const dispatch = vi.fn(async () => true)
  const wrapper = mount(StoryRecordActions, {
    global: { plugins: [createVuetify()] },
    props: {
      dispatch,
      model: {
        sessionId: 'session-0',
        id: 'existing-arc',
        kind: 'arcs',
        first: true,
        last: true,
        arcLinks: ['existing-location'],
        arcResources: [{ id: 'existing-location', label: 'Lantern Coast' }],
      },
    },
  })
  const disclosure = wrapper.get('details')
  expect(disclosure.element.open).toBe(false)
  expect(disclosure.text()).toContain('Lantern Coast')
  expect(wrapper.findAll('button').find(button => button.text() === 'Move earlier').element.disabled).toBe(true)
  await wrapper
    .findAll('button')
    .find(button => button.text() === 'Archive')
    .trigger('click')
  await flushPromises()
  expect(dispatch).toHaveBeenCalledExactlyOnceWith('storyRecord', 'session-0', {
    kind: 'arcs',
    id: 'existing-arc',
    operation: 'archive',
    value: undefined,
  })
  wrapper.unmount()
})
