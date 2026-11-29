const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const { parse, compileScript } = require('@vue/compiler-sfc')
const icons = require('@mdi/js')

const source = path => readFileSync(require.resolve(path), 'utf8')

test('Player Preparation Kit is optional and projected only in Players & Party', () => {
  const wizard = source('../src/screens/WritingWizard.vue')
  const kit = source('../src/components/PlayerPreparationKit.vue')
  const engine = source('../src/legacy/arcana-engine.js')
  assert.deepEqual(wizard.match(/<PlayerPreparationKit\b[^>]*>/g), [
    '<PlayerPreparationKit v-if="playerKit && activeStep.id === 4" v-bind="playerKit" />',
  ])
  assert.match(engine, /playerKit: step === 4 \?/)
  assert.match(kit, /<details class="kit11">/)
  for (const reference of ['sheets.modern', 'sheets.legacy', 'sheets.resources', 'data-template11="character"']) {
    assert.ok(kit.includes(reference))
  }
})

test('shared Writing Studio has local SVG formatting icons and retains document operations', () => {
  const studio = source('../src/components/WritingStudio.vue')
  const { descriptor, errors } = parse(studio)
  assert.deepEqual(errors, [])
  const script = compileScript(descriptor, { id: 'writing-studio', inlineTemplate: true }).content
  const iconImport = script.match(/import\s*\{([^{}]+)\}\s*from '@mdi\/js'/)[1]
  for (const name of iconImport.split(',').map(value => value.trim()).filter(Boolean)) {
    assert.equal(typeof icons[name], 'string', name)
  }
  for (const control of [
    'toggleBold', 'toggleItalic', 'toggleUnderline', 'toggleStrike', 'setTextAlign', 'setHeading',
    'toggleBulletList', 'toggleOrderedList', 'toggleTaskList', 'toggleBlockquote', 'setHorizontalRule',
    'undo', 'redo', 'applyLink', 'connectResource', 'addImage', 'insertTable', 'find(true)',
    'exportPdf', 'exportDocx', 'toggleRead', 'toggleFullscreen', 'saveDocument',
  ]) assert.ok(script.includes(control), control)
  assert.match(studio, /<VIcon :icon="icon"/)
  assert.match(studio, /aria-label="Document actions"/)
  assert.match(studio, /aria-label="Text formatting"/)
  assert.match(studio, /v-if="editor && !locked && !reading"/)
  assert.equal((studio.match(/<section v-if="model.readOnly">/g) || []).length, 1)
})
