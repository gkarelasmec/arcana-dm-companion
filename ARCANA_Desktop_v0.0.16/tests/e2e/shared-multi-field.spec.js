import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('shared multi-select preserves custom values, source presets and confirmed selections', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Multi Field Coast')
  await page.locator('[data-action="beginZero"]').click()
  const tone = page.getByRole('combobox', { name: 'Tone', exact: true })
  await tone.fill('Morally Grey')
  await tone.press('ArrowDown')
  await tone.press('Enter')
  await expectStored(page, 'Morally Grey')
  await tone.fill('\u0393\u03cd\u03c1\u03bf\u03c2')
  await tone.press('ArrowDown')
  await page.getByRole('option', { name: /Use custom: / }).click()
  await expectStored(page, '\u0393\u03cd\u03c1\u03bf\u03c2')
  await page.locator('[data-step="3"]').click()
  const sources = page.getByRole('combobox', { name: 'Allowed Rulebooks & Supplements' })
  const field = sources.locator('xpath=ancestor::div[contains(@class,"arcana-advancement")]')
  await expect(field.getByText("Player's Handbook (2024)", { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Core 2014', exact: true }).click()
  await expect(field.getByText("Player's Handbook (2014)", { exact: true })).toBeVisible()
  await expectStored(page, "Player's Handbook (2014)")

  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    window.restoreMultiPut = () => {
      IDBObjectStore.prototype.put = put
    }
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args)
      if (this.name === 'metadata') queueMicrotask(() => this.transaction.abort())
      return request
    }
  })
  await sources.fill('Synthetic Guide')
  await sources.press('ArrowDown')
  await page.getByRole('option', { name: /Use custom: Synthetic Guide/ }).click()
  await expect(field.getByText('Could not save this field. Try again.')).toBeVisible()
  await expect(field.getByText('Synthetic Guide', { exact: true })).toHaveCount(0)
  await page.evaluate(() => window.restoreMultiPut())
  await sources.fill('Synthetic Guide')
  await sources.press('ArrowDown')
  await page.getByRole('option', { name: /Use custom: Synthetic Guide/ }).click()
  await expectStored(page, 'Synthetic Guide')
  await page.reload()
  await openCampaign(page, 'Multi Field Coast')
  await page.locator('[data-step="3"]').click()
  await expect(field.getByText('Synthetic Guide', { exact: true })).toBeVisible()
  await expect(field.getByText("Player's Handbook (2014)", { exact: true })).toBeVisible()
})
