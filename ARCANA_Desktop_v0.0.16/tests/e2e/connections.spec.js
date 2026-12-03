// Party Connections, Session Zero step 06. The flow comes from the `big-bang` script party-connections.mjs. That script
// expects that branch's Vue version and fails on main, so the steps were rewritten against main.
import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('adds entities and a relationship, and keeps them after a reload', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Connections')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="8"]').click()
  const nodes = page.locator('#nxsvg [data-nxnode]')
  const edges = page.locator('#nxsvg [data-nxedge]')
  const dialog = page.locator('#modal')
  // The three empty player characters are already on the graph.
  await expect(nodes).toHaveCount(3)

  await page.locator('[data-nxadd="NPC"]').click()
  await dialog.locator('#nxsaveNode').click()
  await expect(dialog).toBeVisible()
  await expect(nodes).toHaveCount(3)
  await dialog.locator('#nxname').fill('Baron Vale')
  await dialog.locator('#nxsaveNode').click()
  await page.locator('[data-nxadd="NPC"]').click()
  await dialog.locator('#nxname').fill('Sister Mara')
  await dialog.locator('#nxsaveNode').click()
  await expect(nodes).toHaveCount(5)

  await page.locator('[data-nxtool="connect"]').click()
  for (const name of ['Baron Vale', 'Sister Mara']) await nodes.filter({ hasText: name }).locator('.node-main').click()
  await expect(dialog).toContainText('Create Relationship')
  const save = dialog.getByRole('button', { name: 'Save Relationship' })
  await expect(save).toBeDisabled()
  const relationship = dialog.getByRole('combobox', { name: 'Relationship name' })
  await relationship.fill('Rival')
  await relationship.press('Tab')
  const notesToggle = dialog.getByRole('button', { name: 'Private relationship notes' })
  await expect(notesToggle).toHaveAttribute('aria-expanded', 'false')
  await notesToggle.click()
  await dialog.getByRole('textbox', { name: 'Private notes (optional)' }).fill('Ιδιωτική σημείωση')
  await notesToggle.click()
  await save.click()
  await expectStored(page, 'Ιδιωτική σημείωση')
  await expect(edges).toHaveCount(1)
  await expect(page.locator('#nxsvg')).toContainText('Rival')
  await expectStored(page, 'Rival')

  await page.reload()
  await openCampaign(page, 'Connections')

  await expect(nodes).toHaveCount(5)
  await expect(edges).toHaveCount(1)
  await expect(page.locator('#nxsvg')).toContainText('Rival')

  // The line is thin and curved, so send the pointer event to it directly.
  await edges.dispatchEvent('pointerdown', { button: 0, bubbles: true })
  await expect(dialog).toContainText('Edit Relationship')
  await dialog.getByRole('button', { name: 'Remove link' }).click()
  await dialog.getByRole('button', { name: 'Confirm removal' }).click()
  await expect(edges).toHaveCount(0)
  await expect(nodes).toHaveCount(5)
})
