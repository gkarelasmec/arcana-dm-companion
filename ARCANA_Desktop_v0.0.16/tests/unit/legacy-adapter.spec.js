// The temporary adapter (src/legacy/adapter.js): the engine reaches stores only through it, and gets the same store
// instances as Vue components, from the shared Pinia in src/designSystem.js.
import { describe, expect, it } from 'vitest'
import { pinia } from '../../src/designSystem.js'
import { campaignsForEngine, connectEngine, storageForEngine } from '../../src/legacy/adapter.js'
import { connectEngine as registerEntries } from '../../src/legacy/engineEntries.js'
import { useCampaignsStore } from '../../src/stores/campaigns.js'
import { useStorageStore } from '../../src/stores/storage.js'

describe('legacy adapter', () => {
  it("gives the engine the shared Pinia's storage store", () => {
    expect(storageForEngine()).toBe(useStorageStore(pinia))
    expect(storageForEngine()).toBe(storageForEngine())
  })

  it("gives the engine the shared Pinia's campaigns store", () => {
    expect(campaignsForEngine()).toBe(useCampaignsStore(pinia))
    expect(campaignsForEngine()).toBe(campaignsForEngine())
  })

  it('passes the engine entry points to the registry the stores call', () => {
    expect(connectEngine).toBe(registerEntries)
  })
})
