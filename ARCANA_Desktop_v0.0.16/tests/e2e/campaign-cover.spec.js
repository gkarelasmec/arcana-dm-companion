import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

const first =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAUCAIAAABj86gYAAAAIElEQVR4nGOIsumhKWIYtWDUglELRi0YtWDUglELiEEAPYnVH0bl9/8AAAAASUVORK5CYII='
const second =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGPY0mNDEmIY1TCqYfhqAAB9KnwQNAeqFQAAAABJRU5ErkJggg=='

const png = data => ({ name: 'cover.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') })

test('campaign cover uses the native picker, preserves failed replacements and reloads saved changes', async ({
  page,
}, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Cover')
  await page.locator('[data-action="beginZero"]').click()
  const field = page.locator('.campaign-cover')
  const add = field.getByRole('button', { name: /Add Campaign Cover/ })
  const thumbnail = field.getByRole('button', { name: 'Preview campaign cover' })
  const replace = field.getByRole('button', { name: 'Replace' })
  const remove = field.getByRole('button', { name: 'Remove', exact: true })

  await expect(add).toBeVisible()
  await expect(add).toHaveClass(/v-btn--variant-tonal/)
  await expect(add).toHaveCSS('color', 'rgb(195, 165, 104)')
  await expect(add).not.toContainText('Optional')
  await expect(page.locator('label[for="x-cover"] .optional')).toHaveText('Optional')
  await field.screenshot({ path: testInfo.outputPath('cover-empty.png') })
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), add.press('Enter')])
  expect(chooser.isMultiple()).toBe(false)
  await chooser.setFiles(png(first))
  await expect(field.getByRole('status')).toHaveText('Cover saved.')
  await expectStored(page, first)
  await expect(thumbnail.locator('img')).toHaveJSProperty('naturalWidth', 32)
  await expect(replace.locator('svg')).toBeVisible()
  await expect(remove.locator('svg')).toBeVisible()
  for (const action of [replace, remove]) {
    await expect(action).toHaveClass(/v-btn--variant-tonal/)
    await action.hover()
    await expect(action).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  }
  await field.screenshot({ path: testInfo.outputPath('cover-wide.png') })
  await field.locator('.cover-actions').screenshot({ path: testInfo.outputPath('cover-actions.png') })

  await thumbnail.hover()
  await expect(thumbnail).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(thumbnail.locator('img')).toBeVisible()
  await thumbnail.press('Enter')
  const preview = page.getByRole('dialog', { name: 'Campaign Cover' })
  await expect(preview.getByRole('img', { name: 'Campaign cover' })).toHaveJSProperty('naturalWidth', 32)
  const close = preview.getByRole('button', { name: 'Close' })
  await expect(close).toBeFocused()
  await close.hover()
  // Give both the legacy hover and keyboard-focus guidance timers a chance to fire.
  await page.waitForTimeout(750)
  await expect(page.locator('#arcanaHelp6')).toBeHidden()
  await expect(close).not.toHaveAttribute('aria-describedby', /arcanaHelp6/)
  await preview.screenshot({ path: testInfo.outputPath('cover-preview.png') })
  await page.keyboard.press('Escape')
  await expect(preview).toBeHidden()
  await expect(thumbnail).toBeFocused()

  await field.locator('#x-cover').setInputFiles(png('broken'))
  await expect(field.getByRole('alert')).toContainText('The existing cover was kept.')
  await expect(thumbnail.locator('img')).toHaveAttribute('src', `data:image/png;base64,${first}`)

  const [replacement] = await Promise.all([page.waitForEvent('filechooser'), replace.click()])
  await replacement.setFiles(png(second))
  await expect(field.getByRole('status')).toHaveText('Cover saved.')
  await expectStored(page, second)
  await page.reload()
  await openCampaign(page, 'Lantern Cover')
  await expect(thumbnail.locator('img')).toHaveJSProperty('naturalWidth', 16)

  await page.locator('[data-step="10"]').click()
  await page.locator('summary').filter({ hasText: 'Report Center' }).click()
  const report = page.getByRole('dialog', { name: 'Report Preview', exact: true })
  await page.locator('[data-report="dm"]').click()
  await expect(report.getByRole('img', { name: 'Campaign artwork' })).toHaveAttribute(
    'src',
    `data:image/png;base64,${second}`,
  )
  await report.getByRole('button', { name: 'Close', exact: true }).click()
  await page.locator('[data-report="public"]').click()
  await expect(report.getByText(/Public Party Edition/).first()).toBeVisible()
  await expect(report.getByRole('img', { name: 'Campaign artwork' })).toHaveCount(0)
  await report.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: '01 Campaign, World & Tone', exact: true }).click()

  await page.setViewportSize({ width: 720, height: 900 })
  await field.scrollIntoViewIfNeeded()
  await expect(replace).toBeInViewport()
  await expect(remove).toBeInViewport()
  await field.screenshot({ path: testInfo.outputPath('cover-narrow.png') })
  await remove.press('Enter')
  const cancel = field.getByRole('button', { name: 'Cancel' })
  await expect(cancel).toBeFocused()
  await expect(cancel.locator('.v-btn__overlay')).toHaveCSS('opacity', '0.12')
  await field.screenshot({ path: testInfo.outputPath('cover-confirmation.png') })
  await cancel.press('Enter')
  await expect(remove).toBeFocused()
  await expect(thumbnail.locator('img')).toHaveAttribute('src', `data:image/png;base64,${second}`)
  await expectStored(page, second)
  await remove.click()
  await field.getByRole('button', { name: 'Confirm removal' }).click()
  await expect(field.getByRole('status')).toHaveText('Cover removed.')
  await expect(add).toBeFocused()
  await page.reload()
  await openCampaign(page, 'Lantern Cover')
  await expect(add).toBeVisible()
})

test('dropping a replacement keeps the old cover on failure and saves a valid replacement', async ({
  page,
}, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Cove of Lanterns')
  await page.locator('[data-action="beginZero"]').click()
  const field = page.locator('.campaign-cover')
  await field.locator('#x-cover').setInputFiles(png(first))
  const cover = field.getByRole('button', { name: 'Preview campaign cover' }).locator('img')
  await expect(cover).toHaveAttribute('src', `data:image/png;base64,${first}`)
  await expectStored(page, first)

  const row = field.locator('.cover-row')
  async function drop(data, mimeType) {
    const dataTransfer = await page.evaluateHandle(
      ({ data, mimeType }) => {
        const transfer = new DataTransfer()
        const bytes = Uint8Array.from(atob(data), character => character.charCodeAt(0))
        transfer.items.add(new File([bytes], mimeType === 'image/png' ? 'cover.png' : 'notes.txt', { type: mimeType }))
        return transfer
      },
      { data, mimeType },
    )
    try {
      await row.dispatchEvent('dragover', { dataTransfer })
      await expect(row).toHaveClass(/cover-row-dragging/)
      if (mimeType === 'image/png') await field.screenshot({ path: testInfo.outputPath('cover-replacement.png') })
      await row.dispatchEvent('drop', { dataTransfer })
      await expect(row).not.toHaveClass(/cover-row-dragging/)
    } finally {
      await dataTransfer.dispose()
    }
  }

  await drop('bm90IGFuIGltYWdl', 'text/plain')
  await expect(field.getByRole('alert')).toContainText('The existing cover was kept.')
  await expect(cover).toHaveAttribute('src', `data:image/png;base64,${first}`)
  await expectStored(page, first)
  await drop(second, 'image/png')
  await expect(field.getByRole('status')).toHaveText('Cover saved.')
  await expectStored(page, second)
  await page.reload()
  await openCampaign(page, 'Cove of Lanterns')
  await expect(cover).toHaveAttribute('src', `data:image/png;base64,${second}`)
})
