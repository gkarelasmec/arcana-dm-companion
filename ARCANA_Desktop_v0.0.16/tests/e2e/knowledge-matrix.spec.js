import { expect, openApp, sessionRow, storedMetadata, test } from './arcana.js'
import { asUpload, chooseBackup, openImported } from './packages.js'
import { readSample } from '../fixtures/packages.js'

test('the Knowledge Matrix distinguishes an unrecorded state from saved Unknown', async ({ page }) => {
  const fixture = readSample('hotfix7.arcana')
  delete fixture.integrity9
  const foundation = fixture.campaign.sessions.find(session => session.number === 0)
  foundation.data.knowledge = [{ id: 'hidden-signal', title: 'Hidden signal', states: {} }]
  await openApp(page)
  await chooseBackup(page, asUpload('knowledge-fixture.arcana', fixture))
  await openImported(page)
  await sessionRow(page, 'Session Zero').locator('[data-open-s]').click()
  const journal = page.locator('[data-step="9"]').first()
  await journal.click()
  const details = page.getByRole('button', { name: 'Session details, knowledge, attachments and reports' })

  async function selectCell() {
    if ((await details.getAttribute('aria-expanded')) !== 'true') await details.click()
    const heading = page.getByRole('heading', { name: /^Character Knowledge Matrix/ })
    const matrix = heading.locator('..')
    await matrix.getByRole('combobox', { name: 'Information entry' }).click()
    await page.getByRole('option', { name: 'Hidden signal', exact: true }).click()
    await matrix.getByRole('button', { name: 'Edit knowledge for Mira Vale', exact: true }).press('Enter')
    return matrix
  }

  const matrix = await selectCell()
  await expect(matrix.getByText('No knowledge state recorded for this character.', { exact: true })).toBeVisible()
  await matrix.getByRole('combobox', { name: 'Knowledge state' }).click()
  await page.getByRole('option', { name: 'Unknown', exact: true }).click()
  await matrix.getByRole('button', { name: 'Save knowledge' }).click()
  await expect
    .poll(async () => {
      const data = JSON.parse(await storedMetadata(page)).campaigns.find(
        campaign => campaign.name === fixture.campaign.name,
      )
      const foundation = data.sessions.find(session => session.number === 0)
      const character = foundation.data.members.find(member => member.name === 'Mira Vale')
      return foundation.data.knowledge.find(row => row.title === 'Hidden signal').states[character.id]?.state
    })
    .toBe('Unknown')
  await page.locator('[data-step="7"]').first().click()
  await journal.click()
  const saved = await selectCell()
  await expect(saved.getByText('Recorded state: Unknown', { exact: true })).toBeVisible()
  await expect(saved.getByRole('button', { name: 'Save knowledge' })).toBeDisabled()
  const roster = saved.getByRole('list', { name: 'Character knowledge by roster' })
  const mira = roster.getByRole('button', { name: 'Edit knowledge for Mira Vale', exact: true })
  await expect(mira).toHaveAccessibleDescription('Unknown')
  await expect(mira).toHaveAttribute('aria-pressed', 'true')
  await expect(roster.getByText('Not recorded', { exact: true }).first()).toBeVisible()
})
