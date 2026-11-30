import { createCampaign, expect, openApp, test } from './arcana.js'

test('Advancement keeps its indicator inside the same field', async ({ page }, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Pilot Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="3"]').click()
  const field = page.locator('.arcana-advancement')
  await expect(field.locator('.v-field__append-inner')).toHaveCSS('border-left-width', '0px')
  await field.getByRole('combobox', { name: 'Advancement' }).click()
  await expect(page.getByRole('option', { name: /Milestone/ }).first()).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('advancement-pilot.png') })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox', { name: 'Advancement options' })).toBeHidden()
})
