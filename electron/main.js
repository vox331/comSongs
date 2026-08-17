const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

// ---------------------------------------------------------------------------
// comSongs — Electron main process
// Scans a local folder (default: comSongs) for audio files and serves
// metadata + cover art to the renderer over a safe IPC bridge.
// ---------------------------------------------------------------------------

const AUDIO_EXTENSIONS = new Set(['.mp3', '.flac', '.wav', '.m4a', '.ogg', '.aac', '.wma', '.opus']);
const CONFIG_PATH = path.join(app.getPath('userData'), 'comsongs-config.json');

let mainWindow = null;
let mm = null; // lazy-loaded music-metadata (optional dependency)

function loadConfig() {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function saveConfig(cfg) {
  try {
    fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save config:', err);
  }
}

function defaultMusicFolder() {
  const candidates = [
    path.join(app.getPath('music'), 'comSongs'),
    path.join(os.homedir(), 'comSongs'),
    path.join(app.getPath('documents'), 'comSongs'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[0]; // fall back even if it doesn't exist yet
}

function getMusicFolder() {
  const cfg = loadConfig();
  if (cfg.musicFolder && fs.existsSync(cfg.musicFolder)) return cfg.musicFolder;
  return defaultMusicFolder();
}

function setMusicFolder(folder) {
  const cfg = loadConfig();
  cfg.musicFolder = folder;
  saveConfig(cfg);
}

function walkAudioFiles(dir, depth = 0) {
  let results = [];
  if (depth > 6) return results;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkAudioFiles(full, depth + 1));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (AUDIO_EXTENSIONS.has(ext)) {
        results.push(full);
      }
    }
  }
  return results;
}

function formatDuration(seconds) {
  if (!seconds || !isFinite(seconds)) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function titleFromFilename(filePath) {
  const base = path.basename(filePath, path.extname(filePath));
  const parts = base.split(' - ');
  if (parts.length >= 2) {
    return { title: parts.slice(1).join(' - ').trim(), artist: parts[0].trim() };
  }
  return { title: base.trim(), artist: 'comSongs' };
}

async function readTrackMetadata(filePath) {
  const guess = titleFromFilename(filePath);
  const fallback = {
    path: filePath,
    title: guess.title,
    artist: guess.artist,
    album: '',
    duration: 0,
    durationLabel: '--:--',
    cover: null,
  };

  if (!mm) {
    try {
      mm = require('music-metadata');
    } catch {
      return fallback; // optional dependency not installed — filename-only metadata
    }
  }

  try {
    const meta = await mm.parseFile(filePath, { duration: true, skipCovers: false });
    const common = meta.common || {};
    const format = meta.format || {};

    let cover = null;
    if (common.picture && common.picture.length) {
      const pic = common.picture[0];
      cover = `data:${pic.format};base64,${Buffer.from(pic.data).toString('base64')}`;
    }

    return {
      path: filePath,
      title: common.title || fallback.title,
      artist: common.artist || common.albumartist || fallback.artist,
      album: common.album || '',
      duration: format.duration || 0,
      durationLabel: formatDuration(format.duration),
      cover,
    };
  } catch {
    return fallback;
  }
}

async function scanLibrary(folder) {
  if (!folder || !fs.existsSync(folder)) {
    return { folder: folder || '', tracks: [], error: 'folder-not-found' };
  }
  const files = walkAudioFiles(folder).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  const tracks = [];
  for (const file of files) {
    // eslint-disable-next-line no-await-in-loop
    const meta = await readTrackMetadata(file);
    tracks.push(meta);
  }
  return { folder, tracks };
}

// ---------------------------------------------------------------------------
// Window
// ---------------------------------------------------------------------------

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1040,
    minHeight: 680,
    backgroundColor: '#120E19',
    title: 'comSongs',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  Menu.setApplicationMenu(null);
  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.webContents.on('did-fail-load', (_e, code, desc) => {
    console.error('Renderer failed to load:', code, desc);
  });
  mainWindow.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) console.log('[renderer]', message);
  });

  if (process.env.COMSONGS_DEBUG) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------

ipcMain.handle('comsongs:get-library', async () => {
  try {
    const folder = getMusicFolder();
    return await scanLibrary(folder);
  } catch (err) {
    console.error('get-library failed:', err);
    return { folder: '', tracks: [], error: String(err && err.message || err) };
  }
});

ipcMain.handle('comsongs:rescan', async () => {
  try {
    const folder = getMusicFolder();
    return await scanLibrary(folder);
  } catch (err) {
    console.error('rescan failed:', err);
    return { folder: '', tracks: [], error: String(err && err.message || err) };
  }
});

ipcMain.handle('comsongs:choose-folder', async () => {
  try {
    const win = mainWindow || BrowserWindow.getFocusedWindow() || undefined;
    const result = win
      ? await dialog.showOpenDialog(win, { title: 'Seleziona la cartella comSongs', properties: ['openDirectory'] })
      : await dialog.showOpenDialog({ title: 'Seleziona la cartella comSongs', properties: ['openDirectory'] });
    if (result.canceled || !result.filePaths.length) return null;
    const folder = result.filePaths[0];
    setMusicFolder(folder);
    return await scanLibrary(folder);
  } catch (err) {
    console.error('choose-folder failed:', err);
    throw err;
  }
});

ipcMain.handle('comsongs:get-folder', () => getMusicFolder());
