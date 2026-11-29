import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CampaignLibrary from '../../src/screens/CampaignLibrary.vue'

const campaigns = [
  { id: 'a', name: 'Lantern Coast', sessionCount: 1, ready: false, description: '' },
  { id: 'b', name: 'Φάρος του Βορρά', sessionCount: 4, ready: true, description: 'Made-up.', demo: true },
]
const names = library => library.findAll('article h3').map(heading => heading.text())

describe('CampaignLibrary', () => {
  it('lists campaigns with their state and actions', () => {
    const library = mount(CampaignLibrary, { props: { campaigns } })
    const [first, second] = library.findAll('article')

    expect(library.text()).toContain('2 locally stored campaigns')
    expect(first.text()).toContain('No description yet.')
    expect(first.text()).toContain('Under Preparation')
    expect(first.find('[data-open-c="a"]').text()).toContain('Continue Setup')
    expect(first.find('[data-delete-c="a"]').exists()).toBe(true)
    expect(second.text()).toContain('EXAMPLE CAMPAIGN')
    expect(second.find('[data-open-c="b"]').text()).toContain('Open Campaign')
  })

  it('filters by name without regard to case, including non-Latin text', async () => {
    const library = mount(CampaignLibrary, { props: { campaigns } })
    const search = library.find('#search')

    await search.setValue('LANTERN')
    expect(names(library)).toEqual(['Lantern Coast'])

    await search.setValue('φάρος')
    expect(names(library)).toEqual(['Φάρος του Βορρά'])

    await search.setValue('nothing matches')
    expect(names(library)).toEqual([])
    expect(library.find('[data-action="newCampaign"]').exists()).toBe(true)
  })
})
