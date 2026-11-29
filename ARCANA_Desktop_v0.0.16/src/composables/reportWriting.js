import { isWritingImage } from './writingImages.js'
import { toDataUrl } from './writingExport.js'
import { MarkdownManager } from '@tiptap/markdown'
import { generateHTML } from '@tiptap/core'
import { validateDocumentAttributes, writingExtensions } from './writingDocument.js'

export function reportWritingFields(source) {
  const fields = []
  function visit(value, path) {
    if (!value || typeof value !== 'object') return
    const backstory = value.chronicle11?.backstory
    const backstoryRecord = value.writingDocuments?.backstory
    if (typeof backstory === 'string' && backstoryRecord?.version === 1 && backstoryRecord.doc) {
      fields.push({ id: JSON.stringify([...path, 'chronicle11', 'backstory']), record: backstoryRecord, text: backstory })
    }
    for (const [key, item] of Object.entries(value)) {
      if (key === 'writingDocuments') continue
      const next = [...path, key]
      const record = value.writingDocuments?.[key]
      if (typeof item === 'string' && record?.version === 1 && record.doc) {
        fields.push({ id: path.length ? JSON.stringify(next) : key, record, text: item })
      }
      visit(item, next)
    }
  }
  visit(source, [])
  return fields
}

export async function renderPrivateReportWriting(source, loadAsset) {
  const html = {}
  const documents = {}
  const images = Object.create(null)
  let remaining = 450000
  const extensions = writingExtensions()
  const markdown = new MarkdownManager({ extensions })
  for (const { id, record, text } of reportWritingFields(source)) {
    if (!record?.doc || record.version !== 1) continue
    try {
      const doc = validateDocumentAttributes(record.doc)
      if (markdown.serialize(doc) !== text) continue
      const rendered = new DOMParser().parseFromString(generateHTML(doc, extensions), 'text/html')
      const pending = [doc]
      while (pending.length) {
        const node = pending.pop()
        for (const child of node.content || []) pending.push(child)
        const asset = node.type === 'localImage' && node.attrs?.asset
        if (!isWritingImage(asset) || Object.hasOwn(images, asset.id) || asset.size > remaining * .72) continue
        try {
          const blob = await loadAsset(asset)
          if (!blob || blob.type !== asset.type || blob.size > remaining * .72) continue
          const url = await toDataUrl(blob)
          if (url.length > remaining) continue
          images[asset.id] = url
          remaining -= url.length
        } catch {
          // Keep the image label when the linked asset cannot be read.
        }
      }
      for (const placeholder of rendered.querySelectorAll('[data-writing-image]')) {
        const url = images[placeholder.dataset.writingImage]
        if (!url) continue
        const image = rendered.createElement('img')
        image.src = url
        image.alt = placeholder.textContent
        image.style.cssText = 'display:block;max-width:100%;max-height:450px'
        placeholder.replaceWith(image)
      }
      html[id] = rendered.body.innerHTML
      documents[id] = doc
    } catch {
      // A malformed or unsupported document has its original Markdown fallback.
    }
  }
  return { html, documents, images }
}
