const { app, BrowserWindow, ipcMain, dialog, globalShortcut, screen } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let previewWindow;
const stateFile = path.join(app.getPath('userData'), 'window-state.json');

// --- Funções de persistência ---
function loadWindowState() {
  try { return JSON.parse(fs.readFileSync(stateFile)); }
  catch { return { width: 800, height: 600 }; }
}

function saveWindowState() {
  if (!mainWindow) return;
  fs.writeFileSync(stateFile, JSON.stringify(mainWindow.getBounds()));
}

// --- Criar janela principal ---
function createMainWindow() {
  const state = loadWindowState();
  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');

  mainWindow.on('move', saveWindowState);
  mainWindow.on('resize', () => {
    saveWindowState();
    mainWindow.webContents.send('window-state-updated', mainWindow.getBounds());
  });

  mainWindow.on('closed', () => mainWindow = null);
}

// --- Função para abrir/fechar preview ---
function togglePreview() {
  if (previewWindow) {
    previewWindow.close();
    previewWindow = null;
  } else {
    previewWindow = new BrowserWindow({
      width: 300,
      height: 200,
      alwaysOnTop: true,
      frame: false,
      webPreferences: { preload: path.join(__dirname, 'preload.js') }
    });

    previewWindow.loadFile('preview.html').then(() => {
      if (mainWindow.currentImage) {
        previewWindow.webContents.send('load-preview', mainWindow.currentImage);
      }
    });

    previewWindow.on('closed', () => previewWindow = null);
  }
}

// --- App pronto ---
app.whenReady().then(() => {
  createMainWindow();

  // Atalho preview
  globalShortcut.register('Ctrl+Shift+P', () => togglePreview());

  // Atalhos de encaixe/centralização
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  globalShortcut.register('Ctrl+Alt+Left', () => mainWindow.setBounds({ x:0, y:0, width: width/2, height }));
  globalShortcut.register('Ctrl+Alt+Right', () => mainWindow.setBounds({ x: width/2, y:0, width: width/2, height }));
  globalShortcut.register('Ctrl+Alt+Up', () => {
    const w = Math.floor(width*2/3);
    const h = Math.floor(height*2/3);
    mainWindow.setBounds({ x: (width-w)/2, y: (height-h)/2, width: w, height: h });
  });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

// --- IPC Fire-and-forget ---
ipcMain.on('windowControls.minimize', () => mainWindow.minimize());
ipcMain.on('windowControls.maximizeRestore', () => mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize());
ipcMain.on('windowControls.close', () => mainWindow.close());

// --- IPC Request/Response ---
ipcMain.handle('windowControls.openImage', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    filters: [{ name: 'Images', extensions: ['jpg','jpeg','png','gif'] }],
    properties: ['openFile']
  });
  if (canceled) return null;

  const imagePath = filePaths[0];
  const data = fs.readFileSync(imagePath);
  const { size } = fs.statSync(imagePath);

  mainWindow.currentImage = imagePath; // guarda caminho para pré-visualização

  // Atualiza preview se já estiver aberta
  if (previewWindow) previewWindow.webContents.send('load-preview', imagePath);

  return {
    path: imagePath,
    name: path.basename(imagePath),
    size,
    base64: data.toString('base64')
  };
});
