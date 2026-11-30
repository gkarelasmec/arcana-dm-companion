import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('the compact journal keeps attendance confirmation and optional tasks independent', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 900 })
  await openApp(page)
  await createCampaign(page, 'Journal Coast')
  await page.locator('[data-action="beginZero"]').click()
  const journal = () => page.locator('[data-step="9"]').click()
  await journal()

  const attendance = page.getByText('Attendance has not been confirmed.', { exact: true })
  const task = page.getByRole('checkbox', { name: 'Gather the maps' })
  await page.getByRole('button', { name: 'Mark all present' }).click()
  await expect(attendance).toBeVisible()
  await expect(page.getByText('Mark topics as discussed', { exact: false })).toBeHidden()

  await page.getByRole('textbox', { name: 'New optional task' }).fill('Gather the maps')
  await page.getByRole('button', { name: 'Add task', exact: true }).click()
  await expect(task).toBeVisible()
  await expect(attendance).toBeVisible()
  await page.getByRole('button', { name: 'Confirm attendance' }).click()
  await expect(page.getByText('Attendance confirmed.', { exact: true })).toBeVisible()
  await expectStored(page, 'Gather the maps')

  await page.reload()
  await openCampaign(page, 'Journal Coast')
  await journal()
  await expect(task).toBeVisible()
  await expect(page.getByText('Attendance confirmed.', { exact: true })).toBeVisible()
  await page.getByText('Discussion Guide', { exact: true }).first().click()
  await expect(page.getByText('Mark topics as discussed', { exact: false })).toBeVisible()
})
