function toDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function privateWritingHtml(editor, loadImage) {
  const page = document.implementation.createHTMLDocument('ARCANA Private Manuscript')
  const label = page.createElement('p')
  label.textContent = 'ARCANA | DM Only'
  page.body.append(label)
  const content = page.createElement('main')
  content.innerHTML = editor.getHTML()
  page.body.append(content)
  const assets = new Map()
  editor.state.doc.descendants(node => {
    if (node.type.name === 'localImage') assets.set(node.attrs.asset.id, node.attrs.asset)
  })
  for (const placeholder of content.querySelectorAll('[data-writing-image]')) {
    const asset = assets.get(placeholder.dataset.writingImage)
    const blob = await loadImage(asset)
    if (!blob || blob.type !== asset.type) throw Error('Local image unavailable')
    const image = page.createElement('img')
    image.alt = asset.name
    image.src = await toDataUrl(blob)
    placeholder.replaceWith(image)
  }
  page.documentElement.lang = 'en-US'
  const style = page.createElement('style')
  style.textContent = 'body{font:11pt sans-serif;line-height:1.5;color:#171717}table{width:100%;border-collapse:collapse}td,th{border:1px solid #666;padding:4px}img{max-width:100%;max-height:210mm;object-fit:contain}blockquote{border-inline-start:3px solid #835c18;padding-inline-start:12px}pre{white-space:pre-wrap}@page{margin:18mm}'
  page.head.append(style)
  return '<!doctype html>' + page.documentElement.outerHTML
}

const wordNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const relationshipType = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const relationships = 'http://schemas.openxmlformats.org/package/2006/relationships'

function xml(value) {
  return String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function run(node, heading) {
  if (node.type === 'hardBreak') return '<w:r><w:br/></w:r>'
  if (node.type !== 'text') return ''
  const styles = {}
  const properties = []
  let highlight
  const marks = new Set((node.marks || []).map(mark => mark.type))
  for (const mark of node.marks || []) {
    if (mark.type === 'textStyle') Object.assign(styles, mark.attrs)
    if (mark.type === 'highlight') highlight = mark.attrs?.color || '#ffff00'
  }
  if (heading || marks.has('bold')) properties.push('<w:b/>')
  if (marks.has('italic')) properties.push('<w:i/>')
  if (marks.has('underline') || marks.has('link')) properties.push('<w:u w:val="single"/>')
  if (marks.has('strike')) properties.push('<w:strike/>')
  const font = { serif: 'Georgia', 'sans-serif': 'Arial', monospace: 'Courier New' }[styles.fontFamily]
  if (font) properties.push('<w:rFonts w:ascii="' + font + '" w:hAnsi="' + font + '"/>')
  const size = parseInt(styles.fontSize, 10) || (heading ? 30 - heading * 2 : 0)
  if (size) properties.push('<w:sz w:val="' + Math.round(size * 1.5) + '"/>')
  if (/^#[a-f0-9]{6}$/i.test(styles.color)) properties.push('<w:color w:val="' + styles.color.slice(1) + '"/>')
  const fill = highlight || styles.backgroundColor
  if (/^#[a-f0-9]{6}$/i.test(fill)) properties.push('<w:shd w:fill="' + fill.slice(1) + '"/>')
  const text = '<w:r><w:rPr>' + properties.join('') + '</w:rPr><w:t xml:space="preserve">' + xml(node.text) + '</w:t></w:r>'
  const anchor = node.marks?.find(mark => mark.type === 'link')?.attrs?.href
  return /^#report-section-\d+$/.test(anchor)
    ? '<w:hyperlink w:anchor="' + anchor.slice(1).replaceAll('-', '_') + '">' + text + '</w:hyperlink>'
    : text
}

function paragraph(node, depth, prefix, numbering) {
  const attributes = node.attrs || {}
  const heading = node.type === 'heading' ? Number(attributes.level) || 1 : 0
  const indent = (depth + (Number(attributes.indent) || 0)) * 360
  const alignment = attributes.textAlign === 'justify' ? 'both' : attributes.textAlign
  const spacing = Number((node.content || []).find(child => child.marks?.some(mark => mark.attrs?.lineHeight))
    ?.marks.find(mark => mark.attrs?.lineHeight).attrs.lineHeight)
  const bookmark = /^report-section-\d+$/.test(attributes.bookmark) ? attributes.bookmark.replaceAll('-', '_') : null
  const bookmarkId = bookmark?.split('_').at(-1)
  return '<w:p><w:pPr>' +
    (numbering ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="' + numbering + '"/></w:numPr>' : '') +
    (indent ? '<w:ind w:left="' + indent + '"/>' : '') +
    (alignment ? '<w:jc w:val="' + xml(alignment) + '"/>' : '') +
    (spacing ? '<w:spacing w:line="' + Math.round(spacing * 240) + '" w:lineRule="auto"/>' : '') +
    (heading ? '<w:outlineLvl w:val="' + (heading - 1) + '"/>' : '') +
    '</w:pPr>' + (bookmark ? '<w:bookmarkStart w:id="' + bookmarkId + '" w:name="' + bookmark + '"/><w:bookmarkEnd w:id="' + bookmarkId + '"/>' : '') + (prefix ? run({ type: 'text', text: prefix }, 0) : '') +
    (node.content || []).map(child => run(child, heading)).join('') + '</w:p>'
}

export function privateWritingDocxEntries(doc, editionLabel = 'ARCANA | DM Only') {
  const numbering = []
  function block(node, depth = 0) {
    const children = node.content || []
    switch (node.type) {
      case 'paragraph':
      case 'heading': return paragraph(node, depth, '')
      case 'horizontalRule': return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4"/></w:pBdr></w:pPr></w:p>'
      case 'localImage': return paragraph({ content: [{ type: 'text', text: 'Local image: ' + node.attrs.asset.name }] }, depth, '')
      case 'table': return '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/></w:tblPr>' + children.map(row =>
        '<w:tr>' + row.content.map(cell => '<w:tc>' + cell.content.map(item => block(item)).join('') + '</w:tc>').join('') + '</w:tr>',
      ).join('') + '</w:tbl>'
      case 'bulletList':
      case 'orderedList':
      case 'taskList': {
        const type = node.type === 'orderedList' ? 'decimal' : 'bullet';
        const numId = node.type === 'taskList' ? null : numbering.push({ type, start: Number(node.attrs?.start) || 1 });
        return children.map(item => {
          const prefix = node.type === 'taskList' ? (item.attrs?.checked ? '[x] ' : '[ ] ') : '';
          const [first, ...rest] = item.content || [];
          return paragraph(first || {}, depth + 1, prefix, numId) + rest.map(child => block(child, depth + 1)).join('');
        }).join('');
      }
      case 'codeBlock': return paragraph(node, depth, '')
      default: return children.map(child => block(child, depth + (node.type === 'blockquote' ? 1 : 0))).join('')
    }
  }
  const body = paragraph({ content: [{ type: 'text', text: editionLabel }] }, 0, '') + block(doc)
  const numberingXml = '<w:numbering xmlns:w="' + wordNamespace + '">' +
    numbering.map(({ type, start }, i) => '<w:abstractNum w:abstractNumId="' + i +
      '"><w:lvl w:ilvl="0"><w:start w:val="' + start + '"/><w:numFmt w:val="' + type +
      '"/><w:lvlText w:val="' + (type === 'bullet' ? '&#8226;' : '%1.') + '"/></w:lvl></w:abstractNum>').join('') +
    numbering.map((_, i) => '<w:num w:numId="' + (i + 1) + '"><w:abstractNumId w:val="' + i + '"/></w:num>').join('') + '</w:numbering>'
  return {
    'word/numbering.xml': numberingXml,
    'word/_rels/document.xml.rels': '<Relationships xmlns="' + relationships + '"><Relationship Id="rId1" Type="' +
      relationshipType + '/numbering" Target="numbering.xml"/></Relationships>',
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="' + relationships + '"><Relationship Id="rId1" Type="' + relationshipType + '/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="' + wordNamespace + '" xml:lang="en-US"><w:body>' + body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>',
  }
}
