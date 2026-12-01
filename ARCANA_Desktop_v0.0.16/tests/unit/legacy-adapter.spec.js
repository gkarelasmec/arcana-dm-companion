// The temporary adapter (src/legacy/adapter.js): the engine reaches stores only through it, and gets the same store
// instances as Vue components, from the shared Pinia in src/designSystem.js.
import { describe, expect, it } from 'vitest'
import { pinia } from '../../src/designSystem.js'
import { storageForEngine } from '../../src/legacy/adapter.js'
import { useStorageStore } from '../../src/stores/storage.js'

describe('legacy adapter', () => {
  it("gives the engine the shared Pinia's storage store", () => {
    expect(storageForEngine()).toBe(useStorageStore(pinia))
    expect(storageForEngine()).toBe(storageForEngine())
  })
})
