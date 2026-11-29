export const coverLimit = 2 * 1024 * 1024
export const coverTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

export async function prepareCover(file, encode = encodeCover) {
  if (!file?.size || !coverTypes.includes(file.type)) throw Error('Choose a PNG, JPEG, WebP, or GIF image.')
  if (file.size <= coverLimit) return file
  if (file.type === 'image/gif') throw Error('Choose a GIF under 2 MB to preserve its animation.')
  if (file.size > 32 * 1024 * 1024) throw Error('Choose a cover image under 32 MB for optimization.')
  if (!await isStaticRaster(file)) throw Error('Choose a static image or an animated image under 2 MB.')
  const result = await encode(file)
  if (!result?.size || result.size > coverLimit) throw Error('The image could not be optimized to 2 MB.')
  return result
}

export async function isStaticRaster(file) {
  if (file.type === 'image/jpeg') return true
  if (file.type === 'image/webp') {
    const view = new Uint8Array(await file.slice(0, 21).arrayBuffer())
    const tag = (start, end) => String.fromCharCode(...view.slice(start, end))
    if (tag(0, 4) !== 'RIFF' || tag(8, 12) !== 'WEBP') return false
    const chunk = tag(12, 16)
    if (view.length < 21) return false
    return chunk === 'VP8 ' || chunk === 'VP8L' || (chunk === 'VP8X' && !(view[20] & 2))
  }
  if (file.type !== 'image/png') return false
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.length < 33 || bytes[0] !== 137 || String.fromCharCode(...bytes.slice(1, 4)) !== 'PNG') return false
  const view = new DataView(bytes.buffer)
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = view.getUint32(offset)
    if (length > bytes.length - offset - 12) return false
    const type = String.fromCharCode(...bytes.slice(offset + 4, offset + 8))
    if (type === 'acTL') return false
    if (type === 'IDAT') return true
    offset += length + 12
  }
  return false
}

async function encodeCover(file) {
  return encodeImage(file, coverLimit)
}

export async function encodeImage(file, limit) {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw Error('Image optimization is unavailable.')
    const maxDimension = Math.max(bitmap.width, bitmap.height)
    for (const target of [2048, 1600, 1200, 900]) {
      const scale = Math.min(1, target / maxDimension)
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.85))
      if (blob?.size && blob.size <= limit) return blob
    }
    return null
  } finally {
    bitmap.close()
  }
}

export function coverDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(Error('The image could not be read.'))
    reader.readAsDataURL(blob)
  })
}
