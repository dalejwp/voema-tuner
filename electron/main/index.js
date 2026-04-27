'use strict';

const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  powerSaveBlocker,
} = require('electron');
const path = require('path');
const fs = require('fs');

// ─── Serial (inline — optional dep) ──────────────────────────────────────────

let _SerialPort = null;
try { _SerialPort = require('serialport').SerialPort; } catch (_) {}

async function listPorts() {
  if (!_SerialPort) return [];
  try { return await _SerialPort.list(); } catch (e) { return []; }
}

function openPort(portPath, baud, onData) {
  return new Promise((resolve, reject) => {
    if (!_SerialPort) {
      const stub = { _stub: true, isOpen: true,
        write: (_d, _e, cb) => { if (cb) cb(null); },
        close: (cb) => { stub.isOpen = false; if (cb) cb(null); },
        on: () => stub, removeAllListeners: () => stub };
      return resolve(stub);
    }
    const port = new _SerialPort({ path: portPath, baudRate: baud, autoOpen: false });
    port.open((err) => {
      if (err) return reject(err);
      port.on('data', onData);
      resolve(port);
    });
  });
}

function closePort(port) {
  return new Promise((resolve) => {
    if (!port || !port.isOpen || port._stub) return resolve();
    port.removeAllListeners('data');
    port.close(() => resolve());
  });
}

function sendCommand(port, command) {
  return new Promise((resolve, reject) => {
    if (!port) return reject(new Error('No port'));
    if (port._stub) return resolve();
    port.write(command + '\r', 'ascii', (err) => {
      if (err) return reject(err);
      port.drain((e) => e ? reject(e) : resolve());
    });
  });
}

// ─── State ────────────────────────────────────────────────────────────────────

let mainWindow = null;
let activePort = null;
let powerSaveBlockerId = null;

// ─── Window ───────────────────────────────────────────────────────────────────

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    frame: true,
    title: 'VOEMA Tuner',
    backgroundColor: '#0d0d0f',
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      preload: path.join(__dirname, '..', 'preload', 'index.js'),
    },
  });

  // Load renderer — dev uses Vite dev server, prod uses built dist
  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

  if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
    // electron-vite injects VITE_DEV_SERVER_URL automatically; fall back to 5173
    mainWindow.loadURL(devUrl);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', '..', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    // Clean up port if still open
    if (activePort) {
      closePort(activePort).catch(console.error);
      activePort = null;
    }
    // Release power save blocker if active
    if (powerSaveBlockerId !== null) {
      try {
        powerSaveBlocker.stop(powerSaveBlockerId);
      } catch (_) {}
      powerSaveBlockerId = null;
    }
  });
}

// ─── IPC: Serial ─────────────────────────────────────────────────────────────

ipcMain.handle('serial:list', async () => {
  return listPorts();
});

ipcMain.handle('serial:connect', async (_event, portPath, baud) => {
  if (activePort) {
    await closePort(activePort);
    activePort = null;
  }

  activePort = await openPort(portPath, baud ?? 38400, (chunk) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('serial:data', chunk);
    }
  });
});

ipcMain.handle('serial:disconnect', async () => {
  if (activePort) {
    await closePort(activePort);
    activePort = null;
  }
});

ipcMain.handle('serial:send', async (_event, command) => {
  if (!activePort) {
    throw new Error('No active serial port connection');
  }
  await sendCommand(activePort, command);
});

// ─── IPC: ECU File Operations ─────────────────────────────────────────────────

ipcMain.handle('ecu:read-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Open ECU File',
    filters: [
      { name: 'ECU Binary Files', extensions: ['bin', 'rom'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const filePath = result.filePaths[0];
  const buffer = fs.readFileSync(filePath);

  return {
    buffer: Array.from(buffer),
    filePath,
  };
});

ipcMain.handle('ecu:write-file', async (_event, bufferArray) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save ECU File',
    filters: [
      { name: 'ECU Binary Files', extensions: ['bin', 'rom'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });

  if (result.canceled || !result.filePath) {
    return null;
  }

  const buffer = Buffer.from(bufferArray);
  fs.writeFileSync(result.filePath, buffer);

  return { filePath: result.filePath };
});

ipcMain.handle('ecu:backup', async (_event, bufferArray, vehicleInfo) => {
  const docsPath = app.getPath('documents');
  const backupDir = path.join(docsPath, 'VOEMA', 'backups');

  // Ensure backup directory exists
  fs.mkdirSync(backupDir, { recursive: true });

  // Build a human-readable timestamp prefix: 20260427-153012
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const timestamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '-',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');

  // Append vehicle info to the filename if provided
  let vehicleSuffix = '';
  if (vehicleInfo) {
    const parts = [vehicleInfo.make, vehicleInfo.model, vehicleInfo.year].filter(Boolean);
    if (parts.length > 0) {
      vehicleSuffix = '-' + parts.join('-').replace(/[^a-zA-Z0-9_-]/g, '_');
    }
  }

  const fileName = `${timestamp}${vehicleSuffix}.bin`;
  const filePath = path.join(backupDir, fileName);

  const buffer = Buffer.from(bufferArray);
  fs.writeFileSync(filePath, buffer);

  console.log(`[ecu] Backup saved: ${filePath}`);
  return { filePath };
});

// ─── IPC: App Info ────────────────────────────────────────────────────────────

ipcMain.handle('app:version', () => {
  return app.getVersion();
});

ipcMain.handle('app:platform', () => {
  return process.platform;
});

// ─── IPC: Flash Power Lock ────────────────────────────────────────────────────

ipcMain.handle('flash:lock', () => {
  if (powerSaveBlockerId !== null) {
    // Already locked — idempotent
    return;
  }
  powerSaveBlockerId = powerSaveBlocker.start('prevent-app-suspension');
  console.log(`[flash] Power save blocker started (id: ${powerSaveBlockerId})`);
});

ipcMain.handle('flash:unlock', () => {
  if (powerSaveBlockerId === null) {
    return;
  }
  try {
    powerSaveBlocker.stop(powerSaveBlockerId);
    console.log(`[flash] Power save blocker stopped (id: ${powerSaveBlockerId})`);
  } catch (err) {
    console.error('[flash] Failed to stop power save blocker:', err.message);
  }
  powerSaveBlockerId = null;
});

// ─── App Lifecycle ────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    // macOS: re-create window when dock icon is clicked and no windows are open
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // On macOS, apps conventionally stay running until explicitly quit
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  // Cleanly close any open serial port before quitting
  if (activePort) {
    try {
      await closePort(activePort);
    } catch (err) {
      console.error('[app] Error closing port on quit:', err.message);
    }
    activePort = null;
  }

  // Release power save blocker
  if (powerSaveBlockerId !== null) {
    try {
      powerSaveBlocker.stop(powerSaveBlockerId);
    } catch (_) {}
    powerSaveBlockerId = null;
  }
});
