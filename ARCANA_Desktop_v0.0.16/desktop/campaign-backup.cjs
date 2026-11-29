const { basename, extname } = require('node:path');
const { randomUUID } = require('node:crypto');
const { writeAtomic } = require('./report-pdf.cjs');

function registerCampaignBackup({ ipcMain, dialog, shell, authorizedWindow, saveFile = writeAtomic }) {
  let busy = false;
  let receipt;
  ipcMain.handle('arcana:save-campaign-backup', async (event, name, contents) => {
    const parent = authorizedWindow(event);
    if (!parent || busy || typeof name !== 'string' || typeof contents !== 'string' ||
        !contents || Buffer.byteLength(contents) > 300_000_000) return { status: 'error' };
    busy = true;
    try {
      const defaultPath = (name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 120) || 'Campaign') + '.arcana';
      const { canceled, filePath } = await dialog.showSaveDialog(parent, {
        title: 'Export Private Campaign Backup', defaultPath,
        filters: [{ name: 'ARCANA campaign backup', extensions: ['arcana'] }],
      });
      if (canceled || !filePath) return { status: 'canceled' };
      if (!authorizedWindow(event) || extname(filePath).toLowerCase() !== '.arcana') return { status: 'error' };
      await saveFile(filePath, contents);
      receipt = { id: randomUUID(), sender: event.sender, filePath };
      return { status: 'saved', id: receipt.id, filename: basename(filePath), savedAt: new Date().toISOString() };
    } catch {
      return { status: 'error' };
    } finally {
      busy = false;
    }
  });

  ipcMain.handle('arcana:reveal-campaign-backup', (event, id) => {
    if (!authorizedWindow(event) || !receipt || receipt.sender !== event.sender || receipt.id !== id) return false;
    try {
      shell.showItemInFolder(receipt.filePath);
      return true;
    } catch {
      return false;
    }
  });
}
module.exports = { registerCampaignBackup };
