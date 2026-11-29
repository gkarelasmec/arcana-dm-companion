// The sample packages, and the comparison used to check that an import and export lose nothing.
import { expect } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const campaignName = 'Lantern Coast · Φάρος 🕯'

export const samples = [
  { name: 'hotfix7', attachments: 4 },
  { name: 'aa42808', attachments: 5 },
  { name: '1a49ce3', attachments: 5 },
]

export const samplePath = file => fileURLToPath(new URL(file, import.meta.url))
export const readSample = file => JSON.parse(readFileSync(samplePath(file), 'utf8'))

export const digest = text => createHash('sha256').update(text).digest('hex')

// Importing gives the campaign, its sessions and its attachments new IDs. Everything else must come back unchanged.
// Returns the old-to-new ID map.
export function expectSameCampaign(source, restored) {
  const renamed = new Set([
    source.campaign.id,
    ...source.campaign.sessions.map(s => s.id),
    ...Object.keys(source.assets),
  ])
  const ids = new Map()
  const differences = []

  function compare(before, after, path) {
    if (before && after && typeof before === 'object' && typeof after === 'object') {
      for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
        const at = `${path}.${key}`
        if (!(key in after)) differences.push(`missing ${at}`)
        else if (!(key in before)) {
          // A world map keeps its first ID as `mapId`, so location links survive the new attachment ID.
          if (!(key === 'mapId' && after[key] === before.id)) differences.push(`added ${at}`)
        } else compare(before[key], after[key], at)
      }
    } else if (before !== after) {
      if (!renamed.has(before) || (ids.has(before) && ids.get(before) !== after)) differences.push(`changed ${path}`)
      else ids.set(before, after)
    }
  }

  compare(source.campaign, restored.campaign, 'campaign')
  expect(differences).toEqual([])

  expect(restored.format).toBe('ARCANA-DM')
  expect(restored.version).toBe(2)
  expect(ids.get(source.campaign.id), 'the campaign gets a new ID').toBeTruthy()
  expect(new Set(ids.values()).size, 'new IDs are unique').toBe(ids.size)
  expect(Object.keys(restored.assets)).toHaveLength(Object.keys(source.assets).length)
  for (const [oldId, content] of Object.entries(source.assets)) {
    expect(restored.assets[ids.get(oldId)], `attachment ${oldId}`).toBe(content)
  }
  expect(restored.integrity9).toEqual(
    Object.fromEntries(Object.entries(restored.assets).map(([id, content]) => [id, digest(content)])),
  )
  return ids
}
