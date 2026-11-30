// Attachment checksums for campaign backups, moved from the legacy engine in step 3 (digestAssets9, verifyDigests9).
// They use the platform's SHA-256 (crypto.subtle). The manifest is stored in backups as `integrity9`, unchanged.
import { isPlainObject } from '../domain/backupValidation.js'

export async function digestAttachments(assets) {
  let manifest = Object.create(null)
  for (const [id, url] of Object.entries(assets)) {
    let bytes = new TextEncoder().encode(url),
      buf = await crypto.subtle.digest('SHA-256', bytes)
    manifest[id] = Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('')
  }
  return manifest
}

export async function verifyAttachmentDigests(p) {
  if (p.integrity9 === undefined) return
  if (
    !isPlainObject(p.integrity9) ||
    Object.keys(p.integrity9).length !== Object.keys(p.assets || {}).length ||
    Object.entries(p.integrity9).some(
      ([k, v]) => !Object.hasOwn(p.assets || {}, k) || typeof v !== 'string' || !/^[0-9a-f]{64}$/.test(v),
    )
  )
    throw Error('Invalid attachment integrity manifest')
  if (!globalThis.crypto?.subtle) throw Error('SHA-256 unavailable in this browser; use a compatible local browser')
  let expected = await digestAttachments(p.assets || {})
  for (let k of Object.keys(expected))
    if (expected[k] !== p.integrity9[k]) throw Error('Attachment integrity mismatch: ' + k)
}
