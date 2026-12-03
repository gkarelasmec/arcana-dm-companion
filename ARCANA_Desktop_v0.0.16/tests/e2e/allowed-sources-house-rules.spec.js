import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

const presets = [
  ['Core 2024/25', "Player's Handbook (2024)"],
  ['Core 2014', "Player's Handbook (2014)"],
  ['Major Supplements', "Xanathar's Guide to Everything"],
  ['Campaign Settings', 'Eberron: Rising from the Last War'],
  ['Additional Supplements', "Fizban's Treasury of Dragons"],
  ['Additional Content', 'Unearthed Arcana (Playtest)'],
]

test('Section 02 keeps sources additive, clearable and independent of house rules after reload', async ({
  page,
}, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Source Fixture')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="3"]').click()
  const sources = page.getByRole('combobox', { name: 'Allowed Rulebooks & Supplements' })
  const rule = page.locator('#x-houseRules')
  const level = page.locator('#x-level')
  const edition = await page.locator('#x-edition').inputValue()
  await level.fill('3')
  await page.screenshot({ path: testInfo.outputPath('section-02-initial.png') })
  await expect(page.getByRole('heading', { name: 'Game System & Progression' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Allowed Sources' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'House Rules', exact: true })).toBeVisible()
  await rule.fill('Optional rule: κόσμος and dragons')
  await expectStored(page, 'Optional rule: κόσμος and dragons')
  await sources.fill('Custom Ω book')
  await sources.press('ArrowDown')
  await page.getByRole('option', { name: /Use custom: Custom Ω book/ }).click()
  await expectStored(page, 'Custom Ω book')
  for (const [label, book] of presets) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expectStored(page, book)
  }
  await expect(page.getByText('Custom Ω book', { exact: true })).toBeVisible()
  await expect(page.getByText('23 sources selected')).toBeVisible()
  await page.getByRole('button', { name: 'Core 2014', exact: true }).click()
  await expect(page.getByText('23 sources selected')).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('section-02-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 900, height: 900 })
  await page.screenshot({ path: testInfo.outputPath('section-02-narrow.png'), fullPage: true })
  await page.reload()
  await openCampaign(page, 'Source Fixture')
  await page.locator('[data-step="3"]').click()
  await expect(page.getByText('Custom Ω book', { exact: true })).toBeVisible()
  await expect(page.getByText("Xanathar's Guide to Everything", { exact: true })).toBeVisible()
  await expect(level).toHaveValue('3')
  await expect(page.locator('#x-edition')).toHaveValue(edition)
  await expect(rule).toHaveValue('Optional rule: κόσμος and dragons')
  await rule.scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('section-02-house-rules.png') })
  await page.getByRole('button', { name: 'Clear All Sources' }).click()
  await expect(page.getByText('0 sources selected')).toBeVisible()
  await expect(rule).toHaveValue('Optional rule: κόσμος and dragons')
  await expectStored(page, 'Source Fixture')
  await page.reload()
  await openCampaign(page, 'Source Fixture')
  await page.locator('[data-step="3"]').click()
  await expect(page.getByText('0 sources selected')).toBeVisible()
  await expect(rule).not.toBeEmpty()
  await page.getByRole('button', { name: 'Core 2014', exact: true }).click()
  await expect(page.getByText("Player's Handbook (2014)", { exact: true })).toBeVisible()
  await expect(page.getByText('Custom Ω book', { exact: true })).toHaveCount(0)
  await expectStored(page, "Player's Handbook (2014)")
  await page.reload()
  await openCampaign(page, 'Source Fixture')
  await page.locator('[data-step="3"]').click()
  await expect(page.getByText("Player's Handbook (2014)", { exact: true })).toBeVisible()
  await expect(rule).toHaveValue('Optional rule: κόσμος and dragons')
})

test('failed source save rolls back and permits a retry', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Source Failure Fixture')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="3"]').click()
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    window.restoreSourcePut = () => {
      IDBObjectStore.prototype.put = put
    }
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args)
      if (this.name === 'metadata') queueMicrotask(() => this.transaction.abort())
      return request
    }
  })
  const edition = page.getByRole('combobox', { name: 'Ruleset', exact: true })
  const originalEdition = await edition.inputValue()
  await edition.click()
  await page
    .getByRole('option', { name: /Dungeons & Dragons 5e.*2014/ })
    .first()
    .click()
  await expect(edition).toHaveValue(originalEdition)
  await expect(page.getByText("Player's Handbook (2024)", { exact: true })).toBeVisible()
  await expect(page.getByText("Player's Handbook (2014)", { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Core 2014', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Could not save sources' })).toHaveText(
    'Could not save sources. Try again.',
  )
  await expect(page.getByText("Player's Handbook (2014)", { exact: true })).toHaveCount(0)
  await page.evaluate(() => window.restoreSourcePut())
  await page.getByRole('button', { name: 'Core 2014', exact: true }).click()
  await expectStored(page, "Player's Handbook (2014)")
  await page.reload()
  await openCampaign(page, 'Source Failure Fixture')
  await page.locator('[data-step="3"]').click()
  await expect(page.getByText("Player's Handbook (2014)", { exact: true })).toBeVisible()
})

test('changing Ruleset preserves custom sources and applies the existing edition defaults', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Edition Fixture')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="3"]').click()
  const source = page.getByRole('combobox', { name: 'Allowed Rulebooks & Supplements' })
  await source.fill('Custom Edition Book')
  await source.press('ArrowDown')
  await page.getByRole('option', { name: /Use custom: Custom Edition Book/ }).click()
  await expectStored(page, 'Custom Edition Book')
  const edition = page.getByRole('combobox', { name: 'Ruleset', exact: true })
  await edition.click()
  await page
    .getByRole('option', { name: /Dungeons & Dragons 5e.*2014/ })
    .first()
    .click()
  await expect(page.getByText('Custom Edition Book', { exact: true })).toBeVisible()
  await expect(page.getByText("Player's Handbook (2014)", { exact: true })).toBeVisible()
  await expect(page.getByText("Player's Handbook (2024)", { exact: true })).toHaveCount(0)
  await expectStored(page, "Player's Handbook (2014)")
  await page.reload()
  await openCampaign(page, 'Edition Fixture')
  await page.locator('[data-step="3"]').click()
  await expect(page.getByText('Custom Edition Book', { exact: true })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Ruleset', exact: true })).toHaveValue(/2014/)
})
