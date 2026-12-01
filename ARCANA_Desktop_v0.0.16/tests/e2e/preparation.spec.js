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

test('Review & Finalize keeps optional actions separate from campaign completion', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Review Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="10"]').click()
  const foundation = 'Campaign, World & Tone'
  const review = page.getByRole('status').filter({ hasText: 'sections reviewed' })
  await expect(review).toHaveText('0 of 7 sections reviewed')
  await page.getByRole('button', { name: 'Confirm ' + foundation, exact: true }).click()
  await expect(review).toHaveText('1 of 7 sections reviewed')
  await page.getByRole('button', { name: 'Reopen ' + foundation, exact: true }).click()
  await expect(review).toHaveText('0 of 7 sections reviewed')
  const complete = page.getByRole('button', { name: 'Complete Session Zero', exact: true })
  await expect(complete).toHaveClass(/v-btn--variant-flat/)
  await expect(complete).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Export campaign backup' })).toHaveClass(/v-btn--variant-tonal/)
  const narrative = page.getByRole('button', { name: 'Optional narrative preparation' })
  await narrative.hover()
  await expect(narrative).toHaveCSS('color', 'rgb(239, 233, 223)')
  await expect(narrative).not.toHaveCSS('background-color', 'rgb(239, 233, 223)')
  await narrative.press('Enter')
  await expect(narrative).toHaveAttribute('aria-expanded', 'true')
  await expect(complete).toBeEnabled()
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
  await page.locator('[data-action="newSession"]').click()

  await page.locator('[data-create4="Create from Scratch"]').click()

  await expect(page.getByRole('heading', { name: 'Session Identity', level: 1 })).toBeVisible()
  await expect(page.locator('[data-step]')).toHaveCount(12)
  await page.locator('#x-title').fill('The Quiet Quay')
  await expectStored(page, 'The Quiet Quay')
  await page.locator('[data-action="exitWizard"]').first().click()
  await expect(page.locator('.sessionrow')).toHaveCount(4)
  await expect(page.locator('.sessionrow').last()).toContainText('The Quiet Quay')
  await expect(page.locator('.sessionrow').last()).toContainText('Draft')
})

test('confirms and reopens a Session Zero section using the heading control', async ({ page }, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Checklist')
  await page.locator('[data-action="beginZero"]').click()
  const row = page.locator('.wizard-title-row')
  const complete = row.getByRole('button', { name: 'Complete Section' })
  const completed = row.getByRole('button', { name: 'Section Completed' })
  await expect(row.getByRole('heading')).toHaveText('Campaign, World & Tone')
  await expect(complete).toHaveAttribute('aria-pressed', 'false')
  await row.screenshot({ path: testInfo.outputPath('section-incomplete.png') })
  const initial = await complete.boundingBox()
  await complete.press('Enter')
  await expect(completed).toHaveAttribute('aria-pressed', 'true')
  expect((await completed.boundingBox()).width).toBe(initial.width)
  await expect(page.getByText('1 of 7 sections completed')).toBeVisible()

  await page.reload()
  await openCampaign(page, 'Lantern Checklist')
  await expect(completed).toHaveAttribute('aria-pressed', 'true')
  await page.setViewportSize({ width: 720, height: 900 })
  await completed.scrollIntoViewIfNeeded()
  await expect(completed).toBeInViewport()
  await row.screenshot({ path: testInfo.outputPath('section-completed-narrow.png') })
  await completed.press('Enter')
  await expect(complete).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByText('0 of 7 sections completed')).toBeVisible()
})
