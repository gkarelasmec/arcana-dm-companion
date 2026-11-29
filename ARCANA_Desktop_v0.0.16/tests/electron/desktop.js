// Runs the desktop app with a temporary profile, through the isolation mode in desktop/main.cjs.
// It must never open a real ARCANA profile, which may hold real campaigns.
import { _electron as electron, expect } from '@playwright/test'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, realpathSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const appRoot = fileURLToPath(new URL('../..', import.meta.url))

function stop(child) {
  if (child.exitCode !== null) return
  const exited = new Promise(resolve => child.once('exit', resolve))
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'])
  else child.kill('SIGKILL')
  return exited
}

// Calls `use` with a function that starts the app on one temporary profile, then removes the profile.
export async function withDesktop(use) {
  // The app compares real paths, so expand short Windows names such as the one in a CI runner's TEMP.
  const temporary = realpathSync.native(tmpdir())
  const profileId = randomBytes(16).toString('hex')
  const profile = join(temporary, 'arcana-stab-' + profileId)
  mkdirSync(profile)
  let running
  const errors = []

  async function start() {
    const app = await electron.launch({
      args: ['.'],
      cwd: appRoot,
      env: {
        ...process.env,
        TEMP: temporary,
        TMP: temporary,
        ARCANA_STAB_DIAGNOSTICS: '1',
        ARCANA_STAB_ISOLATED: '1',
        ARCANA_STAB_PROFILE_ID: profileId,
      },
    })
    const log = []
    app.process().stdout.on('data', chunk => log.push(String(chunk)))
    running = { app, log }
    const userData = await app.evaluate(({ app }) => app.getPath('userData'))
    expect(userData, 'the app must use the temporary profile').toBe(profile)
    const window = await app.firstWindow()
    window.on('pageerror', error => errors.push(error.message))
    window.on('console', message => message.type() === 'error' && errors.push(message.text()))
    await expect(window.getByRole('heading', { name: 'Your adventure awaits.' })).toBeVisible()
    return { app, window }
  }

  // Closing runs the app's own handshake: the window stays open until the last save is confirmed.
  async function close() {
    const { app, log } = running
    const exited = app.waitForEvent('close')
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close())
    await exited
    running = undefined
    expect(log.join('')).toContain('close-ack-confirmed')
  }

  try {
    await use({ start, close, temporary: profile })
    expect(errors).toEqual([])
  } finally {
    // Only after a failure: end the app and its child processes so the temporary profile can be removed.
    if (running) await stop(running.app.process())
    try {
      // Windows can keep files locked for a moment after the processes end.
      await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 })
    } catch (error) {
      // Don't replace the test's own failure with a cleanup error.
      console.warn(`Could not remove the temporary profile ${profile}: ${error.message}`)
    }
  }
}
