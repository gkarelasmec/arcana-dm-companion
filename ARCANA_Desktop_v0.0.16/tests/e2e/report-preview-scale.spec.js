import { createCampaign, expect, openApp, test } from './arcana.js'

test('changing public report scale preserves its audience-filtered content', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Report Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="10"]').click()
  await page.getByText('Report Center', { exact: true }).click()
  await page.locator('[data-report="public"]').click()
  const paper = page.getByRole('region', { name: 'Report document' }).locator('.report-paper')
  await expect(paper).toBeVisible()
  const html = await paper.innerHTML()
  const controls = page.getByRole('group', { name: 'Report preview scale' })
  await controls.getByRole('button', { name: '125%' }).press('Enter')
  await expect(paper).toHaveCSS('zoom', '1.25')
  expect(await paper.innerHTML()).toBe(html)
  await controls.getByRole('button', { name: 'Fit width' }).click()
  await expect(controls.getByRole('button', { name: 'Fit width' })).toHaveAttribute('aria-pressed', 'true')
  await expect(
    page.getByText('No content has been released for this audience. Private material is excluded.'),
  ).toBeVisible()
})
