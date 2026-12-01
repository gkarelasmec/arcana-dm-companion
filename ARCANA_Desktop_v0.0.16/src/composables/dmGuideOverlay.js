import { nextTick, shallowReactive } from 'vue'
import DmGuideOverlay from '../components/DmGuideOverlay.vue'
import { mountInRoot } from '../designSystem.js'

export function createDmGuideOverlay() {
  const model = shallowReactive({ host: document.body, visible: false, title: '', text: '' })
  const mount = document.createElement('div')
  document.body.append(mount)
  mountInRoot(DmGuideOverlay, { model }, mount)
  return {
    element: document.getElementById('arcanaHelp6'),
    hide() {
      model.visible = false
      model.host = document.body
    },
    show(host, title, text) {
      Object.assign(model, { host, title, text, visible: true })
      return nextTick()
    },
  }
}
