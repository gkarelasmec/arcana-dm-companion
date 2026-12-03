import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('world fields use canonical dependent options and restore the confirmed value on failure', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Shared Field Coast')
  await page.locator('[data-action="beginZero"]').click()
  const setting = page.getByRole('combobox', { name: 'Setting / World' })
  const era = page.getByRole('combobox', { name: 'Era / Time Period' })
  const region = page.getByRole('combobox', { name: 'Starting Region' })

  await setting.fill('Forgotten Realms')
  await setting.press('ArrowDown')
  await expect(setting).toHaveAttribute('aria-activedescendant', /x-setting-option-/)
  await setting.press('Enter')
  await expectStored(page, 'Forgotten Realms')
  await expect(region).toBeEditable()
  await region.click()
  await expect(page.getByRole('option', { name: /Sword Coast/ })).toBeVisible()
  await region.press('Escape')

  await era.fill('\u00c9poque priv\u00e9e')
  await era.press('ArrowDown')
  await page.getByRole('option', { name: /Use custom: \u00c9poque priv\u00e9e/ }).click()
  await expectStored(page, '\u00c9poque priv\u00e9e')
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    window.restoreSharedFieldPut = () => {
      IDBObjectStore.prototype.put = put
    }
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args)
      if (this.name === 'metadata') queueMicrotask(() => this.transaction.abort())
      return request
    }
  })
  await setting.click()
  await page.getByRole('option', { name: /Eberron/ }).click()
  await expect(page.getByText('Could not save this field. Try again.')).toBeVisible()
  await expect(setting).toHaveValue('Forgotten Realms')
  await page.evaluate(() => window.restoreSharedFieldPut())

  await setting.click()
  await page.getByRole('option', { name: /Eberron/ }).click()
  await expectStored(page, 'Eberron')
  await region.click()
  await expect(page.getByRole('option', { name: /Sword Coast/ })).toHaveCount(0)
  await region.press('Escape')
  await expect(era).toHaveValue('\u00c9poque priv\u00e9e')
  await page.reload()
  await openCampaign(page, 'Shared Field Coast')
  await expect(setting).toHaveValue('Eberron')
  await expect(era).toHaveValue('\u00c9poque priv\u00e9e')
})
