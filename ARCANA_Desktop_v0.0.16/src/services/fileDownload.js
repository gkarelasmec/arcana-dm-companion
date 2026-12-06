// Saving a file through the browser's download, moved from the legacy engine in step 3 (downloadBlob).
// The desktop app saves backups and PDFs through its own dialogs instead (see desktop.js).

/** Starts a download of `blob` named `filename`. */
export function downloadFile(blob, filename) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
