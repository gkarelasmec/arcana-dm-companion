import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { expect, it } from 'vitest'
import LocationConnections from '../../src/screens/LocationConnections.vue'

it('groups shared resource references by location and clears view-only filters', async () => {
  const model = {
    normalize: value => value.toLowerCase(),
    locations: [
      { id: 'shore', label: 'Shore', resourceIds: ['chart', 'chart'] },
      {
        id: 'harbor',
        label: 'Harbor',
        parentLocationId: 'shore',
        resourceIds: ['chart', 'lantern'],
        resourceRoles: { lantern: 'Signal' },
      },
    ],
    resources: [
      { id: 'chart', label: 'Chart', type: 'Map' },
      { id: 'lantern', label: 'Lantern', type: 'Item' },
    ],
  }
  const screen = mount(LocationConnections, { props: { model }, global: { plugins: [createVuetify()] } })
  expect(screen.findAll('h3').map(node => node.text())).toEqual(['Shore', 'Harbor'])
  expect(screen.findAll('li')).toHaveLength(3)
  expect(screen.text()).toContain('Signal')
  await screen.get('input').setValue('signal')
  expect(screen.findAll('h3').map(node => node.text())).toEqual(['Harbor'])
  await screen
    .findAll('button')
    .find(button => button.text() === 'Clear filters')
    .trigger('click')
  expect(screen.findAll('h3').map(node => node.text())).toEqual(['Shore', 'Harbor'])
  expect(model.locations[0].resourceIds).toEqual(['chart', 'chart'])
  screen.unmount()
})
