import { createCampaign, expect, expectSaved, openApp, openCampaign, test } from './arcana.js'

test('attendance displays an unconfirmed draft after editing a confirmed roster', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Synthetic Attendance Review')
  await page.locator('[data-action="beginZero"]').click()
  const journal = () => page.locator('[data-step="9"]').click()
  await journal()
  const first = page.locator('.journal-roster').getByRole('checkbox').first()
  const confirm = page.getByRole('button', { name: 'Confirm attendance', exact: true })
  const saved = page.getByText('Attendance confirmed.', { exact: true })
  const draft = page.getByText('Attendance changes are not confirmed. Confirm attendance to save.', { exact: true })
  await page.getByRole('button', { name: 'Mark all present' }).click()
  await expect(first).toBeChecked()
  await confirm.click()
  await expect(saved).toBeVisible()
  await expectSaved(page)
  await first.press('Space')
  await expect(first).not.toBeChecked()
  await expect(draft).toBeVisible()
  await expect(saved).toHaveCount(0)
  // Reverting the draft restores the displayed confirmation of the persisted selection.
  await first.press('Space')
  await expect(saved).toBeVisible()
  await first.press('Space')
  await expect(draft).toBeVisible()
  await page.reload()
  await openCampaign(page, 'Synthetic Attendance Review')
  await journal()
  await expect(first).toBeChecked()
  await expect(saved).toBeVisible()
  await first.press('Space')
  await confirm.click()
  await expect(saved).toBeVisible()
  await expectSaved(page)
  await page.reload()
  await openCampaign(page, 'Synthetic Attendance Review')
  await journal()
  await expect(first).not.toBeChecked()
  await expect(saved).toBeVisible()
})

test('Discussion Guide groups built-in topics and persists an explicit discussion action', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Synthetic Discussion Review')
  await page.locator('[data-action="beginZero"]').click()
  const journal = () => page.locator('[data-step="9"]').click()
  await journal()
  const guide = page.getByText('Discussion Guide', { exact: true }).first()
  await guide.click()
  for (const [label, topic] of [
    ['Campaign & World', 'Campaign introduction'],
    ['Rules & Configuration', 'House rules agreed'],
    ['Characters & Party', 'Character introductions'],
    ['Safety & Logistics', 'Safety tools explained'],
    ['Opening & Preparation', 'Session 1 preparation'],
  ]) {
    await expect(
      page.getByRole('group', { name: label, exact: true }).getByRole('checkbox', { name: topic, exact: true }),
    ).toBeVisible()
  }
  await expect(page.locator('.journal-discussion-group').getByRole('checkbox')).toHaveCount(18)
  const topic = page
    .getByRole('group', { name: 'Rules & Configuration', exact: true })
    .getByRole('checkbox', { name: 'House rules agreed', exact: true })
  await expect(topic).not.toBeChecked()
  await topic.press('Space')
  await expectSaved(page)
  await page.reload()
  await openCampaign(page, 'Synthetic Discussion Review')
  await journal()
  await guide.click()
  await expect(topic).toBeChecked()
  await expect(page.locator('.journal-discussion-group').getByRole('checkbox')).toHaveCount(18)
})
