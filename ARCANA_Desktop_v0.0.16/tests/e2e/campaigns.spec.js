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
  await page.getByRole('button', { name: /New Campaign/ }).click()
  const dialog = page.getByRole('dialog', { name: 'New Campaign' })
  const create = page.getByRole('button', { name: /Create & Begin Session 0/ })

  // Current behavior: the dialog stays open and nothing is created, both for an empty title (the browser's own check)
  // and for one that is blank after trimming (the dialog's message).
  await create.click()
  await expect(dialog).toBeVisible()
  await page.locator('#newName').fill('   ')
  await create.click()
  await expect(dialog).toContainText('Enter a campaign title.')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toHaveCount(0)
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
  await expect(page.getByRole('button', { name: /New Session/ })).toBeDisabled()
  await expect(page.getByText('Complete Session Zero before creating Session 1.')).toBeVisible()
})

test('deletes a campaign only after confirmation', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, name)
  await page.locator('#homeBtn').click()
  await openLibrary(page)
  const card = campaignCard(page, name)

  const actions = card.getByRole('button', { name: `Actions for ${name}` })
  const requestDeletion = async () => {
    await actions.press('Enter')
    await page.getByRole('menuitem', { name: 'Delete campaign' }).click()
  }
  const dialog = page.getByRole('dialog', { name: 'Delete campaign?' })

  await requestDeletion()
  await expect(dialog).toContainText(`This removes ${name} and all of its sessions`)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(card).toBeVisible()

  // Escape closes it too, and focus returns to the button, as with the native dialog before.
  await requestDeletion()
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('[role=dialog]')))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(actions).toBeFocused()

  await requestDeletion()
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
  await recent.getByRole('button', { name: 'Continue foundation', exact: false }).click()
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

test('the recent campaign shows its next session and opens the overview without starting play', async ({ page }) => {
  await openApp(page)
  await openCampaign(page, 'Crimson House')
  await page.locator('#homeBtn').click()
  const recent = page.locator('.home10-recent')
  await expect(recent).toContainText('Shadows of the Past')
  await expect(recent).toContainText('Planned')
  await recent.getByRole('button', { name: /Open campaign overview/ }).click()
  await expect(page.getByRole('heading', { name: 'Select your session' })).toBeVisible()
  await expect(page.locator('.sessionrow').filter({ hasText: 'Shadows of the Past' })).toContainText('Planned')
})
