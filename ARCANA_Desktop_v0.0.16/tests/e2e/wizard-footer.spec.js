import { createCampaign, expect, openApp, test } from './arcana.js'

test('Session Zero footer keeps disabled Back, secondary exit and primary forward navigation', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Council')
  await page.locator('[data-action="beginZero"]').click()
  const footer = page.locator('.workfoot')
  const back = footer.getByRole('button', { name: /Back/ })
  await expect(back).toBeDisabled()
  await expect(footer.getByRole('button', { name: 'Save & Exit' })).toHaveClass(/arcana-button--secondary/)
  const next = footer.getByRole('button', { name: /Next/ })
  await expect(next).toHaveCSS('height', '40px')
  await expect(next).toHaveClass(/arcana-button--primary/)
  await next.press('Enter')
  await expect(page.getByRole('heading', { name: 'Rules & Configuration', level: 1 })).toBeVisible()
  await back.press('Enter')
  await expect(page.getByRole('heading', { name: 'Campaign, World & Tone', level: 1 })).toBeVisible()
})
