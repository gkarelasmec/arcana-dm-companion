// A session in preparation in the built-in example campaign, with made-up shared resources for the campaign search.
import { database, expect, expectSaved, expectStored, openApp, openCampaign, storedMetadata } from './arcana.js'

export const resource = (id, kind, name, extra = {}) => ({
  id,
  kind,
  name,
  notes: '',
  details: {},
  links: [],
  ...extra,
})

export const resources = [
  resource('scene-1', 'scene', 'Bell Tower', { notes: 'A cracked tower.', links: ['npc-1'] }),
  resource('loc-1', 'location', 'Ember Hall'),
  resource('media-1', 'media', 'Drowned bell', {
    type: 'Soundtrack',
    files: [{ id: 'made-up-file', name: 'made-up-bell.wav', type: 'audio/wav', size: 1024 }],
  }),
  resource('npc-1', 'npc', 'Sera Quill', { notes: 'Rings the bell at night.' }),
  resource('secret-1', 'secret', 'Bell'),
  resource('loot-1', 'loot', 'Φάρος · 鐘 🔔'),
]

async function openPreparation(page) {
  await openCampaign(page, 'Crimson House')
  await page.getByRole('button', { name: /New Session/ }).click()
  await page.locator('[data-create4="Create from Scratch"]').click()
  await expect(page.getByRole('button', { name: 'Search · Ctrl+K' })).toBeVisible()
}

/**
 * Opens a new session's preparation in a campaign whose library holds `library`. Starting a session saves the
 * campaigns; the resources are written into that save, and after a reload a second new session is prepared.
 */
export async function openSearchablePreparation(page, library = resources) {
  await openApp(page)
  await openPreparation(page)
  await expectStored(page, 'Crimson House')
  await page.evaluate(
    async ({ database: { name, store, key }, library }) => {
      const result = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        })
      const db = await result(indexedDB.open(name))
      const data = JSON.parse(await result(db.transaction(store).objectStore(store).get(key)))
      const campaign = data.campaigns.find(entry => JSON.stringify(entry).includes('Crimson House'))
      campaign.library4 = library
      const transaction = db.transaction(store, 'readwrite')
      transaction.objectStore(store).put(JSON.stringify(data), key)
      await new Promise((resolve, reject) => {
        transaction.oncomplete = resolve
        transaction.onerror = () => reject(transaction.error)
      })
      db.close()
    },
    { database, library },
  )
  await openApp(page)
  await openPreparation(page)
  await expectSaved(page)
}

/** The ids linked to the session being prepared, as saved: the last session of the campaign that has any. */
export async function storedLinks(page) {
  const data = JSON.parse(await storedMetadata(page))
  const sessions = data.campaigns.flatMap(campaign => campaign.sessions)
  return sessions.map(session => session.data.selected4).findLast(ids => ids?.length) ?? []
}

/** The story step's count of the session's scenes. */
export const sceneCount = page => page.locator('.workmain').getByText(/selected · \d+ available in campaign/)
