const assert = require('node:assert/strict')
const { test } = require('node:test')

test('Writing Studio parses multilingual Markdown and restores rich marks from versioned JSON', async () => {
  const { MarkdownManager } = await import('@tiptap/markdown')
  const { writingExtensions, openWritingDocument } = await import('../src/composables/writingDocument.js')
  const markdown = new MarkdownManager({ extensions: writingExtensions() })
  const doc = markdown.parse('# \u0391\u03c1\u03ba\u03ac\u03bd\u03b1\n\n- **Campaign**\n- *Journal*')
  const text = doc.content[0].content[0]
  assert.equal(text.text, '\u0391\u03c1\u03ba\u03ac\u03bd\u03b1')
  text.marks = [{ type: 'textStyle', attrs: { fontSize: '24px' } }]
  const projection = markdown.serialize(doc)
  assert.match(projection, /\*\*Campaign\*\*/)
  const calls = []
  const editor = { markdown, commands: { setContent: (...args) => calls.push(args) } }
  assert.equal(openWritingDocument(editor, projection, { version: 1, doc }), true)
  assert.equal(calls[0][0].content[0].content[0].marks[0].attrs.fontSize, '24px')
  assert.equal(calls[0][1].emitUpdate, false)
  assert.equal(openWritingDocument(editor, 'Updated externally', { version: 1, doc }), false)
  assert.equal(calls[1][0].content[0].content[0].text, 'Updated externally')
  assert.equal(calls[1][1].emitUpdate, false)
})

test('Writing Studio accepts empty documents and rejects unsafe style attributes', async () => {
  const { MarkdownManager } = await import('@tiptap/markdown')
  const { writingExtensions, openWritingDocument, validateDocumentAttributes } = await import('../src/composables/writingDocument.js')
  const markdown = new MarkdownManager({ extensions: writingExtensions() })
  const editor = { markdown, commands: { setContent: doc => assert.equal(doc.content[0].type, 'paragraph') } }
  assert.equal(openWritingDocument(editor, '', null), true)
  assert.throws(() => validateDocumentAttributes({
    type: 'doc', content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { fontFamily: 'serif; background: url(https://example.com)' } }] }],
  }), /unsupported document style/i)
})

test('shared resource references retain canonical IDs and resolve renamed labels without creating records', async () => {
  const { campaignResourceCatalog } = await import('../src/composables/campaignResources.js')
  const rows = [{ id: 'pc-1', name: 'Aria', visibility: 'DM Only' }]
  const group = { rows, label: row => row.name, type: () => 'Player Character' }
  const ref = { resourceId: 'pc-1' }
  assert.deepEqual(campaignResourceCatalog([group, group]).get(ref.resourceId), {
    id: 'pc-1', label: 'Aria', type: 'Player Character',
  })
  rows[0].name = 'Captain Aria'
  assert.equal(campaignResourceCatalog([group]).get(ref.resourceId).label, 'Captain Aria')
  assert.equal(rows[0].visibility, 'DM Only')
})

test('private DOCX retains Unicode, marks and indentation with escaped XML', async () => {
  const { privateWritingDocxEntries } = await import('../src/composables/writingExport.js')
  const entries = privateWritingDocxEntries({ type: 'doc', content: [
    { type: 'heading', attrs: { level: 2, indent: 2 }, content: [
      { type: 'text', text: '\u0391\u03c1\u03ba\u03ac\u03bd\u03b1 & <text>', marks: [{ type: 'italic' }] },
    ] },
  ] })
  const xml = entries['word/document.xml']
  assert.match(xml, /DM Only/)
  assert.match(xml, /<w:ind w:left="720"\/>/)
  assert.match(xml, /<w:i\/>/)
  assert.match(xml, /\u0391\u03c1\u03ba\u03ac\u03bd\u03b1 &amp; &lt;text&gt;/)
})

test('local image import accepts matching raster signatures and rejects renamed text', async () => {
  const { verifyWritingImage } = await import('../src/composables/writingImages.js')
  const type = 'image/png'
  assert.equal(await verifyWritingImage(new File([new Uint8Array([137, 80, 78, 71])], 'map.png', { type })), true)
  assert.equal(await verifyWritingImage(new File(['<svg/>'], 'map.png', { type })), false)
})

test('DOCX packs native ordered and bullet lists and a functional internal contents target', async () => {
  const { privateWritingDocxEntries } = await import('../src/composables/writingExport.js')
  const paragraph = { type: 'paragraph', content: [{
    type: 'text', text: 'Approved', marks: [{ type: 'link', attrs: { href: '#report-section-0' } }],
  }] }
  const doc = { type: 'doc', content: [
    { type: 'orderedList', content: [{ content: [paragraph] }] },
    { type: 'bulletList', content: [{ content: [paragraph] }] },
    { type: 'heading', attrs: { level: 3, bookmark: 'report-section-0' }, content: [{ type: 'text', text: 'Approved' }] },
  ] }
  const zip = privateWritingDocxEntries(doc)
  assert.match(zip['word/document.xml'], /<w:numPr>/)
  assert.match(zip['word/document.xml'], /w:anchor="report_section_0"/)
  assert.match(zip['word/document.xml'], /w:name="report_section_0"/)
  assert.match(zip['word/numbering.xml'], /w:val="decimal"/)
  assert.match(zip['word/numbering.xml'], /w:val="bullet"/)
  assert.match(zip['word/_rels/document.xml.rels'], /numbering\.xml/)
})

test('DOCX image packages include binary bytes and local relationship targets', async () => {
  const { privateWritingDocxEntries } = await import('../src/composables/writingExport.js')
  const bytes = Uint8Array.of(137, 80, 78, 71)
  const result = privateWritingDocxEntries({ type: 'doc', content: [
    { type: 'embeddedImage', attrs: { bytes, label: 'Portrait & map', width: 100, height: 200 } },
  ] })
  assert.deepEqual(result['word/media/image2.png'], bytes)
  assert.match(result['word/document.xml'], /r:embed="rId2"/)
  assert.match(result['word/document.xml'], /Portrait &amp; map/)
  assert.match(result['word/_rels/document.xml.rels'], /Target="media\/image2\.png"/)
})

test('DOCX external links use safe relationships and preserve hard breaks', async () => {
  const { privateWritingDocxEntries } = await import('../src/composables/writingExport.js')
  const link = href => ({ type: 'text', text: 'Link', marks: [{ type: 'link', attrs: { href } }] })
  const entries = privateWritingDocxEntries({ type: 'doc', content: [{
    type: 'paragraph', content: [link('https://example.com/?a=1&b=2'), { type: 'hardBreak' }, link('file:///private.txt')],
  }] })
  assert.match(entries['word/document.xml'], /r:id="link1"/)
  assert.match(entries['word/document.xml'], /<w:br\/>/)
  assert.match(entries['word/_rels/document.xml.rels'], /a=1&amp;b=2/)
  assert.doesNotMatch(entries['word/_rels/document.xml.rels'], /private\.txt/)
})

test('report DOCX keeps a missing local image label while manuscript export reports failure', async () => {
  const { docxWritingDocument, privateWritingDocxEntries } = await import('../src/composables/writingExport.js')
  const node = { type: 'localImage', attrs: { asset: { id: 'unavailable', name: 'Map.png', type: 'image/png' } } }
  await assert.rejects(docxWritingDocument(node, async () => null), /Local image unavailable/)
  const fallback = await docxWritingDocument(node, async () => null, true)
  const entries = privateWritingDocxEntries({ type: 'doc', content: [fallback] })
  assert.match(entries['word/document.xml'], /Local image: Map.png/)
  assert.equal(Object.keys(entries).some(key => key.startsWith('word/media/')), false)
})

test('selected inline report images and rich styling become DOCX media and native formatting', async t => {
  const { docxWritingDocument, privateWritingDocxEntries } = await import('../src/composables/writingExport.js')
  t.mock.method(globalThis, 'fetch', globalThis.fetch)
  const previous = { Image: globalThis.Image, FileReader: globalThis.FileReader, document: globalThis.document }
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  })
  globalThis.Image = class {
    naturalWidth = 64
    naturalHeight = 32
    async decode() { assert.match(this.src, /^data:image\/png;base64,/) }
  }
  globalThis.FileReader = class {
    async readAsDataURL(blob) {
      this.result = 'data:' + blob.type + ';base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64')
      this.onload()
    }
  }
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ drawImage() {} }),
      toDataURL: () => 'data:image/png;base64,iVBORw==',
    }),
  }
  const asset = id => ({ id, name: id + '.png', type: 'image/png' })
  const rich = { type: 'doc', content: [
    { type: 'paragraph', attrs: { textAlign: 'center', indent: 1 }, content: [
      { type: 'text', text: 'Foreshadowing', marks: [{ type: 'bold' }, { type: 'italic' }] },
    ] },
    { type: 'localImage', attrs: { asset: asset('included') } },
    { type: 'localImage', attrs: { asset: asset('excluded') } },
  ] }
  const selected = { included: new Blob([Uint8Array.of(137, 80, 78, 71)], { type: 'image/png' }) }
  const result = await docxWritingDocument(rich, async file => selected[file.id], true)
  const entries = privateWritingDocxEntries(result)
  assert.match(entries['word/document.xml'], /<w:ind w:left="360"\/>.*<w:jc w:val="center"\/>.*<w:b\/><w:i\/>/s)
  assert.match(entries['word/document.xml'], /r:embed="rId2"/)
  assert.match(entries['word/document.xml'], /Local image: excluded.png/)
  assert.deepEqual(Object.keys(entries).filter(key => key.startsWith('word/media/')), ['word/media/image2.png'])
})

test('world manuscript bridge uses the existing field only in Session Zero world workspace', async () => {
  const fs = require('node:fs')
  const vm = require('node:vm')
  const engine = fs.readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const start = engine.indexOf('function writingTarget11')
  const end = engine.indexOf('async function writingImage11', start)
  const current = { id: 'zero', number: 0, data: { worldNotes: 'Legacy world notes' } }
  const context = { session: () => current, ui: { route: 'wizard' }, step: 0, privateStoryFields11: {} }
  const target = vm.runInNewContext(engine.slice(start, end) + '\nwritingTarget11', context)
  assert.equal(target('zero', 'world').owner, current.data)
  assert.equal(target('zero', 'world').field, 'worldNotes')
  context.step = 7
  assert.equal(target('zero', 'world'), null)
})

test('location lore, journal and briefing writes retain owner identity, links and publication settings', async () => {
  const { readFileSync } = require('node:fs')
  const vm = require('node:vm')
  const engine = readFileSync('src/legacy/arcana-engine.js', 'utf8')
  const code = engine.slice(engine.indexOf('function writingTarget11'), engine.indexOf('function studio11'))
  const location = { id: 'inn', kind: 'location', notes: 'Old lore', mapIds: ['map'], resourceIds: ['npc'] }
  const journal = { id: 'entry', description: 'Old note', visibility: 'Selected Characters', recipients: ['pc'], files: [{ id: 'journal-blob' }] }
  const briefing = { approved: 'Yes', narration: 'Old narration', instructions: 'Private instructions' }
  const session = { id: 'zero', number: 0, data: { journalNotes: [journal], briefings: { pc: briefing } } }
  let persist = false
  const context = {
    session: () => session, ui: { route: 'wizard' }, step: 7, lib4: () => [location], members: () => [{ id: 'pc' }],
    save: async () => persist, completionRevision: { value: 0 }, privateStoryFields11: {}, briefingWritingFields11: { narration: true },
  }
  const saveWriting = vm.runInNewContext(code + '\nsaveWritingDocument11', context)
  const write = (kind, memberId, markdown) => {
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: markdown, marks: [{ type: 'bold' }] }] }] }
    return saveWriting('zero', { kind, memberId, markdown, doc })
  }
  assert.equal(await write('locationLore', 'inn', '**New lore**'), false)
  assert.equal(location.notes, '**New lore**')
  assert.equal(location.writingDocuments.notes.original, 'Old lore')
  persist = true
  await write('locationLore', 'inn', '**New lore**')
  assert.equal(location.notes, '**New lore**')
  assert.deepEqual(location.mapIds, ['map'])
  assert.deepEqual(location.resourceIds, ['npc'])
  context.step = 9
  await write('journalNotes', 'entry', '**New note**')
  await write('briefing:narration', 'pc', '**New narration**')
  assert.equal(journal.visibility, 'Selected Characters')
  assert.deepEqual(journal.recipients, ['pc'])
  assert.equal(journal.files[0].id, 'journal-blob')
  assert.equal(journal.writingDocuments.description.original, 'Old note')
  assert.equal(briefing.approved, 'Yes')
  assert.equal(briefing.instructions, 'Private instructions')
  assert.equal(briefing.writingDocuments.narration.doc.content[0].content[0].marks[0].type, 'bold')
  assert.equal(await write('briefing:approved', 'pc', 'No'), false)
  assert.equal(await write('briefing:narration', 'wrong-recipient', 'No'), false)
})
