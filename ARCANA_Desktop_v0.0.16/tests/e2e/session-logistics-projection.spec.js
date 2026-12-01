import { createCampaign, expect, expectStored, openApp, test } from './arcana.js'

test('Session Logistics presents common fields directly and retains the optional break field', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Logistics Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="5"]').click()
  const main = page.locator('.workmain')
  await expect(main.getByRole('heading', { name: /Session Logistics/ })).toBeVisible()
  const fields = main.locator(
    '#x-frequency, #x-format, #x-startTime, #x-duration, #x-minimum, #x-location, #x-absence, #x-logistics',
  )
  await expect
    .poll(() => fields.evaluateAll(nodes => nodes.map(node => node.id)))
    .toEqual([
      'x-frequency',
      'x-format',
      'x-startTime',
      'x-duration',
      'x-minimum',
      'x-location',
      'x-absence',
      'x-logistics',
    ])
  await expect(main.locator('#x-breaks')).toBeHidden()
  await main.getByRole('button', { name: 'Optional logistics details' }).click()
  await expect(main.locator('#x-breaks')).toBeVisible()
  await main.locator('#x-breaks').fill('Every 90 minutes')
  await expectStored(page, 'Every 90 minutes')
  await main.locator('#x-location').fill('Community library')
  await expectStored(page, 'Community library')
})
