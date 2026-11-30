// Scenes for the screenshot comparison (npm run test:visual). All data is made up: the built-in example campaign, a
// new campaign named here, and the seed in tests/e2e/populated.js. Each scene is captured from the base build and
// compared with this branch's build on the same machine.
import {
  campaignCard,
  createCampaign,
  expect,
  openApp,
  openCampaign,
  openLibrary,
  sessionRow,
  startExampleSession,
  test,
} from '../e2e/arcana.js'
import { openPopulatedSession, saveAndExit } from '../e2e/populated.js'

// Dates and times read a fixed instant, so recorded times and clocks match between the two builds. Timers still run.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-10T18:00:00Z'))
})

// Soft checks: a test goes on after a difference, so every differing scene is reported, not only the first.
const shot = (page, name, options = {}) =>
  expect.soft(page).toHaveScreenshot(`${name}.png`, { fullPage: true, ...options })

test('main menu, library and campaign', async ({ page }) => {
  await openApp(page)
  await shot(page, 'main-menu')
  await openLibrary(page)
  await shot(page, 'library')
  await campaignCard(page, 'Crimson House').locator('[data-open-c]').click()
  await expect(sessionRow(page, 'Shadows of the Past')).toBeVisible()
  await shot(page, 'campaign-sessions')
})

test('new campaign dialog', async ({ page }) => {
  await openApp(page)
  await page.locator('[data-action="newCampaign"]').first().click()
  await expect(page.locator('#newName')).toBeVisible()
  await shot(page, 'new-campaign-dialog', { fullPage: false })
})

const zeroSteps = [0, 3, 4, 5, 7, 8, 9, 10]

test('Session Zero welcome and every step', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await shot(page, 'zero-welcome')
  await page.locator('[data-action="beginZero"]').click()
  for (const step of zeroSteps) {
    await page.locator(`[data-step="${step}"]`).click()
    await expect(page.locator(`[data-step="${step}"]`)).toHaveClass(/active/)
    await shot(page, `zero-step-${step}`)
  }
})

test('a Vuetify menu inside a legacy step', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="3"]').click()
  await page.getByRole('combobox', { name: 'Advancement' }).click()
  await expect(page.getByRole('listbox', { name: 'Advancement options' })).toBeVisible()
  await shot(page, 'zero-advancement-menu', { fullPage: false })
})

test('relationship dialog with its Vue editor and menu', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Connections')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="8"]').click()
  const dialog = page.locator('#modal')
  const nodes = page.locator('#nxsvg [data-nxnode]')
  for (const name of ['Baron Vale', 'Sister Mara']) {
    await page.locator('[data-nxadd="NPC"]').click()
    await dialog.locator('#nxname').fill(name)
    await dialog.locator('#nxsaveNode').click()
  }
  await expect(nodes).toHaveCount(5)
  await shot(page, 'zero-connections-graph')
  await page.locator('[data-nxtool="connect"]').click()
  for (const name of ['Baron Vale', 'Sister Mara']) await nodes.filter({ hasText: name }).locator('.node-main').click()
  await expect(dialog).toContainText('Create Relationship')
  await shot(page, 'relationship-dialog', { fullPage: false })
  await dialog.getByRole('combobox', { name: 'Relationship name' }).click()
  await expect(page.locator('.v-overlay--active')).toBeVisible()
  await shot(page, 'relationship-menu', { fullPage: false })
})

test('session preparation, every step', async ({ page }) => {
  await openApp(page)
  await openCampaign(page, 'Crimson House')
  await page.locator('[data-action="newSession"]').click()
  await shot(page, 'prep-create', { fullPage: false })
  await page.locator('[data-create4="Create from Scratch"]').click()
  const steps = page.locator('[data-step]')
  await expect(steps).toHaveCount(12)
  for (let i = 0; i < 12; i++) {
    await steps.nth(i).click()
    await expect(steps.nth(i)).toHaveClass(/active/)
    await shot(page, `prep-step-${i}`)
  }
})

test('launch screen and every live section', async ({ page }) => {
  await openApp(page)
  await openCampaign(page, 'Crimson House')
  await sessionRow(page, 'Shadows of the Past').locator('[data-launch13]').click()
  await expect(page.locator('[data-profile13="Traditional"]')).toBeVisible()
  await shot(page, 'launch')
  await page.reload()
  await openPopulatedSession(page)
  const sections = page.locator('[data-section13]')
  await expect(sections).toHaveCount(14)
  for (let i = 0; i < 14; i++) {
    await sections.nth(i).click()
    await expect(sections.nth(i)).toHaveAttribute('aria-current', /.+/)
    await shot(page, `live-section-${i}`)
  }
  await saveAndExit(page)
  await shot(page, 'campaign-sessions-paused')
})

test('session report', async ({ page }) => {
  await openApp(page)
  await startExampleSession(page)
  await page.locator('[data-l13="end"]').click()
  await shot(page, 'end-session-dialog', { fullPage: false })
  await page.locator('[data-life14="finish"]').click()
  await expect(page.getByRole('heading', { name: 'Shadows of the Past · Session report' })).toBeVisible()
  await shot(page, 'session-report')
})

test('Digital session and Player Screen', async ({ page, context }) => {
  await openApp(page)
  const opened = context.waitForEvent('page')
  await startExampleSession(page, 'Digital')
  const player = await opened
  await expect(player).toHaveTitle('ARCANA — Player Screen')
  await expect(page.locator('[data-control15]')).toBeVisible()
  await shot(page, 'live-digital')
  await expect.soft(player).toHaveScreenshot('player-screen.png')
})
