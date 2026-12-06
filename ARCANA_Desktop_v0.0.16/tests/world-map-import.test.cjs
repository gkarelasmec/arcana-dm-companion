const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

function fixture(commit) {
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8');
  const implementation = source.split('\n').find(line => line.startsWith('importFiles=async'));
  const oldMap = { id: 'existing', name: 'Existing.png', size: 1, type: 'image/png' };
  const session = { data: { worldMapFiles: [oldMap] } };
  let id = 0;
  const importer = vm.runInNewContext(implementation + '\nimportFiles', {
    importFiles: null, session: () => session, activeImports12: new WeakMap(),
    uid: () => 'new-' + ++id, save: async () => commit,
    assetOp: async (mode, key, file) => { if (file.name === 'broken.png') throw Error('storage failed'); },
  });
  return { session, oldMap, importer };
}

test('multi-map import appends confirmed files and reports individual storage failures', async () => {
  const { session, oldMap, importer } = fixture(true);
  const map = name => ({ name, size: 7, type: 'image/png' });
  const result = await importer('worldMapFiles', [map('Αθήνα.png'), map('broken.png'), map('Forest.png')], { confirmed: true });
  assert.equal(result.added, 2);
  assert.deepEqual(Array.from(result.failed), ['broken.png']);
  assert.deepEqual(Array.from(result.files, file => file.name), ['Existing.png', 'Αθήνα.png', 'Forest.png']);
  assert.equal(session.data.worldMapFiles[0], oldMap);
});

test('failed metadata save retains the original map references and reports no success', async () => {
  const { session, importer } = fixture(false);
  const original = session.data.worldMapFiles;
  assert.equal(await importer('worldMapFiles', [{ name: 'New.png', size: 7, type: 'image/png' }], { confirmed: true }), false);
  assert.equal(session.data.worldMapFiles, original);
});
test('map rename, replacement and removal preserve other maps and keep old attachments addressable', async () => {
  const { editWorldMap, mapKey } = await import('../src/composables/worldMaps.js');
  const old = { id: 'original', name: 'Old.png', size: 3, type: 'image/png' };
  const other = { id: 'other', name: 'Other.png', size: 2, type: 'image/png' };
  const data = { worldMapFiles: [old, other] };
  const bytes = new Map([['original', 'old bytes']]);
  const hooks = { save: async () => true, store: async file => {
    bytes.set('replacement', 'new bytes');
    return { id: 'replacement', name: file.name, size: file.size, type: file.type };
  } };
  await editWorldMap(data, 'original', { type: 'details', name: ' Αθήνα ', category: ' Regional ' }, hooks);
  assert.equal(data.worldMapFiles[0].mapName, 'Αθήνα');
  assert.equal(data.worldMapFiles[0].name, 'Old.png');
  await editWorldMap(data, 'original', { type: 'replace', file: { name: 'New.pdf', size: 8, type: 'application/pdf' } }, hooks);
  assert.equal(mapKey(data.worldMapFiles[0]), 'original');
  assert.equal(data.worldMapFiles[0].id, 'replacement');
  assert.equal(data.worldMapFiles[0].category, 'Regional');
  assert.equal(data.worldMapFiles[1], other);
  const current = data.worldMapFiles;
  assert.equal(await editWorldMap(data, 'original', { type: 'remove' }, { ...hooks, save: async () => false }), null);
  assert.equal(data.worldMapFiles, current);
  await editWorldMap(data, 'original', { type: 'remove' }, hooks);
  assert.deepEqual(data.worldMapFiles, [other]);
  assert.equal(bytes.get('original'), 'old bytes');
  assert.equal(bytes.get('replacement'), 'new bytes');
});
test('backup import keeps map identity while remapping shared attachment IDs in the new campaign', async () => {
  const { mapKey } = await import('../src/composables/worldMaps.js');
  // Since step 3 the package is read by src/services/campaignBackup.js, which validates it with the real validators
  // (previously stubbed here) and keeps the map keys itself.
  const { movedEngineCode } = await import('./support/moved-engine-code.mjs');
  const engine = readFileSync('src/legacy/arcana-engine.js', 'utf8');
  const implementation = engine.split('\n').find(line => line.startsWith('async function importCampaign'));
  const db = { campaigns: [] };
  const stored = new Map();
  let id = 0;
  const importer = vm.runInNewContext(implementation + '\nimportCampaign', {
    ...await movedEngineCode(),
    importing8: false, db, uid: () => 'new-' + ++id, save: async () => true, storageOK: true,
    toast(message) { assert.doesNotMatch(message, /^Import failed/); }, go() {},
    fetch,
    openAssets: async () => ({ transaction: () => {
      const transaction = { objectStore: () => ({ put: (blob, key) => { stored.set(key, blob); queueMicrotask(() => transaction.oncomplete()); } }) };
      return transaction;
    } }),
  });
  const attachment = { id: 'old-file', name: 'Old Map.png', size: 5 };
  const campaign = { id: 'old-campaign', name: 'Made-up Map Campaign', sessions: [{ id: 'old-session', number: 0, status: 'Completed', data: {
    worldMapFiles: [attachment], members: [{ artwork: [attachment], token: [attachment],
      writingDocuments: { backstory: { version: 1, doc: { type: 'doc', content: [
        { type: 'localImage', attrs: { asset: attachment } },
      ] } } },
    }],
  } }] };
  await importer({ text: async () => JSON.stringify({ format: 'ARCANA-DM', version: 2, campaign, assets: { 'old-file': 'data:image/png;base64,AAAAAAA=' } }) });
  const { worldMapFiles, members } = db.campaigns[0].sessions[0].data;
  assert.equal(mapKey(worldMapFiles[0]), 'old-file');
  assert.notEqual(worldMapFiles[0].id, 'old-file');
  assert.equal(worldMapFiles[0].id, members[0].artwork[0].id);
  assert.equal(members[0].token[0].id, members[0].artwork[0].id);
  const inlineAsset = members[0].writingDocuments.backstory.doc.content[0].attrs.asset;
  assert.equal(inlineAsset.id, members[0].artwork[0].id);
  assert.equal(inlineAsset.name, 'Old Map.png');
  assert.deepEqual(new Uint8Array(await stored.get(inlineAsset.id).arrayBuffer()), new Uint8Array(5));
  assert.equal(attachment.mapId, undefined);
});

test('shared map assignments reuse one resource and one attachment ID', async () => {
  const { assignWorldMap } = await import('../src/composables/worldMaps.js')
  const map = { id: 'blob', mapId: 'map', name: 'map.png', size: 4, type: 'image/png' }
  const library = []
  const inputs = { library, map, newId: () => 'resource', save: async () => true }
  const first = {}, second = {}
  assert.equal((await assignWorldMap({ ...inputs, sessionData: first })).files[0].id, 'blob')
  await assignWorldMap({ ...inputs, sessionData: second })
  await assignWorldMap({ ...inputs, sessionData: second })
  assert.equal(library.length, 1)
  assert.deepEqual(first.selected4, ['resource'])
  assert.deepEqual(second.selected4, ['resource'])
  const failed = { selected4: ['existing'] }
  assert.equal(await assignWorldMap({ ...inputs, sessionData: failed, map: { ...map, id: 'replacement' }, save: async () => false }), null)
  assert.equal(library.length, 1)
  assert.deepEqual(failed, { selected4: ['existing'] })
})
