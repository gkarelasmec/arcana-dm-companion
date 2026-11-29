// Launches the desktop app with a temporary profile, through the isolation mode in desktop/main.cjs.
// It must never open a real ARCANA profile, which may hold real campaigns.
import { _electron as electron, expect, test } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { mkdirSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const appRoot = fileURLToPath(new URL('../..', import.meta.url))

async function launch(temporary, profileId) {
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
  return { app, log }
}

// Closing runs the app's own handshake: the window stays open until the last save is confirmed.
async function close({ app, log }) {
  const exited = app.waitForEvent('close')
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close())
  await exited
  expect(log.join('')).toContain('close-ack-confirmed')
}

test('starts with an isolated profile, saves on close and reloads the data', async () => {
  const profileId = randomBytes(16).toString('hex')
  // The app compares real paths, so expand short Windows names such as the one in a CI runner's TEMP.
  const temporary = realpathSync.native(tmpdir())
  const profile = join(temporary, 'arcana-stab-' + profileId)
  mkdirSync(profile)
  let running
  const errors = []

  async function start() {
    running = await launch(temporary, profileId)
    const userData = await running.app.evaluate(({ app }) => app.getPath('userData'))
    expect(userData, 'the app must use the temporary profile').toBe(profile)
    const window = await running.app.firstWindow()
    window.on('pageerror', error => errors.push(error.message))
    window.on('console', message => message.type() === 'error' && errors.push(message.text()))
    await expect(window.getByRole('heading', { name: 'Your adventure awaits.' })).toBeVisible()
    return window
  }

  try {
    let window = await start()
    expect(window.url()).toBe('arcana://app/index.html')
    // The desktop interface the renderer relies on today.
    expect(await window.evaluate(() => Object.keys(window.arcanaDesktop).sort())).toEqual([
      'exportIndividualReports',
      'exportReportPdf',
      'exportWritingPdf',
      'onPrepareClose',
      'persistenceDiagnostics',
      'regionalLocale',
      'revealCampaignBackup',
      'revealReportPdf',
      'saveCampaignBackup',
    ])
    expect(await window.evaluate(() => typeof window.require)).toBe('undefined')

    await window.locator('[data-action="newCampaign"]').click()
    await window.locator('#newName').fill('Desktop Lantern')
    await window.getByRole('button', { name: /Create & Begin Session 0/ }).click()
    await expect(window.getByRole('heading', { name: 'Session Zero', level: 1 })).toBeVisible()
    await close(running)
    running = undefined

    window = await start()
    await window.locator('[data-action="openLibrary"]').click()
    await expect(window.getByRole('article').filter({ hasText: 'Desktop Lantern' })).toBeVisible()
    await close(running)
    running = undefined

    expect(errors).toEqual([])
  } finally {
    // Only after a failure: end the process so the temporary profile can be removed.
    running?.app.process().kill()
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
})
