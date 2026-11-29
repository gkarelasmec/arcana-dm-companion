import { Extension, Node } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { TextAlign } from '@tiptap/extension-text-align'
import { Highlight } from '@tiptap/extension-highlight'
import { TaskList, TaskItem } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'

import { isWritingImage } from './writingImages.js'

const LocalImage = Node.create({
  name: 'localImage',
  group: 'block',
  atom: true,
  addOptions: () => ({ loadImage: async () => null }),
  addAttributes: () => ({ asset: { default: null } }),
  renderHTML: ({ node }) => ['p', { 'data-writing-image': node.attrs.asset?.id }, node.attrs.asset?.name || 'Local image'],
  addNodeView() {
    const loadImage = this.options.loadImage
    return ({ node }) => {
      const dom = document.createElement('figure')
      const asset = node.attrs.asset
      const caption = document.createElement('figcaption')
      caption.textContent = asset?.name || 'Local image'
      dom.append(caption)
      let url
      let destroyed = false
      if (isWritingImage(asset)) {
        Promise.resolve(loadImage(asset)).then(blob => {
          if (destroyed || !blob || blob.type !== asset.type) return
          url = URL.createObjectURL(blob)
          const image = document.createElement('img')
          image.alt = asset.name
          image.src = url
          dom.prepend(image)
        }).catch(() => { caption.textContent += ' (unavailable)' })
      }
      return { dom, destroy() { destroyed = true; if (url) URL.revokeObjectURL(url) } }
    }
  },
  renderMarkdown: node => node.attrs.asset?.name
    ? 'Local image: ' + node.attrs.asset.name.replace(/[\r\n]/g, ' ')
    : 'Local image',
})

const ParagraphIndent = Extension.create({
  name: 'paragraphIndent',
  addGlobalAttributes() {
    return [{
      types: ['paragraph', 'heading'],
      attributes: {
        indent: {
          default: 0,
          renderHTML: ({ indent }) => indent ? { style: 'margin-inline-start: ' + indent * 1.5 + 'em' } : {},
        },
      },
    }]
  },
})

export function writingExtensions(loadImage) {
  return [
    StarterKit.configure({ link: { openOnClick: false, autolink: false, linkOnPaste: false } }),
    Markdown, LocalImage.configure({ loadImage }), ParagraphIndent, TextStyleKit, TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Highlight.configure({ multicolor: true }), TaskList, TaskItem.configure({ nested: true }), TableKit,
  ]
}

const styleAttributes = {
  color: /^#[0-9a-f]{3,8}$/i,
  backgroundColor: /^#[0-9a-f]{3,8}$/i,
  fontFamily: /^(serif|sans-serif|monospace)$/,
  fontSize: /^\d{1,3}px$/,
  lineHeight: /^\d(?:\.\d{1,2})?$/,
  textAlign: /^(left|center|right|justify)$/,
}

export function validateDocumentAttributes(doc) {
  const pending = [doc]
  while (pending.length) {
    const node = pending.pop()
    if (!node || typeof node !== 'object') throw Error('Invalid document content')
    for (const [key, value] of Object.entries(node.attrs || {})) {
      if (value == null) continue
      const style = Object.hasOwn(styleAttributes, key) && styleAttributes[key]
      if (style && (typeof value !== 'string' || !style.test(value))) throw Error('Unsupported document style')
      if (key === 'asset' && !isWritingImage(value)) throw Error('Unsupported local image')
      if (key === 'indent' && (!Number.isInteger(value) || value < 0 || value > 8)) throw Error('Unsupported indentation')
      if (key === 'style') throw Error('Unsupported inline stylesheet')
    }
    pending.push(...(node.content || []), ...(node.marks || []))
  }
  return doc
}

export function openWritingDocument(editor, text, record) {
  if (record?.version === 1 && editor.markdown.serialize(record.doc) === text) {
    editor.commands.setContent(validateDocumentAttributes(record.doc), { emitUpdate: false, errorOnInvalidContent: true })
    return true
  }
  const parsed = editor.markdown.parse(text)
  if (!parsed.content?.length) parsed.content = [{ type: 'paragraph' }]
  editor.commands.setContent(validateDocumentAttributes(parsed), { emitUpdate: false, errorOnInvalidContent: true })
  return !record
}
