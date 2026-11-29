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
  const data = { publicSummary: 'PUBLIC', briefings: { one: { approved: 'Yes', instructions: 'PRIVATE_INSTRUCTIONS' } }, journalNotes: [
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
    ['one', 'PERSONAL_SENTINEL', /DM_SENTINEL|KNOWLEDGE_SENTINEL|PRIVATE_INSTRUCTIONS/], ['two', 'PUBLIC', /DM_SENTINEL|PERSONAL_SENTINEL|KNOWLEDGE_SENTINEL|PRIVATE_INSTRUCTIONS/],
  ]) {
    api.set(api.reportContent(audience));
    for (const html of [api.reportDocument(false), api.reportDocument(true)]) {
      assert.ok(html.includes(include));
      if (exclude) assert.doesNotMatch(html, exclude);
    }
  }
});
