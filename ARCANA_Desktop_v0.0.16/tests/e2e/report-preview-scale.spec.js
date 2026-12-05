import { readFile } from 'node:fs/promises'
import { createCampaign, expect, expectStored, openApp, test } from './arcana.js'

test('changing public report scale preserves its audience-filtered content', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Report Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="10"]').click()
  await page.getByText('Report Center', { exact: true }).click()
  await page.locator('[data-report="public"]').click()
  const paper = page.getByRole('region', { name: 'Report document' }).locator('.report-paper')
  await expect(paper).toBeVisible()
  const html = await paper.innerHTML()
  const controls = page.getByRole('group', { name: 'Report preview scale' })
  await controls.getByRole('button', { name: '125%' }).press('Enter')
  await expect(paper).toHaveCSS('zoom', '1.25')
  expect(await paper.innerHTML()).toBe(html)
  await controls.getByRole('button', { name: 'Fit width' }).click()
  await expect(controls.getByRole('button', { name: 'Fit width' })).toHaveAttribute('aria-pressed', 'true')
  await expect(
    page.getByText('No content has been released for this audience. Private material is excluded.'),
  ).toBeVisible()
})

test('the public report excludes private journal text after a DM preview', async ({ page }) => {
  // The application's DOCX writer stores UTF-8 XML uncompressed. Check a positive control in both downloads.
  async function exportedReport() {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export DOCX', exact: true }).click(),
    ])
    expect(download.suggestedFilename()).toMatch(/\.docx$/i)
    const bytes = await readFile(await download.path())
    expect(bytes.includes(Buffer.from('word/document.xml'))).toBe(true)
    expect(bytes.includes(Buffer.from('Lantern Council'))).toBe(true)
    return bytes
  }
  const privateNote = 'Ιδιωτική σημείωση — the lighthouse keeper is the spy.'
  await openApp(page)
  await createCampaign(page, 'Lantern Council')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="9"]').click()
  await page.getByRole('textbox', { name: 'Private Session Notes' }).fill(privateNote)
  await expectStored(page, privateNote)
  await page.locator('[data-step="10"]').click()
  await page.getByText('Report Center', { exact: true }).click()
  const document = page.getByRole('region', { name: 'Report document' })
  await page.locator('[data-report="dm"]').click()
  await expect(document).toContainText(privateNote)
  expect((await exportedReport()).includes(Buffer.from(privateNote))).toBe(true)
  const dialog = page.getByRole('dialog', { name: 'Report Preview' })
  const noteSection = document.locator('section').filter({ hasText: privateNote })
  const sectionName = (await noteSection.getByRole('heading', { level: 3 }).innerText()).replace(/^\d+\.\s*/, '')
  const close = dialog.getByRole('button', { name: 'Close', exact: true })
  const customize = dialog.getByRole('button', { name: 'Customize report' })
  await customize.click()
  await dialog.getByRole('checkbox', { name: sectionName, exact: true }).uncheck()
  await expect(document).not.toContainText(privateNote)
  await close.click()
  await page.locator('[data-report="dm"]').click()
  await expect(document).not.toContainText(privateNote)
  await customize.click()
  await dialog.getByRole('button', { name: 'Restore standard sections' }).click()
  await expect(document).toContainText(privateNote)
  await close.click()
  await page.locator('[data-report="public"]').click()
  await expect(document).toBeVisible()
  await expect(document).not.toContainText(privateNote)
  expect((await exportedReport()).includes(Buffer.from(privateNote))).toBe(false)
  await expectStored(page, privateNote)
})

test('closing a DM preview cancels its pending DOCX before a public preview opens', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Export Lifetime')
  await page.locator('[data-action="beginZero"]').click()
  const cover =
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGPY0mNDEmIY1TCqYfhqAAB9KnwQNAeqFQAAAABJRU5ErkJggg=='
  await page.locator('#x-cover').setInputFiles({
    name: 'cover.png',
    mimeType: 'image/png',
    buffer: Buffer.from(cover, 'base64'),
  })
  await expectStored(page, cover)
  await page.locator('[data-step="10"]').click()
  await page.getByText('Report Center', { exact: true }).click()
  await page.locator('[data-report="dm"]').click()
  const dialog = page.getByRole('dialog', { name: 'Report Preview' })
  await expect(dialog.getByRole('img', { name: 'Campaign artwork' })).toBeVisible()

  await page.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = async function (...args) {
      HTMLImageElement.prototype.decode = decode
      window.reportDecodeStarted = true
      await new Promise(resolve => {
        window.resumeReportDecode = resolve
      })
      await decode.apply(this, args)
      window.reportDecodeFinished = true
    }
  })
  const downloads = []
  page.on('download', download => downloads.push(download))
  await dialog.getByRole('button', { name: 'Export DOCX', exact: true }).click()
  await expect.poll(() => page.evaluate(() => window.reportDecodeStarted)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await page.locator('[data-report="public"]').click()
  await expect(dialog.getByText(/Public Party Edition/).first()).toBeVisible()
  await page.evaluate(() => window.resumeReportDecode())
  await expect.poll(() => page.evaluate(() => window.reportDecodeFinished)).toBe(true)

  const [publicDownload] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Export DOCX', exact: true }).click(),
  ])
  expect(downloads).toEqual([publicDownload])
  const bytes = await readFile(await publicDownload.path())
  expect(bytes.includes(Buffer.from('Public Party Edition'))).toBe(true)
})
