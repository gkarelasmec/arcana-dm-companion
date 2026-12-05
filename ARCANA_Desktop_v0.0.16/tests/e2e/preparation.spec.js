import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

const steps = [
  [0, 'Campaign, World & Tone'],
  [3, 'Rules & Configuration'],
  [4, 'Players & Party'],
  [5, 'Table Agreements & Logistics'],
  [7, 'Campaign Story'],
  [8, 'Party Connections'],
  [9, 'Session Zero Journal'],
  [10, 'Review & Finalize'],
]

test('walks through every Session Zero step', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await page.locator('[data-action="beginZero"]').click()

  for (const [step, title] of steps) {
    await page.locator(`[data-step="${step}"]`).click()
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
  }
})

test('keeps Session Zero fields and Writing Studio text after a reload', async ({ page }) => {
  const premise = 'A made-up premise: Ο φάρος σβήνει 🕯'
  const manuscript = 'The lantern city sleeps.'
  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('#x-description').fill(premise)
  await page.getByText('Additional Details').click()
  await page.locator('#x-tagline').fill('Keep the light')
  const editor = page.locator('[aria-label="World manuscript"][contenteditable="true"]')
  await editor.click()
  await editor.pressSequentially(manuscript)
  await expectStored(page, premise)
  await expectStored(page, 'Keep the light')
  await expectStored(page, manuscript)

  await page.reload()
  // An unfinished Session Zero that was already started opens straight in the wizard.
  await openCampaign(page, 'Lantern Coast')

  await expect(page.locator('#x-description')).toHaveValue(premise)
  await expect(page.locator('#x-tagline')).toHaveValue('Keep the light')
  await expect(editor).toHaveText(manuscript)
})

test('creates a session from scratch with its preparation steps', async ({ page }) => {
  await openApp(page)
  await openCampaign(page, 'Crimson House')
  await page.getByRole('button', { name: /New Session/ }).click()

  await page.locator('[data-create4="Create from Scratch"]').click()

  await expect(page.getByRole('heading', { name: 'Session Identity', level: 1 })).toBeVisible()
  await expect(page.locator('[data-step]')).toHaveCount(12)
  await page.locator('#x-title').fill('The Quiet Quay')
  await expectStored(page, 'The Quiet Quay')
  const date = page.getByRole('textbox', { name: 'Session Date', exact: true })
  await date.fill('12/6/2026')
  await date.press('Tab')
  await expectStored(page, '2026-12-06')
  const time = page.getByRole('textbox', { name: 'Starting Time', exact: true })
  await time.fill('7:30 PM')
  await time.press('Tab')
  await expectStored(page, '19:30')
  await page.locator('[data-action="exitWizard"]').first().click()
  await expect(page.locator('.sessionrow')).toHaveCount(4)
  await expect(page.locator('.sessionrow').last()).toContainText('The Quiet Quay')
  await expect(page.locator('.sessionrow').last()).toContainText('Draft')
  const summary = page.getByRole('region', { name: 'Session preparation summary' })
  await expect(summary).toContainText('The Quiet Quay')
  await expect(summary).toContainText('Dec 6, 2026')
  await expect(summary).toContainText(/7:30\s*PM/)
})

test('private journal notes come first and optional tasks and blank sheets do not demand attention', async ({
  page,
}) => {
  await openApp(page)
  await createCampaign(page, 'Quiet Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="9"]').click()
  const notes = page.getByRole('textbox', { name: 'Private Session Notes', exact: true })
  await expect(notes).toBeVisible()
  expect(
    await notes.evaluate(node =>
      Boolean(
        node.compareDocumentPosition([...document.querySelectorAll('h2')].find(h => h.textContent === 'Attendance')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ),
  ).toBe(true)
  const task = page.getByLabel('New optional task')
  await expect(task).toBeHidden()
  await page.getByText('Add a follow-up task', { exact: true }).click()
  await expect(task).toBeVisible()
  await page.locator('[data-step="10"]').click()
  const integrity = page
    .locator('section.sectionpanel')
    .filter({ has: page.getByRole('heading', { name: 'Campaign Integrity', exact: true }) })
    .first()
  await expect(integrity).toBeVisible()
  await expect(integrity).not.toContainText('Character sheets present')
  await expect(integrity).not.toContainText('Character names recorded')
})
