// Browser steps for importing and exporting packages.
import { readFileSync } from 'node:fs'
import { campaignName, samplePath } from '../fixtures/packages.js'
import { campaignCard, expect, openCampaign, storedMetadata } from './arcana.js'

// Chooses a file through "Import Campaign" on the main menu. Pass a path, or { name, mimeType, buffer }.
export async function chooseBackup(page, file) {
  const chooser = page.waitForEvent('filechooser')
  await page.locator('[data-action="importCampaign"]').click()
  await (await chooser).setFiles(file)
}

export const toast = page => page.locator('#toast')

export async function importSample(page, name, attachments) {
  await chooseBackup(page, samplePath(`${name}.arcana`))
  await expect(toast(page)).toHaveText(
    `Imported ${campaignName} - 2 session(s), ${attachments} attachment(s). Attachment checksums verified.`,
  )
}

// A successful import leaves the app in the campaign library.
export const openImported = (page, name = campaignName) =>
  campaignCard(page, name).locator('[data-open-c]').first().click()

export const asUpload = (name, content) => ({
  name,
  mimeType: 'application/json',
  buffer: Buffer.from(typeof content === 'string' ? content : JSON.stringify(content)),
})

// Clicks a button that downloads a file and returns its name and parsed content.
export async function download(page, button) {
  const pending = page.waitForEvent('download')
  await button.click()
  const file = await pending
  return { name: file.suggestedFilename(), content: JSON.parse(readFileSync(await file.path(), 'utf8')) }
}

export async function openCampaignManagement(page) {
  const panel = page.getByRole('button', { name: 'Campaign management', exact: true })
  await expect(panel).toBeVisible()
  if ((await panel.getAttribute('aria-expanded')) !== 'true') await panel.click()
  await expect(panel).toHaveAttribute('aria-expanded', 'true')
}

export async function exportCampaign(page, name = campaignName) {
  await page.locator('#homeBtn').click()
  await openCampaign(page, name)
  await openCampaignManagement(page)
  return download(page, page.locator('[data-export]'))
}

export const storedCampaigns = async page => JSON.parse((await storedMetadata(page)) || '{"campaigns":[]}').campaigns

// Every stored attachment as a data URL, by ID.
export function storedAttachments(page) {
  return page.evaluate(async () => {
    const name = 'arcana.dm.assets.v002'
    if (!(await indexedDB.databases()).some(entry => entry.name === name)) return {}
    const result = request =>
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    const db = await result(indexedDB.open(name))
    try {
      const store = db.transaction('files').objectStore('files')
      const [keys, blobs] = await Promise.all([result(store.getAllKeys()), result(store.getAll())])
      const urls = await Promise.all(
        blobs.map(
          blob =>
            new Promise(resolve => {
              const reader = new FileReader()
              reader.onload = () => resolve(reader.result)
              reader.readAsDataURL(blob)
            }),
        ),
      )
      return Object.fromEntries(keys.map((key, index) => [key, urls[index]]))
    } finally {
      db.close()
    }
  })
}
