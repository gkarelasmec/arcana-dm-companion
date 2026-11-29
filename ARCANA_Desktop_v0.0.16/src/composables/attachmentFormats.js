const formatNames = {
  'image/png': 'PNG', '.png': 'PNG',
  'image/jpeg': 'JPEG', '.jpg': 'JPEG', '.jpeg': 'JPEG',
  'image/webp': 'WebP', '.webp': 'WebP',
  'image/gif': 'GIF', '.gif': 'GIF',
  'image/*': 'Images', 'audio/*': 'Audio', 'video/*': 'Video',
  'application/pdf': 'PDF', '.pdf': 'PDF',
  '.docx': 'DOCX', '.md': 'Markdown', '.txt': 'Plain text',
}

export function describeAttachmentFormats(accept) {
  const tokens = accept.split(',').map(item => item.trim().toLowerCase()).filter(Boolean)
  return [...new Set(tokens.map(token => formatNames[token] || token.replace(/^\./, '').toUpperCase()))].join(', ') || 'Local files'
}

export function validateAttachmentSelection(file, accept = '') {
  if (!file) return { status: 'canceled' }
  if (!Number.isFinite(file.size) || file.size <= 0) return { status: 'invalid', reason: 'The file is empty.' }
  const formats = accept.toLowerCase().split(',').map(value => value.trim()).filter(Boolean)
  const name = file.name.toLowerCase()
  const type = (file.type || '').toLowerCase()
  if (formats.length && !formats.some(format => {
    if (format.startsWith('.')) return name.endsWith(format)
    if (format.endsWith('/*')) return type.startsWith(format.slice(0, -1))
    return type === format
  })) return { status: 'invalid', reason: 'Supported formats: ' + describeAttachmentFormats(accept) + '.' }
  return { status: 'accepted' }
}
