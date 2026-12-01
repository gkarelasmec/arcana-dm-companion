import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { expect, it, vi } from 'vitest'
import WeekdayField from '../../src/components/WeekdayField.vue'

it('uses tonal selection states and keeps saved legacy weekday preferences', async () => {
  const dispatch = vi.fn(() => ['Monday', 'After work'])
  const field = mount(WeekdayField, {
    global: { plugins: [createVuetify()] },
    props: { dispatch, model: { selected: ['After work'], options: ['Monday'], sessionId: 'session' } },
  })
  const monday = field.get('button[aria-label="Monday"]')
  expect(monday.classes()).toContain('v-btn--variant-tonal')
  expect(monday.attributes('aria-pressed')).toBe('false')
  await monday.trigger('click')
  expect(monday.attributes('aria-pressed')).toBe('true')
  expect(dispatch).toHaveBeenCalledExactlyOnceWith('toggleWeekday', 'session', 'Monday')
  expect(field.text()).toContain('After work')
  field.unmount()
})
