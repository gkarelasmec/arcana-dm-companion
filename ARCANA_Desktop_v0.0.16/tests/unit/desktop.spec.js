// The desktop wrapper (src/services/desktop.js) and the browser download (src/services/fileDownload.js), added in
// step 3. The real desktop bridge is covered by the desktop tests (tests/electron).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDesktop, desktop } from '../../src/services/desktop.js'
import { downloadFile } from '../../src/services/fileDownload.js'

describe('desktop', () => {
  afterEach(() => {
    delete globalThis.arcanaDesktop
  })

  it('offers nothing in a browser', () => {
    expect(desktop.has('saveCampaignBackup')).toBe(false)
    expect(desktop.persistenceDiagnostics).toBeUndefined()
    expect(desktop.regionalLocale).toBeUndefined()
    expect(() => desktop.onPrepareClose(() => true)).not.toThrow()
  })

  it('looks the bridge up on each use and passes calls through unchanged', async () => {
    const calls = []
    globalThis.arcanaDesktop = {
      persistenceDiagnostics: true,
      regionalLocale: 'el-GR',
      saveCampaignBackup: async (name, contents) => (calls.push(['save', name, contents]), { status: 'saved' }),
      revealReportPdf: async (id, action) => (calls.push(['reveal', id, action]), true),
      onPrepareClose: handler => calls.push(['close', typeof handler]),
    }
    expect(desktop.has('saveCampaignBackup')).toBe(true)
    expect(desktop.has('exportReportPdf')).toBe(false)
    expect(desktop.persistenceDiagnostics).toBe(true)
    expect(desktop.regionalLocale).toBe('el-GR')
    await expect(desktop.saveCampaignBackup('Made-up Road', '{}')).resolves.toEqual({ status: 'saved' })
    await expect(desktop.revealReportPdf('pdf-1', 'folder')).resolves.toBe(true)
    desktop.onPrepareClose(() => true)
    expect(calls).toEqual([
      ['save', 'Made-up Road', '{}'],
      ['reveal', 'pdf-1', 'folder'],
      ['close', 'function'],
    ])
  })

  it('can wrap a stand-in bridge', () => {
    const stand = createDesktop(() => ({ exportWritingPdf: () => 'saved' }))
    expect(stand.has('exportWritingPdf')).toBe(true)
    expect(stand.exportWritingPdf('<p></p>')).toBe('saved')
  })
})

describe('downloadFile', () => {
  it('downloads the file under its name and releases the URL afterwards', () => {
    vi.useFakeTimers()
    URL.createObjectURL = vi.fn(() => 'blob:made-up')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      expect(this.download).toBe('Made-up Road.arcana')
      expect(this.href).toBe('blob:made-up')
    })
    const blob = new Blob(['{}'], { type: 'application/json' })
    downloadFile(blob, 'Made-up Road.arcana')
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob)
    expect(click).toHaveBeenCalledOnce()
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:made-up')
    click.mockRestore()
    vi.useRealTimers()
  })
})
