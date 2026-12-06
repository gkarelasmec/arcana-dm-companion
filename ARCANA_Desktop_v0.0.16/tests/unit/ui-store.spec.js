// @vitest-environment node
// The ui store (src/stores/ui.js) and the DM Guide preferences (src/services/uiPreferences.js), which took over the
// engine's `help6On`, `guideMode9` and `ui10.focus` in step 5, pull request 1, and `route` with the `go` chain in pull
// request 2.
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  GUIDE_MODE_KEY,
  GUIDE_MODES,
  GUIDE_ON_KEY,
  readGuideMode,
  readGuideOn,
  writeGuideMode,
  writeGuideOn,
} from '../../src/services/uiPreferences.js'
import { connectEngine } from '../../src/legacy/engineEntries.js'
import { useUiStore } from '../../src/stores/ui.js'

function memoryStorage(values = {}) {
  const calls = []
  return {
    calls,
    values,
    getItem: key => (calls.push(['get', key]), key in values ? values[key] : null),
    setItem: (key, value) => (calls.push(['set', key, value]), (values[key] = String(value))),
  }
}
const failing = () => {
  throw new Error('Access denied')
}
const failingMethods = { getItem: failing, setItem: failing }

describe('DM Guide preferences', () => {
  it('keeps the storage keys and modes', () => {
    expect(GUIDE_ON_KEY).toBe('arcana.help6')
    expect(GUIDE_MODE_KEY).toBe('arcana.guideMode9')
    expect(GUIDE_MODES).toEqual(['full', 'focused', 'minimal'])
  })

  it('reads the guide as on unless it was stored as off', () => {
    for (const [stored, on] of [
      [undefined, true],
      ['on', true],
      ['off', false],
      ['OFF', true],
      ['', true],
      ['no', true],
    ]) {
      const storage = memoryStorage(stored === undefined ? {} : { 'arcana.help6': stored })
      expect(readGuideOn(() => storage)).toBe(on)
      expect(storage.calls).toEqual([['get', 'arcana.help6']])
    }
  })

  it('reads the detail level, and anything unknown as full', () => {
    for (const [stored, mode] of [
      [undefined, 'full'],
      ['full', 'full'],
      ['focused', 'focused'],
      ['minimal', 'minimal'],
      ['', 'full'],
      ['Minimal', 'full'],
      ['loud', 'full'],
    ]) {
      const storage = memoryStorage(stored === undefined ? {} : { 'arcana.guideMode9': stored })
      expect(readGuideMode(() => storage)).toBe(mode)
      expect(storage.calls).toEqual([['get', 'arcana.guideMode9']])
    }
  })

  it('writes on or off, and the detail level as given', () => {
    const storage = memoryStorage()
    writeGuideOn(false, () => storage)
    writeGuideOn(true, () => storage)
    writeGuideMode('minimal', () => storage)
    expect(storage.calls).toEqual([
      ['set', 'arcana.help6', 'off'],
      ['set', 'arcana.help6', 'on'],
      ['set', 'arcana.guideMode9', 'minimal'],
    ])
  })

  it('falls back to the defaults and skips writes when localStorage fails or is missing', () => {
    for (const storage of [() => failingMethods, failing]) {
      expect(readGuideOn(storage)).toBe(true)
      expect(readGuideMode(storage)).toBe('full')
      expect(() => writeGuideOn(false, storage)).not.toThrow()
      expect(() => writeGuideMode('minimal', storage)).not.toThrow()
    }
  })
})

describe('ui store', () => {
  let ui
  // What the engine is asked to update, with the state at that moment (step 5, pull request 3).
  let calls
  beforeEach(() => {
    setActivePinia(createPinia())
    ui = useUiStore()
    calls = []
    connectEngine({
      showGuide: () => calls.push(['showGuide', ui.guideOn]),
      showGuideMode: () => calls.push(['showGuideMode', ui.guideMode]),
    })
  })
  afterEach(() => connectEngine({ showGuide: undefined, showGuideMode: undefined }))

  it('has the engine update the page after each guide change, once the change is stored', () => {
    ui.toggleGuide({ write: on => calls.push(['write', on]) })
    ui.setGuideMode('focused', { write: mode => calls.push(['write', mode]) })
    expect(calls).toEqual([
      ['write', false],
      ['showGuide', false],
      ['write', 'focused'],
      ['showGuideMode', 'focused'],
    ])
  })

  it('shows no engine controls until the engine says which', () => {
    expect([ui.controlsReady, ui.searchAvailable, ui.recoveryAvailable]).toEqual([false, false, false])
    ui.showControls()
    ui.setSearchAvailable(true)
    ui.setRecoveryAvailable(true)
    expect([ui.controlsReady, ui.searchAvailable, ui.recoveryAvailable]).toEqual([true, true, true])
    ui.setSearchAvailable(false)
    ui.setRecoveryAvailable(false)
    expect([ui.controlsReady, ui.searchAvailable, ui.recoveryAvailable]).toEqual([true, false, false])
  })

  it('starts with the guide on, at full detail, and focus mode off', () => {
    expect([ui.guideOn, ui.guideMode, ui.focusMode]).toEqual([true, 'full', false])
  })

  it('loads each preference on its own', () => {
    const storage = memoryStorage({ 'arcana.help6': 'off', 'arcana.guideMode9': 'focused' })
    ui.loadGuide({ read: () => readGuideOn(() => storage) })
    expect([ui.guideOn, ui.guideMode]).toEqual([false, 'full'])
    ui.loadGuideMode({ read: () => readGuideMode(() => storage) })
    expect([ui.guideOn, ui.guideMode]).toEqual([false, 'focused'])
    expect(storage.calls).toEqual([
      ['get', 'arcana.help6'],
      ['get', 'arcana.guideMode9'],
    ])
  })

  it('toggles the guide and remembers each change', () => {
    const written = []
    const write = on => written.push(on)
    ui.toggleGuide({ write })
    expect(ui.guideOn).toBe(false)
    ui.toggleGuide({ write })
    expect(ui.guideOn).toBe(true)
    expect(written).toEqual([false, true])
  })

  it('sets and remembers the detail level as given', () => {
    const written = []
    ui.setGuideMode('minimal', { write: mode => written.push(mode) })
    expect(ui.guideMode).toBe('minimal')
    expect(written).toEqual(['minimal'])
  })

  it('keeps the state for this run when localStorage fails', () => {
    const storage = () => failingMethods
    ui.loadGuide({ read: () => readGuideOn(storage) })
    ui.toggleGuide({ write: on => writeGuideOn(on, storage) })
    ui.setGuideMode('focused', { write: mode => writeGuideMode(mode, storage) })
    expect([ui.guideOn, ui.guideMode]).toEqual([false, 'focused'])
  })

  it('sets focus mode without storing it', () => {
    ui.setFocusMode(true)
    expect(ui.focusMode).toBe(true)
    ui.setFocusMode(false)
    expect(ui.focusMode).toBe(false)
  })
})

describe('ui store navigation', () => {
  let ui
  let calls
  beforeEach(() => {
    setActivePinia(createPinia())
    ui = useUiStore()
    calls = []
    connectEngine({ showRoute: () => calls.push(['showRoute', ui.route]) })
  })
  afterEach(() => connectEngine({ showRoute: undefined }))

  it('starts on the campaigns route, as the engine did, and setRoute only sets it', () => {
    expect(ui.route).toBe('campaigns')
    ui.setRoute('main')
    expect(ui.route).toBe('main')
    expect(calls).toEqual([])
  })

  it('runs the hooks newest first with the next route, then sets it, then has the engine show it', () => {
    ui.setRoute('live13')
    ui.beforeNavigate(next => calls.push(['first hook', next, ui.route]))
    ui.beforeNavigate(next => calls.push(['second hook', next, ui.route]))
    expect(ui.go('sessions')).toBeUndefined()
    expect(calls).toEqual([
      ['second hook', 'sessions', 'live13'],
      ['first hook', 'sessions', 'live13'],
      ['showRoute', 'sessions'],
    ])
    expect(ui.route).toBe('sessions')
  })

  it('finishes before it returns, as the engine did', () => {
    let seen
    queueMicrotask(() => (seen = ui.route))
    ui.go('wizard')
    expect(calls).toEqual([['showRoute', 'wizard']])
    expect(ui.route).toBe('wizard')
    return Promise.resolve().then(() => expect(seen).toBe('wizard'))
  })

  it('leaves the route unchanged when a hook throws, and keeps the new one when showing it throws', () => {
    ui.setRoute('main')
    ui.beforeNavigate(next => {
      if (next === 'report13') throw new Error('hook failed')
    })
    expect(() => ui.go('report13')).toThrow('hook failed')
    expect(ui.route).toBe('main')
    expect(calls).toEqual([])

    connectEngine({
      showRoute: () => {
        throw new Error('render failed')
      },
    })
    expect(() => ui.go('sessions')).toThrow('render failed')
    expect(ui.route).toBe('sessions')
  })
})

describe('shell dialog', () => {
  it('holds one open dialog, telling each opening from the one before', () => {
    setActivePinia(createPinia())
    const ui = useUiStore()
    expect(ui.dialog).toBeNull()

    const props = { rows: [] }
    ui.openDialog('campaign-search', props)
    const first = ui.dialog
    expect(first).toEqual({ id: first.id, name: 'campaign-search', props })
    expect(first.props).toBe(props)
    ui.closeDialog()
    expect(ui.dialog).toBeNull()
    ui.openDialog('campaign-search', props)
    expect(ui.dialog.id).not.toBe(first.id)
  })
})
