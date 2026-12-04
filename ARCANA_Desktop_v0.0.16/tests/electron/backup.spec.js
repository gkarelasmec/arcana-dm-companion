import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chooseBackup, openCampaignManagement } from '../e2e/packages.js'
import { campaignName, expectSameCampaign, readSample, samplePath } from '../fixtures/packages.js'
import { withDesktop } from './desktop.js'

test('imports a backup and saves it again through the desktop save dialog', async () => {
  await withDesktop(async ({ start, close, temporary }) => {
    const first = await start()
    await chooseBackup(first.window, samplePath('1a49ce3.arcana'))
    await expect(first.window.locator('#toast')).toContainText(
      `Imported ${campaignName} - 2 session(s), 5 attachment(s).`,
    )
    await close()
    const { app, window } = await start()

    // The native dialog can't be clicked from a test, so answer it with a path in the temporary profile.
    const target = join(temporary, 'saved-backup.arcana')
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath })
    }, target)
    await window.locator('[data-action="openLibrary"]').click()
    await window.getByRole('article').filter({ hasText: campaignName }).locator('[data-open-c]').click()
    await openCampaignManagement(window)
    await window.locator('[data-export]').click()

    await expect(window.locator('#toast')).toHaveText('Saved private backup: saved-backup.arcana')
    expectSameCampaign(readSample('1a49ce3.arcana'), JSON.parse(readFileSync(target, 'utf8')))
    await close()
  })
})
