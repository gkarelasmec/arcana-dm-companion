import { createCampaign, expect, openApp, test } from './arcana.js'

test('report preview fits narrow windows and explains an empty public edition', async ({ page }, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Report Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="10"]').click()
  await page.locator('summary').filter({ hasText: 'Report Center' }).click()
  await page.locator('[data-report="public"]').click()
  const dialog = page.locator('dialog#modal')
  await expect(
    dialog.getByText('No content has been released for this audience. Private material is excluded.'),
  ).toBeVisible()
  expect((await dialog.boundingBox()).width).toBeGreaterThan(800)
  await dialog.screenshot({ path: testInfo.outputPath('session-zero-report-preview.png') })
  await page.setViewportSize({ width: 720, height: 900 })
  expect((await dialog.boundingBox()).width).toBeLessThan(720)
  await dialog.getByRole('button', { name: 'Customize report' }).click()
  await expect(dialog.getByText('Print Friendly', { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()
})
