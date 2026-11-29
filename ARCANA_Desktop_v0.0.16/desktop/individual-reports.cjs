const { extname, basename } = require('node:path');
const { writeAtomic } = require('./report-pdf.cjs');

function registerIndividualReportExport({ ipcMain, dialog, authorizedWindow, saveFile = writeAtomic }) {
  let busy = false;
  ipcMain.handle('arcana:export-individual-reports', async (event, bytes) => {
    const parent = authorizedWindow(event);
    if (!parent || busy || !(bytes instanceof Uint8Array) || bytes.length < 22 || bytes.length > 32 * 1024 * 1024 ||
        bytes[0] !== 0x50 || bytes[1] !== 0x4b || bytes[2] !== 3 || bytes[3] !== 4) return { status: 'error' };
    busy = true;
    try {
      const { canceled, filePath } = await dialog.showSaveDialog(parent, {
        title: 'Save Individual Character Reports',
        defaultPath: 'ARCANA Individual Character Reports.zip',
        filters: [{ name: 'ZIP archive', extensions: ['zip'] }],
      });
      if (canceled || !filePath) return { status: 'canceled' };
      if (!authorizedWindow(event) || extname(filePath).toLowerCase() !== '.zip') return { status: 'error' };
      await saveFile(filePath, bytes);
      return { status: 'saved', filename: basename(filePath) };
    } catch {
      return { status: 'error' };
    } finally {
      busy = false;
    }
  });
}

module.exports = { registerIndividualReportExport };
