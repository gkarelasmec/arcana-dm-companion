import { createCampaign, expect, expectStored, openApp, test } from './arcana.js'

const image =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGPY0mNDEmIY1TCqYfhqAAB9KnwQNAeqFQAAAABJRU5ErkJggg=='
const transfer = (page, names) =>
  page.evaluateHandle(
    ({ image, names }) => {
      const data = new DataTransfer()
      const bytes = Uint8Array.from(atob(image), character => character.charCodeAt(0))
      for (const name of names) data.items.add(new File([bytes], name, { type: 'image/png' }))
      return data
    },
    { image, names },
  )

async function start(page, name) {
  await openApp(page)
  await createCampaign(page, name)
  await page.locator('[data-action="beginZero"]').click()
}

test('cover drop rejects multiple images and saves one image through the existing owner', async ({ page }) => {
  await start(page, 'Synthetic Cover Upload')
  const cover = page.locator('.campaign-cover')
  const zone = cover.locator('.arcana-upload-surface')
  await expect(zone).toHaveCSS('border-top-style', 'dashed')
  const multiple = await transfer(page, ['first.png', 'second.png'])
  await zone.dispatchEvent('dragover', { dataTransfer: multiple })
  await expect(zone).toHaveClass(/arcana-upload-dragging/)
  await zone.dispatchEvent('drop', { dataTransfer: multiple })
  await expect(cover.getByRole('alert')).toHaveText('Choose one cover image at a time.')
  await expect(cover.getByRole('button', { name: /Add Campaign Cover/ })).toBeVisible()
  const single = await transfer(page, ['single.png'])
  await zone.dispatchEvent('drop', { dataTransfer: single })
  await expect(cover.getByRole('status')).toHaveText('Cover saved.')
  await expect(cover.getByRole('alert')).toHaveCount(0)
  await expect(cover.getByRole('button', { name: 'Preview campaign cover' }).locator('img')).toHaveJSProperty(
    'naturalWidth',
    16,
  )
  await expectStored(page, image)
  await multiple.dispose()
  await single.dispose()
})

test('map replacement shares the single-file drop surface while map addition remains multiple', async ({ page }) => {
  await start(page, 'Synthetic Map Upload')
  const add = page.getByRole('button', { name: /Add World Maps/ })
  await expect(add).toHaveClass(/arcana-upload-zone/)
  await expect(add).toHaveCSS('border-top-style', 'dashed')
  const original = await transfer(page, ['Coast.png'])
  await add.dispatchEvent('drop', { dataTransfer: original })
  await expect(page.getByText('Saved 1 map.')).toBeVisible()
  await page.locator('.fileline').filter({ hasText: 'Coast.png' }).getByRole('button', { name: 'Manage' }).click()
  const details = page.locator('.map-details')
  const replace = details.getByRole('button', { name: /Replace this map/ })
  await expect(replace).toHaveClass(/arcana-upload-zone/)
  await expect(replace).toHaveCSS('border-top-style', 'dashed')
  const multiple = await transfer(page, ['Bay.png', 'Harbor.png'])
  await replace.dispatchEvent('drop', { dataTransfer: multiple })
  await expect(details.getByRole('status')).toHaveText('Choose one file at a time.')
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), replace.press('Enter')])
  expect(chooser.isMultiple()).toBe(false)
  await chooser.setFiles({ name: 'Replacement.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
  await expect(page.getByText('Replacement saved.')).toBeVisible()
  await expectStored(page, 'Replacement.png')
  await expect(page.locator('.fileline').filter({ hasText: 'Coast.png' })).toBeVisible()
  await original.dispose()
  await multiple.dispose()
})
