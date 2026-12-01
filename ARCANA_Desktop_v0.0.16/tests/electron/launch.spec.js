import { expect, test } from '@playwright/test'
import { withDesktop } from './desktop.js'

test('starts with an isolated profile, saves on close and reloads the data', async () => {
  await withDesktop(async ({ start, close }) => {
    let { window } = await start()
    expect(window.url()).toBe('arcana://app/index.html')
    // The desktop interface the renderer relies on today.
    expect(await window.evaluate(() => Object.keys(window.arcanaDesktop).sort())).toEqual([
      'exportIndividualReports',
      'exportReportPdf',
      'exportWritingPdf',
      'onPrepareClose',
      'persistenceDiagnostics',
      'regionalLocale',
      'revealCampaignBackup',
      'revealReportPdf',
      'saveCampaignBackup',
    ])
    expect(await window.evaluate(() => typeof window.require)).toBe('undefined')

    await window.getByRole('button', { name: /New Campaign/ }).click()
    await window.locator('#newName').fill('Desktop Lantern')
    await window.getByRole('button', { name: /Create & Begin Session 0/ }).click()
    await expect(window.getByRole('heading', { name: 'Session Zero', level: 1 })).toBeVisible()
    await close()
    ;({ window } = await start())

    await window.locator('[data-action="openLibrary"]').click()
    await expect(window.getByRole('article').filter({ hasText: 'Desktop Lantern' })).toBeVisible()
    await close()
  })
})
