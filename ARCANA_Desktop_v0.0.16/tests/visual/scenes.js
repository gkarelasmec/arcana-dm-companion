// The scenes walked by the screenshot comparison (screens.spec.js) and the legacy CSS audit (tests/css-audit). All data
// is made up: the built-in example campaign, campaigns named here, and the seed in tests/e2e/populated.js.
// Each scene calls capture(page, name, options) at every point worth checking. Names are screenshot file names.
import {
  campaignCard,
  createCampaign,
  expect,
  expectSaved,
  openApp,
  openCampaign,
  openLibrary,
  sessionRow,
  startExampleSession,
} from '../e2e/arcana.js'
import { openPopulatedSession, saveAndExit } from '../e2e/populated.js'

// Dates and times read a fixed instant, so recorded times and clocks match between builds. Timers still run.
export const fixedTime = new Date('2026-01-10T18:00:00Z')

const zeroSteps = [0, 3, 4, 5, 7, 8, 9, 10]

export const scenes = [
  {
    title: 'main menu, library and campaign',
    async run({ page }, capture) {
      await openApp(page)
      await capture(page, 'main-menu')
      await openLibrary(page)
      await capture(page, 'library')
      await campaignCard(page, 'Crimson House').locator('[data-open-c]').click()
      await expect(sessionRow(page, 'Shadows of the Past')).toBeVisible()
      await capture(page, 'campaign-sessions')
    },
  },
  {
    title: 'new campaign dialog',
    async run({ page }, capture) {
      await openApp(page)
      await page
        .getByRole('button', { name: /New Campaign/ })
        .first()
        .click()
      await expect(page.locator('#newName')).toBeVisible()
      await expect(page.locator('#newName')).toBeFocused()
      const title = page.locator('#newName')
      await title.hover()
      const guide = page.locator('#arcanaHelp6')
      await expect(guide).toContainText('Choose a memorable name')
      await expect(guide).toBeVisible()
      await capture(page, 'new-campaign-dialog', { fullPage: false })
      // A title that is blank after trimming: the dialog's own message (an empty one gets the browser's check, which
      // a screenshot doesn't show).
      const dialog = page.getByRole('dialog', { name: 'New Campaign' })
      await page.locator('#newName').fill('   ')
      await page.getByRole('button', { name: /Create & Begin Session 0/ }).click()
      await expect(dialog).toContainText('Enter a campaign title.')
      // Capture the same confirmed guidance state after the validation message appears.
      await dialog.getByRole('button', { name: /Create & Begin Session 0/ }).hover()
      await expect(guide).toContainText('Create a campaign and open its foundation.')
      await expect(guide).toBeVisible()
      await capture(page, 'new-campaign-dialog-blank-title', { fullPage: false })
    },
  },
  {
    title: 'delete campaign dialog',
    async run({ page }, capture) {
      await openApp(page)
      await openLibrary(page)
      await campaignCard(page, 'Crimson House').getByRole('button', { name: 'Delete campaign' }).click()
      const dialog = page.getByRole('dialog', { name: 'Delete campaign?' })
      await expect(dialog).toContainText('This removes Crimson House and all of its sessions')
      // Focus moves into the dialog after it opens; wait for it, so the screenshot doesn't depend on timing.
      await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('[role=dialog]')))).toBe(true)
      await capture(page, 'delete-campaign-dialog', { fullPage: false })
    },
  },
  {
    title: 'Session Zero welcome and every step',
    async run({ page }, capture) {
      await openApp(page)
      await createCampaign(page, 'Lantern Coast')
      await capture(page, 'zero-welcome')
      await page.locator('[data-action="beginZero"]').click()
      for (const step of zeroSteps) {
        await page.locator(`[data-step="${step}"]`).click()
        await expect(page.locator(`[data-step="${step}"]`)).toHaveClass(/active/)
        await capture(page, `zero-step-${step}`)
      }
    },
  },
  {
    title: 'a Vuetify menu inside a legacy step',
    async run({ page }, capture) {
      await openApp(page)
      await createCampaign(page, 'Lantern Coast')
      await page.locator('[data-action="beginZero"]').click()
      await page.locator('[data-step="3"]').click()
      await page.getByRole('combobox', { name: 'Advancement' }).click()
      await expect(page.getByRole('listbox', { name: 'Advancement options' })).toBeVisible()
      await capture(page, 'zero-advancement-menu', { fullPage: false })
    },
  },
  {
    title: 'relationship dialog with its Vue editor and menu',
    async run({ page }, capture) {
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
      await capture(page, 'zero-connections-graph')
      await page.locator('[data-nxtool="connect"]').click()
      for (const name of ['Baron Vale', 'Sister Mara'])
        await nodes.filter({ hasText: name }).locator('.node-main').click()
      await expect(dialog).toContainText('Create Relationship')
      await expect(dialog.getByRole('button', { name: 'Save Relationship' })).toBeDisabled()
      await capture(page, 'relationship-dialog', { fullPage: false })
      await dialog.getByRole('combobox', { name: 'Relationship name' }).press('ArrowDown')
      const options = page.getByRole('listbox')
      await expect(options.getByRole('option').first()).toBeInViewport()
      await expect(options).toBeVisible()
      await capture(page, 'relationship-menu', { fullPage: false })
    },
  },
  {
    title: 'Session Zero writing toolbar and public report preview',
    async run({ page }, capture) {
      await openApp(page)
      await createCampaign(page, 'Ink and Lantern')
      await page.locator('[data-action="beginZero"]').click()
      const editor = page.getByRole('textbox', { name: 'World manuscript' })
      await editor.fill('A lantern stands over the harbor.')
      await expectSaved(page)
      await capture(page, 'zero-writing-toolbar')
      await page.locator('[data-step="10"]').click()
      await page.locator('summary').filter({ hasText: 'Report Center' }).click()
      await page.locator('[data-report="public"]').click()
      await expect(page.getByRole('heading', { name: 'Report Preview' })).toBeVisible()
      await capture(page, 'zero-public-report-preview', { fullPage: false })
    },
  },
  {
    title: 'session preparation, every step',
    async run({ page }, capture) {
      await openApp(page)
      await openCampaign(page, 'Crimson House')
      await page.getByRole('button', { name: /New Session/ }).click()
      await capture(page, 'prep-create', { fullPage: false })
      await page.locator('[data-create4="Create from Scratch"]').click()
      const steps = page.locator('[data-step]')
      await expect(steps).toHaveCount(12)
      for (let i = 0; i < 12; i++) {
        await steps.nth(i).click()
        await expect(steps.nth(i)).toHaveClass(/active/)
        await capture(page, `prep-step-${i}`)
      }
    },
  },
  {
    title: 'launch screen and every live section',
    async run({ page }, capture) {
      await openApp(page)
      await openCampaign(page, 'Crimson House')
      await sessionRow(page, 'Shadows of the Past').getByRole('button', { name: 'Start Session' }).click()
      await expect(page.locator('[data-profile13="Traditional"]')).toBeVisible()
      await capture(page, 'launch')
      // openPopulatedSession navigates to the app again. Navigating while a save is still pending makes the app ask
      // "Leave site?", which aborts the navigation, so wait until everything is saved first.
      await expectSaved(page)
      await openPopulatedSession(page)
      const sections = page.locator('[data-section13]')
      await expect(sections).toHaveCount(14)
      for (let i = 0; i < 14; i++) {
        await sections.nth(i).click()
        await expect(sections.nth(i)).toHaveAttribute('aria-current', /.+/)
        await capture(page, `live-section-${i}`)
      }
      await saveAndExit(page)
      await capture(page, 'campaign-sessions-paused')
    },
  },
  {
    title: 'session report',
    async run({ page }, capture) {
      await openApp(page)
      await startExampleSession(page)
      await page.locator('[data-l13="end"]').click()
      await capture(page, 'end-session-dialog', { fullPage: false })
      await page.locator('[data-life14="finish"]').click()
      await expect(page.getByRole('heading', { name: 'Shadows of the Past · Session report' })).toBeVisible()
      await capture(page, 'session-report')
    },
  },
  {
    title: 'Digital session and Player Screen',
    async run({ page, context }, capture) {
      await openApp(page)
      const opened = context.waitForEvent('page')
      await startExampleSession(page, 'Digital')
      const player = await opened
      await expect(player).toHaveTitle('ARCANA — Player Screen')
      await expect(page.locator('[data-control15]')).toBeVisible()
      await capture(page, 'live-digital')
      await capture(player, 'player-screen', { fullPage: false })
    },
  },
]
