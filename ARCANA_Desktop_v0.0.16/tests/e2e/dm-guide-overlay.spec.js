import { createCampaign, expect, openApp, test } from './arcana.js'

test('one narrative overlay follows the current anchor and functional tooltips work with the guide off', async ({
  page,
}) => {
  await openApp(page)
  await createCampaign(page, 'Guide Coast')
  await page.locator('[data-action="beginZero"]').click()
  const overlay = page.locator('#arcanaHelp6')
  const titleHelp = page.locator('label[for="x-campaignName"] .help6-marker')
  await expect(overlay).toHaveCount(1)
  await titleHelp.focus()
  await expect(overlay).toBeVisible()
  await expect(overlay).toContainText('DM GUIDE')
  await expect(titleHelp).toHaveAttribute('aria-describedby', /arcanaHelp6/)
  await titleHelp.press('Escape')
  await expect(overlay).toBeHidden()
  await expect(titleHelp).not.toHaveAttribute('aria-describedby', /arcanaHelp6/)
  await page.locator('#help6Toggle').click()
  await expect(page.locator('#help6Toggle')).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Collapse sidebar' }).hover()
  await expect(page.getByRole('tooltip', { name: 'Collapse sidebar' })).toBeVisible()
  await expect(overlay).toBeHidden()
})
