import { createCampaign, expect, expectSaved, openApp, openCampaign, storedMetadata, test } from './arcana.js'

async function openJournal(page, name) {
  await openApp(page)
  await createCampaign(page, name)
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="9"]').click()
}

async function journalData(page, name) {
  const metadata = JSON.parse(await storedMetadata(page))
  return metadata.campaigns.find(campaign => campaign.name === name).sessions.find(session => session.number === 0).data
}

test('task progress and optional metadata remain on one saved task; filtering is view only', async ({ page }) => {
  const name = 'Synthetic Journal Tasks'
  await openJournal(page, name)
  await page.getByLabel('New optional task').fill('Prepare maps')
  await page.getByRole('button', { name: 'Add task', exact: true }).click()
  const row = page.locator('.journal-task').filter({ hasText: 'Prepare maps' })
  await expect(row).toBeVisible()
  await expect(page.getByText('0 of 1 tasks completed', { exact: true })).toBeVisible()
  const original = (await journalData(page, name)).tasks[0]
  await row.getByRole('button', { name: 'Edit task' }).click()
  await row.getByText('Optional task details', { exact: true }).click()
  await row.getByLabel('Assigned to').fill('Dungeon Master')
  await row.getByLabel('Due date').fill('2026-12-05')
  await row.getByLabel('Priority').fill('High')
  await row.getByRole('button', { name: 'Save task' }).click()
  await expect(row.getByText('Assigned to: Dungeon Master', { exact: true })).toBeVisible()
  await expect(row.getByText('Priority: High', { exact: true })).toBeVisible()
  await row.getByRole('checkbox', { name: 'Prepare maps' }).press('Space')
  await expect(page.getByText('1 of 1 tasks completed', { exact: true })).toBeVisible()
  await expectSaved(page)
  await page.getByRole('checkbox', { name: 'Show completed tasks' }).uncheck()
  await expect(row).toHaveCount(0)
  await page.getByRole('checkbox', { name: 'Show completed tasks' }).check()
  await expect(row).toBeVisible()
  const saved = (await journalData(page, name)).tasks
  expect(saved).toHaveLength(1)
  expect(saved[0]).toMatchObject({
    id: original.id,
    status: 'Completed',
    owner: 'Dungeon Master',
    due: '2026-12-05',
    priority: 'High',
  })
  await page.reload()
  await openCampaign(page, name)
  await page.locator('[data-step="9"]').click()
  await expect(row.getByRole('checkbox')).toBeChecked()
  await expect(row.getByText('Priority: High', { exact: true })).toBeVisible()
})

test('a quick decision remains a single private confirmed record after reload', async ({ page }) => {
  const name = 'Synthetic Journal Decisions'
  await openJournal(page, name)
  await page.getByText('Quick decision log', { exact: true }).click()
  await page.getByLabel('Confirmed decision (optional)').fill('Use milestone advancement')
  await page.getByRole('button', { name: 'Record private decision' }).click()
  const decision = page.locator('.journal-decision-list li').filter({ hasText: 'Use milestone advancement' })
  await expect(decision.getByText('Confirmed', { exact: true })).toBeVisible()
  await expect(decision.getByText('DM Only', { exact: true })).toBeVisible()
  await expectSaved(page)
  const records = (await journalData(page, name)).decisionEntries
  expect(records).toHaveLength(1)
  expect(records[0]).toMatchObject({ title: 'Use milestone advancement', status: 'Confirmed', visibility: 'DM Only' })
  expect(records[0].id).toBeTruthy()
  await page.reload()
  await openCampaign(page, name)
  await page.locator('[data-step="9"]').click()
  await page.getByText('Quick decision log', { exact: true }).click()
  await expect(decision).toHaveCount(1)
  await expect(decision.getByText('DM Only', { exact: true })).toBeVisible()
  expect((await journalData(page, name)).decisionEntries).toEqual(records)
})
