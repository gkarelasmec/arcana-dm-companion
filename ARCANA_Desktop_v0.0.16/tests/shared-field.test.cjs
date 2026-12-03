const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')

test('a stale world-field action cannot mutate the open session or refresh its options', async () => {
  const source = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const projection = source.match(/const projectedFields=[^]*?(?=function worldFields)/)[0]
  const owner = {}
  const original = { id: 'one', number: 0, data: {} }
  const next = { id: 'two', number: 0, data: {} }
  let current = original
  let renders = 0
  let settle
  const save = vm.runInNewContext(projection + 'saveProjectedField', {
    campaign: () => owner,
    route: 'wizard',
    step: 0,
    session: () => current,
    save: () =>
      new Promise(resolve => {
        settle = resolve
      }),
    render: () => {
      renders += 1
    },
  })
  const pending = save('one', { path: 'setting', value: 'Forgotten Realms' })
  current = next
  assert.equal(await save('one', { path: 'region', value: 'Sword Coast' }), false)
  settle(false)
  assert.equal(await pending, false)
  assert.deepEqual(original.data, {})
  assert.deepEqual(next.data, {})
  assert.equal(renders, 0)
  assert.equal(await save('two', { path: 'progression', value: 'Milestone' }), false)
})
