// Seeds a populated live session: suspends the running session, patches the saved snapshot in
// IndexedDB (party + prepared resources), then reloads and resumes it.
const DB_NAME = 'arcana.dm.metadata.v001'
const STORE = 'metadata'
const STORAGE_KEY = 'arcana.dm.prototype.v002'

export const fixtureSnapshot = () => ({
  party: [
    {id: 'pc-mira', name: 'Mira Vale', player: 'Ana', species: 'Elf', cls: 'Wizard', subclass: 'Evoker', level: '5', attending: true, sheet: []},
    {id: 'pc-tor', name: 'Tor Brandt', player: 'Ben', species: 'Human', cls: 'Fighter', level: '5', attending: true, sheet: []},
  ],
  partyState: {'pc-mira': {ac: '15', hp: '20', maxHP: '30', passivePerception: '13'}, 'pc-tor': {ac: '18'}},
  resources: [
    {id: 'sc-1', kind: 'scene', name: 'The Gilded Gate', notes: 'A merchant quarter at dusk.', details: {mood: 'Tense', lighting: 'Lantern light'}, links: ['npc-1', 'loc-1']},
    {id: 'sc-2', kind: 'scene', name: 'Vault Descent', notes: 'Spiral stairs into the dark.', details: {}, links: []},
    {id: 'npc-1', kind: 'npc', name: 'Sera Quill', notes: 'Informant with a limp.', details: {motivation: 'Wants passage out of the city', secret: 'Sold the vault plans'}, links: []},
    {id: 'npc-2', kind: 'npc', name: 'Captain Roth', notes: 'Gate captain.', details: {}, links: []},
    {id: 'loc-1', kind: 'location', name: 'Gilded Gate', notes: 'Main trade entrance.', details: {atmosphere: 'Crowded'}, links: []},
    {id: 'enc-1', kind: 'encounter', name: 'Gate Ambush', notes: 'Three bandits and a captain.', details: {difficulty: 'Medium'}, links: []},
    {id: 'cr-1', kind: 'creature', name: 'Bandit', notes: 'Light armour, shortsword.', details: {ac: '12', hp: '11'}, links: []},
    {id: 'q-1', kind: 'quest', name: 'Recover the Ledger', notes: 'Find the stolen ledger.', details: {reward: '200 gp', objectives: 'Find the ledger' + String.fromCharCode(10) + 'Bribe the clerk'}, links: []},
    {id: 'sec-1', kind: 'secret', name: 'The false wall', notes: 'Hidden behind the shelf.', details: {}, links: []},
    {id: 'loot-1', kind: 'loot', name: 'Silver Ring', notes: 'Engraved with a crest.', details: {value: '50 gp'}, links: []},
    {id: 'med-1', kind: 'media', name: 'Harbour theme', notes: 'Ambient audio.', details: {}, links: []},
  ],
  sceneOrder: ['sc-1', 'sc-2'],
  plan: {description: 'The party seeks the ledger.', story: 'A heist gone wrong.'},
})

export async function suspendAndPatch(b, snapshot) {
  await b.run(() => [...document.querySelectorAll('.livefoot13 button')].find(x => x.textContent.includes('Save')).click())
  await b.waitFor("!document.querySelector('.live13')", 8000)
  await b.sleep(600)
  const patched = await b.run(async (dbName, store, key, snap) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(dbName); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const raw = await new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error) })
    const data = JSON.parse(raw)
    let touched = 0
    for (const c of data.campaigns) for (const s of c.sessions) {
      if (!s.data?.playSnapshot13 || !s.data?.live13) continue
      Object.assign(s.data.playSnapshot13, snap)
      s.data.live13.attendance = snap.party.map(m => m.id)
      touched++
    }
    await new Promise((res, rej) => { const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(JSON.stringify(data), key); t.oncomplete = res; t.onerror = () => rej(t.error) })
    db.close()
    return touched
  }, DB_NAME, STORE, STORAGE_KEY, snapshot)
  if (patched !== 1) throw new Error('expected to patch 1 live session, patched ' + patched)
}
