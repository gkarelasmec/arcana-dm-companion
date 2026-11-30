// The one place the app talks to the desktop shell. `desktop/preload.cjs` exposes `window.arcanaDesktop` in the
// desktop app; in a browser it doesn't exist. Every call goes through here, so features don't read the global.
// The bridge is looked up on each use, as the code it replaces did.
//
// In a browser: `has()` is false, the settings are undefined, and `onPrepareClose` does nothing. The other calls are
// for the desktop only; check `has()` first, as before.

/** @param {() => any} [bridge] returns the desktop bridge, or undefined in a browser */
export function createDesktop(bridge = () => globalThis.arcanaDesktop) {
  return {
    /** True when the desktop app offers this call or setting. */
    has: name => Boolean(bridge()?.[name]),
    /** Whether the desktop app was started with persistence diagnostics on. */
    get persistenceDiagnostics() {
      return bridge()?.persistenceDiagnostics
    },
    /** The operating system's regional format, such as `en-GB`. */
    get regionalLocale() {
      return bridge()?.regionalLocale
    },
    saveCampaignBackup: (name, contents) => bridge().saveCampaignBackup(name, contents),
    revealCampaignBackup: id => bridge().revealCampaignBackup(id),
    exportWritingPdf: html => bridge().exportWritingPdf(html),
    exportIndividualReports: bytes => bridge().exportIndividualReports(bytes),
    exportReportPdf: html => bridge().exportReportPdf(html),
    revealReportPdf: (id, action) => bridge().revealReportPdf(id, action),
    /** Registers the check the desktop app runs before closing; the handler resolves true when it may close. */
    onPrepareClose: handler => bridge()?.onPrepareClose(handler),
  }
}

export const desktop = createDesktop()
