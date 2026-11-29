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

test('Party Management saves status on the roster record without touching attendance or combat', async () => {
  const engine = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const start = engine.indexOf('function partyManagement11')
  const end = engine.indexOf('function party4', start)
  const member = { id: 'pc', name: 'Aria', status: 'Inactive' }
  const target = { data: { attending: ['pc'], live13: { round: 2 } } }
  let committed = false
  const model = vm.runInNewContext(engine.slice(start, end) + '\npartyManagement11', {
    roster: () => [member], cname: row => row.name, session: () => target, isPrep: () => true,
    step: 2, save: async () => committed,
  })(target)
  assert.equal(await model.save('pc', 'Active'), false)
  assert.equal(member.status, 'Inactive')
  committed = true
  assert.equal(await model.save('pc', 'Active'), true)
  assert.equal(member.status, 'Active')
  assert.deepEqual(target.data.attending, ['pc'])
  assert.deepEqual(target.data.live13, { round: 2 })
})
