// What happens when the app moves between screens. These tests were written before step 5, pull request 2 moved the
// route and the `go` chain into the ui store, to record how navigation behaved then. Made-up data only.
import {
  campaignCard,
  createCampaign,
  expect,
  expectStored,
  openApp,
  openCampaign,
  openLibrary,
  sessionRow,
  startExampleSession,
  test,
} from './arcana.js'

const focusedText = page => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '')
const focusedTag = page => page.evaluate(() => document.activeElement?.tagName)

// The engine moves focus in a microtask it queues from a click listener, after `go` draws the new screen. This test
// doesn't check that `go` finishes before it returns: on a real click the browser runs microtasks between listeners,
// so the focus still lands with a `go` that finishes a few microtasks later. tests/unit/ui-store.spec.js checks that.
test('opening a campaign or a session moves focus to the new screen’s heading', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await page.locator('#homeBtn').click()
  await openLibrary(page)

  await campaignCard(page, 'Crimson House').locator('[data-open-c]').click()
  await expect(sessionRow(page, 'Shadows of the Past')).toBeVisible()
  await expect.poll(() => focusedTag(page)).toMatch(/^H[12]$/)
  expect(await focusedText(page)).toContain('Crimson House')

  await sessionRow(page, 'Shadows of the Past').locator('[data-open-s]').click()
  await expect.poll(() => focusedTag(page)).toBe('H1')
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest('.workhead')))).toBe(true)
})

test('leaving live play for another screen pauses the session', async ({ page }) => {
  await openApp(page)
  await startExampleSession(page)
  await page.locator('#homeBtn').click()
  await expect(page.getByRole('heading', { name: 'Your adventure awaits.' })).toBeVisible()
  await expectStored(page, '"Paused"')

  await openCampaign(page, 'Crimson House')
  await expect(sessionRow(page, 'Shadows of the Past')).toContainText('Paused')
  await expect(sessionRow(page, 'Shadows of the Past').getByRole('button', { name: 'Resume Session' })).toBeVisible()
})

// Leaving live play stops its audio and resets the audio panel's settings (engine line 2042). Without leaving, the
// settings would last until the page closes: the panel resets only when the live screen belongs to another session.
test('leaving live play resets the audio panel', async ({ page }) => {
  const dialog = page.locator('#audioDialog16')
  await openApp(page)
  await startExampleSession(page)
  await page.locator('[data-audio16]').click()
  await expect(dialog).toBeVisible()
  await expect(page.locator('#audioVal16_0')).toHaveText('50%')
  await page.locator('#audioLoop16_0').check()
  await page.locator('#audioVol16_0').fill('20')
  await expect(page.locator('#audioVal16_0')).toHaveText('20%')
  await page.locator('#audioClose16').click()
  await expect(dialog).toBeHidden()

  // Stopping happens on leaving, not on the way back: the hidden panel is already reset on the Main Menu.
  await page.locator('#homeBtn').click()
  await expect(page.getByRole('heading', { name: 'Your adventure awaits.' })).toBeVisible()
  await expect(page.locator('#audioLoop16_0')).not.toBeChecked()
  await expect(page.locator('#audioVal16_0')).toHaveText('50%')

  // Coming back finds it reset too.
  await openCampaign(page, 'Crimson House')
  await sessionRow(page, 'Shadows of the Past').getByRole('button', { name: 'Resume Session' }).click()
  await expect(page.locator('.live13')).toBeVisible()
  await page.locator('[data-audio16]').click()
  await expect(dialog).toBeVisible()
  await expect(page.locator('#audioLoop16_0')).not.toBeChecked()
  await expect(page.locator('#audioVal16_0')).toHaveText('50%')
})

test('leaving a Digital session for another screen closes the Player Screen', async ({ page, context }) => {
  await openApp(page)
  const opened = context.waitForEvent('page')
  await startExampleSession(page, 'Digital')
  const player = await opened
  await expect(player).toHaveTitle('ARCANA — Player Screen')

  const closed = player.waitForEvent('close')
  await page.locator('#homeBtn').click()
  await closed
  expect(player.isClosed()).toBe(true)
  await expect(page.getByRole('heading', { name: 'Your adventure awaits.' })).toBeVisible()
})
