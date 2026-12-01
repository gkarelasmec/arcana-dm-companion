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
  await expect(relationship).toBeFocused()
  await expect(relationship).toHaveCSS('outline-offset', '-2px')
  await expect(save).toHaveClass(/v-btn--variant-flat/)
  const visibility = dialog.getByRole('combobox', { name: 'Character visibility' })
  for (const field of [relationship, visibility]) {
    const id = await field.getAttribute('id')
    const label = await dialog.locator(`label[for="${id}"]`).boundingBox()
    const control = await field.locator('xpath=ancestor::div[contains(@class, "v-field__field")]').boundingBox()
    expect(label.y + label.height).toBeLessThanOrEqual(control.y)
  }
  await visibility.press('ArrowDown')
  const options = dialog.getByRole('listbox')
  await expect(options).toBeVisible()
  await options.getByRole('option').first().click({ trial: true })
  await visibility.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(dialog).toBeVisible()
  await relationship.fill('Rival')
  await relationship.press('Tab')
  await save.click()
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
