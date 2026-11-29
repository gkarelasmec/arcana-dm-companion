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
  await assert.rejects(prepareCover({ size: coverLimit + 1, type: 'image/jpeg' }, async () => null), /could not be optimized/);
});

test('oversized static PNG and WebP optimize but their animated variants remain intact', async () => {
  const { optimizePortraitAttachment } = await import('../src/composables/attachmentOptimization.js')
  const { coverLimit, prepareCover } = await import('../src/composables/coverImage.js')
  const chunk = tag => Buffer.concat([Buffer.alloc(4), Buffer.from(tag), Buffer.alloc(4)])
  const png = animated => new File([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR'),
    ...(animated ? [chunk('acTL')] : []), chunk('IDAT'), new Uint8Array(coverLimit),
  ], 'portrait.png', { type: 'image/png' })
  const webp = animated => {
    const header = Buffer.alloc(21)
    header.write('RIFF', 0)
    header.write('WEBPVP8X', 8)
    header[20] = animated ? 2 : 16
    return new File([header, new Uint8Array(coverLimit)], 'portrait.webp', { type: 'image/webp' })
  }
  const encode = async () => new Blob(['encoded', 'alpha'], { type: 'image/webp' })
  for (const create of [png, webp]) {
    const still = create(false)
    const encoded = await optimizePortraitAttachment(still, encode)
    assert.equal(encoded.name, 'portrait.webp')
    assert.equal(encoded.size, 12)
    assert.equal(await (await prepareCover(still, encode)).text(), 'encodedalpha')
    const animated = create(true)
    assert.equal(await optimizePortraitAttachment(animated, () => assert.fail('Animation must remain intact')), animated)
    await assert.rejects(prepareCover(animated, () => assert.fail('Animation must remain intact')), /static image/)
  }
})
