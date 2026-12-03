import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('structure cards commit the existing story value and restore selection on reload', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Structure Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="7"]').click()
  const card = page.getByRole('button', { name: 'Sandbox', exact: true })
  await card.press('Enter')
  await expect(card).toHaveAttribute('aria-pressed', 'true')
  await expectStored(page, 'Sandbox / Open World')
  await page.reload()
  await openCampaign(page, 'Structure Coast')
  await page.locator('[data-step="7"]').click()
  await expect(card).toHaveAttribute('aria-pressed', 'true')
})
