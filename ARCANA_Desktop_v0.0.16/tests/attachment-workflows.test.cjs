const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const source = readFileSync('src/legacy/arcana-engine.js', 'utf8').split('\n');

test('character PDF extraction begins only after the new sheet is saved', async () => {
  const old = { id: 'old', name: 'Old.pdf', size: 1 };
  const member = { sheet: [old] };
  const session = { data: { members: [member] } };
  const order = [];
  let successful = false;
  const importer = vm.runInNewContext(source.find(line => line.startsWith('importFiles=async')) + '\nimportFiles', {
    importFiles: null, session: () => session, activeImports12: new WeakMap(), route: 'wizard',
    save: async () => { order.push('confirm'); return successful; },
    assetOp: async () => { order.push('store'); }, uid: () => 'new',
    readMemberSheet: async () => { order.push('extract'); }, redraw() {}, toast() {},
  });
  const file = { name: 'New.pdf', size: 3, type: 'application/pdf' };
  assert.equal(await importer('members.0.sheet', [file]), false);
  assert.deepEqual(order, ['store', 'confirm']);
  assert.equal(member.sheet[0], old);
  successful = true;
  order.length = 0;
  await importer('members.0.sheet', [file]);
  assert.deepEqual(order, ['store', 'confirm', 'extract']);
  assert.equal(member.sheet[0].id, 'new');
});

test('artwork reuse stores a reference to the existing attachment and rolls back on save failure', async () => {
  const art = { id: 'art', name: 'Αθήνα.png', size: 3, type: 'image/png' };
  const old = [{ id: 'old' }];
  const member = { id: 'member', artwork: [art], token: old };
  const session = { id: 'zero', number: 0, data: { members: [member] } };
  let dispatch;
  let saved = false;
  const accesses = [];
  vm.runInNewContext(
    source.find(line => line.startsWith('function tokenArtwork')) + '\n' +
    source.find(line => line.trim().startsWith('vueUI.start(')),
    {
      vueUI: { start: handler => { dispatch = handler; } }, session: () => session,
      route: 'wizard', step: 4, activeImports12: new WeakMap(),
      assetOp: async (mode, id) => { accesses.push([mode, id]); return true; },
      save: async () => saved, redraw() {}, toast() {},
    },
  );
  assert.equal(await dispatch('reuseMemberArtwork', 'stale', { memberId: 'member', id: 'art' }), false);
  assert.equal(await dispatch('reuseMemberArtwork', 'zero', { memberId: 'member', id: 'art' }), false);
  assert.equal(member.token, old);
  saved = true;
  assert.equal(await dispatch('reuseMemberArtwork', 'zero', { memberId: 'member', id: 'art' }), true);
  assert.equal(member.token[0].id, art.id);
  assert.equal(member.artwork[0], art);
  assert.deepEqual(accesses, [['readonly', 'art'], ['readonly', 'art']]);
});

test('format hints deduplicate MIME and extension labels without changing accept values', async () => {
  const { describeAttachmentFormats } = await import('../src/composables/attachmentFormats.js');
  assert.equal(describeAttachmentFormats('image/png, image/jpeg,.jpg,image/webp'), 'PNG, JPEG, WebP');
  assert.equal(describeAttachmentFormats('.pdf,.md,.docx'), 'PDF, Markdown, DOCX');
});
