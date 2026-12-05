import { createCampaign, database, expect, expectSaved, openApp, openCampaign, test } from './arcana.js'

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

test('the journal retains the attendance draft and offers retry after a refused write', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Attendance Retry')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="9"]').click()
  await expectSaved(page)
  const attendance = page.getByRole('region', { name: 'Attendance', exact: true })
  const first = attendance.getByRole('checkbox').first()
  await first.press('Space')
  await expect(first).toBeChecked()
  await page.evaluate(({ name, store }) => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      const request = original.apply(this, args)
      if (this.name === store && this.transaction.db.name === name) {
        IDBObjectStore.prototype.put = original
        this.transaction.abort()
      }
      return request
    }
  }, database)

  const confirm = attendance.getByRole('button', { name: 'Confirm attendance', exact: true })
  const alert = attendance.getByRole('alert')
  await confirm.click()
  await expect(alert).toContainText('Attendance could not be saved.')
  await expect(first).toBeChecked()
  await expect(attendance.getByText('Attendance confirmed.', { exact: true })).toHaveCount(0)
  await confirm.click()
  await expect(alert).toHaveCount(0)
  await expect(attendance.getByText('Attendance confirmed.', { exact: true })).toBeVisible()
  await expectSaved(page)
})

test('the journal keeps pending follow-ups in view and allows completed tasks to be reopened', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Follow-up Coast')
  await page.locator('[data-action="beginZero"]').click()
  const journal = () => page.locator('[data-step="9"]').click()
  await journal()
  await page.getByText('Add a follow-up task', { exact: true }).click()
  const title = page.getByLabel('New optional task')
  const add = page.getByRole('button', { name: 'Add task', exact: true })
  for (const task of ['Bring the tavern map', 'Review the lantern clues']) {
    await title.fill(task)
    await add.click()
    await expect(page.getByRole('checkbox', { name: task })).toBeVisible()
  }
  const done = page.getByRole('checkbox', { name: 'Bring the tavern map' })
  await done.press('Space')
  const show = page.getByRole('button', { name: 'Show completed tasks (1)', exact: true })
  await expect(done).toBeHidden()
  await expect(show).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Review the lantern clues' })).toBeVisible()
  await expectSaved(page)
  await page.reload()
  await openCampaign(page, 'Follow-up Coast')
  await journal()
  await expect(done).toBeHidden()
  await show.press('Enter')
  await expect(done).toBeChecked()
  await done.press('Space')
  await expect(done).not.toBeChecked()
  await expect(show).toBeHidden()
  await expectSaved(page)

  const pending = page.getByRole('checkbox', { name: 'Review the lantern clues' })
  const actions = page.getByRole('button', { name: 'Actions for Review the lantern clues' })
  await actions.press('Enter')
  await page.getByRole('menuitem', { name: 'Delete task' }).click()
  const confirmation = page.getByRole('group', { name: 'Delete Review the lantern clues?' })
  await expect(confirmation).toBeVisible()
  await confirmation.getByRole('button', { name: 'Cancel' }).click()
  await expect(pending).toBeVisible()
  await actions.press('Enter')
  await page.getByRole('menuitem', { name: 'Edit task' }).click()
  await page.getByRole('textbox', { name: 'Task title' }).fill('Review the opening clues')
  await page.getByRole('button', { name: 'Save task' }).click()
  await expect(page.getByRole('checkbox', { name: 'Review the opening clues' })).toBeVisible()
  await expectSaved(page)
})
