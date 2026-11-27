import { h, render } from 'vue'
import CampaignHome from './CampaignHome.vue'
import CampaignLibrary from './CampaignLibrary.vue'
import CampaignSessions from './CampaignSessions.vue'
import GameLaunch from './GameLaunch.vue'
import SessionReport from './SessionReport.vue'
import SessionZeroWizard from './SessionZeroWizard.vue'
import SessionZeroWelcome from './SessionZeroWelcome.vue'

const screens = {
  home: CampaignHome,
  library: CampaignLibrary,
  sessions: CampaignSessions,
  launch: GameLaunch,
  report: SessionReport,
  welcome: SessionZeroWelcome,
  zeroWizard: SessionZeroWizard,
}

export function createScreenOutlet(element) {
  let mounted = false

  function clear() {
    if (!mounted) return
    render(null, element)
    mounted = false
  }

  return {
    show(screen, props) {
      clear()
      element.replaceChildren()
      render(h(screens[screen], props), element)
      mounted = true
    },
    showLegacy(html) {
      clear()
      element.innerHTML = html
    },
  }
}
