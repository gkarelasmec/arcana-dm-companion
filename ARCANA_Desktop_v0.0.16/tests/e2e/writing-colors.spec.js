import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('color tools format only the selected text and persist both marks', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Color Coast')
  await page.locator('[data-action="beginZero"]').click()
  const editor = page.locator('[aria-label="World manuscript"][contenteditable="true"]')
  await editor.fill('Lantern Coast')
  await editor.evaluate(node => node.editor.commands.setTextSelection({ from: 1, to: 8 }))
  const selection = () =>
    editor.evaluate(node => {
      const { from, to } = node.editor.state.selection
      return node.editor.state.doc.textBetween(from, to)
    })
  await expect.poll(selection).toBe('Lantern')
  const toolbar = page.getByRole('group', { name: 'Text formatting' })
  await toolbar.getByRole('button', { name: 'Typography and indentation' }).click()
  await expect.poll(selection).toBe('Lantern')
  const paint = async (label, color) => {
    await page.getByRole('button', { name: label, exact: true }).click()
    await page.getByRole('textbox', { name: label + ' hex value' }).fill(color)
    await page.locator('.studio-paint').getByRole('button', { name: 'Apply' }).click()
  }
  await paint('Text color', '#123456')
  const colored = editor.locator('span[style*="color"]')
  await expect(colored).toHaveText('Lantern')
  await expect(colored).toHaveCSS('color', 'rgb(18, 52, 86)')
  await paint('Highlight', '#FEDCBA')
  const highlight = editor.locator('mark')
  await expect(highlight).toHaveText('Lantern')
  await expect(highlight).toHaveCSS('background-color', 'rgb(254, 220, 186)')
  await toolbar.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(highlight).toHaveCount(0)
  await toolbar.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(highlight).toHaveText('Lantern')
  await expectStored(page, '#FEDCBA')
  await page.reload()
  await openCampaign(page, 'Color Coast')
  await expect(highlight).toHaveText('Lantern')
  await expect(colored).toHaveCSS('color', 'rgb(18, 52, 86)')
  await expect(editor).toHaveText('Lantern Coast')
})
