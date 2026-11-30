import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createVuetify } from 'vuetify'
import ScheduleField from '../../src/components/ScheduleField.vue'

// A Vuetify-based component. The field only saves while it is attached to the page.
function render(dispatch, path = 'date') {
  return mount(ScheduleField, {
    attachTo: document.body,
    global: { plugins: [createVuetify()] },
    props: {
      model: { id: 'x-date', kind: 'date', path, sessionId: 's1', label: 'Session Date', value: '2026-03-04' },
      dispatch,
    },
  })
}

async function type(field, text) {
  const input = field.find('input')
  await input.setValue(text)
  await input.trigger('blur')
}

describe('ScheduleField', () => {
  it('shows a stored date as month/day/year and saves typed text in the stored format', async () => {
    const dispatch = vi.fn(() => true)
    const field = render(dispatch)
    expect(field.find('input').element.value).toBe('3/4/2026')
    const picker = field.get('button[aria-label="Open calendar for Session Date"]')
    expect(picker.classes()).toContain('v-btn--variant-outlined')
    expect(picker.attributes('aria-expanded')).toBe('false')

    await type(field, '12/31/2026')

    expect(dispatch).toHaveBeenCalledExactlyOnceWith('schedule', 's1', {
      path: 'date',
      kind: 'date',
      value: '2026-12-31',
    })
    expect(field.find('input').element.value).toBe('12/31/2026')
    field.unmount()
  })

  it('uses the tonal trigger for the Session Zero date only', () => {
    const field = render(vi.fn(), 'zeroDate')
    expect(field.get('button[aria-label="Open calendar for Session Date"]').classes()).toContain('v-btn--variant-tonal')
    field.unmount()
  })

  it('rejects an impossible date without saving it', async () => {
    const dispatch = vi.fn(() => true)
    const field = render(dispatch)

    await type(field, '2/30/2026')

    expect(dispatch).not.toHaveBeenCalled()
    expect(field.text()).toContain('Enter a valid date as MM/DD/YYYY.')
    field.unmount()
  })
})
