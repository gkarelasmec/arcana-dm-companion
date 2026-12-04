import { createCampaign, expect, openApp, test } from './arcana.js'

test('keyboard focus follows the Session Zero sidebar as it collapses and expands', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Sidebar Coast')
  await page.locator('[data-action="beginZero"]').click()
  const collapse = page.getByRole('button', { name: 'Collapse sidebar' })
  const expand = page.getByRole('button', { name: 'Expand sidebar' })
  await collapse.press('Enter')
  await expect(expand).toBeFocused()
  await expect(expand).toHaveCSS('outline-width', '2px')
  await expect(expand).toHaveCSS('outline-style', 'solid')
  await expect(expand).toHaveCSS('outline-color', 'rgb(198, 166, 107)')
  await expect(expand).toHaveAttribute('aria-expanded', 'false')
  await expand.press('Enter')
  await expect(collapse).toBeFocused()
  await expect(collapse).toHaveAttribute('aria-expanded', 'true')
})
