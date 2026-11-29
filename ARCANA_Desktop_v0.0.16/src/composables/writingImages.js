export const writingImageAccept = 'image/png,image/jpeg,image/webp'
const imageExtensions = /\.(png|jpe?g|webp)$/i
const imageTypes = new Set(writingImageAccept.split(','))

export function isWritingImage(asset) {
  return asset && typeof asset.id === 'string' && typeof asset.name === 'string' &&
    imageExtensions.test(asset.name) && imageTypes.has(asset.type) &&
    Number.isInteger(asset.size) && asset.size > 0 && asset.size <= 12 * 1024 * 1024
}

export async function verifyWritingImage(file) {
  if (!isWritingImage({ id: 'pending', name: file.name, type: file.type, size: file.size })) return false
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const ascii = (start, end) => String.fromCharCode(...bytes.subarray(start, end))
  if (file.type === 'image/png') return bytes[0] === 137 && ascii(1, 4) === 'PNG'
  if (file.type === 'image/jpeg') return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP'
}
