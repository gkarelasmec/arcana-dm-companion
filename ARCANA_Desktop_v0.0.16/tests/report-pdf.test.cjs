const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { registerReportPdf } = require('../desktop/report-pdf.cjs');

function fixture({ canceled = false, fail = false, pdf = '%PDF-test' } = {}) {
  const handlers = new Map();
  const events = [];
  const authorized = { sender: {} };
  const path = 'C:/reports/Έκθεση.pdf';
  registerReportPdf({
    ipcMain: { handle: (name, handler) => handlers.set(name, handler) },
    authorizedWindow: event => event === authorized ? {} : null,
    dialog: { showSaveDialog: async () => { events.push('dialog'); return { canceled, filePath: path }; } },
    BrowserWindow: class {
      constructor(config) {
        assert.equal(config.webPreferences.javascript, false);
        this.webContents = { setWindowOpenHandler() {}, on() {}, printToPDF: async () => Buffer.from(pdf) };
      }
      async loadURL(url) {
        const markup = Buffer.from(url.split(',')[1], 'base64').toString();
        assert.match(markup, /Content-Security-Policy/);
        assert.match(markup, /Ελληνικά 日本語/);
      }
      isDestroyed() { return false; }
      destroy() { events.push('destroy'); }
    },
    saveFile: async (destination, bytes) => {
      assert.equal(destination, path);
      assert.equal(bytes.toString(), pdf);
      events.push('write');
      if (fail) throw Error('disk failure');
    },
    shell: {
      openPath: async selected => { assert.equal(selected, path); events.push('open'); return ''; },
      showItemInFolder: selected => { assert.equal(selected, path); events.push('folder'); },
    },
  });
  return {
    events,
    export: (event = authorized) => handlers.get('arcana:export-report-pdf')(event,
      '<html><head></head><body>Ελληνικά 日本語</body></html>'),
    reveal: (id, action, event = authorized) => handlers.get('arcana:reveal-report-pdf')(event, id, action),
  };
}

test('native PDF exports and permitted reveal actions use the path selected by the user', async () => {
  const f = fixture();
  assert.deepEqual(await f.export({ sender: {} }), { status: 'error' });
  assert.deepEqual(f.events, []);
  const result = await f.export();
  assert.equal(result.status, 'saved');
  assert.equal(result.filename, 'Έκθεση.pdf');
  assert.deepEqual(f.events, ['dialog', 'write', 'destroy']);
  assert.equal(await f.reveal(result.id, 'open', { sender: {} }), false);
  assert.equal(await f.reveal('arbitrary-path', 'open'), false);
  assert.equal(await f.reveal(result.id, 'open'), true);
  assert.equal(await f.reveal(result.id, 'folder'), true);
});

test('native PDF cancellation and write failures never produce a success receipt', async () => {
  const canceled = fixture({ canceled: true });
  assert.deepEqual(await canceled.export(), { status: 'canceled' });
  assert.deepEqual(canceled.events, ['dialog']);
  const failed = fixture({ fail: true });
  assert.deepEqual(await failed.export(), { status: 'error' });
  assert.deepEqual(failed.events, ['dialog', 'write', 'destroy']);
  const invalid = fixture({ pdf: 'not a PDF' });
  assert.deepEqual(await invalid.export(), { status: 'error' });
  assert.deepEqual(invalid.events, ['dialog', 'destroy']);
});

test('Session Zero PDF and print use the same audience-filtered preview snapshot', () => {
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8');
  const report = source.slice(source.indexOf('function reportContent'), source.indexOf('function integrity()'));
  const data = { publicSummary: 'PUBLIC', briefings: { one: { approved: 'Yes', situation: 'BRIEFING_ONE', instructions: 'PRIVATE_INSTRUCTIONS' } }, journalNotes: [
    { visibility: 'Entire Party Knowledge', title: 'Known in fiction', description: 'KNOWLEDGE_SENTINEL' },
    { visibility: 'DM Only', title: 'SECRET', description: 'DM_SENTINEL' },
    { visibility: 'Individual', recipients: ['one'], title: 'Briefing', description: 'PERSONAL_SENTINEL' },
  ] };
  const api = vm.runInNewContext(report + '\n({reportContent, reportDocument, set: html => { reportHTML = html }})', {
    regionalLocale: () => undefined, data: () => data, campaign: () => ({ name: 'Campaign' }),
    members: () => [{ id: 'one' }, { id: 'two' }], nameFor: id => id,
    array: key => data[key] || [], esc: value => String(value),
  });
  for (const [audience, include, exclude] of [
    ['dm', 'DM_SENTINEL', null], ['public', 'PUBLIC', /DM_SENTINEL|PERSONAL_SENTINEL|KNOWLEDGE_SENTINEL|PRIVATE_INSTRUCTIONS/],
    ['one', 'PERSONAL_SENTINEL', /DM_SENTINEL|KNOWLEDGE_SENTINEL|PRIVATE_INSTRUCTIONS/], ['two', 'PUBLIC', /BRIEFING_ONE|DM_SENTINEL|PERSONAL_SENTINEL|KNOWLEDGE_SENTINEL|PRIVATE_INSTRUCTIONS/],
  ]) {
    api.set(api.reportContent(audience));
    for (const html of [api.reportDocument(false), api.reportDocument(true)]) {
      assert.ok(html.includes(include));
      if (audience === 'one') assert.match(html, /BRIEFING_ONE/);
      if (exclude) assert.doesNotMatch(html, exclude);
    }
  }
});

test('player report artwork projection never looks up private character assets', async () => {
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const start = source.indexOf('async function privateReportArtwork11')
  const end = source.indexOf('async function previewReport', start)
  const project = vm.runInNewContext(source.slice(start, end) + '\nprivateReportArtwork11', {
    assetOp: () => assert.fail('Unexpected private asset access'),
  })
  for (const audience of ['public', 'one', 'two']) {
    const assets = await project(audience, 'data:image/png;base64,AAAA', [{ artwork: [{ id: 'private' }] }])
    assert.equal(assets.length, 0)
  }
})

test('bulk individual exports use separate projections and reject duplicate or reserved audiences', async () => {
  const { individualReportSnapshots } = await import('../src/composables/individualReports.js')
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const data = { journalNotes: [
    { visibility: 'DM Only', title: 'Secret', description: 'dm-private' },
    { visibility: 'Individual', recipients: ['one'], title: 'One', description: 'one-private' },
    { visibility: 'Individual', recipients: ['two'], title: 'Two', description: 'two-private' },
  ] }
  const roster = [{ id: 'one', name: 'Same/Name' }, { id: 'two', name: 'Same/Name' }]
  const project = vm.runInNewContext(source.slice(source.indexOf('function reportContent'), source.indexOf('let reportHTML')) + '\nreportContent', {
    regionalLocale: () => undefined, data: () => data, campaign: () => ({ name: 'Campaign' }),
    array: key => data[key] || [], members: () => roster, nameFor: id => id, esc: String,
  })
  const exports = individualReportSnapshots([...roster, roster[0], { id: 'dm' }, { id: 'public' }], project)
  assert.deepEqual(exports.map(report => report.filename), ['01 - Same_Name.docx', '02 - Same_Name.docx'])
  assert.match(exports[0].html, /one-private/)
  assert.doesNotMatch(exports[0].html, /two-private|dm-private/)
  assert.match(exports[1].html, /two-private/)
  assert.doesNotMatch(exports[1].html, /one-private|dm-private/)
})

test('only Dungeon Master projection can substitute private rich writing', () => {
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const data = { concept: 'Old private source', publicSummary: 'Allowed' }
  const project = vm.runInNewContext(source.slice(source.indexOf('function reportContent'), source.indexOf('let reportHTML')) + '\nreportContent', {
    regionalLocale: () => undefined, data: () => data, campaign: () => ({ name: 'Campaign' }),
    array: () => [], members: () => [{ id: 'one' }], nameFor: String, esc: String,
  })
  const rich = { concept: '<p><strong>PRIVATE_RICH</strong></p>' }
  assert.match(project('dm', rich), /<strong>PRIVATE_RICH<\/strong>/)
  assert.doesNotMatch(project('dm', rich), /Old private source/)
  for (const audience of ['public', 'one']) assert.doesNotMatch(project(audience, rich), /PRIVATE_RICH|Old private source/)
})

test('nested report fields resolve to their owning records and remain private', async () => {
  const { reportWritingFields } = await import('../src/composables/reportWriting.js')
  const doc = { type: 'doc' }
  const record = { version: 1, doc }
  const data = {
    arcs: [{ description: 'first', writingDocuments: { description: record } }, { description: 'second', writingDocuments: { description: record } }],
    members: [{ chronicle11: { backstory: 'backstory' }, writingDocuments: { backstory: record } }],
  }
  const fields = reportWritingFields(data)
  assert.deepEqual(fields.map(field => field.id), [
    '["arcs","0","description"]', '["arcs","1","description"]', '["members","0","chronicle11","backstory"]',
  ])
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const project = vm.runInNewContext(source.slice(source.indexOf('function reportContent'), source.indexOf('let reportHTML')) + '\nreportContent', {
    regionalLocale: () => undefined, data: () => data, campaign: () => ({ name: 'Campaign' }),
    array: () => [], members: () => [{ id: 'one' }], nameFor: String,
    esc: value => String(value).replaceAll('"', '&quot;'),
  })
  const rich = Object.fromEntries(fields.map((field, index) => [field.id, '<p>PRIVATE_NESTED_' + index + '</p>']))
  assert.match(project('dm', rich), /PRIVATE_NESTED_0.*PRIVATE_NESTED_1.*PRIVATE_NESTED_2/s)
  for (const audience of ['public', 'one']) assert.doesNotMatch(project(audience, rich), /PRIVATE_NESTED/)
})

test('report preferences survive reordering and remain isolated by session and audience', async () => {
  const { reportPreferenceKey, selectedReportSections, readReportExclusions } = await import('../src/composables/reportPreferences.js')
  const records = new Map([[reportPreferenceKey('session', 'one'), '["journal:one","removed"]']])
  const storage = { getItem: key => records.get(key) }
  const ordered = [{ key: 'briefing:narration' }, { key: 'journal:one' }, { key: 'publicSummary' }]
  const chosen = selectedReportSections(ordered, readReportExclusions(storage, 'session', 'one'))
  assert.deepEqual(chosen.map(section => section.key), ['briefing:narration', 'publicSummary'])
  assert.equal(selectedReportSections(ordered, readReportExclusions(storage, 'session', 'two')).length, 3)
  assert.equal(selectedReportSections(ordered, readReportExclusions(storage, 'other', 'one')).length, 3)
  const { privateWritingDocxEntries } = await import('../src/composables/writingExport.js')
  const docx = privateWritingDocxEntries({ type: 'doc', content: [
    { type: 'paragraph', attrs: { coverFill: '221d25' }, content: [
      { type: 'text', text: 'Cover', marks: [{ type: 'textStyle', attrs: { color: '#f5ead7' } }] },
    ] },
    { type: 'pageBreak' },
  ] })
  assert.match(docx['word/document.xml'], /<w:shd w:fill="221d25"\/>.*<w:color w:val="f5ead7"\/>.*<w:br w:type="page"\/>/s)
})
