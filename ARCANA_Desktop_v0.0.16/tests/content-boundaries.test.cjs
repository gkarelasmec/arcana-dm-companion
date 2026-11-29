const assert = require('node:assert/strict');
const { test } = require('node:test');

test('optional boundaries start without consent and keep Unicode notes and custom topic IDs', async () => {
  const { defaultBoundaryTopics, updateBoundary } = await import('../src/composables/contentBoundaries.js');
  const original = [];
  assert.equal(defaultBoundaryTopics.length, 8);
  const added = updateBoundary(original, { label: 'Θέμα', choice: '', notes: '' }, () => 'custom-1');
  assert.deepEqual(original, []);
  assert.deepEqual(added, [{ id: 'custom-1', label: 'Θέμα', choice: '', notes: '' }]);
  const line = updateBoundary(added, { ...added[0], choice: 'Line', notes: '私的' }, () => 'unused');
  assert.equal(line[0].notes, '私的');
  assert.equal(line[0].id, 'custom-1');
  assert.equal(updateBoundary(line, { ...line[0], choice: '' }, () => 'unused')[0].choice, '');
  assert.equal(updateBoundary(line, { ...line[0], choice: 'invalid' }, () => 'unused'), null);
});
