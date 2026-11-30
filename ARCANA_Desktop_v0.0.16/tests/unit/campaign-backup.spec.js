// Campaign backup packages (src/services/campaignBackup.js), moved out of the legacy engine in step 3. Made-up data
// only. The browser tests cover export and import through the app (tests/e2e/backups.spec.js).
import { describe, expect, it } from 'vitest'
import { createCampaignPackage, importedCampaignName, readCampaignPackage } from '../../src/services/campaignBackup.js'

const madeUpCampaign = () => ({
  id: 'campaign-1',
  name: 'Made-up Lantern Road',
  sessions: [
    {
      id: 'zero',
      number: 0,
      status: 'Completed',
      data: {
        worldMapFiles: [{ id: 'map-1', name: 'Road.png', size: 3, type: 'image/png' }],
        members: [{ id: 'pc-1', sheet: [{ id: 'sheet-1', name: 'Sheet.pdf', size: 4, type: 'application/pdf' }] }],
      },
    },
    { id: 'one', number: 1, status: 'Planned', data: { openingSourceId: 'zero', baseRecorded5: 'zero' } },
  ],
})
const files = {
  'map-1': new Blob(['abc'], { type: 'image/png' }),
  'sheet-1': new Blob(['defg'], { type: 'application/pdf' }),
}
const counter = () => {
  let n = 0
  return () => 'new-' + ++n
}

describe('createCampaignPackage', () => {
  it('builds the unchanged package format with every attachment and its checksum', async () => {
    const read = []
    const p = await createCampaignPackage(madeUpCampaign(), async id => (read.push(id), files[id]))
    expect(Object.keys(p)).toEqual(['format', 'version', 'campaign', 'assets', 'integrity9'])
    expect(p).toMatchObject({ format: 'ARCANA-DM', version: 2, campaign: { name: 'Made-up Lantern Road' } })
    expect(read.sort()).toEqual(['map-1', 'sheet-1'])
    expect(p.assets['map-1']).toBe('data:image/png;base64,YWJj')
    expect(Object.keys(p.integrity9).sort()).toEqual(['map-1', 'sheet-1'])
    expect(p.integrity9['map-1']).toMatch(/^[0-9a-f]{64}$/)
  })

  it('refuses a campaign whose attachment is missing', async () => {
    await expect(createCampaignPackage(madeUpCampaign(), async () => undefined)).rejects.toThrow(
      /^Missing attachment (map-1|sheet-1)$/,
    )
  })
})

describe('readCampaignPackage', () => {
  it('reads an exported package with new IDs and updated references', async () => {
    const p = await createCampaignPackage(madeUpCampaign(), async id => files[id])
    const { campaign, attachments, checksumsVerified } = await readCampaignPackage(JSON.stringify(p), {
      newId: counter(),
    })
    expect(checksumsVerified).toBe(true)
    expect(campaign.id).toBe('new-1')
    expect(campaign.sessions.map(s => s.id)).toEqual(['new-2', 'new-3'])
    expect(campaign.sessions[1].data).toEqual({ openingSourceId: 'new-2', baseRecorded5: 'new-2' })
    const zero = campaign.sessions[0].data
    const stored = new Map()
    for (const [id, blob] of attachments) stored.set(id, await blob.text())
    expect([...stored.keys()].sort()).toEqual(['new-4', 'new-5'])
    expect(zero.worldMapFiles[0].name).toBe('Road.png')
    expect(stored.get(zero.worldMapFiles[0].id)).toBe('abc')
    expect(stored.get(zero.members[0].sheet[0].id)).toBe('defg')
    // Only attachments get new IDs, not other records.
    expect(zero.members[0].id).toBe('pc-1')
  })

  it('accepts an older package without checksums', async () => {
    const p = await createCampaignPackage(madeUpCampaign(), async id => files[id])
    delete p.integrity9
    const { checksumsVerified } = await readCampaignPackage(JSON.stringify(p), { newId: counter() })
    expect(checksumsVerified).toBe(false)
  })

  it('refuses invalid packages and changed attachments', async () => {
    await expect(readCampaignPackage('{"format":"OTHER"}', { newId: counter() })).rejects.toThrow(
      'Invalid or unsupported campaign package',
    )
    const p = await createCampaignPackage(madeUpCampaign(), async id => files[id])
    p.assets['map-1'] = 'data:image/png;base64,eHl6'
    await expect(readCampaignPackage(JSON.stringify(p), { newId: counter() })).rejects.toThrow(
      'Attachment integrity mismatch: map-1',
    )
  })
})

describe('importedCampaignName', () => {
  it('keeps a free name and marks a taken one, ignoring case and surrounding spaces', () => {
    expect(importedCampaignName('Made-up Road', ['Other'])).toBe('Made-up Road')
    expect(importedCampaignName('Made-up Road', [' made-up road '])).toBe('Made-up Road (Imported)')
    expect(importedCampaignName('Made-up Road', ['Made-up Road', 'MADE-UP ROAD (IMPORTED)'])).toBe(
      'Made-up Road (Imported 2)',
    )
    expect(importedCampaignName('', [])).toBe('Imported campaign')
    expect(importedCampaignName('Λυχνάρι', ['λυχνάρι'])).toBe('Λυχνάρι (Imported)')
  })
})
