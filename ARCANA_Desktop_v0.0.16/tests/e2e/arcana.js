// Shared setup and steps for the browser smoke tests. All data used here is made up.
import { test as base, expect } from '@playwright/test'

// Where the app keeps campaign metadata today. The migration must not change these names.
export const database = { name: 'arcana.dm.metadata.v001', store: 'metadata', key: 'arcana.dm.prototype.v002' }

export const test = base.extend({
  // Native dialogs a test expects, matched against the message. A test adds to this list; each one is accepted.
  // eslint-disable-next-line no-empty-pattern
  expectedDialogs: async ({}, use) => use([]),

  // Every test fails if any page logs an error, throws, opens an unexpected native dialog or reaches outside the local
  // server.
  problems: [
    async ({ context, baseURL, expectedDialogs }, use) => {
      const problems = []
      context.on('console', message => {
        if (message.type() === 'error') problems.push(`console: ${message.text()}`)
      })
      context.on('weberror', error => problems.push(`uncaught: ${error.error().message}`))
      context.on('dialog', dialog => {
        if (expectedDialogs.some(expected => expected.test(dialog.message()))) return dialog.accept()
        problems.push(`native dialog: ${dialog.message()}`)
        dialog.dismiss()
      })
      context.on('request', request => {
        const address = request.url()
        if (!address.startsWith(baseURL) && !/^(data|blob):/.test(address)) problems.push(`request: ${address}`)
      })
      context.on('response', response => {
        if (response.status() >= 400) problems.push(`HTTP ${response.status()}: ${response.url()}`)
      })
      await use(problems)
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export async function openApp(page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Your adventure awaits.' })).toBeVisible()
}

export async function openLibrary(page) {
  await page.locator('[data-action="openLibrary"]').click()
  await expect(page.getByRole('heading', { name: 'Campaign library' })).toBeVisible()
}

export const campaignCard = (page, name) => page.getByRole('article').filter({ hasText: name })

export async function openCampaign(page, name) {
  await openLibrary(page)
  await campaignCard(page, name).locator('[data-open-c]').click()
}

export async function createCampaign(page, name) {
  await page
    .getByRole('button', { name: /New Campaign/ })
    .first()
    .click()
  await page.locator('#newName').fill(name)
  await page.getByRole('button', { name: /Create & Begin Session 0/ }).click()
  await expect(page.getByRole('heading', { name: 'Session Zero', level: 1 })).toBeVisible()
}

export const sessionRow = (page, title) => page.locator('.sessionrow').filter({ hasText: title })

// Starts the planned session of the built-in example campaign.
export async function startExampleSession(page, profile = 'Traditional') {
  await openCampaign(page, 'Crimson House')
  await sessionRow(page, 'Shadows of the Past').getByRole('button', { name: 'Start Session' }).click()
  await page.locator(`[data-profile13="${profile}"]`).click()
  await page.locator('[data-l13="start"]').click()
  await expect(page.locator('.live13')).toBeVisible()
}

// The saved campaign data, exactly as the app stored it.
export function storedMetadata(page) {
  return page.evaluate(async ({ name, store, key }) => {
    if (!(await indexedDB.databases()).some(entry => entry.name === name)) return ''
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open(name)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    try {
      return await new Promise((resolve, reject) => {
        const request = db.transaction(store).objectStore(store).get(key)
        request.onsuccess = () => resolve(request.result ?? '')
        request.onerror = () => reject(request.error)
      })
    } finally {
      db.close()
    }
  }, database)
}

// Saving is asynchronous, and the app warns before unloading unsaved changes. Wait for both before a reload.
export async function expectSaved(page) {
  await expect(page.locator('#saveStatus')).toHaveText('Saved locally · IndexedDB')
}

export async function expectStored(page, text) {
  await expect.poll(() => storedMetadata(page), { message: `"${text}" was not saved` }).toContain(text)
  await expectSaved(page)
}
