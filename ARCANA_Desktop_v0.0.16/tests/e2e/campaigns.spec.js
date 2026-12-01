import {
  campaignCard,
  createCampaign,
  expect,
  expectSaved,
  expectStored,
  openApp,
  openCampaign,
  openLibrary,
  storedMetadata,
  test,
} from './arcana.js'

const name = 'Lantern Coast'

test('requires a title for a new campaign', async ({ page }) => {
  await openApp(page)
  await page.locator('[data-action="newCampaign"]').click()

  await page.getByRole('button', { name: /Create & Begin Session 0/ }).click()

  // Current behavior: the dialog stays open and nothing is created.
  await expect(page.locator('#modal')).toBeVisible()
  await page.locator('#modal [data-action="closeModal"]').click()
  await openLibrary(page)
  await expect(page.getByRole('article')).toHaveCount(1)
})

test('creates a campaign that survives a reload and can only add sessions after Session Zero', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, name)
  await expectStored(page, name)

  await page.reload()
  await openCampaign(page, name)

  // A campaign whose Session Zero was never started opens on the welcome screen.
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-action="exitWizard"]').first().click()
  await expect(page.locator('.sessionrow')).toHaveCount(1)
  await expect(page.locator('[data-action="newSession"]')).toBeDisabled()
  await expect(page.getByText('Complete Session Zero before creating Session 1.')).toBeVisible()
})

test('deletes a campaign only after confirmation', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, name)
  await page.locator('#homeBtn').click()
  await openLibrary(page)
  const card = campaignCard(page, name)

  await card.locator('[data-delete-c]').click()
  await page.locator('#modal [data-action="closeModal"]').click()
  await expect(card).toBeVisible()

  await card.locator('[data-delete-c]').click()
  await page.locator('#confirmDelete').click()
  await expect(card).toHaveCount(0)
  await expect.poll(() => storedMetadata(page)).not.toContain(name)
  await expectSaved(page)

  await page.reload()
  await openLibrary(page)
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(campaignCard(page, 'Crimson House')).toBeVisible()
})

test('offers to continue the last opened campaign, also after a reload', async ({ page }) => {
  await openApp(page)
  const recent = page.locator('.home10-recent')
  await expect(recent).toHaveCount(0)

  // A new campaign isn't remembered until it is opened.
  await createCampaign(page, name)
  await expectStored(page, name)
  await page.locator('#homeBtn').click()
  await expect(recent).toHaveCount(0)

  await openCampaign(page, name)
  await expect(page.locator('[data-action="beginZero"]')).toBeVisible()
  await page.locator('#homeBtn').click()
  await expect(recent).toContainText(name)
  const id = await recent.locator('[data-open-c]').getAttribute('data-open-c')
  expect(await page.evaluate(() => localStorage.getItem('arcana.ui10.recent'))).toBe(id)

  await expectSaved(page)
  await page.reload()
  await expect(recent).toContainText(name)
  await recent.getByRole('button', { name: /Continue campaign/ }).click()
  await expect(page.locator('[data-action="beginZero"]')).toBeVisible()
})

test('resets the party member and the story graph view when a campaign opens', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, name)
  await page.locator('[data-action="beginZero"]').click()

  await page.locator('[data-step="4"]').click()
  const previous = page.getByRole('button', { name: '← Previous' })
  await expect(previous).toBeDisabled()
  await page.getByRole('button', { name: 'Next Character →' }).click()
  await expect(previous).toBeEnabled()

  await page.locator('[data-step="8"]').click()
  const world = page.locator('#nxworld')
  const before = await world.getAttribute('transform')
  await page.locator('[data-nxzoom=".2"]').click()
  await expect(world).not.toHaveAttribute('transform', before)

  await page.locator('#homeBtn').click()
  await openCampaign(page, name)
  await expect(world).toHaveAttribute('transform', before)
  await page.locator('[data-step="4"]').click()
  await expect(previous).toBeDisabled()
})
