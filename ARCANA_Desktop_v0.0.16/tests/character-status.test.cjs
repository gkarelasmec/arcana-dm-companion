const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

test('Session Zero defaults only newly created characters to Active', () => {
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8').split('\n');
  const existing = { id: 'inactive', status: 'Inactive' };
  const legacy = { id: 'legacy' };
  const data = { members: [existing, legacy], partySize: 3, edition: 'preset', sources: [] };
  const initialize = vm.runInNewContext(
    ['function newPlayerCharacter', 'function initZero'].map(prefix => source.find(line => line.startsWith(prefix))).join('\n') + '\ninitZero',
    { uid: () => 'new', data: () => data, rules: [] },
  );
  initialize();
  assert.equal(data.members[0], existing);
  assert.equal(data.members[1], legacy);
  assert.equal(data.members[0].status, 'Inactive');
  assert.equal(data.members[1].status, undefined);
  assert.equal(data.members[2].status, 'Active');
});
