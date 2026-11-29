import { encodeImage, isStaticRaster } from './coverImage.js'

const portraitLimit = 2 * 1024 * 1024
const maxOptimizationInput = 32 * 1024 * 1024

export async function optimizePortraitAttachment(file, encode = encodeImage) {
  if (file.size <= portraitLimit || file.size > maxOptimizationInput) return file
  try {
    if (!await isStaticRaster(file)) return file
    const result = await encode(file, portraitLimit)
    if (!result?.size || result.size > portraitLimit || result.type !== 'image/webp') return file
    const name = file.name.replace(/\.[^.]+$/, '') + '.webp'
    return new File([result], name, { type: result.type, lastModified: file.lastModified })
  } catch {
    return file
  }
}
