import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import GameLaunch from '../../src/screens/GameLaunch.vue'

const render = () =>
  mount(GameLaunch, {
    props: {
      campaignName: 'Lantern Coast',
      sessionNumber: 1,
      sessionTitle: 'Arrival',
      replay: false,
      snapshot: {
        foundation: { minimum: '2' },
        party: [
          { id: 'p1', name: 'Mira', player: 'Ana', level: '3' },
          { id: 'p2', name: 'Tor', player: 'Ben' },
        ],
        resources: [],
      },
      attendance: ['p1', 'p2'],
      opening: '',
      scenes: [{ id: 'scene-1', label: 'The Quay' }],
      profile: 'Traditional',
      profiles: ['Digital', 'Hybrid', 'Traditional'],
    },
  })

describe('GameLaunch', () => {
  it('reports attendance changes and warns below the agreed minimum', async () => {
    const launch = render()
    expect(launch.find('#attendanceCount13').text()).toContain('2 / 2 present')
    expect(launch.text()).not.toContain('Below agreed minimum')

    await launch.findAll('input[type="checkbox"]')[1].setValue(false)

    expect(launch.emitted('attendance')).toEqual([[['p1']]])
    expect(launch.find('#attendanceCount13').text()).toContain('1 / 2 present')
    expect(launch.text()).toContain('Below agreed minimum — DM may proceed.')
  })

  it('reports the opening scene and marks the chosen profile', async () => {
    const launch = render()

    await launch.find('#opening13').setValue('scene-1')

    expect(launch.emitted('opening')).toEqual([['scene-1']])
    expect(launch.find('[data-profile13="Traditional"]').attributes('aria-pressed')).toBe('true')
    expect(launch.find('[data-profile13="Digital"]').attributes('aria-pressed')).toBe('false')
    expect(launch.find('[data-l13="start"]').text()).toContain('Launch Game Mode')
  })
})
