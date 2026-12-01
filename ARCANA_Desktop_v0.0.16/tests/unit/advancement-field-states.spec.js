import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'
import AdvancementField from '../../src/components/AdvancementField.vue'

describe('shared dropdown disabled state', () => {
  it('disables the input without dispatching a save', async () => {
    const dispatch = vi.fn()
    const field = mount(AdvancementField, {
      attachTo: document.body,
      global: { plugins: [createVuetify({ icons: { defaultSet: 'mdi', aliases, sets: { mdi } } })] },
      props: {
        model: { id: 'x-test', label: 'Test field', value: '', options: [], disabled: true },
        dispatch,
      },
    })
    expect(field.get('input').element.disabled).toBe(true)
    expect(dispatch).not.toHaveBeenCalled()
    field.unmount()
  })
})
