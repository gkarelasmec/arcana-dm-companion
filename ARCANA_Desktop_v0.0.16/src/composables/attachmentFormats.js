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
