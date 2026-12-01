// A live session with a made-up party and prepared resources.
// The seed data comes from tests/e2e/seed.mjs on `big-bang-migration-BOOOM` (61ccffe).
import { database, expect, expectStored, openApp, openCampaign, startExampleSession } from './arcana.js'

const resource = (id, kind, name, notes, details = {}, links = []) => ({ id, kind, name, notes, details, links })

const snapshot = {
  party: [
    { id: 'pc-mira', name: 'Mira Vale', player: 'Ana', species: 'Elf', cls: 'Wizard', subclass: 'Evoker', level: '5' },
    { id: 'pc-tor', name: 'Tor Brandt', player: 'Ben', species: 'Human', cls: 'Fighter', level: '5' },
  ].map(member => ({ ...member, attending: true, sheet: [] })),
  partyState: { 'pc-mira': { ac: '15', hp: '20', maxHP: '30', passivePerception: '13' }, 'pc-tor': { ac: '18' } },
  resources: [
    resource(
      'sc-1',
      'scene',
      'The Gilded Gate',
      'A merchant quarter at dusk.',
      { mood: 'Tense', lighting: 'Lantern light' },
      ['npc-1', 'loc-1'],
    ),
    resource('sc-2', 'scene', 'Vault Descent', 'Spiral stairs into the dark.'),
    resource('npc-1', 'npc', 'Sera Quill', 'Informant with a limp.', {
      motivation: 'Wants passage out of the city',
      secret: 'Sold the vault plans',
    }),
    resource('npc-2', 'npc', 'Captain Roth', 'Gate captain.'),
    resource('loc-1', 'location', 'Gilded Gate', 'Main trade entrance.', { atmosphere: 'Crowded' }),
    resource('enc-1', 'encounter', 'Gate Ambush', 'Three bandits and a captain.', { difficulty: 'Medium' }),
    resource('cr-1', 'creature', 'Bandit', 'Light armour, shortsword.', { ac: '12', hp: '11' }),
    resource('q-1', 'quest', 'Recover the Ledger', 'Find the stolen ledger.', {
      reward: '200 gp',
      objectives: 'Find the ledger\nBribe the clerk',
    }),
    resource('sec-1', 'secret', 'The false wall', 'Hidden behind the shelf.'),
    resource('loot-1', 'loot', 'Silver Ring', 'Engraved with a crest.', { value: '50 gp' }),
    resource('med-1', 'media', 'Harbour theme', 'Ambient audio.'),
  ],
  sceneOrder: ['sc-1', 'sc-2'],
  plan: { description: 'The party seeks the ledger.', story: 'A heist gone wrong.' },
}

export async function resumeExampleSession(page) {
  await openCampaign(page, 'Crimson House')
  await page.getByRole('button', { name: 'Resume Session' }).click()
  await expect(page.locator('.live13')).toBeVisible()
}

export async function saveAndExit(page) {
  await page.locator('[data-l13="suspend"]').click()
  await expect(page.getByRole('button', { name: 'Resume Session' })).toBeVisible()
}

// Starts the example session, writes the seed into its saved snapshot, and resumes it.
export async function openPopulatedSession(page) {
  await openApp(page)
  await startExampleSession(page)
  await saveAndExit(page)
  await expectStored(page, '"Paused"')
  const patched = await page.evaluate(
    async ({ database: { name, store, key }, snapshot }) => {
      const result = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        })
      const db = await result(indexedDB.open(name))
      const data = JSON.parse(await result(db.transaction(store).objectStore(store).get(key)))
      const live = data.campaigns.flatMap(c => c.sessions).filter(s => s.data.playSnapshot13 && s.data.live13)
      for (const session of live) {
        Object.assign(session.data.playSnapshot13, snapshot)
        session.data.live13.attendance = snapshot.party.map(member => member.id)
      }
      const transaction = db.transaction(store, 'readwrite')
      transaction.objectStore(store).put(JSON.stringify(data), key)
      await new Promise((resolve, reject) => {
        transaction.oncomplete = resolve
        transaction.onerror = () => reject(transaction.error)
      })
      db.close()
      return live.length
    },
    { database, snapshot },
  )
  expect(patched).toBe(1)
  await page.reload()
  await resumeExampleSession(page)
}
