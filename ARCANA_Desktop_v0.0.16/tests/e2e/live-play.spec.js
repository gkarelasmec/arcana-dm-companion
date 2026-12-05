// Play in a populated live session. The flows come from the `big-bang` scripts live-interactions.mjs and
// session-history.mjs, rewritten with checks of today's behavior on main.
import { readSample } from '../fixtures/packages.js'
import { expect, expectSaved, openApp, openCampaign, sessionRow, startExampleSession, test } from './arcana.js'
import { download } from './packages.js'
import { openPopulatedSession, resumeExampleSession, saveAndExit } from './populated.js'

const section = (page, name) => page.locator('[data-section13]').filter({ hasText: name }).click()
const work = page => page.locator('.livework13')
const button = (scope, name) => scope.getByRole('button', { name, exact: true }).first()
// Prepared resources are listed as closed cards.
const openCard = (page, name) => work(page).locator('summary').filter({ hasText: name }).click()

async function saveReloadAndResume(page) {
  await saveAndExit(page)
  await expectSaved(page)
  await page.reload()
  await resumeExampleSession(page)
}

test('records story actions in the journal and keeps them after a reload', async ({ page }) => {
  await openPopulatedSession(page)
  await section(page, 'NPCs & Relationships')
  await openCard(page, 'Sera Quill')
  await button(work(page), 'Friendly').click()
  await section(page, 'Quests & Objectives')
  await openCard(page, 'Recover the Ledger')
  await work(page).locator('input[type="checkbox"]').first().check()
  await button(work(page), 'In Progress').click()
  await section(page, 'Loot & Rewards')
  await openCard(page, 'Silver Ring')
  await work(page).locator('select:visible').first().selectOption('Entire Party')
  await section(page, 'Secrets & Clues')
  await openCard(page, 'The false wall')
  await openCard(page, 'Character / player knowledge')
  await work(page).locator('select:visible').first().selectOption('Known')
  await section(page, 'Time & Calendar')
  await button(work(page), '+1 hour').click()
  await expect(work(page)).toContainText('1 h 0 min elapsed')

  await saveReloadAndResume(page)
  await section(page, 'Live Journal')

  for (const entry of [
    'Sera Quill: Friendly',
    'Recover the Ledger · objective 1 confirmed',
    'Recover the Ledger: In Progress',
    'Reward recipient: Entire Party',
    'The false wall · Mira Vale character: Known',
    'In-world time advanced 60 minutes',
  ]) {
    await expect(work(page)).toContainText(entry)
  }
})

test('runs a combat with turns, hit points and conditions, and keeps it after a reload', async ({ page }) => {
  await openPopulatedSession(page)
  const area = work(page)
  const dialog = page.locator('#modal')
  const apply = () => button(dialog, 'Apply').click()

  await section(page, 'Encounters')
  await openCard(page, 'Gate Ambush')
  await button(area, 'Start Combat').click()
  await section(page, 'Combat Manager')
  await expect(area).toContainText('Round 1 · Ready')

  const initiative = area.locator('input.tiny18')
  await initiative.nth(0).fill('15')
  await initiative.nth(0).press('Tab')
  await initiative.nth(1).fill('12')
  await initiative.nth(1).press('Tab')
  await area.getByRole('button', { name: 'Current turn', exact: true }).nth(1).click()
  await expect(area).toContainText('Round 1 · Current: Tor Brandt')
  await button(area, 'Next turn →').click()
  await expect(area).toContainText('Round 2 · Current: Mira Vale')

  // Hit points and armour class. The first card is Mira's.
  await button(area, 'HP / AC').click()
  for (const [index, value] of ['18', '30', '16'].entries()) await dialog.locator('input').nth(index).fill(value)
  await apply()
  await expect(area).toContainText('18 / 30 HP')
  await expect(area).toContainText('AC 16')

  await button(area, 'Damage / Heal').click()
  await dialog.locator('input').first().fill('5')
  await apply()
  await expect(area).toContainText('13 / 30 HP')

  await button(area, 'Damage / Heal').click()
  // The type list is ARCANA's own dropdown over a hidden select.
  await dialog.getByRole('combobox').click()
  await page.getByRole('option', { name: 'Healing' }).click()
  await dialog.locator('input').first().fill('2')
  await apply()
  await expect(area).toContainText('15 / 30 HP')

  // Temporary hit points absorb damage first.
  await button(area, 'Temp HP 0').click()
  await dialog.locator('input').first().fill('4')
  await apply()
  await expect(button(area, 'Temp HP 4')).toBeVisible()
  await button(area, 'Damage / Heal').click()
  await dialog.locator('input').first().fill('6')
  await apply()
  await expect(area).toContainText('13 / 30 HP')
  await expect(area.getByRole('button', { name: 'Temp HP 4' })).toHaveCount(0)

  await button(area, 'Conditions').click()
  await dialog.locator('label.checklabel').filter({ hasText: 'Paralyzed' }).locator('input').check()
  await apply()
  await expect(area).toContainText('Paralyzed — Speed 0')

  await saveReloadAndResume(page)
  await section(page, 'Combat Manager')

  await expect(area).toContainText('Round 2 · Current: Mira Vale')
  await expect(area).toContainText('13 / 30 HP')
  await expect(area).toContainText('Paralyzed — Speed 0')
  await button(area, 'End combat').click()
  await expect(area).toContainText('Round 2 · Ended')
})

test('keeps the report of an earlier run after a session is reopened', async ({ page, expectedDialogs }) => {
  expectedDialogs.push(/^Reopen this completed session\? Keep the previous report in history/)
  await openApp(page)
  await startExampleSession(page)
  const finish = async () => {
    await page.locator('[data-l13="end"]').click()
    await page.locator('[data-life14="finish"]').click()
    await expect(page.getByRole('heading', { name: 'Shadows of the Past · Session report' })).toBeVisible()
    await page.locator('[data-l13="hub"]').first().click()
  }
  await finish()
  const row = sessionRow(page, 'Shadows of the Past')
  await expect(row.locator('[data-history14]')).toHaveCount(0)

  await row.locator('[data-reopen14]').click()
  await expect(page.locator('.live13')).toBeVisible()
  await finish()

  await expect(row.locator('[data-history14]')).toHaveText('Run history (1)')
  await row.locator('[data-history14]').click()
  const archived = await download(page, page.locator('[data-archive14]').first())
  expect(archived.name).toBe('Session_2_Archived_1.arcana-session')
  expect(Object.keys(archived.content).sort()).toEqual(Object.keys(readSample('1a49ce3.arcana-session')).sort())
})

test('the campaign dashboard resumes a saved live session without starting another plan', async ({ page }) => {
  await openApp(page)
  await startExampleSession(page)
  await saveAndExit(page)
  await expectSaved(page)
  await page.reload()
  await openCampaign(page, 'Crimson House')
  const current = page.getByRole('region', { name: 'Shadows of the Past' })
  await expect(current).toContainText('Paused')
  await expect(work(page)).toHaveCount(0)
  await current.getByRole('button', { name: /Resume current session/ }).click()
  await expect(work(page)).toBeVisible()
})
