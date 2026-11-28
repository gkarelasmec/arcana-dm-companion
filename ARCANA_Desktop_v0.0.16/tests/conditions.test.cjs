const { test } = require('node:test')
const assert = require('node:assert/strict')

const load = () => import('../src/domain/conditions.js')

test('paralyzed implies incapacitated and says so', async () => {
  const { effectiveConditions, describeConditions } = await load()
  assert.deepEqual(effectiveConditions(['Paralyzed']), ['Paralyzed', 'Incapacitated'])
  const card = describeConditions(['Paralyzed'], null, false, true)
  assert.equal(card.items[1].name, 'Incapacitated (implied)')
  assert.equal(card.concentrationEnds, false)
})

test('incapacitating conditions end concentration only while concentrating', async () => {
  const { describeConditions } = await load()
  assert.equal(describeConditions(['Stunned'], null, true, true).concentrationEnds, true)
  assert.equal(describeConditions(['Stunned'], null, false, true).concentrationEnds, false)
  assert.equal(describeConditions(['Poisoned'], null, true, true).concentrationEnds, false)
})

test('exhaustion text follows the level, level 6 is fatal', async () => {
  const { describeConditions } = await load()
  assert.equal(describeConditions(['Exhaustion'], 3, false, true).items[0].text, 'Level 3: −6 to D20 tests; speed −15 ft.')
  assert.match(describeConditions(['Exhaustion'], 6, false, true).items[0].text, /fatal/)
  assert.match(describeConditions(['Exhaustion'], null, false, true).items[0].text, /Each level reduces/)
})

test('other editions get a plain list, no conditions gives nothing', async () => {
  const { describeConditions } = await load()
  assert.deepEqual(describeConditions(['Prone', 'Blinded'], null, false, false), { plain: 'Prone · Blinded' })
  assert.equal(describeConditions([], null, false, true), null)
  assert.equal(describeConditions(undefined, null, false, true), null)
})
