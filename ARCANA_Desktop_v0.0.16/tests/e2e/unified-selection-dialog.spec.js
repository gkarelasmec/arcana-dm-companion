import { createCampaign, expect, openApp, test } from './arcana.js'

const cover =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAUCAIAAABj86gYAAAAIElEQVR4nGOIsumhKWIYtWDUglELRi0YtWDUglELiEEAPYnVH0bl9/8AAAAASUVORK5CYII='

test('report radio selection uses primary color and preserves report themes', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Report Selection Fixture')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="10"]').click()
  await page.locator('summary').filter({ hasText: 'Report Center' }).click()
  await page.locator('[data-report="public"]').click()
  const studio = page.getByRole('region', { name: 'Session Zero report preview', exact: true })
  await studio.getByRole('button', { name: 'Customize report' }).click()
  const classic = studio.getByRole('radio', { name: 'ARCANA Classic' })
  const print = studio.getByRole('radio', { name: 'Print Friendly' })
  const paper = studio.locator('.report-paper header')
  await expect(classic).toBeChecked()
  await expect(paper).toHaveCSS('background-color', 'rgb(34, 29, 37)')
  await print.focus()
  await print.press('Space')
  await expect(print).toBeChecked()
  await expect(classic).not.toBeChecked()
  const wrapper = print.locator(
    'xpath=ancestor::div[contains(concat(" ",normalize-space(@class)," ")," v-selection-control ")]',
  )
  await expect(wrapper.locator('.v-selection-control__wrapper')).toHaveClass(/text-primary/)
  await expect(paper).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await classic.press('Space')
  await expect(classic).toBeChecked()
  await expect(paper).toHaveCSS('background-color', 'rgb(34, 29, 37)')
})

test('cover preview uses the dialog surface and restores focus on Escape', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Dialog Surface Fixture')
  await page.locator('[data-action="beginZero"]').click()
  const field = page.locator('.campaign-cover')
  await field.locator('#x-cover').setInputFiles({
    name: 'cover.png',
    mimeType: 'image/png',
    buffer: Buffer.from(cover, 'base64'),
  })
  await expect(field.getByRole('status')).toHaveText('Cover saved.')
  const thumbnail = field.getByRole('button', { name: 'Preview campaign cover' })
  await thumbnail.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Campaign Cover' })
  const card = dialog.locator('.cover-preview')
  await expect(card).toHaveCSS('background-color', 'rgb(27, 29, 34)')
  await expect(card).toHaveCSS('border-top-color', 'rgb(57, 59, 64)')
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.setViewportSize({ width: 720, height: 900 })
  expect((await card.boundingBox()).width).toBeLessThanOrEqual(720)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(thumbnail).toBeFocused()
  const remove = field.getByRole('button', { name: 'Remove', exact: true })
  await expect(remove).toHaveCSS('color', 'rgb(228, 161, 165)')
  await remove.press('Enter')
  const cancel = field.getByRole('button', { name: 'Cancel' })
  await expect(cancel).toBeFocused()
  await cancel.press('Enter')
  await expect(remove).toBeFocused()
  await expect(thumbnail).toBeVisible()
})
