// The Vue screens' desktop calls (through src/services/desktop.js since step 3): the Session Zero report PDF and the
// campaign backup, each saved through the desktop dialog and then shown in its folder. Made-up sample data only.
import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chooseBackup } from '../e2e/packages.js'
import { campaignName, samplePath } from '../fixtures/packages.js'
import { withDesktop } from './desktop.js'

test('saves the report PDF and a backup through the desktop dialogs and shows each in its folder', async () => {
  await withDesktop(async ({ start, close, temporary }) => {
    const { app, window } = await start()
    await chooseBackup(window, samplePath('1a49ce3.arcana'))

    // The native dialog and the file manager can't be used from a test: answer the dialog with paths in the
    // temporary profile, and record what would be shown in its folder.
    const pdf = join(temporary, 'made-up-report.pdf')
    const backup = join(temporary, 'made-up-backup.arcana')
    await app.evaluate(
      ({ dialog, shell }, paths) => {
        const answers = [...paths]
        globalThis.shownInFolder = []
        dialog.showSaveDialog = async () => ({ canceled: false, filePath: answers.shift() })
        shell.showItemInFolder = path => globalThis.shownInFolder.push(path)
      },
      [pdf, backup],
    )
    const shownInFolder = () => app.evaluate(() => globalThis.shownInFolder)

    await window.getByRole('article').filter({ hasText: campaignName }).locator('[data-open-c]').click()
    await window.getByRole('button', { name: 'Review Foundation →' }).click()
    await window.getByText('Report Center', { exact: true }).click()
    await window.locator('[data-report="dm"]').click()

    await expect(window.getByRole('heading', { name: 'Report Studio', level: 1 })).toBeFocused()
    await expect(window.locator('dialog#modal')).toBeHidden()

    // Shown only when the desktop app offers them.
    await expect(window.getByRole('button', { name: 'Export All Individual Reports (ZIP)' })).toBeVisible()
    await window.getByRole('button', { name: 'Export PDF' }).click()
    await expect(window.getByText('Saved made-up-report.pdf.')).toBeVisible()
    expect(readFileSync(pdf).subarray(0, 5).toString()).toBe('%PDF-')
    await window.getByRole('button', { name: 'Open File Location' }).click()
    await expect.poll(shownInFolder).toEqual([pdf])
    await window.getByRole('button', { name: 'Back to Review & Finalize' }).click()
    await expect(window.locator('[data-report="dm"]')).toBeFocused()

    await window.getByRole('button', { name: 'Export campaign backup' }).click()
    await expect(window.locator('#toast')).toHaveText('Saved private backup: made-up-backup.arcana')
    expect(JSON.parse(readFileSync(backup, 'utf8')).format).toBe('ARCANA-DM')
    await window.getByRole('button', { name: 'Open File Location' }).click()
    await expect.poll(shownInFolder).toEqual([pdf, backup])
    await close()
  })
})
