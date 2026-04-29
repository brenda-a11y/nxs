// Entry point para empacotamento Electron — roda o app Next em modo standalone.
const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow = null;
let nextServer = null;
const PORT = 3535;

function startNextServer() {
  const serverPath = path.join(__dirname, '.next', 'standalone', 'server.js');
  nextServer = spawn(process.execPath, [serverPath], {
    env: { ...process.env, PORT: String(PORT), NODE_ENV: 'production' },
    stdio: 'inherit',
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1024, minHeight: 700,
    title: 'NexusERP PDV',
    backgroundColor: '#0a0e1a',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadURL('http://localhost:' + PORT);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

app.whenReady().then(() => {
  startNextServer();
  setTimeout(createWindow, 1500);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => {
  if (nextServer) nextServer.kill();
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('print-raw', async (_e, bytes) => {
  // TODO: integrar node-thermal-printer ou escpos
  return { ok: true, simulated: true };
});

ipcMain.handle('open-drawer', async () => ({ ok: true, simulated: true }));

ipcMain.handle('save-dialog', async (_e, defaultPath) => {
  return dialog.showSaveDialog(mainWindow, { defaultPath });
});
