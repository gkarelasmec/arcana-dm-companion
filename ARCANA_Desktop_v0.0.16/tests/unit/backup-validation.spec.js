// @vitest-environment node
// Backup validation moved out of the legacy engine in step 3, checked on the made-up sample backups from three app
// generations (tests/fixtures: Hotfix 7, aa42808, 1a49ce3) and on damaged copies of them.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  attachmentReferences,
  base64ByteLength,
  isSafeId,
  isSafeTree,
  isValidCampaign,
  isValidDatabase,
  validateAttachments,
  validateCampaignPackage,
} from '../../src/domain/backupValidation.js'
import { digestAttachments, verifyAttachmentDigests } from '../../src/services/backupIntegrity.js'

const samples = ['hotfix7', 'aa42808', '1a49ce3']
// Resolved from this file, so the test runs from any working folder.
const load = name => JSON.parse(readFileSync(new URL(`../fixtures/${name}.arcana`, import.meta.url), 'utf8'))

describe.each(samples)('sample backup %s', name => {
  it('passes package validation and its checksums', async () => {
    const pkg = load(name)
    expect(() => validateCampaignPackage(pkg)).not.toThrow()
    await expect(verifyAttachmentDigests(pkg)).resolves.toBeUndefined()
    expect(isValidCampaign(pkg.campaign)).toBe(true)
    expect(isValidDatabase({ campaigns: [{ ...pkg.campaign, id: 'made-up-id' }] })).toBe(true)
  })

  it('lists exactly the attachments the package carries', () => {
    const pkg = load(name)
    expect([...attachmentReferences(pkg.campaign)].sort()).toEqual(Object.keys(pkg.assets).sort())
  })

  it('refuses a changed attachment', async () => {
    const pkg = load(name)
    const id = Object.keys(pkg.assets)[0]
    pkg.assets[id] = pkg.assets[id].replace(/.{4}$/, 'AAAA')
    await expect(verifyAttachmentDigests(pkg)).rejects.toThrow(`Attachment integrity mismatch: ${id}`)
  })

  it('refuses an attachment whose recorded size is wrong', () => {
    const pkg = load(name)
    const walk = x => {
      if (!x || typeof x !== 'object') return false
      if (typeof x.id === 'string' && typeof x.name === 'string' && typeof x.size === 'number') return (x.size += 1)
      return Object.values(x).some(walk)
    }
    walk(pkg.campaign)
    expect(() => validateAttachments(pkg.campaign, pkg.assets)).toThrow(/^Attachment byte length mismatch: /)
  })
})

describe('backup validation', () => {
  it('refuses unsupported formats and versions', () => {
    const pkg = load('1a49ce3')
    expect(() => validateCampaignPackage({ ...pkg, format: 'OTHER' })).toThrow(
      'Invalid or unsupported campaign package',
    )
    expect(() => validateCampaignPackage({ ...pkg, version: 1 })).toThrow('Invalid or unsupported campaign package')
  })

  // These messages are shown to users when an import is refused.
  it('refuses a cover image in an unsupported format', () => {
    const pkg = load('1a49ce3')
    pkg.campaign.cover = 'data:image/bmp;base64,AAAA'
    expect(() => validateCampaignPackage(pkg)).toThrow('Unsupported cover image')
  })

  it('refuses attachment data that is not a base64 data string', () => {
    const pkg = load('1a49ce3')
    const id = Object.keys(pkg.assets)[0]
    pkg.assets[id] = 42
    expect(() => validateCampaignPackage(pkg)).toThrow('Invalid attachment data')
  })

  it('refuses an attachment with invalid base64 padding', () => {
    const pkg = load('1a49ce3')
    const id = Object.keys(pkg.assets)[0]
    pkg.assets[id] = 'data:image/png;base64,AB=='
    expect(() => validateCampaignPackage(pkg)).toThrow(`Malformed attachment: ${id}`)
  })

  it('refuses a package that leaves out an attachment the campaign refers to', () => {
    const pkg = load('1a49ce3')
    const id = Object.keys(pkg.assets)[0]
    delete pkg.assets[id]
    expect(() => validateCampaignPackage(pkg)).toThrow(`Missing attachment: ${id}`)
  })

  it('accepts a legacy package without checksums, and refuses a malformed checksum manifest', async () => {
    const pkg = load('1a49ce3')
    const legacy = structuredClone(pkg)
    delete legacy.integrity9
    await expect(verifyAttachmentDigests(legacy)).resolves.toBeUndefined()
    await expect(verifyAttachmentDigests({ ...pkg, integrity9: { only: 'x' } })).rejects.toThrow(
      'Invalid attachment integrity manifest',
    )
  })

  it('computes the SHA-256 manifest stored in backups', async () => {
    const pkg = load('1a49ce3')
    expect(await digestAttachments(pkg.assets)).toEqual(pkg.integrity9)
  })

  it('refuses unsafe ids and deep or cyclic data', () => {
    expect(['ok_id-1', '__proto__', 'bad id', 'a'.repeat(101), 7].map(isSafeId)).toEqual([
      true,
      false,
      false,
      false,
      false,
    ])
    expect(isSafeTree({ id: 'ok', child: { id: 'not ok!' } })).toBe(false)
    const cyclic = { a: {} }
    cyclic.a.back = cyclic
    expect(isSafeTree(cyclic)).toBe(false)
    let deep = {}
    const root = deep
    for (let i = 0; i < 120; i++) deep = deep.next = {}
    expect(isSafeTree(root)).toBe(false)
  })

  it('measures base64 data and refuses malformed padding', () => {
    expect(base64ByteLength('data:image/png;base64,AAAA')).toBe(3)
    expect(base64ByteLength('data:image/png;base64,AA==')).toBe(1)
    expect(base64ByteLength('data:image/png;base64,AB==')).toBe(-1)
    expect(base64ByteLength('data:text/plain,hello')).toBe(-1)
    expect(base64ByteLength(42)).toBe(-1)
  })
})
