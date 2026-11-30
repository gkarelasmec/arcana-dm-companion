// Campaign backup packages (src/services/campaignBackup.js), moved out of the legacy engine in step 3. Made-up data
// only. The browser tests cover export and import through the app (tests/e2e/backups.spec.js).
import { describe, expect, it, vi } from 'vitest'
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

  it('leaves out the checksums when Web Crypto is unavailable (a non-secure page)', async () => {
    vi.stubGlobal('crypto', undefined)
    try {
      const p = await createCampaignPackage(madeUpCampaign(), async id => files[id])
      expect(Object.keys(p)).toEqual(['format', 'version', 'campaign', 'assets'])
      expect(Object.keys(p.assets).sort()).toEqual(['map-1', 'sheet-1'])
    } finally {
      vi.unstubAllGlobals()
    }
    expect(globalThis.crypto?.subtle).toBeTruthy()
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

  it('updates the file references of Atmosphere preset layers', async () => {
    const audio = { id: 'audio-1', name: 'Made-up Rain.ogg', size: 3, type: 'audio/ogg' }
    const campaign = madeUpCampaign()
    campaign.library4 = [{ id: 'media-1', kind: 'media', files: [audio] }]
    campaign.presets5 = [
      {
        id: 'preset-1',
        name: 'Made-up Storm',
        layers: [{ file: 'audio-1', media: 'media-1', volume: 40, loop: true }],
      },
    ]
    const p = await createCampaignPackage(campaign, async id => files[id] ?? new Blob(['xyz'], { type: 'audio/ogg' }))
    expect(Object.keys(p.assets).sort()).toEqual(['audio-1', 'map-1', 'sheet-1'])
    const { campaign: imported, attachments } = await readCampaignPackage(JSON.stringify(p), { newId: counter() })
    const newAudioId = imported.library4[0].files[0].id
    expect(newAudioId).not.toBe('audio-1')
    expect(attachments.map(([id]) => id)).toContain(newAudioId)
    expect(imported.presets5[0].layers[0]).toEqual({ file: newAudioId, media: 'media-1', volume: 40, loop: true })
    // Only attachment references change: the preset and the media record keep their IDs.
    expect(imported.presets5[0].id).toBe('preset-1')
    expect(imported.library4[0].id).toBe('media-1')
  })

  it('keeps the ID of a record that only shares it with an attachment', async () => {
    const campaign = madeUpCampaign()
    // Not an attachment: it has no numeric size, so it is not a file reference even though its ID matches one.
    campaign.sessions[0].data.tasks = [{ id: 'map-1', name: 'Made-up task with a colliding ID' }]
    const p = await createCampaignPackage(campaign, async id => files[id])
    const { campaign: imported } = await readCampaignPackage(JSON.stringify(p), { newId: counter() })
    const zero = imported.sessions[0].data
    expect(zero.worldMapFiles[0].id).not.toBe('map-1')
    expect(zero.tasks[0]).toEqual({ id: 'map-1', name: 'Made-up task with a colliding ID' })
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
