import { reactive } from 'vue'
import { createArcanaApp } from '../designSystem.js'
import SessionChronometer from '../components/SessionChronometer.vue'

// One-way projection of engine state; never a second clock or storage writer.
export function createChronometerBridge() {
  let app = null, host = null
  const time = reactive({ active: 0, breakMs: 0, scene: 0, paused: false })
  function update(values, paused) {
    if (!host || !host.isConnected) return false
    Object.assign(time, values, { paused: Boolean(paused) })
    return true
  }
  function dispose() {
    if (app) app.unmount()
    app = null
    host = null
  }
  function mount(element, values, paused) {
    dispose()
    host = element
    update(values, paused)
    app = createArcanaApp(SessionChronometer, { time })
    app.mount(host)
  }
  return { mount, update, dispose }
}
