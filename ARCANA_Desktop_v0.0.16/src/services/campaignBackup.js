// Campaign backup packages (`.arcana` files), moved from the legacy engine in step 3: building a package (pack) and
// reading one for import (the package part of importCampaign). The format is unchanged:
// { format: 'ARCANA-DM', version: 2, campaign, assets: { [attachment ID]: data URL }, integrity9?: { [ID]: SHA-256 } }.
// Saving, notifications and the campaign list stay with the caller.
import { attachmentReferences, validateCampaignPackage } from '../domain/backupValidation.js'
import { digestAttachments, verifyAttachmentDigests } from './backupIntegrity.js'
import { preserveMapKeys } from '../composables/worldMaps.js'

/**
 * Builds a backup package for `campaign` with every attachment it refers to, as data URLs.
 * @param {object} campaign
 * @param {(id: string) => Promise<Blob|undefined>} readAttachment
 * @param {() => FileReader} [createReader] makes the reader that turns each file into a data URL
 */
export async function createCampaignPackage(campaign, readAttachment, createReader = () => new FileReader()) {
  let assets = Object.create(null)
  for (const id of attachmentReferences(campaign)) {
    let b = await readAttachment(id)
    if (!b) throw Error('Missing attachment ' + id)
    assets[id] = await new Promise((res, rej) => {
      let f = createReader()
      f.onload = () => res(f.result)
      f.onerror = rej
      f.readAsDataURL(b)
    })
  }
  let p = { format: 'ARCANA-DM', version: 2, campaign, assets }
  if (globalThis.crypto?.subtle) {
    p.integrity9 = await digestAttachments(assets)
  }
  return p
}

/**
 * Reads a backup package for import: validates it, checks attachment checksums when the package has them, and gives
 * the campaign, its sessions and its attachments new IDs, updating every reference to them. World map keys keep
 * their original identity. Throws with a message for the user when the package is refused.
 * @param {string} text the file's contents
 * @param {{ newId: () => string }} options
 * @returns {Promise<{ campaign: object, attachments: [string, Blob][], checksumsVerified: boolean }>}
 */
export async function readCampaignPackage(text, { newId }) {
  let p = JSON.parse(text),
    c = validateCampaignPackage(p)
  await verifyAttachmentDigests(p)
  const checksumsVerified = Boolean(p.integrity9)
  preserveMapKeys(c)
  let mapping = Object.create(null),
    sessionMapping = Object.create(null),
    blobs = []
  c.id = newId()
  for (const s of c.sessions) {
    let old = s.id
    s.id = newId()
    sessionMapping[old] = s.id
  }
  for (const [id, url] of Object.entries(p.assets || {})) {
    let replacement = newId(),
      b = await (await fetch(url)).blob()
    mapping[id] = replacement
    blobs.push([replacement, b])
  }
  let stack = [c]
  while (stack.length) {
    let x = stack.pop()
    if (x.id && mapping[x.id] && typeof x.size === 'number') x.id = mapping[x.id]
    if (typeof x.file === 'string' && mapping[x.file]) x.file = mapping[x.file]
    if (typeof x.openingSourceId === 'string' && sessionMapping[x.openingSourceId])
      x.openingSourceId = sessionMapping[x.openingSourceId]
    if (typeof x.baseRecorded5 === 'string' && sessionMapping[x.baseRecorded5])
      x.baseRecorded5 = sessionMapping[x.baseRecorded5]
    for (let v of Object.values(x)) if (v && typeof v === 'object') stack.push(v)
  }
  return { campaign: c, attachments: blobs, checksumsVerified }
}

/**
 * The name for an imported campaign: its own name, or "<name> (Imported)", "<name> (Imported 2)"… when a campaign
 * in `existingNames` already has it, ignoring case and surrounding spaces.
 */
export function importedCampaignName(name, existingNames) {
  const base = String(name || 'Imported campaign')
  // A fixed locale, as before, so the same names match on every system.
  const taken = new Set(existingNames.map(item => String(item).trim().toLocaleLowerCase('en-US')))
  let result = base
  for (let copy = 1; taken.has(result.trim().toLocaleLowerCase('en-US')); copy++) {
    result = base + ' (Imported' + (copy === 1 ? '' : ' ' + copy) + ')'
  }
  return result
}
