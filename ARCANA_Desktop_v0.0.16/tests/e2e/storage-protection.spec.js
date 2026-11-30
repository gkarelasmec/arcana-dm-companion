// The protections around saved campaign data: a second window can't overwrite the first, unreadable stored data is
// kept untouched in recovery mode, and data from the old localStorage location is loaded and moved to IndexedDB.
// Added in step 3, before step 4 moves the storage state into a store. Made-up data only.
import { createCampaign, database, expect, expectSaved, openApp, openLibrary, storedMetadata, test } from './arcana.js'

const status = page => page.locator('#saveStatus')

// Writes text straight into the metadata store, as another program or an older app version would have left it.
function writeStored(page, text) {
  return page.evaluate(
    async ({ database: { name, store, key }, text }) => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(name)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
      await new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite')
        tx.objectStore(store).put(text, key)
        tx.oncomplete = resolve
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    },
    { database, text },
  )
}

test('a second window cannot overwrite changes saved by the first', async ({ context, expectedDialogs }) => {
  const first = await context.newPage()
  const second = await context.newPage()
  await openApp(first)
  await openApp(second)
  await expectSaved(second)

  await createCampaign(first, 'Made-up Alpha')
  await expectSaved(first)
  await createCampaign(second, 'Made-up Beta')

  await expect(status(second)).toHaveText('Storage conflict — export before reload')
  const stored = await storedMetadata(first)
  expect(stored).toContain('Made-up Alpha')
  expect(stored).not.toContain('Made-up Beta')

  // The second window still holds its unsaved change, so leaving it asks first ("Leave site?", no text of its own).
  // Accepting discards that change; after the reload it reads the first window's data and saves normally again.
  expectedDialogs.push(/^$/)
  await second.reload()
  await openLibrary(second)
  await expect(second.getByRole('article').filter({ hasText: 'Made-up Alpha' })).toBeVisible()
  await expectSaved(second)
})

test('unreadable stored data opens in recovery mode and stays untouched', async ({ page }) => {
  const damaged = '{"campaigns":"not a list"}'
  await openApp(page)
  await expectSaved(page)
  await writeStored(page, damaged)

  await page.reload()

  await expect(status(page)).toHaveText('Recovery mode — old storage preserved')
  expect(await storedMetadata(page)).toBe(damaged)
})

test('data in the old localStorage location loads and is saved to IndexedDB', async ({ page }) => {
  const legacy = {
    campaigns: [
      {
        id: 'legacy-campaign',
        name: 'Made-up Legacy Lantern',
        cover: '',
        sessions: [
          { id: 'legacy-zero', number: 0, title: 'Session Zero', status: 'Completed', data: {}, step: 0, visited: [0] },
        ],
      },
    ],
  }
  // Before the app starts, as an old version left it: the data under the same key in localStorage. A new browser
  // profile starts with an empty IndexedDB.
  await page.addInitScript(
    ({ key, value }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value)
    },
    { key: database.key, value: JSON.stringify(legacy) },
  )

  await openApp(page)
  await openLibrary(page)
  await expect(page.getByRole('article').filter({ hasText: 'Made-up Legacy Lantern' })).toBeVisible()
  await expect.poll(() => storedMetadata(page)).toContain('Made-up Legacy Lantern')
  await expectSaved(page)
})
