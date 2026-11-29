export const coverLimit = 2 * 1024 * 1024
export const coverTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

export async function prepareCover(file, encode = encodeCover) {
  if (!file?.size || !coverTypes.includes(file.type)) throw Error('Choose a PNG, JPEG, WebP, or GIF image.')
  if (file.size <= coverLimit) return file
  if (file.type === 'image/gif') throw Error('Choose a GIF under 2 MB to preserve its animation.')
  if (file.size > 32 * 1024 * 1024) throw Error('Choose a cover image under 32 MB for optimization.')
  const result = await encode(file)
  if (!result?.size || result.size > coverLimit) throw Error('The image could not be optimized to 2 MB.')
  return result
}

async function encodeCover(file) {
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
      if (blob?.size && blob.size <= coverLimit) return blob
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
