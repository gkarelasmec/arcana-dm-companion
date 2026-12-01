import { createCampaign, expect, openApp, test } from './arcana.js'
test('review accordion supports readable hover and keyboard expansion', async ({ page }, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Accordion Fixture')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="10"]').click()
  const panel = page.getByRole('button', { name: 'Optional narrative preparation' })
  await panel.hover()
  await page.waitForTimeout(300)
  await expect
    .poll(async () =>
      Number(await panel.locator('.v-expansion-panel-title__overlay').evaluate(el => getComputedStyle(el).opacity)),
    )
    .toBeLessThan(0.3)
  await panel.screenshot({ path: testInfo.outputPath('accordion-hover.png') })
  await page.keyboard.press('Tab')
  await panel.focus()
  await panel.press('Enter')
  await expect(panel).toHaveAttribute('aria-expanded', 'true')
  await panel.press('Enter')
  await expect(panel).toHaveAttribute('aria-expanded', 'false')
  await page.setViewportSize({ width: 720, height: 900 })
  await panel.screenshot({ path: testInfo.outputPath('accordion-narrow.png') })
})
