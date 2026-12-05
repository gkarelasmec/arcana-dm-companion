import { createCampaign, expect, expectStored, openApp, openCampaign, storedMetadata, test } from './arcana.js'

const sheet = (name, value) => {
  const fields = [
    ['Text1', '26.1819 743.491 244.473 758.677', value],
    ['Text6', '25.0909 722.764 143.891 735.818', 'Sage'],
    ['Text7', '148.364 722.764 245.127 735.818', 'Wizard'],
    ['Text8', '24.6546 701.382 143.455 714.873', 'High Elf'],
    ['Text9', '148.364 700.727 245.564 714.873', 'Evoker'],
    ['Text11', '262.255 726.909 289.2 748.909', '3'],
    ['Text100', '413.018 469.236 585.272 487.309', 'Neutral'],
  ]
  const widgets = fields.map(
    ([field, rect, text], index) =>
      `${index + 1} 0 obj << /Subtype /Widget /Rect [${rect}] /T (${field}) /FT /Tx /V (${text}) >> endobj`,
  )
  return { name, mimeType: 'application/pdf', buffer: Buffer.from(['%PDF-1.7', ...widgets, '%%EOF'].join('\n')) }
}

test.use({ expectedDialogs: [/^Remove this entry\?$/] })

test('four party members retain their own PDF and character name after reopening', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Four Lanterns')
  await page.locator('[data-action="beginZero"]').click()
  const party = () => page.locator('[data-step="4"]').click()
  await party()
  await page.getByRole('combobox', { name: /Party Size/ }).click()
  await page.getByRole('option', { name: /^4(?: |$)/ }).click()
  for (let index = 0; index < 4; index++) {
    await page.locator(`[data-member="${index}"]`).first().click()
    const [picker] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('button', { name: 'Upload Character Sheet' }).press('Enter'),
    ])
    await picker.setFiles(sheet(`member-${index}.pdf`, `Lantern ${index}`))
    await expect(page.locator(`#x-members-${index}-name`)).toHaveValue(`Lantern ${index}`)
  }
  await expectStored(page, 'member-3.pdf')
  await page.reload()
  await openCampaign(page, 'Four Lanterns')
  await party()
  for (let index = 0; index < 4; index++) {
    await page.locator(`[data-member="${index}"]`).first().click()
    const block = page.locator('.attach').filter({ has: page.locator(`#character-sheet-${index}`) })
    await expect(block).toContainText(`member-${index}.pdf`)
    const open = block.getByRole('button', { name: `Open member-${index}.pdf`, exact: true })
    await expect(open).toBeVisible()
    await expect(open).toHaveAttribute('data-filename', `member-${index}.pdf`)
    await expect(page.locator(`#x-members-${index}-name`)).toHaveValue(`Lantern ${index}`)
  }

  const confirmation = page.waitForEvent('dialog')
  await page.getByRole('button', { name: 'Remove member-3.pdf', exact: true }).press('Enter')
  expect((await confirmation).message()).toBe('Remove this entry?')
  await expect.poll(() => storedMetadata(page)).not.toContain('member-3.pdf')
  await expectStored(page, 'member-2.pdf')
  await expect(page.locator('#x-members-3-name')).toHaveValue('Lantern 3')
})

test('a PDF can be dropped on a character and an invalid replacement keeps the saved sheet', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Sheets')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="4"]').click()
  const block = page.locator('.attach').filter({ has: page.locator('#character-sheet-0') })
  const dropZone = block.locator('.arcana-upload-surface')
  async function drop(name, contents) {
    const transfer = await page.evaluateHandle(
      ({ name, contents }) => {
        const transfer = new DataTransfer()
        transfer.items.add(new File([contents], name, { type: 'application/pdf' }))
        return transfer
      },
      { name, contents },
    )
    try {
      await dropZone.dispatchEvent('dragover', { dataTransfer: transfer })
      await expect(dropZone).toHaveClass(/arcana-upload-dragging/)
      await dropZone.dispatchEvent('drop', { dataTransfer: transfer })
    } finally {
      await transfer.dispose()
    }
  }

  const first = sheet('Lantern.pdf', 'Lantern Keeper')
  await drop(first.name, first.buffer.toString())
  await expectStored(page, first.name)
  await expect(block.getByRole('button', { name: 'Open Lantern.pdf', exact: true })).toBeVisible()
  await expect(page.locator('#x-members-0-name')).toHaveValue('Lantern Keeper')

  await drop('damaged.pdf', 'This file has no PDF header.')
  await expect(block.getByRole('alert')).toContainText('Any existing sheet was kept.')
  await expect(block.getByRole('button', { name: 'Open Lantern.pdf', exact: true })).toBeVisible()
  await page.reload()
  await openCampaign(page, 'Lantern Sheets')
  await page.locator('[data-step="4"]').click()
  await expect(block.getByRole('button', { name: 'Open Lantern.pdf', exact: true })).toBeVisible()
})
