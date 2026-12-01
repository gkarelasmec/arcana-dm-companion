import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

test('inline image upload preserves the insertion point, validation and undo history', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Image Coast')
  await page.locator('[data-action="beginZero"]').click()
  const editor = page.locator('[aria-label="World manuscript"][contenteditable="true"]')
  const insert = page.getByRole('button', { name: 'Insert local image', exact: true })
  await editor.fill('Before')
  await editor.press('End')
  await editor.press('Enter')
  await page.keyboard.type('after')
  await expect(editor.locator('p')).toHaveCount(2)
  await editor.press('Control+Home')
  await editor.press('End')
  await insert.click()
  const upload = page.getByRole('button', { name: /Insert local image Drag and drop/ })
  const [cancel] = await Promise.all([page.waitForEvent('filechooser'), upload.press('Enter')])
  await cancel.setFiles([])
  await expect(editor.locator('p')).toHaveText(['Before', 'after'])
  const [invalid] = await Promise.all([page.waitForEvent('filechooser'), upload.click()])
  await invalid.setFiles({ name: 'invalid.png', mimeType: 'image/png', buffer: Buffer.from('not an image') })
  await expect(page.getByText('Image could not be added.', { exact: false })).toBeVisible()
  const [file] = await Promise.all([page.waitForEvent('filechooser'), upload.click()])
  await file.setFiles({
    name: 'lantern.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAACAAAAAUCAIAAABj86gYAAAAIElEQVR4nGOIsumhKWIYtWDUglELRi0YtWDUglELiEEAPYnVH0bl9/8AAAAASUVORK5CYII=',
      'base64',
    ),
  })
  const image = editor.getByRole('img', { name: 'lantern.png' })
  await expect(image).toBeVisible()
  await expect(editor.locator('p').first()).toHaveText('Before')
  await expect(editor.locator('p').last()).toHaveText('after')
  expect(await image.evaluate(node => node.closest('.tiptap').children[1].contains(node))).toBe(true)
  const toolbar = page.getByRole('group', { name: 'Text formatting' })
  await toolbar.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(image).toHaveCount(0)
  await expect(editor.locator('p')).toHaveText(['Before', 'after'])
  await toolbar.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(image).toBeVisible()
  await expectStored(page, 'lantern.png')
  await page.reload()
  await openCampaign(page, 'Image Coast')
  await expect(image).toBeVisible()
})
