import ReportStudio from './ReportStudio.vue'
import { mountInRoot } from '../designSystem.js'
import CampaignHome from '../features/library/CampaignHome.vue'
import CampaignLibrary from '../features/library/CampaignLibrary.vue'
import CampaignSessions from '../features/library/CampaignSessions.vue'
import GameLaunch from './GameLaunch.vue'
import SessionReport from './SessionReport.vue'
import WritingWizard from './WritingWizard.vue'
import SessionZeroWelcome from '../features/library/SessionZeroWelcome.vue'

const screens = {
  home: CampaignHome,
  library: CampaignLibrary,
  sessions: CampaignSessions,
  launch: GameLaunch,
  report: SessionReport,
  reportStudio: ReportStudio,
  welcome: SessionZeroWelcome,
  writingWizard: WritingWizard,
}

export function createScreenOutlet(element) {
  let app

  function clear() {
    if (!app) return
    app.unmount()
    app = null
  }

  return {
    show(screen, props) {
      clear()
      element.replaceChildren()
      app = mountInRoot(screens[screen], props, element)
    },
    showLegacy(html) {
      clear()
      element.innerHTML = html
    },
  }
}
