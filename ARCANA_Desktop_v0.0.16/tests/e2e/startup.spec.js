import { expect, openApp, openLibrary, sessionRow, storedMetadata, test, campaignCard } from './arcana.js'

test('starts on the main menu and stores the example campaign locally', async ({ page }) => {
  await openApp(page)

  await expect(page).toHaveTitle('ARCANA — Dungeon Master Companion')
  await expect(page.locator('.home10-grid button')).toHaveCount(3)
  await expect(page.getByText('1 local campaign(s)')).toBeVisible()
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
