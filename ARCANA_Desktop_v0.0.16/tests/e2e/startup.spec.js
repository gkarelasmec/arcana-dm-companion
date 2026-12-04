import { expect, openApp, openLibrary, sessionRow, storedMetadata, test, campaignCard } from './arcana.js'

test('starts on the main menu and stores the example campaign locally', async ({ page }) => {
  await openApp(page)

  await expect(page).toHaveTitle('ARCANA — Dungeon Master Companion')
  await expect(page.locator('.home10-grid button')).toHaveCount(3)
  await expect(page.getByText('1 local campaign')).toBeVisible()
  const card = page.getByRole('button', { name: /Open Campaign/ })
  const icon = await card.locator('.ico10').boundingBox()
  const title = await card.locator('strong').boundingBox()
  const description = await card.locator('small').boundingBox()
  expect(title.y).toBeGreaterThanOrEqual(icon.y + icon.height)
  expect(description.y).toBeGreaterThanOrEqual(title.y + title.height)
  await expect
    .poll(async () => JSON.parse((await storedMetadata(page)) || '{}').campaigns?.map(c => c.name))
    .toEqual(['Crimson House'])
})

test('opens the example campaign and its sessions', async ({ page }) => {
  await openApp(page)
  await openLibrary(page)
  const card = campaignCard(page, 'Crimson House')
  await expect(card).toContainText('EXAMPLE CAMPAIGN')

  await card.locator('[data-open-c]').click()

  await expect(page.locator('.sessionrow')).toHaveCount(3)
  await expect(sessionRow(page, 'Session Zero')).toContainText('Completed')
  await expect(sessionRow(page, 'The Arrival')).toContainText('Completed')
  await expect(sessionRow(page, 'Shadows of the Past')).toContainText('Planned')
})
