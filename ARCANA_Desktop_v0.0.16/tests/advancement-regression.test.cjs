const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

test('Advancement uses the existing string field and rejects stale or duplicate updates', () => {
  const engine = fs.readFileSync('src/legacy/arcana-engine.js', 'utf8');
  const registration = engine.split('\n').find(line => line.trimStart().startsWith('vueUI.start('));
  const writes = [];
  let value = 'Milestone';
  let dispatch;
  const context = vm.createContext({
    ui: { route: 'wizard' },
    step: 3,
    currentSession: { id: 'zero', number: 0 },
    session: () => context.currentSession,
    get: () => value,
    put: (field, next) => { writes.push([field, next]); value = next; },
    vueUI: { start: handler => { dispatch = handler; } },
  });
  vm.runInContext(registration, context);

  dispatch('advancement', 'old-session', 'Other / undecided');
  dispatch('advancement', 'zero', { value: 'Other / undecided' });
  dispatch('advancement', 'zero', 'Milestone');
  context.step = 4;
  dispatch('advancement', 'zero', 'Other / undecided');
  context.step = 3;
  context.currentSession = { id: 'prep', number: 1 };
  dispatch('advancement', 'prep', 'Other / undecided');
  assert.deepEqual(writes, []);

  context.currentSession = { id: 'zero', number: 0 };
  dispatch('advancement', 'zero', 'Experience points');
  dispatch('advancement', 'zero', 'Πρόοδος 日本語');
  dispatch('advancement', 'zero', '');
  dispatch('advancement', 'zero', '');
  assert.deepEqual(writes, [
    ['progression', 'Experience points'],
    ['progression', 'Πρόοδος 日本語'],
    ['progression', ''],
  ]);
});

test('dropdown search retains Greek accent and final sigma normalization', async () => {
  const { norm8 } = await import('../src/composables/optionSearch.js');
  assert.equal(norm8(' Τόπος '), norm8('τοποσ'));
  assert.equal(norm8('ÉXPERIENCE'), 'experience');
  assert.equal(norm8(null), '');
});

test('weekday toggles preserve other user values and reject stale sessions', async () => {
  const { norm8 } = await import('../src/composables/optionSearch.js');
  const engine = fs.readFileSync('src/legacy/arcana-engine.js', 'utf8');
  const registration = engine.split('\n').find(line => line.trimStart().startsWith('vueUI.start('));
  let dispatch;
  let saved = ['monday', 'Μετά την εργασία'];
  const original = saved;
  const writes = [];
  vm.runInNewContext(registration, {
    ui: { route: 'wizard' },
    step: 5,
    session: () => ({ id: 'zero', number: 0 }),
    sessionZeroWeekdays: ['Monday', 'Sunday'],
    norm8,
    get: () => saved,
    put: (key, value) => { writes.push(key); saved = value; },
    vueUI: { start: handler => { dispatch = handler; } },
  });
  assert.equal(dispatch('toggleWeekday', 'old-session', 'Sunday'), undefined);
  assert.equal(dispatch('toggleWeekday', 'zero', 'Custom'), undefined);
  assert.deepEqual(Array.from(dispatch('toggleWeekday', 'zero', 'Monday')), ['Μετά την εργασία']);
  assert.deepEqual(Array.from(dispatch('toggleWeekday', 'zero', 'Sunday')), ['Μετά την εργασία', 'Sunday']);
  assert.deepEqual(original, ['monday', 'Μετά την εργασία']);
  assert.deepEqual(writes, ['days', 'days']);
});
