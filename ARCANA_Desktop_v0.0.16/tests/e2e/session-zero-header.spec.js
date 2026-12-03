import { createCampaign, expect, expectStored, openApp, test } from './arcana.js'

test('header preserves the active wizard until the current save is confirmed', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Header Coast')
  await page.locator('[data-action="beginZero"]').click()
  await expectStored(page, 'Header Coast')
  const mainMenu = page.getByRole('button', { name: 'Main Menu' })
  await expect(mainMenu).toHaveClass(/v-btn--variant-tonal/)
  await expect(page.getByRole('button', { name: /Notifications/ })).toHaveClass(/v-btn--variant-tonal/)
  await page.evaluate(() => {
    const transaction = IDBDatabase.prototype.transaction
    const put = IDBObjectStore.prototype.put
    window.restoreProbePut = () => {
      IDBObjectStore.prototype.put = put
      IDBDatabase.prototype.transaction = transaction
    }
    IDBDatabase.prototype.transaction = function (stores, mode, ...options) {
      if (stores === 'metadata' && mode === 'readwrite') throw new Error('Synthetic write failure')
      return transaction.call(this, stores, mode, ...options)
    }
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'metadata') throw new Error('Synthetic write failure')
      return put.apply(this, args)
    }
  })
  const title = page.locator('#x-campaignName')
  await title.fill('Unsaved ????????')
  await mainMenu.click()
  await expect(mainMenu).toBeEnabled()
  await expect(mainMenu).toBeFocused()
  await expect(title).toHaveValue('Unsaved ????????')
  await expect(page.getByRole('heading', { name: 'Campaign, World & Tone', level: 1 })).toBeVisible()
  await page.evaluate(() => window.restoreProbePut())
  await page.evaluate(() => {
    window.homeMounts = 0
    new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1 && (node.matches('.home10') || node.querySelector('.home10'))) window.homeMounts++
        }
      }
    }).observe(document.querySelector('#app'), { subtree: true, childList: true })
    const home = document.querySelector('#homeBtn')
    home.click()
    document.querySelector('.zero-back').click()
    home.click()
  })
  await expect(page.getByRole('heading', { name: 'Your adventure awaits.' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.homeMounts)).toBe(1)
  await expectStored(page, 'Unsaved ????????')
})

test('shared header buttons keep readable state layers and keyboard focus', async ({ page }) => {
  await openApp(page)
  for (const name of ['Main Menu', 'Notifications']) {
    const button = page.getByRole('button', { name, exact: true })
    const overlay = button.locator('.v-btn__overlay')
    await expect(button).toHaveClass(/v-btn--variant-tonal/)
    await expect(button.locator('svg')).toBeVisible()
    const initial = await button.boundingBox()
    await expect(overlay).toHaveCSS('opacity', '0')
    await button.hover()
    await expect(overlay).toHaveCSS('opacity', '0.04')
    await page.mouse.down()
    await expect.poll(async () => Number(await overlay.evaluate(el => getComputedStyle(el).opacity))).toBeLessThan(0.3)
    await page.mouse.move(0, 0)
    await page.mouse.up()
    await button.blur()
    await page.keyboard.press('Tab')
    await button.focus()
    await expect(button).toBeFocused()
    await expect(overlay).toHaveCSS('opacity', '0.12')
    await expect(button).toHaveCSS('outline-style', 'solid')
    const box = await button.boundingBox()
    expect(box.width).toBe(initial.width)
    expect(box.height).toBe(initial.height)
    await button.evaluate(el => {
      el.disabled = true
    })
    await expect(button).toBeDisabled()
    await expect(button.locator('svg')).toBeVisible()
    await button.evaluate(el => {
      el.disabled = false
    })
  }
  await page.getByRole('button', { name: 'Main Menu', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Notifications', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Notifications', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toBeVisible()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toBeHidden()
})
