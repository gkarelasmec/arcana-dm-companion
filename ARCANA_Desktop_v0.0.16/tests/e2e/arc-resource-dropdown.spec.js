import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('arc resource choices stay open for multiple selections and save after removing a chip', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="7"]').first().click()

  const section = page.locator('summary').filter({ hasText: 'Story Arcs & Milestones' })
  const add = page.locator('[data-addrow="arcs"]')
  const openArcs = async () => {
    if (!(await add.isVisible())) await section.click()
  }
  const titles = ['Main arc', 'Φάρος', 'Tide Council']
  for (const [index, title] of titles.entries()) {
    await openArcs()
    await add.click()
    await openArcs()
    const group = page
      .locator('summary')
      .filter({ hasText: new RegExp(`Story Arc ${index + 1}.*Untitled`) })
      .locator('..')
    const field = group.getByRole('textbox', { name: /^Title Optional/ })
    await field.fill(title)
    await field.press('Tab')
    await expectStored(page, title)
  }
  await page.locator('[data-step="9"]').first().click()
  await page.locator('[data-step="7"]').first().click()
  await openArcs()
  const mainArc = page
    .locator('summary')
    .filter({ hasText: /Story Arc 1.*Main arc/ })
    .locator('..')
  await mainArc.locator(':scope > summary').click()
  const field = mainArc.getByRole('combobox', { name: 'Existing arc resources (optional)' })
  const save = mainArc.getByRole('button', { name: 'Save arc links', exact: true })
  await expect(save).toBeDisabled()
  await field.click()
  await page.getByRole('option', { name: 'Φάρος', exact: true }).click()
  await expect(page.getByRole('option', { name: 'Tide Council', exact: true })).toBeVisible()
  await page.getByRole('option', { name: 'Tide Council', exact: true }).click()
  await field.press('Escape')
  const remove = mainArc.getByRole('button', { name: 'Remove Φάρος', exact: true })
  await remove.click()
  await expect(remove).toHaveCount(0)
  await expect(mainArc.getByRole('button', { name: 'Remove Tide Council', exact: true })).toBeVisible()
  await expect(mainArc.getByRole('status').filter({ hasText: 'Link changes are waiting to be saved.' })).toBeVisible()
  await expect(save).toBeEnabled()
  await save.click()
  await expectStored(page, '"resourceLinks":[')
  await page.reload()
  await openCampaign(page, 'Lantern Coast')
  await openArcs()
  const arc = page
    .locator('summary')
    .filter({ hasText: /Story Arc 1.*Main arc/ })
    .locator('..')
  await arc.locator(':scope > summary').click()
  await expect(arc.getByRole('button', { name: 'Remove Tide Council', exact: true })).toBeVisible()
  await expect(arc.getByRole('button', { name: 'Save arc links', exact: true })).toBeDisabled()
  await expect(arc.getByRole('status').filter({ hasText: 'Link changes are waiting to be saved.' })).toHaveCount(0)
  await expect(arc.getByRole('button', { name: 'Remove Φάρος', exact: true })).toHaveCount(0)
})
