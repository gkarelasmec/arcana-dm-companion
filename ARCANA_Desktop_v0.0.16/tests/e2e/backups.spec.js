import { campaignName, expectSameCampaign, readSample, samples } from '../fixtures/packages.js'
import { expect, expectSaved, openApp, sessionRow, test } from './arcana.js'
import {
  asUpload,
  chooseBackup,
  exportCampaign,
  importSample,
  openImported,
  storedAttachments,
  storedCampaigns,
  toast,
} from './packages.js'

for (const { name, attachments } of samples) {
  test(`imports the ${name} backup, keeps it after a reload and exports it unchanged`, async ({ page }) => {
    const source = readSample(`${name}.arcana`)
    await openApp(page)

    await importSample(page, name, attachments)
    await expectSaved(page)
    await page.reload()

    const stored = (await storedCampaigns(page)).find(campaign => campaign.name === campaignName)
    const files = await storedAttachments(page)
    const exported = await exportCampaign(page)
    expect(exported.name).toBe(`${campaignName}.arcana`)
    const ids = expectSameCampaign(source, exported.content)
    expect(exported.content.campaign).toEqual(stored)
    expect(files).toEqual(exported.content.assets)
    expect(ids.size).toBe(1 + source.campaign.sessions.length + attachments)
    await expect(sessionRow(page, 'Session Zero')).toContainText('Completed')
    await expect(sessionRow(page, 'The Bell Below')).toContainText('Completed')

    // The exported file imports again, next to the first copy.
    await page.locator('#homeBtn').click()
    await chooseBackup(page, asUpload(exported.name, exported.content))
    await expect(toast(page)).toContainText(`Imported ${campaignName} (Imported) - 2 session(s)`)
    const again = await exportCampaign(page, `${campaignName} (Imported)`)
    expect(again.content.campaign.name).toBe(`${campaignName} (Imported)`)
    expectSameCampaign(exported.content, {
      ...again.content,
      campaign: { ...again.content.campaign, name: campaignName },
    })
  })
}

test('shows an imported campaign with its own content', async ({ page }) => {
  await openApp(page)
  await importSample(page, '1a49ce3', 5)

  await openImported(page)
  await sessionRow(page, 'Session Zero').locator('[data-open-s]').click()
  await page.locator('[data-step="0"]').first().click()

  await expect(page.locator('#x-description')).toHaveValue('A made-up campaign used only for ARCANA backup tests.')
  await expect(page.locator('[aria-label="World manuscript"][contenteditable="true"]')).toHaveText(
    'The lantern city sleeps. Ο φάρος σβήνει.',
  )
  await expect(page.locator('[data-filename="made-up-map.png"]')).toBeVisible()
})

test('imports a backup made before attachment checksums', async ({ page }) => {
  const legacy = readSample('hotfix7.arcana')
  delete legacy.integrity9
  await openApp(page)

  await chooseBackup(page, asUpload('legacy.arcana', legacy))

  await expect(toast(page)).toHaveText(
    `Imported ${campaignName} - 2 session(s), 4 attachment(s). Legacy backup: attachment structure and sizes verified.`,
  )
  const exported = await exportCampaign(page)
  expectSameCampaign(legacy, exported.content)
})

const damaged = {
  'a changed attachment': {
    message: /^Import failed: Attachment integrity mismatch: /,
    change: backup => {
      const [id, content] = Object.entries(backup.assets)[0]
      const at = content.indexOf(',') + 1
      backup.assets[id] = content.slice(0, at) + (content[at] === 'A' ? 'B' : 'A') + content.slice(at + 1)
    },
  },
  'a missing attachment': {
    message: /^Import failed: Missing attachment: /,
    change: backup => {
      const [id] = Object.keys(backup.assets)
      delete backup.assets[id]
      delete backup.integrity9[id]
    },
  },
  'another format': {
    message: /^Import failed: Invalid or unsupported campaign package$/,
    change: backup => {
      backup.format = 'OTHER'
    },
  },
  'a newer version': {
    message: /^Import failed: Invalid or unsupported campaign package$/,
    change: backup => {
      backup.version = 3
    },
  },
}
const unreadable = {
  'a cut-off file': { message: /^Import failed: /, text: text => text.slice(0, text.length / 2) },
  'an unsafe key': {
    message: /^Import failed: Invalid nested campaign data$/,
    text: text => text.replace('"campaign":{', '"campaign":{"__proto__":{},'),
  },
}

for (const [problem, { message, change, text }] of Object.entries({ ...damaged, ...unreadable })) {
  test(`rejects a backup with ${problem} and stores nothing`, async ({ page }) => {
    const backup = readSample('1a49ce3.arcana')
    change?.(backup)
    const content = text ? text(JSON.stringify(backup)) : backup
    await openApp(page)
    await expect.poll(async () => (await storedCampaigns(page)).length).toBe(1)

    await chooseBackup(page, asUpload('damaged.arcana', content))

    await expect(toast(page)).toHaveText(message)
    expect((await storedCampaigns(page)).map(campaign => campaign.name)).toEqual(['Crimson House'])
    expect(await storedAttachments(page)).toEqual({})
  })
}
