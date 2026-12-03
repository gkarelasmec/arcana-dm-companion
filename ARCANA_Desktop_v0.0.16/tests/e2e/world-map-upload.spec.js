import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

const image =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGPY0mNDEmIY1TCqYfhqAAB9KnwQNAeqFQAAAABJRU5ErkJggg=='

test('adds world maps through the keyboard picker and a multi-file drop', async ({ page }, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Map Coast')
  await page.locator('[data-action="beginZero"]').click()
  const upload = page.getByRole('button', { name: /Add World Maps/ })
  await expect(upload).toBeVisible()
  await upload.screenshot({ path: testInfo.outputPath('world-map-upload.png') })
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), upload.press('Enter')])
  expect(picker.isMultiple()).toBe(true)
  await picker.setFiles({ name: 'Coast.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
  await expect(page.getByText('Saved 1 map.')).toBeVisible()

  const files = await page.evaluateHandle(data => {
    const transfer = new DataTransfer()
    const bytes = Uint8Array.from(atob(data), character => character.charCodeAt(0))
    for (const name of ['Bay.png', 'Harbor.png']) {
      transfer.items.add(new File([bytes], name, { type: 'image/png' }))
    }
    transfer.items.add(new File(['wrong format'], 'notes.txt', { type: 'text/plain' }))
    return transfer
  }, image)
  await upload.dispatchEvent('dragover', { dataTransfer: files })
  await expect(upload).toHaveClass(/world-map-upload-dragging/)
  await upload.dispatchEvent('drop', { dataTransfer: files })
  await expect(page.getByText('Saved 2 maps.')).toBeVisible()
  await expect(page.locator('.attach p[role=alert]')).toHaveText('Unsupported map files: notes.txt.')
  await expectStored(page, 'Harbor.png')

  await page.reload()
  await openCampaign(page, 'Map Coast')
  for (const name of ['Coast.png', 'Bay.png', 'Harbor.png']) {
    await expect(page.locator('.fileline').filter({ hasText: name })).toBeVisible()
  }
  const coast = page.locator('.fileline').filter({ hasText: 'Coast.png' })
  await expect(coast.locator('.world-map-thumbnail')).toHaveJSProperty('naturalWidth', 16)
  await coast.getByRole('button', { name: 'Open' }).click()
  const preview = page.getByRole('dialog', { name: 'Coast.png' })
  await expect(preview.locator('img')).toHaveJSProperty('naturalWidth', 16)
  await page.keyboard.press('Escape')
  await expect(preview).toBeHidden()
  await expect(coast).not.toContainText('KB')
  await coast.getByRole('button', { name: 'Manage' }).click()
  const details = page.locator('.map-details')
  await expect(details).toContainText('Coast.png')
  await expect(details).toContainText('KB')
  await details.getByRole('textbox', { name: 'Map name' }).fill('Lantern Coast')
  await details.getByRole('button', { name: 'Save details' }).click()
  await expect(page.locator('.fileline').filter({ hasText: 'Lantern Coast' })).toBeVisible()
  await expectStored(page, 'Lantern Coast')
})
