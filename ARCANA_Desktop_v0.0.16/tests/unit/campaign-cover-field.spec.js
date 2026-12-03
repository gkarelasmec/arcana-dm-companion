import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { createVuetify } from 'vuetify'
import CampaignCoverField from '../../src/components/CampaignCoverField.vue'

function render(cover, dispatch) {
  return mount(CampaignCoverField, {
    attachTo: document.body,
    global: { plugins: [createVuetify()] },
    props: { model: { sessionId: 'session-0', cover }, dispatch },
  })
}

it('keeps an unreadable stored cover and lets the DM replace or remove it', async () => {
  const dispatch = vi.fn()
  const field = render('data:image/png;base64,broken', dispatch)
  await field.get('img').trigger('error')
  expect(field.text()).toContain('Cover preview unavailable')
  expect(field.find('[aria-label="Preview campaign cover"]').exists()).toBe(false)
  expect(field.text()).toContain('Replace')
  expect(dispatch).not.toHaveBeenCalled()
  field.unmount()
})

it('keeps the prior cover and reports failure when dispatch declines a replacement', async () => {
  const dispatch = vi.fn(async () => false)
  const cover = 'data:image/png;base64,previous'
  const field = render(cover, dispatch)
  vi.stubGlobal(
    'Image',
    class {
      decode() {
        return Promise.resolve()
      }
    },
  )
  try {
    const input = field.get('input[type=file]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['replacement'], 'replacement.png', { type: 'image/png' })],
    })
    await input.trigger('change')
    await vi.waitFor(() =>
      expect(dispatch).toHaveBeenCalledExactlyOnceWith(
        'campaignCover',
        'session-0',
        'data:image/png;base64,cmVwbGFjZW1lbnQ=',
      ),
    )
    await flushPromises()
    expect(field.get('p[role=alert]').text()).toBe('Local save failed. The existing cover was kept.')
    expect(field.get('img').attributes('src')).toBe(cover)
    expect(field.find('p[role=status]').exists()).toBe(false)
  } finally {
    vi.unstubAllGlobals()
    field.unmount()
  }
})
