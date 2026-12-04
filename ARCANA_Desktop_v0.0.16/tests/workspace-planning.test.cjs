const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const { runInNewContext } = require('node:vm')

test('workspace planning preserves legacy task metadata and separates availability from confirmed discussion', async () => {
  const { discussionTopics, reviseWorkspaceTask } = await import('../src/composables/workspacePlanning.js')
  const engine = readFileSync(require.resolve('../src/legacy/arcana-engine.js'), 'utf8')
  const start = engine.indexOf('function sessionZeroWorkspace11(')
  const end = engine.indexOf('\nfunction ', start + 1)
  const task = { id: 'old', title: 'Legacy', description: '**Rich**', recipients: ['pc'], visibility: 'Individual', status: 'Pending' }
  const target = { number: 0, data: { campaignName: 'Ready', customTopics: ['Custom', 'Excluded'], hiddenTopics: ['Excluded'],
    discussionDone: ['Excluded'], tasks: [task] } }
  let persists = false
  const model = runInNewContext(engine.slice(start, end) + '\nsessionZeroWorkspace11(target)', {
    target, session: () => target, step: 9, members: () => [], knowledgeModel11() {}, privateStoryWriting11() {},
    discussionTopics, reviseWorkspaceTask, discussion: ['Campaign introduction'], suggestedActualLogistics: () => ({}),
    displayScheduleValue: () => '', uid: () => 'decision', save: async () => persists, redraw() {},
  })
  assert.deepEqual(structuredClone(model.discussion), [
    { title: 'Campaign introduction', available: true, discussed: false },
    { title: 'Custom', available: false, discussed: false },
  ])
  assert.equal(await model.update('addDecision', 'Keep private'), null)
  assert.equal(Object.hasOwn(target.data, 'decisionEntries'), false)
  assert.equal(await model.update('editTask', { id: 'old', title: 'Changed' }), null)
  assert.equal(target.data.tasks[0], task)
  persists = true
  await model.update('addDecision', 'Keep private')
  assert.equal(target.data.decisionEntries[0].visibility, 'DM Only')
  await model.update('discuss', { title: 'Custom', done: true })
  assert.deepEqual(structuredClone(target.data.discussionDone), ['Excluded', 'Custom'])
  await model.update('editTask', { id: 'old', title: 'Changed', owner: 'DM' })
  await model.update('toggleTask', { id: 'old', done: true })
  await model.update('toggleTask', { id: 'old', done: false })
  assert.deepEqual(structuredClone(target.data.tasks[0]), { ...task, title: 'Changed', owner: 'DM' })
  await model.update('deleteTask', { id: 'old' })
  assert.equal(target.data.tasks.length, 0)
})

test('review identifies broken assets and endpoints without modifying source or treating optional items as critical', async () => {
  const { reviewReferenceIssues } = await import('../src/composables/reviewIntegrity.js')
  const loads = []
  const groups = [{ ids: ['present', 'missing'], label: 'Story', step: 7 }, { ids: ['missing'], label: 'Journal', step: 9 }]
  const edges = [{ id: 'private', a: 'pc', b: 'gone', visibility: 'DM Only' }]
  const original = structuredClone({ groups, edges })
  const result = await reviewReferenceIssues(groups, edges, new Set(['pc']), async id => {
    loads.push(id)
    return id === 'present'
  })
  assert.deepEqual(loads, ['present', 'missing'])
  assert.deepEqual(result.map(issue => issue.step), [7, 9, 8])
  assert.ok(result.every(issue => !issue.critical))
  assert.deepEqual({ groups, edges }, original)
  assert.deepEqual(await reviewReferenceIssues([], [], new Set(), () => assert.fail()), [])
})

test('Review dashboard prioritizes required fields and routes missing references without changing completion', async () => {
  const { reviewReferenceIssues } = await import('../src/composables/reviewIntegrity.js')
  const engine = readFileSync(require.resolve('../src/legacy/arcana-engine.js'), 'utf8')
  const start = engine.indexOf('function integrity()')
  const end = engine.indexOf('function reviewZero()', start)
  const target = { data: {
    campaignName: 'Ready', edition: '2024', partySize: 1, members: [{ id: 'pc', name: 'Scout' }],
    sectionCompletion: Object.fromEntries([0, 3, 4, 5, 7, 8, 9].map(id => [id, { done: true }])),
  } }
  const campaign = { id: 'campaign' }
  const api = runInNewContext(engine.slice(start, end) + '\n(() => reviewDashboard11(target.data))', {
    target, session: () => target, data: () => target.data, members: () => target.data.members, lib4: () => [],
    zeroStepIds: [0, 3, 4, 5, 7, 8, 9, 10], step: 10, campaign: () => campaign, cname: row => row.name,
    array: key => target.data[key] || [], writingResources11: () => new Map(), mapKey: row => row.id, label4: row => row.name, reviewReferenceIssues,
    assetRefs8: root => new Set(Array.isArray(root) ? root.flat().filter(value => value?.size).map(value => value.id) : []),
    assetOp: async () => null, privateReportArtwork11: async () => [],
  })
  const before = structuredClone(target.data)
  const healthy = api()
  assert.ok(healthy.checks.every(item => item.ok || !item.critical))
  assert.ok(healthy.readiness.every(item => !item.ready))
  assert.equal((await healthy.inspectReferences()).issues.length, 0)
  assert.deepEqual(target.data, before)
  target.data.campaignName = ''
  target.data.openingLocationId = 'missing-location'
  target.data.graphEdges = [{ id: 'edge', a: 'pc', b: 'missing' }]
  target.data.worldMapFiles = [{ id: 'file', name: 'Map', size: 2 }]
  const review = api()
  assert.ok(review.checks.some(item => !item.ok && item.critical && item.step === 0))
  assert.deepEqual(Array.from((await review.inspectReferences()).issues, issue => issue.step), [0, 8, 7])
  const wizard = readFileSync(require.resolve('../src/screens/WritingWizard.vue'), 'utf8')
  assert.match(wizard, /:data-step="issue.step"/)
  assert.match(engine, /setStep\(Number\(d.step\)\)/)
  assert.deepEqual(target.data.sectionCompletion, before.sectionCompletion)
})

test('mounted Review and Finalize sends issue shortcuts through the wizard navigation contract', async () => {
  const Vue = require('vue')
  const { parse, compileScript } = require('@vue/compiler-sfc')
  const source = readFileSync(require.resolve('../src/screens/WritingWizard.vue'), 'utf8')
  const { descriptor } = parse(source)
  const compiled = compileScript(descriptor, { id: 'review-fixture', inlineTemplate: true, genDefaultAs: 'Wizard' }).content
  const code = compiled.replace(/^import (.*?) from (['"])(.*?)\2;?$/gm, (_, binding, _quote, source) =>
    source === 'vue' ? 'const ' + binding.replace(/\bas\b/g, ':') + ' = Vue'
      : binding.startsWith('{') ? 'const ' + binding + ' = components' : 'const ' + binding + ' = passthrough')
  const passthrough = (props, { slots }) => Vue.h('div', slots.default?.({ trigger: {} }))
  const button = (_, { slots, attrs }) => Vue.h('button', attrs, slots.default?.())
  const components = new Proxy({}, { get: (_, name) => name === 'VBtn' ? button : passthrough })
  const Wizard = runInNewContext(code + '\nWizard', { Vue, components, passthrough })
  const node = (type, text = '') => ({ type, text, children: [], props: {} })
  const root = node('root')
  let destination
  const host = Vue.createRenderer({
    createElement: node, createText: text => node('#text', text), createComment: text => node('#comment', text),
    setText: (el, text) => { el.text = text }, setElementText: (el, text) => { el.text = text },
    parentNode: el => el.parent,
    nextSibling: el => el.parent?.children[el.parent.children.indexOf(el) + 1],
    insert(el, parent, anchor) {
      el.parent = parent
      const index = anchor ? parent.children.indexOf(anchor) : -1
      parent.children.splice(index < 0 ? parent.children.length : index, 0, el)
    },
    remove(el) {
      if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1)
    },
    patchProp(el, key, _, value) { el.props[key] = value },
  })
  const ids = [0, 3, 4, 5, 7, 8, 9]
  const sections = ids.map(id => ({ id, title: String(id), completion: { done: true }, completed: true, visited: true }))
  let inspections = 0
  const app = host.createApp(Wizard, {
    sections, parts: [{ html: '' }], activeStep: { id: 10, title: 'Review & Finalize' }, finalStepId: 10,
    updateCompletion: () => assert.fail('Navigation must not change completion'), getNeedsReview: () => false,
    reviewDashboard: {
      lastBackup: () => null,
      checks: [{ label: 'Missing ruleset', ok: false, critical: true, step: 3 }],
      readiness: [{ label: 'Optional opening', ready: false, step: 7 }, { label: 'Campaign premise', ready: true, step: 7 }],
      inspectReferences: async () => {
        if (++inspections === 1) throw Error('Simulated read failure')
        return { artwork: [], issues: [{ label: 'Missing journal attachment', step: 9 }] }
      },
    },
  })
  app.mount(root)
  await new Promise(resolve => setImmediate(resolve))
  await Vue.nextTick()
  await Vue.nextTick()
  function* walk(el) {
    yield el
    for (const child of el.children) yield* walk(child)
  }
  assert.ok([...walk(root)].some(el => el.props.role === 'alert' && el.text === 'Local references could not be checked.'))
  const retry = [...walk(root)].find(el => el.type === 'button' && el.children.some(child => child.text === 'Retry reference check'))
  assert.ok(retry)
  retry.props.onClick()
  await new Promise(resolve => setImmediate(resolve))
  await Vue.nextTick()
  assert.equal(inspections, 2)
  const summary = [...walk(root)].find(el => el.type === 'ul' && el.props['aria-label'] === 'Recorded narrative preparation')
  assert.ok(summary)
  assert.deepEqual(summary.children.filter(el => el.type === 'li').map(el => el.text), ['Campaign premise'])
  const buttons = [...walk(root)].filter(el => el.type === 'button')
  const engine = readFileSync(require.resolve('../src/legacy/arcana-engine.js'), 'utf8')
  const action = engine.match(/if\(d.step!==undefined\)\{setStep\(Number\(d.step\)\);return\}/)?.[0]
    || engine.match(/if\([^{}]*\)\{setStep\(Number\(d.step\)\);return\}/)?.[0]
  assert.ok(action)
  for (const [label, expected] of [['Review: Missing ruleset', 3], ['Review: Missing journal attachment', 9], ['Open: Optional opening', 7]]) {
    const shortcut = buttons.find(el => el.props['aria-label'] === label)
    assert.ok(shortcut, label + JSON.stringify(buttons.map(el => el.props)))
    runInNewContext("(() => {" + action + "})()", { d: { step: String(shortcut.props['data-step']) }, b: { matches: () => true },
      setStep: id => { destination = id } })
    assert.equal(destination, expected)
  }
  assert.ok(sections.every(section => section.completed))
  app.unmount()
})
