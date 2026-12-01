import { createCampaign, expect, openApp, test } from './arcana.js'
test('attendance checkbox remains keyboard operable', async ({ page }, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Selection Fixture')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="9"]').click()
  const box = page.getByRole('checkbox').first()
  const control = box.locator(
    'xpath=ancestor::div[contains(concat(" ",normalize-space(@class)," ")," v-selection-control ")]',
  )
  await control.hover()
  await page.waitForTimeout(300)

  await control.screenshot({ path: testInfo.outputPath('checkbox-hover.png') })
  await box.focus()
  await box.press('Space')
  await expect(box).toBeChecked()
  await expect(control.locator('.v-selection-control__wrapper')).toHaveClass(/text-primary/)
  await control.screenshot({ path: testInfo.outputPath('checkbox-checked.png') })
  await box.press('Space')
  await expect(box).not.toBeChecked()
  await page.setViewportSize({ width: 720, height: 900 })
  await control.screenshot({ path: testInfo.outputPath('checkbox-narrow.png') })
})
