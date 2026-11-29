const { writeFile, rename, unlink } = require('node:fs/promises');
const { basename, dirname, extname, join } = require('node:path');
const { randomUUID } = require('node:crypto');

async function writeAtomic(filePath, pdf) {
  const temporary = join(dirname(filePath), `.arcana-${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, pdf, { flag: 'wx' });
    await rename(temporary, filePath);
  } finally {
    await unlink(temporary).catch(() => {});
  }
}

function registerReportPdf({ ipcMain, BrowserWindow, dialog, shell, authorizedWindow, saveFile = writeAtomic }) {
  let busy = false;
  let receipt;

  ipcMain.handle('arcana:export-report-pdf', async (event, html, edition) => {
    const parent = authorizedWindow(event);
    if (!parent || busy || typeof html !== 'string' || Buffer.byteLength(html, 'utf8') > 1_400_000) {
      return { status: 'error' };
    }
    const writing = edition === 'writing';
    busy = true;
    let renderer;
    try {
      const { canceled, filePath } = await dialog.showSaveDialog(parent, {
        title: writing ? 'Export Private Manuscript PDF' : 'Export Session Zero PDF',
        defaultPath: writing ? 'ARCANA Private Manuscript.pdf' : 'ARCANA Session Zero Report.pdf',
        filters: [{ name: 'PDF document', extensions: ['pdf'] }],
      });
      if (canceled || !filePath) return { status: 'canceled' };
      if (extname(filePath).toLowerCase() !== '.pdf' || !authorizedWindow(event)) return { status: 'error' };

      renderer = new BrowserWindow({
        show: false,
        webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false },
      });
      renderer.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      renderer.webContents.on('will-navigate', navigation => navigation.preventDefault());
      renderer.webContents.on('will-redirect', navigation => navigation.preventDefault());
      const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src ${writing ? 'data:' : "'none'"}; base-uri 'none'; form-action 'none'">`;
      const document = html.replace('<head>', '<head>' + policy);
      if (document === html) return { status: 'error' };
      await renderer.loadURL('data:text/html;charset=utf-8;base64,' + Buffer.from(document).toString('base64'));
      const pdf = await renderer.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
      if (!authorizedWindow(event) || pdf.subarray(0, 5).toString() !== '%PDF-') return { status: 'error' };
      await saveFile(filePath, pdf);
      receipt = { id: randomUUID(), filePath, sender: event.sender };
      return { status: 'saved', id: receipt.id, filename: basename(filePath) };
    } catch {
      return { status: 'error' };
    } finally {
      if (renderer && !renderer.isDestroyed()) renderer.destroy();
      busy = false;
    }
  });

  ipcMain.handle('arcana:reveal-report-pdf', async (event, id, action) => {
    if (!authorizedWindow(event) || !receipt || receipt.id !== id || receipt.sender !== event.sender) return false;
    try {
      if (action === 'open') return (await shell.openPath(receipt.filePath)) === '';
      if (action !== 'folder') return false;
      shell.showItemInFolder(receipt.filePath);
      return true;
    } catch {
      return false;
    }
  });
}

module.exports = { registerReportPdf, writeAtomic };
