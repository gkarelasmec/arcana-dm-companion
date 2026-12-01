import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { describe, expect, it } from 'vitest'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'
import CampaignSessions from '../../src/screens/CampaignSessions.vue'

const session = (number, title, status, data = {}) => ({ id: `s${number}`, number, title, status, data })
const campaign = {
  name: 'Lantern Coast',
  sessions: [
    session(3, 'The Last Lamp', 'Draft'),
    session(0, 'Session Zero', 'Completed'),
    session(2, 'Low Tide', 'Paused', { live13: {}, playSnapshot13: {} }),
    session(1, 'Arrival', 'Planned'),
  ],
}
const render = (props = {}) =>
  mount(CampaignSessions, {
    props: { campaign, ready: true, normalize: value => value.toLowerCase(), ...props },
    global: { plugins: [createVuetify({ icons: { defaultSet: 'mdi', aliases, sets: { mdi } } })] },
  })
const titles = screen => screen.findAll('.sessionrow h3').map(heading => heading.text())

describe('CampaignSessions', () => {
  it('orders sessions by number', () => {
    expect(titles(render())).toEqual(['Session Zero', 'Arrival', 'Low Tide', 'The Last Lamp'])
  })

  it('blocks new sessions until the campaign foundation is ready', async () => {
    const screen = render({ ready: false })

    expect(screen.find('[data-action="newSession"]').element.disabled).toBe(true)
    expect(screen.text()).toContain('Complete Session Zero before creating Session 1.')

    await screen.setProps({ ready: true })

    expect(screen.find('[data-action="newSession"]').element.disabled).toBe(false)
  })

  it('offers start, resume and replay according to the session state', () => {
    const screen = render()

    expect(screen.find('[data-launch13="s1"]').exists()).toBe(true)
    expect(screen.find('[data-draft5="s1"]').exists()).toBe(true)
    expect(screen.find('[data-resume13="s2"]').exists()).toBe(true)
    expect(screen.find('[data-replay14="s2"]').exists()).toBe(true)
    expect(screen.find('[data-launch13="s3"]').exists()).toBe(false)
    expect(screen.find('[data-resume13="s3"]').exists()).toBe(false)
  })

  it('filters by status and by number or title', async () => {
    const screen = render()

    await screen.find('#sessionState10').setValue('Paused')
    expect(titles(screen)).toEqual(['Low Tide'])
    expect(screen.find('#sessionCount10').text()).toBe('1 / 4 sessions')

    await screen.find('#sessionState10').setValue('')
    await screen.find('#sessionQuery10').setValue('03')
    expect(titles(screen)).toEqual(['The Last Lamp'])

    await screen.find('#sessionQuery10').setValue('no such session')
    expect(screen.text()).toContain('No sessions match.')
  })
})
