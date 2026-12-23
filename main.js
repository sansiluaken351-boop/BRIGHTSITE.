
const { app, BrowserWindow, dialog, ipcMain, session } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const orbitPageUrl = pathToFileURL(path.join(__dirname, 'orbit.html')).href;

function assertOrbitRenderer(event) {
  if (event.sender.getURL() !== orbitPageUrl) {
    throw new Error('This action is only available to Orbit.');
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Orbit AI',
    icon: path.join(__dirname, 'orbit-icon.ico'),
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#080B18',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.loadFile('orbit.html');
}

app.whenReady().then(async () => {
  try {
    await fs.promises.rm(path.join(app.getPath('userData'), 'firebase-session.bin'), { force: true });
  } catch (error) {
    console.error('Could not remove the old Firebase sign-in data:', error);
    dialog.showErrorBox(
      'Orbit AI',
      'Could not remove old sign-in data from this device. Please check the file permissions and restart Orbit.'
    );
  }

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const isAppPage = webContents.getURL() === orbitPageUrl;
    callback(permission === 'media' && isAppPage);
  });
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('window-control', (event, action) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;

  if (action === 'minimize') win.minimize();
  if (action === 'maximize') {
    win.isMaximized() ? win.unmaximize() : win.maximize();
  }
  if (action === 'close') win.close();
});

ipcMain.handle('extract-pdf-text', async (event, bytes) => {
  assertOrbitRenderer(event);
  if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected PDF file bytes.');
  if (bytes.byteLength > 15 * 1024 * 1024) throw new Error('PDF files must be 15 MB or smaller.');

  const { PDFParse } = require('pdf-parse');
  const parser = new PDFParse({ data: bytes });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
});

