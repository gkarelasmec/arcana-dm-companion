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
