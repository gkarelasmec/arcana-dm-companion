import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CampaignHome from '../../src/screens/CampaignHome.vue'

describe('CampaignHome', () => {
  // The engine handles these clicks through the data attributes, so they are part of the current contract.
  it('offers the three actions the engine listens for', () => {
    const home = mount(CampaignHome, { props: { campaignCount: 0 } })

    const actions = home.findAll('[data-action]').map(button => button.attributes('data-action'))

    expect(actions).toEqual(['openLibrary', 'newCampaign', 'importCampaign'])
    expect(home.text()).toContain('0 local campaign(s)')
    expect(home.find('.home10-recent').exists()).toBe(false)
  })

  it('shows the last opened campaign and its readiness', async () => {
    const recent = { id: 'made-up-id', name: 'Lantern Coast', sessionCount: 2, ready: false }
    const home = mount(CampaignHome, { props: { campaignCount: 1, recent } })

    expect(home.find('[data-open-c]').attributes('data-open-c')).toBe('made-up-id')
    expect(home.text()).toContain('2 recorded session entries · Foundation in progress')

    await home.setProps({ recent: { ...recent, ready: true } })

    expect(home.text()).toContain('Campaign ready')
  })
})
