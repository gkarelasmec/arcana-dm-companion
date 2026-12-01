import { createCampaign, expect, expectStored, openApp, openCampaign, test } from './arcana.js'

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

test('character sheet picker preserves extraction, cancellation, invalid-file handling and replacement', async ({
  page,
}) => {
  await openApp(page)
  await createCampaign(page, 'Sheet Coast')
  await page.locator('[data-action="beginZero"]').click()
  const party = () => page.locator('[data-step="4"]').click()
  await party()
  const input = page.locator('#character-sheet-0')
  const block = page.locator('.attach').filter({ has: input })
  const add = block.getByRole('button', { name: /Add Character Sheet PDF/ })
  const replace = block.getByRole('button', { name: /Replace Character Sheet PDF/ })
  await expect(input).toHaveAttribute('data-attach', 'members.0.sheet')
  await expect(input).toBeHidden()
  const [first] = await Promise.all([page.waitForEvent('filechooser'), add.press('Enter')])
  await first.setFiles(sheet('lantern.pdf', 'Lantern Vale'))
  await expect(block.getByText('lantern.pdf', { exact: false }).first()).toBeVisible()
  const name = page.locator('#x-members-0-name')
  await expect(name).toHaveValue('Lantern Vale')

  const [cancel] = await Promise.all([page.waitForEvent('filechooser'), replace.click()])
  await cancel.setFiles([])
  await expect(block.getByText('lantern.pdf', { exact: false }).first()).toBeVisible()
  await input.setInputFiles({ name: 'rejected.txt', mimeType: 'text/plain', buffer: Buffer.from('not a PDF') })
  await expect(page.getByText(/Unsupported file format|Supported formats|Not a supported file/i).first()).toBeVisible()
  await expect(block.getByText('lantern.pdf', { exact: false }).first()).toBeVisible()

  const replacement = sheet('replacement.pdf', 'Other Name')
  await replace.evaluate(
    (button, { name, mimeType, bytes }) => {
      const dataTransfer = new DataTransfer()
      dataTransfer.items.add(new File([Uint8Array.from(bytes)], name, { type: mimeType }))
      button.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }))
    },
    { name: replacement.name, mimeType: replacement.mimeType, bytes: [...replacement.buffer] },
  )
  await expect(block.getByText('replacement.pdf', { exact: false }).first()).toBeVisible()
  await expect(name).toHaveValue('Lantern Vale')
  const review = page.getByText('Review PDF differences', { exact: true }).first()
  await review.click()
  await page
    .getByText(/Character Name: PDF.*Other Name/)
    .getByRole('button', { name: 'Use PDF value' })
    .click()
  await expect(name).toHaveValue('Other Name')
  await expectStored(page, 'replacement.pdf')
  await page.reload()
  await openCampaign(page, 'Sheet Coast')
  await party()
  await expect(block.getByText('replacement.pdf', { exact: false }).first()).toBeVisible()
  await expect(name).toHaveValue('Other Name')
  await expect(page.getByRole('button', { name: 'Paste sheet text' }).first()).toBeVisible()
})
