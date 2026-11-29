const assert = require('node:assert/strict');
const { test } = require('node:test');

test('cover optimization is restricted to oversized static supported images', async () => {
  const { coverLimit, prepareCover } = await import('../src/composables/coverImage.js');
  const small = { size: 100, type: 'image/png' };
  const fail = () => { throw Error('Unexpected conversion'); };
  assert.equal(await prepareCover(small, fail), small);
  await assert.rejects(prepareCover({ size: coverLimit + 1, type: 'image/gif' }, fail), /animation/);
  await assert.rejects(prepareCover({ size: coverLimit + 1, type: 'application/pdf' }, fail), /Choose/);
  const optimized = { size: 800, type: 'image/webp' };
  assert.equal(await prepareCover({ size: coverLimit + 1, type: 'image/jpeg' }, async () => optimized), optimized);
  await assert.rejects(prepareCover({ size: coverLimit + 1, type: 'image/png' }, async () => null), /could not be optimized/);
});
