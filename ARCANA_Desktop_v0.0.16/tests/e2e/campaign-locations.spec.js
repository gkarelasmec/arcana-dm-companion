import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('finds campaign locations by parent and opens the edit form above the registry', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Evening Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="7"]').first().click()

  const registry = page
    .locator('section')
    .filter({
      has: page.getByRole('heading', { name: /^Campaign Locations/ }),
    })
    .last()
  const add = registry.getByRole('button', { name: 'Add location', exact: true })
  const name = registry.getByRole('textbox', { name: 'Name', exact: true })
  async function addLocation(title, parent) {
    await add.click()
    await expect(name).toBeFocused()
    await name.fill(title)
    if (parent) {
      await registry.getByRole('combobox', { name: 'Parent location (optional)' }).click()
      await page.getByRole('option', { name: parent, exact: true }).click()
    }
    await registry.getByRole('button', { name: 'Save location', exact: true }).click()
    await expectStored(page, title)
    await expect(registry.getByRole('group', { name: title, exact: true })).toBeVisible()
  }
  await addLocation('Φάρος')
  await addLocation('Lantern Dock', 'Φάρος')
  await addLocation('Far Island')
  await page.reload()
  await openCampaign(page, 'Evening Coast')
  await page.locator('[data-step="7"]').first().click()
  const search = registry.getByRole('textbox', { name: 'Search locations' })
  await search.fill('ΦΑΡΟΣ')
  const dock = registry.getByRole('group', { name: 'Lantern Dock', exact: true })
  await expect(dock).toContainText('Parent: Φάρος')
  await expect(registry.getByRole('group', { name: 'Far Island', exact: true })).toHaveCount(0)
  await dock.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(name).toBeFocused()
  await expect(name).toHaveValue('Lantern Dock')
  await registry.getByRole('button', { name: 'Cancel', exact: true }).click()
  await dock.getByRole('button', { name: 'Use as starting location', exact: true }).click()
  await expect(dock).toContainText('Starting location')
  await expectStored(page, 'openingLocationId')
  await page.reload()
  await openCampaign(page, 'Evening Coast')
  await page.locator('[data-step="7"]').first().click()
  await expect(dock).toContainText('Starting location')
  await expect(dock.getByRole('button', { name: 'Use as starting location', exact: true })).toHaveCount(0)
  await search.fill('Unlisted place')
  await expect(registry.getByRole('status')).toHaveText('No locations match your search.')
})
