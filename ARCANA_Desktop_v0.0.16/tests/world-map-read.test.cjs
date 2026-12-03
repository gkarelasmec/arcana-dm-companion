const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')

test('the wizard map reader rejects another campaign and a stale read', async () => {
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const projection = source.match(/readWorldMapImage: (step === 0 \? async id => \{[^]*?\} : null),/)[1]
  const s = { number: 0, data: { worldMapFiles: [{ id: 'existing' }, { id: 'document' }] } }
  let current = s
  const calls = []
  const image = new Blob(['image'], { type: 'image/png' })
  const read = vm.runInNewContext(projection, {
    s,
    step: 0,
    navigationRevision: 0,
    route: 'wizard',
    session: () => current,
    async assetOp(mode, id) {
      calls.push([mode, id])
      return id === 'existing' ? image : new Blob(['pdf'], { type: 'application/pdf' })
    },
  })
  assert.equal(await read('unrelated'), null)
  assert.deepEqual(calls, [])
  assert.equal(await read('existing'), image)
  assert.equal(await read('document'), null)
  const pending = read('existing')
  current = { ...s }
  assert.equal(await pending, null)
  assert.equal(await read('existing'), null)
  assert.equal(calls.length, 3)
  current = s
  const revoked = read('existing')
  s.data.worldMapFiles = []
  assert.equal(await revoked, null)
  assert.equal(await read('existing'), null)
  assert.equal(calls.length, 4)
})
