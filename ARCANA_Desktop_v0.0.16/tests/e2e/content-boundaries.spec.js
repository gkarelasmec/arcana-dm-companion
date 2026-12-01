import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('records an optional veil and keeps the full legacy topic editor available', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Boundaries Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="5"]').click()
  const topic = page.getByRole('textbox', { name: 'Custom topic' })
  const expanded = page.getByText('Review topics and notes', { exact: true })
  const legacyTopic = page.getByRole('group', { name: 'Body Horror' })
  await expect(legacyTopic).toBeHidden()
  await page.getByRole('group', { name: 'New boundary type' }).getByRole('button', { name: 'Veil' }).click()
  await topic.fill('Unseen storms')
  await page.getByRole('button', { name: 'Add boundary' }).click()
  const veils = page.locator('.boundary-overview section').filter({ hasText: 'Off-Screen Content' })
  await expect(veils.getByText('Unseen storms')).toBeVisible()
  await expectStored(page, 'Unseen storms')
  await page.reload()
  await openCampaign(page, 'Boundaries Coast')
  await page.locator('[data-step="5"]').click()
  await expect(veils.getByText('Unseen storms')).toBeVisible()
  await expanded.click()
  await expect(legacyTopic.getByRole('button', { name: 'Allowed' })).toHaveAttribute('aria-pressed', 'false')
  await expect(
    page.getByRole('group', { name: 'Unseen storms' }).getByRole('button', { name: 'Veil' }),
  ).toHaveAttribute('aria-pressed', 'true')
})
