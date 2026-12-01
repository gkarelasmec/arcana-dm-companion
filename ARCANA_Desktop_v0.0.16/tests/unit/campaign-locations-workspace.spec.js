import { flushPromises, mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { expect, it, vi } from 'vitest'
import CampaignLocations from '../../src/screens/CampaignLocations.vue'

it('finds Unicode locations and allows a name-only record with optional details closed', async () => {
  const rows = [{ id: 'shore', name: 'Caf\u00e9', type: 'Port' }]
  const save = vi.fn(async entry => [...rows, { ...entry, id: 'new' }])
  const screen = mount(CampaignLocations, {
    props: { model: { rows, maps: [], resources: [], save } },
    global: { plugins: [createVuetify()] },
  })
  await screen.get('#sz-location-search').setValue('CAFE\u0301')
  expect(screen.get('.fileline').text()).toContain('Caf\u00e9')
  await screen
    .findAll('button')
    .find(button => button.text() === 'Add location')
    .trigger('click')
  expect(screen.get('details').element.open).toBe(false)
  expect(screen.get('button[type="submit"]').element.disabled).toBe(true)
  await screen.get('#sz-location-name').setValue('Lantern Coast')
  await screen.get('form').trigger('submit')
  await flushPromises()
  expect(save).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: 'Lantern Coast', mapIds: [], resourceIds: [] }),
  )
  await screen.get('#sz-location-search').setValue('')
  expect(screen.findAll('.fileline')).toHaveLength(2)
  screen.unmount()
})
