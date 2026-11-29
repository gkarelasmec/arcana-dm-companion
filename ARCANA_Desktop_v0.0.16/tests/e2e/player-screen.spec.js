import { expect, openApp, startExampleSession, test } from './arcana.js'

// A smoke check only. The full public-data boundary is designed and tested in step 10.
test('opens a blank Player Screen that shows no DM text', async ({ page, context }) => {
  await openApp(page)
  const opened = context.waitForEvent('page')

  await startExampleSession(page, 'Digital')

  const player = await opened
  await expect(player).toHaveTitle('ARCANA — Player Screen')
  await page.locator('#scratch13').fill('DM ONLY made-up secret')
  await expect(page.locator('[data-control15]')).toBeVisible()
  await expect(player.locator('body')).toHaveText('Fullscreen', { useInnerText: true })
  await expect(player.locator('body')).not.toContainText('DM ONLY made-up secret')
  await expect(player.locator('body')).not.toContainText('Shadows of the Past')
})

test('opens no Player Screen for a Traditional session', async ({ page, context }) => {
  await openApp(page)

  await startExampleSession(page, 'Traditional')

  await expect(page.locator('[data-control15]')).toHaveCount(0)
  expect(context.pages()).toHaveLength(1)
})
