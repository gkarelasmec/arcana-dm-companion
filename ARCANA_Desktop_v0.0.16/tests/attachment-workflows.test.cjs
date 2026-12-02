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
    importFiles: null, session: () => session, activeImports12: new WeakMap(), ui: { route: 'wizard' },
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
      ui: { route: 'wizard' }, step: 4, activeImports12: new WeakMap(),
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

test('portrait optimization records actual WebP filename and preserves unsupported formats', async () => {
  const { optimizePortraitAttachment } = await import('../src/composables/attachmentOptimization.js')
  const jpeg = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'Portrait.jpeg', { type: 'image/jpeg' })
  const optimized = await optimizePortraitAttachment(jpeg, async () => new Blob(['smaller'], { type: 'image/webp' }))
  assert.equal(optimized.name, 'Portrait.webp')
  assert.equal(optimized.size, 7)
  assert.equal(optimized.lastModified, jpeg.lastModified)
  assert.equal(await optimizePortraitAttachment(jpeg, async () => { throw Error('Codec failed') }), jpeg)
  const animation = new File([jpeg], 'Animated.webp', { type: 'image/webp' })
  assert.equal(await optimizePortraitAttachment(animation, () => assert.fail('Animation must stay intact')), animation)
})

test('resource creation can stage selection without issuing a premature metadata save', () => {
  const plan = { selected4: ['existing'], excluded7: [], carryRejected5: [] }
  const library = []
  let saves = 0
  const functions = ['function select4(', 'function add4('].map(prefix => source.find(line => line.startsWith(prefix)))
  const add = vm.runInNewContext(functions.join('\n') + '\nadd4', {
    prep: () => plan, lib4: () => library, uid: () => 'staged', save: () => { saves++ },
  })
  const result = add('location', 'Inn', '', '', false)
  assert.equal(result.id, 'staged')
  assert.equal(saves, 0)
  assert.deepEqual([...plan.selected4], ['existing', 'staged'])
  assert.equal(library.length, 1)
})

test('mixed uploads report each file and report success only after metadata commits', async () => {
  const target = { data: {} }
  const progress = []
  const importer = vm.runInNewContext(source.find(line => line.startsWith('importFiles=async')) + '\nimportFiles', {
    importFiles: null, session: () => target, activeImports12: new WeakMap(), ui: { route: 'wizard' },
    uid: () => 'asset', assetOp: async (_mode, _id, file) => { if (file.name === 'Broken.pdf') throw Error('Read error') },
    save: async () => { progress.push('metadata'); return true }, toast() {},
  })
  await importer('worldMapFiles', [{ name: 'Good.pdf' }, { name: 'Broken.pdf' }], {
    confirmed: true, progress: (id, status) => progress.push(id + ':' + status),
  })
  assert.deepEqual(progress, [
    '0:Preparing', '0:Awaiting save', '1:Preparing', '1:Could not read or store', 'metadata', '0:Saved locally',
  ])
})

test('resource form save rolls back staged metadata and succeeds on retry without another blob write', async () => {
  const line = source.find(text => text.includes("$('#rsave4').onclick=async"))
  const handler = line.slice(line.indexOf("$('#rsave4').onclick=") + "$('#rsave4').onclick=".length, line.lastIndexOf(';}'))
  const session = {}
  const file = { id: 'new-asset', name: 'New.pdf', size: 3 }
  const original = { id: 'resource', name: 'Old', files: [{ id: 'old-asset' }] }
  const submit = { disabled: false, isConnected: true }
  const input = { disabled: false }
  const uiRows = [{ id: file.id, name: file.name, stage: 'Ready to save' }]
  const campaign = { library4: [original] }
  let allowSave = false, closed = 0, saves = 0
  const saveDraft = vm.runInNewContext(handler, {
    r: original, resourceSession: session, session: () => session, pending: 0, $: () => submit,
    cp: () => campaign, zdata: () => ({}), prep: () => ({}), fi: input,
    files: [file], uploadRows: uiRows, progressHost: {}, publishUploadProgress11() {}, toast() {}, redraw() {},
    modal: { querySelectorAll: query => query === '[data-rfield]' ? [{ dataset: { rfield: 'name' }, value: 'New' }] : [], close() { closed++ } },
    save: async () => { saves++; return allowSave },
  })
  await saveDraft()
  assert.equal(original.name, 'Old')
  assert.equal(original.files[0].id, 'old-asset')
  assert.equal(uiRows[0].stage, 'Save failed; ready to retry')
  assert.equal(input.disabled, false)
  assert.equal(closed, 0)
  allowSave = true
  await saveDraft()
  assert.equal(original.files[0], file)
  assert.equal(uiRows[0].stage, 'Saved locally')
  assert.equal(saves, 2)
  assert.equal(closed, 1)
})

test('attachment selection distinguishes cancellation, open formats and mismatches', async () => {
  const { validateAttachmentSelection } = await import('../src/composables/attachmentFormats.js')
  assert.deepEqual(validateAttachmentSelection(undefined, '.pdf'), { status: 'canceled' })
  assert.equal(validateAttachmentSelection({ name: 'sheet.pdf', type: '', size: 1 }, '.pdf').status, 'accepted')
  assert.equal(validateAttachmentSelection({ name: 'sheet.pdf', size: 0 }, '.pdf').status, 'invalid')
  assert.equal(validateAttachmentSelection({ name: 'wrong.txt', type: 'text/plain', size: 1 }, '.pdf').status, 'invalid')
  assert.equal(validateAttachmentSelection({ name: 'portrait.png', type: 'image/png', size: 1 }, 'image/*').status, 'accepted')
})

test('generic attachment picker cancels silently and keeps invalid files out of the persistence batch', async () => {
  const { validateAttachmentSelection } = await import('../src/composables/attachmentFormats.js')
  const engine = source.join('\n')
  const code = engine.slice(engine.indexOf('async function uploadAttachmentInput11'), engine.indexOf('function singleUploadProgress11'))
  const host = {}
  const input = {
    disabled: false, files: [], accept: '.pdf', dataset: { attach: 'journalFiles' },
    closest: () => ({ querySelector: () => host }),
  }
  const batches = [], events = []
  const upload = vm.runInNewContext(code + '\nuploadAttachmentInput11', {
    validateAttachmentSelection, toast(message) { events.push(message) },
    publishUploadProgress11(_host, rows) { events.push(rows.map(row => row.stage).join('|')) },
    async importFiles(path, files, options) {
      batches.push([path, ...files.map(file => file.name)])
      options.progress(0, 'Awaiting save')
      options.progress(0, 'Saved locally')
    },
  })
  await upload(input)
  assert.deepEqual(events, [])
  input.files = [{ name: 'valid.pdf', size: 5 }, { name: 'wrong.txt', size: 5 }]
  await upload(input)
  assert.deepEqual(batches, [['journalFiles', 'valid.pdf']])
  assert.equal(input.disabled, false)
  assert.equal(input.value, '')
  assert.match(events.at(-1), /valid\.pdf: Saved locally.*wrong\.txt: Supported formats: PDF/)
})
