'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, shell, net, screen } = require('electron');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const crypto = require('node:crypto');
const netSocket = require('node:net');
const path = require('node:path');
const os = require('node:os');

app.setName('Lumen');

const APP_DIR = __dirname;
const APP_SERVER_DIR = path.join(APP_DIR, 'app');
const SERVER_FILE = path.join(APP_SERVER_DIR, 'server.js');
const ICON_PATH = path.join(APP_DIR, 'build', 'icon.ico');
const INTEGRITY_MANIFEST_PATH = path.join(APP_DIR, 'build', 'integrity.json');
const INTEGRITY_PUBLIC_KEY_PATH = path.join(APP_DIR, 'build', 'integrity-public.pem');
const OLLAMA_URL = 'http://127.0.0.1:11434';
const OLLAMA_SETUP_URL = 'https://ollama.com/download/OllamaSetup.exe';

function resolveAppFile(relative) {
  const clean = String(relative || '').replace(/\\/g, '/');
  const full = path.resolve(APP_DIR, clean);
  if (full !== APP_DIR && !full.startsWith(APP_DIR + path.sep)) {
    throw new Error('Путь за пределами приложения: ' + clean);
  }
  return full;
}

function verifyAppIntegrity() {
  if (process.env.LUMEN_SKIP_INTEGRITY === '1') return { ok: true, skipped: true, errors: [] };
  const errors = [];
  try {
    if (!fs.existsSync(INTEGRITY_MANIFEST_PATH) || !fs.existsSync(INTEGRITY_PUBLIC_KEY_PATH)) {
      return { ok: false, errors: ['Файлы защиты целостности отсутствуют.'] };
    }
    const raw = JSON.parse(fs.readFileSync(INTEGRITY_MANIFEST_PATH, 'utf8'));
    const manifest = raw && raw.manifest;
    const signature = raw && raw.signature;
    if (!manifest || !signature || !manifest.files || typeof manifest.files !== 'object') {
      return { ok: false, errors: ['Манифест целостности повреждён.'] };
    }
    const publicKey = crypto.createPublicKey(fs.readFileSync(INTEGRITY_PUBLIC_KEY_PATH, 'utf8'));
    const payload = Buffer.from(JSON.stringify(manifest), 'utf8');
    const signatureOk = crypto.verify(null, payload, publicKey, Buffer.from(String(signature), 'base64'));
    if (!signatureOk) {
      return { ok: false, errors: ['Подпись приложения недействительна: приложение изменено.'] };
    }
    for (const [relative, expected] of Object.entries(manifest.files)) {
      try {
        const full = resolveAppFile(relative);
        if (!fs.existsSync(full)) {
          errors.push(`Отсутствует файл: ${relative}`);
          continue;
        }
        const actual = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
        if (actual !== expected) errors.push(`Изменён файл: ${relative}`);
      } catch (err) {
        errors.push(`Ошибка проверки ${relative}: ${err.message}`);
      }
    }
  } catch (err) {
    errors.push(`Проверка целостности не удалась: ${err.message}`);
  }
  return { ok: errors.length === 0, errors };
}

const UPDATE_REPO = process.env.LUMEN_UPDATE_REPO || 'lumen-assistant/Lumen';
const UPDATE_API = process.env.LUMEN_UPDATE_API
  || `https://api.github.com/repos/${UPDATE_REPO}/releases/latest`;

const CURRENT_VERSION = app.getVersion();

const MODEL_CATALOG = [
  { id: 'qwen2.5:3b', label: 'Lumen Yoko 1.0', size: '1,9 ГБ', required: true },
  { id: 'qwen2.5:7b', label: 'Lumen Yoko 1.1', size: '4,7 ГБ', required: false },
  { id: 'qwen2.5:14b', label: 'Lumen Yoko 1.2–2.0', size: '9,0 ГБ', required: false },
  { id: 'qwen2.5-coder:3b', label: 'Lumen Code', size: '1,9 ГБ', required: true },
  { id: 'qwen2.5vl:3b', label: 'Зрение (фото и скриншоты)', size: '3,2 ГБ', required: true },
  { id: 'bge-m3', label: 'Поиск по документам', size: '1,2 ГБ', required: true },
];
const REQUIRED_MODELS = MODEL_CATALOG.filter((model) => model.required);
let ollamaInstalling = false;

let dataDir = '';
let serverProcess = null;
let serverPort = null;
let serverReady = false;
let cloudProcess = null;
let cloudPort = null;
let mainWindow = null;
let setupWindow = null;
let pullProcess = null;
let pulling = false;
let quitting = false;
let ollamaEnsurePromise = null;
let updateChecking = false;

const CLOUD_DIR = path.join(APP_DIR, 'cloud');
const CLOUD_SERVER_FILE = path.join(CLOUD_DIR, 'server.js');
const CLOUD_DEFAULT_PORT = Number(process.env.LUMEN_CLOUD_PORT || 8790);
const CLOUD_READY_FILE = path.join(os.tmpdir(), `lumen-cloud-ready-${process.pid}.json`);

async function cloudPortListening(port) {
  return new Promise((resolve) => {
    const socket = netSocket.connect({ host: '127.0.0.1', port }, () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
    socket.setTimeout(600, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function startCloudBackend() {
  if (!fs.existsSync(CLOUD_SERVER_FILE)) return;
  let port = CLOUD_DEFAULT_PORT;
  if (await cloudPortListening(port)) {
    return;
  }
  try {
    fs.rmSync(CLOUD_READY_FILE, { force: true });
  } catch {}
  cloudProcess = spawn(process.execPath, [CLOUD_SERVER_FILE], {
    cwd: CLOUD_DIR,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      LUMEN_CLOUD_HOST: '127.0.0.1',
      LUMEN_CLOUD_PORT: String(port),
      LUMEN_CLOUD_DATA: path.join(dataDir, 'cloud-data.json'),
      LUMEN_CLOUD_READY_FILE: CLOUD_READY_FILE,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  cloudProcess.stdout.on('data', (chunk) => process.stdout.write(`[cloud] ${chunk}`));
  cloudProcess.stderr.on('data', (chunk) => process.stderr.write(`[cloud] ${chunk}`));
  cloudProcess.on('error', () => {});
  cloudProcess.on('exit', () => {
    cloudProcess = null;
  });
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (await cloudPortListening(port)) {
      cloudPort = port;
      return;
    }
    await delay(120);
  }
  cloudPort = null;
}

async function stopCloudBackend() {
  if (cloudProcess) {
    try { cloudProcess.kill(); } catch {}
    cloudProcess = null;
  }
  try {
    fs.rmSync(CLOUD_READY_FILE, { force: true });
  } catch {}
}



const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getOllamaModels() {
  try {
    const response = await fetchWithTimeout(`${OLLAMA_URL}/api/tags`, 2200);
    if (!response.ok) return null;
    const data = await response.json();
    return Array.isArray(data.models)
      ? data.models.map((model) => model.name || model.model || '').filter(Boolean)
      : [];
  } catch {
    return null;
  }
}

function findOllamaCli() {
  const local = path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Ollama', 'ollama.exe');
  if (fs.existsSync(local)) return local;
  const result = spawnSync('where', ['ollama'], { windowsHide: true, encoding: 'utf8' });
  if (result.status === 0) {
    const first = String(result.stdout || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)[0];
    if (first) return first;
  }
  return null;
}

async function ensureOllamaRunning() {
  if (await getOllamaModels()) return true;
  if (ollamaEnsurePromise) return ollamaEnsurePromise;

  ollamaEnsurePromise = (async () => {
    const cli = findOllamaCli();
    if (!cli) return false;
    try {
      const child = spawn(cli, ['serve'], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.unref();
    } catch {
      return false;
    }
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await delay(500);
      if (await getOllamaModels()) return true;
    }
    return false;
  })();

  try {
    return await ollamaEnsurePromise;
  } finally {
    ollamaEnsurePromise = null;
  }
}

function normalizeModelName(name) {
  const value = String(name || '').trim();
  if (!value) return '';
  return value.includes(':') ? value : `${value}:latest`;
}

async function checkSetup() {
  const installed = await getOllamaModels();
  const names = new Set(Array.isArray(installed) ? installed.map(normalizeModelName) : []);
  const models = MODEL_CATALOG.map((model) => ({
    ...model,
    present: names.has(normalizeModelName(model.id)),
  }));
  const requiredReady = models.filter((model) => model.required).every((model) => model.present);
  return {
    ollama: Array.isArray(installed),
    models,
    ready: Array.isArray(installed) && requiredReady,
  };
}

function ensureDataDir() {
  dataDir = app.getPath('userData');
  fs.mkdirSync(dataDir, { recursive: true });
  const configTarget = path.join(dataDir, 'config.json');
  if (!fs.existsSync(configTarget)) {
    fs.copyFileSync(path.join(APP_SERVER_DIR, 'config.json'), configTarget);
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = netSocket.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (serverProcess && serverProcess.exitCode !== null) {
      throw new Error('Локальный сервер завершился при запуске.');
    }
    try {
      const response = await fetchWithTimeout(`http://127.0.0.1:${serverPort}/api/state`, 900);
      if (response.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error('Локальный сервер не ответил. Попробуйте перезапустить приложение.');
}

async function startBackend() {
  serverPort = await getFreePort();
  serverProcess = spawn(process.execPath, [SERVER_FILE], {
    cwd: APP_SERVER_DIR,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      LUMEN_DATA_DIR: dataDir,
      LUMEN_HOST: '127.0.0.1',
      LUMEN_PORT: String(serverPort),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  serverProcess.stdout.on('data', (chunk) => process.stdout.write(`[server] ${chunk}`));
  serverProcess.stderr.on('data', (chunk) => process.stderr.write(`[server] ${chunk}`));
  serverProcess.on('error', (error) => {
    if (!quitting) dialog.showErrorBox('Ошибка запуска', error.message);
  });
  serverProcess.on('exit', (code) => {
    if (!quitting && code !== 0) {
      dialog.showErrorBox(
        'Люмен остановлен',
        `Локальный сервер завершился с кодом ${code}. Перезапустите приложение.`,
      );
    }
  });

  await waitForServer();
  serverReady = true;
}

function parseVersion(value) {
  const digits = String(value || '').replace(/^v/i, '').split(/[.+-]/).slice(0, 3);
  return [0, 1, 2].map((index) => {
    const number = Number.parseInt(digits[index], 10);
    return Number.isFinite(number) ? number : 0;
  });
}

function isNewerVersion(remote, current) {
  const next = parseVersion(remote);
  const now = parseVersion(current);
  for (let index = 0; index < 3; index += 1) {
    if (next[index] > now[index]) return true;
    if (next[index] < now[index]) return false;
  }
  return false;
}

async function fetchLatestRelease() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(UPDATE_API, {
      signal: controller.signal,
      headers: {
        'User-Agent': `Lumen/${CURRENT_VERSION}`,
        Accept: 'application/vnd.github+json',
      },
    });
    if (!response.ok) throw new Error(`GitHub ответил кодом ${response.status}.`);
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Сервер обновлений не ответил вовремя.');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function updateWindowHtml(version) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
    html,body{margin:0;height:100%}
    body{background:#0c0f17;color:#eceef6;font-family:"Segoe UI",Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:0 26px;box-sizing:border-box}
    h1{font-size:14px;font-weight:600;margin:0}
    .bar{width:100%;height:6px;border-radius:99px;background:#1a2030;overflow:hidden}
    .bar i{display:block;height:100%;width:0%;background:linear-gradient(90deg,#7c6cff,#22d3ee);transition:width .15s}
    p{margin:0;font-size:11.5px;color:#8a90a6}
  </style></head><body>
    <h1>Обновление Люмена ${version}</h1>
    <div class="bar"><i id="fill"></i></div>
    <p id="label">Скачиваю установщик…</p>
  </body></html>`;
}

function setUpdateProgress(win, percent, label) {
  if (!win || win.isDestroyed()) return;
  const script = `(() => {
    const fill = document.getElementById('fill');
    const label = document.getElementById('label');
    if (fill) fill.style.width = '${Math.max(0, Math.min(100, percent))}%';
    if (label) label.textContent = ${JSON.stringify(String(label || ''))};
  })()`;
  win.webContents.executeJavaScript(script).catch(() => {});
}

function downloadUpdateAsset(url, target, onProgress) {
  return new Promise((resolve, reject) => {
    const request = net.request({ url, redirect: 'follow' });
    request.on('response', (response) => {
      if (response.statusCode !== 200) {
        response.on('data', () => {});
        response.on('end', () => reject(new Error(`Установщик не скачался: код ${response.statusCode}.`)));
        return;
      }
      const total = Number(response.headers['content-length'] || 0);
      const file = fs.createWriteStream(target);
      let received = 0;
      let lastReport = 0;
      let failed = false;
      const fail = (error) => {
        if (failed) return;
        failed = true;
        try { file.destroy(); } catch {}
        reject(error);
      };
      file.on('error', fail);
      response.on('data', (chunk) => {
        if (failed) return;
        received += chunk.length;
        // Ждём реальной записи в файл: если диск не успевает, поток просто притормозит,
        // а не накопит сотни мегабайт в памяти.
        if (!file.write(chunk)) {
          response.pause();
          file.once('drain', () => { if (!failed) response.resume(); });
        }
        const now = Date.now();
        if (now - lastReport > 150) {
          lastReport = now;
          onProgress(received, total);
        }
      });
      response.on('error', fail);
      response.on('aborted', () => fail(new Error('Загрузка прервалась — проверь соединение.')));
      response.on('end', () => {
        if (failed) return;
        onProgress(received, total);
        file.end(() => resolve(target));
      });
    });
    request.on('error', reject);
    request.end();
  });
}

async function downloadUpdateAssetParallel(url, target, onProgress) {
  const PARTS = 6;
  const CHUNK = 4 * 1024 * 1024;
  // Проверяем, поддерживает ли сервер докачку по частям.
  const head = await new Promise((resolve) => {
    let done = false;
    const finish = (value) => { if (!done) { done = true; resolve(value); } };
    try {
      const req = net.request({ url, method: 'HEAD', redirect: 'follow' });
      req.on('response', (res) => {
        res.on('data', () => {});
        finish({
          status: res.statusCode,
          size: Number(res.headers['content-length'] || 0),
          ranges: String(res.headers['accept-ranges'] || '').toLowerCase().includes('bytes'),
        });
      });
      req.on('error', () => finish({ status: 0, size: 0, ranges: false }));
      req.end();
      setTimeout(() => finish({ status: 0, size: 0, ranges: false }), 5000);
    } catch {
      finish({ status: 0, size: 0, ranges: false });
    }
  });

  if (!head.ranges || !head.size || head.size < CHUNK * 2) {
    return downloadUpdateAsset(url, target, onProgress);
  }

  const total = head.size;
  const partCount = Math.min(PARTS, Math.ceil(total / CHUNK));
  const partSize = Math.ceil(total / partCount);
  const buffers = new Array(partCount).fill(null).map(() => []);
  const received = new Array(partCount).fill(0);
  let lastReport = 0;

  const report = () => {
    const now = Date.now();
    if (now - lastReport > 100) {
      lastReport = now;
      onProgress(received.reduce((sum, value) => sum + value, 0), total);
    }
  };

  const fetchRange = (index) => new Promise((resolve, reject) => {
    const start = index * partSize;
    const end = Math.min(total - 1, start + partSize - 1);
    let attempts = 0;
    const attempt = () => {
      attempts += 1;
      const request = net.request({
        url,
        method: 'GET',
        redirect: 'follow',
        headers: { Range: `bytes=${start}-${end}` },
      });
      request.on('response', (response) => {
        if (response.statusCode !== 206) {
          response.on('data', () => {});
          response.on('end', () => reject(new Error(`Сервер не отдал часть файла (код ${response.statusCode}).`)));
          return;
        }
        const chunks = [];
        let size = 0;
        response.on('data', (chunk) => {
          chunks.push(chunk);
          size += chunk.length;
          received[index] = size;
          report();
        });
        response.on('error', reject);
        response.on('end', () => {
          if (size !== end - start + 1) return reject(new Error('Часть файла скачалась не полностью.'));
          buffers[index] = chunks;
          resolve();
        });
      });
      request.on('error', (error) => {
        if (attempts < 3) return attempt();
        reject(error);
      });
      request.end();
    };
    attempt();
  });

  await Promise.all(buffers.map((_, index) => fetchRange(index)));

  const fd = fs.openSync(target, 'w');
  try {
    for (const chunks of buffers) {
      for (const chunk of chunks) fs.writeSync(fd, chunk);
    }
  } finally {
    fs.closeSync(fd);
  }
  onProgress(total, total);
  return target;
}

async function downloadAndInstallUpdate(info) {
  const fileName = info.assetName || `Lumen-Setup-${info.latestVersion}.exe`;
  const target = path.join(app.getPath('temp'), fileName);
  try {
    if (fs.existsSync(target)) fs.unlinkSync(target);
  } catch {}

  const progressWindow = new BrowserWindow({
    width: 440,
    height: 190,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    show: false,
    backgroundColor: '#0c0f17',
    webPreferences: { sandbox: true },
  });
  progressWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(updateWindowHtml(info.latestVersion))}`);
  progressWindow.once('ready-to-show', () => progressWindow.show());

  try {
    await downloadUpdateAssetParallel(info.assetUrl, target, (received, total) => {
      const percent = total ? Math.round((received / total) * 100) : 0;
      const label = total
        ? `${percent}% · ${(received / 1048576).toFixed(1)} из ${(total / 1048576).toFixed(1)} МБ`
        : `Скачано ${(received / 1048576).toFixed(1)} МБ`;
      setUpdateProgress(progressWindow, percent, label);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setProgressBar(total ? received / total : 2);
      }
    });
  } catch (error) {
    if (!progressWindow.isDestroyed()) progressWindow.destroy();
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setProgressBar(-1);
    await dialog.showMessageBox({
      type: 'error',
      title: 'Не удалось скачать обновление',
      message: error.message,
      detail: 'Попробуй позже или скачай установщик с сайта Люмена.',
    });
    return { status: 'error', error: error.message };
  }

  if (!progressWindow.isDestroyed()) progressWindow.destroy();
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setProgressBar(-1);

  const answer = await dialog.showMessageBox({
    type: 'info',
    title: 'Обновление готово',
    message: `Люмен ${info.latestVersion} скачан`,
    detail: 'Приложение закроется и откроется установщик. После установки запусти Люмен заново — данные и память сохранятся.',
    buttons: ['Установить', 'Позже'],
    defaultId: 0,
    cancelId: 1,
  });
  if (answer.response !== 0) return { status: 'downloaded', file: target };

  quitting = true;
  const openError = await shell.openPath(target);
  if (openError) {
    quitting = false;
    await dialog.showMessageBox({
      type: 'error',
      title: 'Не удалось запустить установщик',
      message: openError,
      detail: `Файл обновления: ${target}`,
    });
    return { status: 'error', file: target };
  }
  setTimeout(() => app.quit(), 900);
  return { status: 'installing', file: target };
}

function createUpdateProgressWindow(version) {
  const progressWindow = new BrowserWindow({
    width: 440,
    height: 190,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    show: false,
    backgroundColor: '#0c0f17',
    webPreferences: { sandbox: true },
  });
  progressWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(updateWindowHtml(version))}`);
  progressWindow.once('ready-to-show', () => progressWindow.show());
  return progressWindow;
}

async function openReleaseFallback(info) {
  const answer = await dialog.showMessageBox({
    type: 'info',
    title: 'Доступно обновление',
    message: `Вышел Люмен ${info.latestVersion}`,
    detail: 'Автоматическая установка недоступна: приложение запущено не из AppImage или папка защищена от записи. Скачай новый AppImage со страницы релиза.',
    buttons: ['Открыть страницу релиза', 'Позже'],
    defaultId: 0,
    cancelId: 1,
  });
  if (answer.response === 0) {
    await shell.openExternal(`https://github.com/${UPDATE_REPO}/releases/latest`);
  }
  return { status: 'external', info };
}

function spawnAppImageUpdater(oldPath, newPath) {
  const script = [
    'pid="$1"',
    'old="$2"',
    'new="$3"',
    'while kill -0 "$pid" 2>/dev/null; do sleep 0.3; done',
    'chmod +x "$new"',
    'if [ "$old" != "$new" ]; then rm -f "$old"; fi',
    'nohup "$new" >/dev/null 2>&1 &',
  ].join('\n');
  const child = spawn('/bin/sh', ['-c', script, 'lumen-updater', String(process.pid), oldPath, newPath], {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
}

async function downloadAndInstallAppImage(info) {
  const currentPath = process.env.APPIMAGE;
  if (!currentPath || !fs.existsSync(currentPath)) return openReleaseFallback(info);

  const dir = path.dirname(currentPath);
  try {
    fs.accessSync(dir, fs.constants.W_OK);
  } catch {
    return openReleaseFallback(info);
  }

  const parent = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
  const answer = await dialog.showMessageBox(parent, {
    type: 'info',
    title: 'Доступно обновление',
    message: `Вышел Люмен ${info.latestVersion}`,
    detail: `Сейчас установлена версия ${CURRENT_VERSION}. Скачать обновление? Приложение заменит AppImage и перезапустится.`,
    buttons: ['Обновить', 'Позже'],
    defaultId: 0,
    cancelId: 1,
  });
  if (answer.response !== 0) return { status: 'postponed', info };

  const fileName = info.assetName || `Lumen-${info.latestVersion}-x86_64.AppImage`;
  const newPath = path.join(dir, fileName);
  const partial = `${newPath}.part`;
  try {
    if (fs.existsSync(partial)) fs.unlinkSync(partial);
  } catch {}

  const progressWindow = createUpdateProgressWindow(info.latestVersion);
  try {
    await downloadUpdateAssetParallel(info.assetUrl, partial, (received, total) => {
      const percent = total ? Math.round((received / total) * 100) : 0;
      const label = total
        ? `${percent}% · ${(received / 1048576).toFixed(1)} из ${(total / 1048576).toFixed(1)} МБ`
        : `Скачано ${(received / 1048576).toFixed(1)} МБ`;
      setUpdateProgress(progressWindow, percent, label);
    });
  } catch (error) {
    if (!progressWindow.isDestroyed()) progressWindow.destroy();
    try {
      if (fs.existsSync(partial)) fs.unlinkSync(partial);
    } catch {}
    await dialog.showMessageBox({
      type: 'error',
      title: 'Не удалось скачать обновление',
      message: error.message,
      detail: 'Попробуй позже или скачай AppImage с сайта Люмена.',
    });
    return { status: 'error', error: error.message };
  }

  if (!progressWindow.isDestroyed()) progressWindow.destroy();
  try {
    fs.renameSync(partial, newPath);
    fs.chmodSync(newPath, 0o755);
  } catch (error) {
    await dialog.showMessageBox({
      type: 'error',
      title: 'Не удалось подготовить обновление',
      message: error.message,
      detail: `Файл скачан сюда: ${partial}`,
    });
    return { status: 'error', error: error.message, file: partial };
  }

  const confirm = await dialog.showMessageBox({
    type: 'info',
    title: 'Обновление готово',
    message: `Люмен ${info.latestVersion} скачан`,
    detail: 'Приложение закроется, заменит файл и запустится заново. Чаты, память и документы сохранятся.',
    buttons: ['Перезапустить', 'Позже'],
    defaultId: 0,
    cancelId: 1,
  });
  if (confirm.response !== 0) return { status: 'downloaded', file: newPath };

  quitting = true;
  try {
    spawnAppImageUpdater(currentPath, newPath);
  } catch (error) {
    quitting = false;
    await dialog.showMessageBox({
      type: 'error',
      title: 'Не удалось запустить обновление',
      message: error.message,
      detail: `Новый файл: ${newPath}`,
    });
    return { status: 'error', error: error.message, file: newPath };
  }
  setTimeout(() => app.quit(), 700);
  return { status: 'installing', file: newPath };
}

async function checkForUpdates(options = {}) {
  if (updateChecking) return { status: 'busy', currentVersion: CURRENT_VERSION };
  updateChecking = true;
  try {
    const release = await fetchLatestRelease();
    const tag = String(release.tag_name || '');
    const latestVersion = tag.replace(/^v/i, '') || String(release.name || '');
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const asset = process.platform === 'win32'
      ? assets.find((item) => /^Lumen-Setup-.*\.exe$/i.test(String(item.name || '')))
      : assets.find((item) => /\.AppImage$/i.test(String(item.name || '')));
    const info = {
      currentVersion: CURRENT_VERSION,
      latestVersion,
      assetName: asset ? asset.name : '',
      assetUrl: asset ? asset.browser_download_url : '',
    };

    if (!isNewerVersion(latestVersion, CURRENT_VERSION)) {
      if (!options.silent) {
        await dialog.showMessageBox({
          type: 'info',
          title: 'Обновления',
          message: 'Установлена последняя версия',
          detail: `Люмен ${CURRENT_VERSION}.`,
        });
      }
      return { status: 'up-to-date', info };
    }

    const parent = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;

    if (process.platform !== 'win32') {
      if (!asset) return openReleaseFallback(info);
      return await downloadAndInstallAppImage(info);
    }

    if (!asset) {
      if (!options.silent) {
        await dialog.showMessageBox({
          type: 'warning',
          title: 'Обновления',
          message: 'В последнем релизе нет установщика',
          detail: 'Открой страницу релиза на GitHub и скачай файл вручную.',
        });
      }
      return { status: 'no-asset', info };
    }

    const answer = await dialog.showMessageBox(parent, {
      type: 'info',
      title: 'Доступно обновление',
      message: `Вышел Люмен ${latestVersion}`,
      detail: `Сейчас установлена версия ${CURRENT_VERSION}. Скачать обновление и установить сейчас?`,
      buttons: ['Обновить', 'Позже'],
      defaultId: 0,
      cancelId: 1,
    });

    if (answer.response !== 0) return { status: 'postponed', info };
    return await downloadAndInstallUpdate(info);
  } catch (error) {
    if (!options.silent) {
      await dialog.showMessageBox({
        type: 'error',
        title: 'Не удалось проверить обновления',
        message: error.message,
        detail: 'Проверь подключение к интернету и попробуй ещё раз.',
      });
    }
    return { status: 'error', error: error.message };
  } finally {
    updateChecking = false;
  }
}

function createChatWindow() {

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 980,
    minHeight: 640,
    show: false,
    title: 'Люмен',
    backgroundColor: '#07080c',
    autoHideMenuBar: true,
    icon: ICON_PATH,
    webPreferences: {
      preload: path.join(APP_DIR, 'preload-chat.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  mainWindow.loadURL(`http://127.0.0.1:${serverPort}/`);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`http://127.0.0.1:${serverPort}`)) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (pointerWindow && !pointerWindow.isDestroyed()) pointerWindow.destroy();
    pointerWindow = null;
  });
}

function createSetupWindow() {
  if (setupWindow && !setupWindow.isDestroyed()) {
    setupWindow.show();
    setupWindow.focus();
    return;
  }

  setupWindow = new BrowserWindow({
    width: 780,
    height: 730,
    minWidth: 700,
    minHeight: 620,
    show: false,
    resizable: true,
    title: 'Люмен — первый запуск',
    backgroundColor: '#07080c',
    autoHideMenuBar: true,
    icon: ICON_PATH,
    webPreferences: {
      preload: path.join(APP_DIR, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  setupWindow.once('ready-to-show', () => setupWindow.show());
  setupWindow.loadFile(path.join(APP_DIR, 'setup.html'));

  setupWindow.on('closed', () => {
    setupWindow = null;
    if (!mainWindow) app.quit();
  });
}

function sendToSetup(channel, payload) {
  if (setupWindow && !setupWindow.isDestroyed()) {
    setupWindow.webContents.send(channel, payload);
  }
}

function ensureSetupSender(event) {
  if (!setupWindow || event.sender !== setupWindow.webContents) {
    throw new Error('Недоступное действие.');
  }
}

function runPull(modelId) {
  return new Promise((resolve, reject) => {
    const cli = findOllamaCli();
    if (!cli) {
      reject(new Error('Ollama не найден.'));
      return;
    }

    const child = spawn(cli, ['pull', modelId], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    pullProcess = child;

    let buffer = '';
    let lastSent = 0;

    const handle = (chunk) => {
      buffer += chunk.toString('utf8');
      const parts = buffer.split(/\r\n|\r|\n/);
      buffer = parts.pop() || '';
      for (const raw of parts) {
        const line = raw.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').trim();
        if (!line) continue;
        const now = Date.now();
        if (now - lastSent > 120 || !line.includes('%')) {
          lastSent = now;
          sendToSetup('setup:log', line.slice(0, 320));
        }
      }
    };

    child.stdout.on('data', handle);
    child.stderr.on('data', handle);
    child.on('error', reject);
    child.on('exit', (code) => {
      if (buffer.trim()) sendToSetup('setup:log', buffer.trim().slice(0, 320));
      pullProcess = null;
      if (code === 0) resolve();
      else reject(new Error(`Не удалось скачать ${modelId} (код ${code}).`));
    });
  });
}

async function pullModels() {
  if (pulling) return checkSetup();
  pulling = true;
  try {
    const before = await checkSetup();
    if (!before.ollama) {
      throw new Error('Ollama не запущен. Установите и запустите Ollama, затем повторите.');
    }
    const missing = before.models.filter((model) => model.required && !model.present);
    if (!missing.length) {
      sendToSetup('setup:done', before);
      return before;
    }
    for (const model of missing) {
      sendToSetup('setup:log', `Скачиваю ${model.id} (${model.size})…`);
      await runPull(model.id);
    }
    const after = await checkSetup();
    sendToSetup('setup:log', 'Все модели готовы.');
    sendToSetup('setup:done', after);
    return after;
  } catch (error) {
    sendToSetup('setup:log', `Ошибка: ${error.message}`);
    const state = await checkSetup().catch(() => ({
      ollama: false,
      models: MODEL_CATALOG.map((model) => ({ ...model, present: false })),
      ready: false,
    }));
    sendToSetup('setup:done', { ...state, error: error.message });
    throw error;
  } finally {
    pulling = false;
    pullProcess = null;
  }
}

async function pullSingleModel(modelId) {
  const meta = MODEL_CATALOG.find((model) => model.id === modelId);
  if (!meta) throw new Error('Модель не найдена.');
  if (pulling) throw new Error('Дождитесь окончания текущей загрузки.');
  pulling = true;
  try {
    const before = await checkSetup();
    if (!before.ollama) throw new Error('Ollama не запущена. Установите её и повторите.');
    if (meta.present) return before;
    sendToSetup('setup:log', `Скачиваю ${meta.id} (${meta.size})…`);
    await runPull(meta.id);
    const after = await checkSetup();
    sendToSetup('setup:log', `${meta.id} готова.`);
    sendToSetup('setup:done', after);
    return after;
  } catch (error) {
    sendToSetup('setup:log', `Ошибка: ${error.message}`);
    throw error;
  } finally {
    pulling = false;
    pullProcess = null;
  }
}

async function removeSingleModel(modelId) {
  const meta = MODEL_CATALOG.find((model) => model.id === modelId);
  if (!meta) throw new Error('Модель не найдена.');
  if (pulling) throw new Error('Дождитесь окончания загрузки.');
  const cli = findOllamaCli();
  if (!cli) throw new Error('Ollama не найдена.');
  await new Promise((resolve, reject) => {
    const child = spawn(cli, ['rm', modelId], { windowsHide: true, stdio: 'ignore' });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Не удалось удалить ${modelId} (код ${code}).`))));
  });
  sendToSetup('setup:log', `Модель ${meta.id} удалена.`);
  const after = await checkSetup();
  sendToSetup('setup:done', after);
  return after;
}

async function installOllama() {
  if (await getOllamaModels()) return checkSetup();
  if (ollamaInstalling) throw new Error('Установка Ollama уже идёт.');
  ollamaInstalling = true;
  const target = path.join(app.getPath('temp'), 'OllamaSetup.exe');
  try {
    try { if (fs.existsSync(target)) fs.unlinkSync(target); } catch {}
    sendToSetup('setup:log', 'Скачиваю установщик Ollama (~2 ГБ)…');
    let lastPct = -1;
    await downloadUpdateAsset(OLLAMA_SETUP_URL, target, (received, total) => {
      const pct = total ? Math.floor((received / total) * 100) : 0;
      if (pct !== lastPct) {
        lastPct = pct;
        sendToSetup('setup:ollama-progress', { percent: pct, received, total });
      }
    });
    sendToSetup('setup:ollama-progress', { percent: 100 });
    sendToSetup('setup:log', 'Запускаю установщик Ollama в тихом режиме…');
    await new Promise((resolve, reject) => {
      const child = spawn(target, ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART'], {
        windowsHide: true,
        stdio: 'ignore',
      });
      child.on('error', reject);
      child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Установщик Ollama завершился с кодом ${code}.`))));
    });
    sendToSetup('setup:log', 'Запускаю Ollama и проверяю соединение…');
    let up = false;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      if (await ensureOllamaRunning()) { up = true; break; }
      await delay(1000);
    }
    if (!up) throw new Error('Ollama установлена, но не запустилась. Перезапустите компьютер и нажмите «Проверить снова».');
    sendToSetup('setup:log', 'Ollama установлена и запущена.');
    const state = await checkSetup();
    sendToSetup('setup:done', state);
    return state;
  } catch (error) {
    sendToSetup('setup:log', `Ошибка установки Ollama: ${error.message}`);
    throw error;
  } finally {
    ollamaInstalling = false;
    try { if (fs.existsSync(target)) fs.unlinkSync(target); } catch {}
  }
}

const TOOL_ROOT = os.homedir();
const TOOL_TEXT_LIMIT = 200 * 1024;

function resolveToolPath(input) {
  const raw = String(input || '').trim();
  if (!raw) throw new Error('Путь не указан.');
  const expanded = raw.replace(/^~(?=$|[\\/])/, TOOL_ROOT);
  const resolved = path.resolve(expanded);
  const root = path.resolve(TOOL_ROOT);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error('Разрешено работать только внутри домашней папки пользователя.');
  }
  return resolved;
}

function describeEntry(entry, base) {
  const full = path.join(base, entry.name);
  let size = 0;
  try {
    size = entry.isFile() ? fs.statSync(full).size : 0;
  } catch {
    size = 0;
  }
  return { name: entry.name, type: entry.isDirectory() ? 'папка' : 'файл', size };
}

function runShell(command, cwd) {
  return new Promise((resolve) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
      cwd: cwd || TOOL_ROOT,
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    let finished = false;
    const timer = setTimeout(() => {
      if (!finished) {
        child.kill();
        resolve({ code: -1, stdout: stdout.slice(0, 20000), stderr: 'Команда остановлена: больше 60 секунд.' });
      }
    }, 60000);
    child.stdout.on('data', (chunk) => {
      if (stdout.length < 200000) stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      if (stderr.length < 20000) stderr += chunk.toString('utf8');
    });
    child.on('close', (code) => {
      finished = true;
      clearTimeout(timer);
      resolve({ code, stdout: stdout.slice(0, 20000), stderr: stderr.slice(0, 4000) });
    });
    child.on('error', (error) => {
      finished = true;
      clearTimeout(timer);
      resolve({ code: -1, stdout: '', stderr: error.message });
    });
  });
}

let pointerWindow = null;
let pointerReady = null;
let pointerPos = { x: 0, y: 0 };
let pointerHideTimer = null;

const INPUT_PS_PRELUDE = [
  '$ErrorActionPreference = "Stop"',
  '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
  'Add-Type -AssemblyName System.Windows.Forms | Out-Null',
  'Add-Type -TypeDefinition @"',
  'using System;',
  'using System.Runtime.InteropServices;',
  'public class LumenInput {',
  '  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);',
  '  [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, int dx, int dy, int dwData, UIntPtr dwExtraInfo);',
  '  [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);',
  '}',
  '"@',
].join('\r\n');

const VK_CODES = {
  ctrl: 0x11, control: 0x11, alt: 0x12, shift: 0x10, win: 0x5b, meta: 0x5b,
  enter: 0x0d, return: 0x0d, tab: 0x09, escape: 0x1b, esc: 0x1b, space: 0x20,
  backspace: 0x08, delete: 0x2e, del: 0x2e, insert: 0x2d, home: 0x24, end: 0x23,
  pageup: 0x21, pagedown: 0x22, up: 0x26, down: 0x28, left: 0x25, right: 0x27,
  capslock: 0x14, printscreen: 0x2c,
};

const VK_PUNCT = {
  ';': 0xba, '=': 0xbb, ',': 0xbc, '-': 0xbd, '.': 0xbe, '/': 0xbf,
  '`': 0xc0, '[': 0xdb, '\\': 0xdc, ']': 0xdd, "'": 0xde,
};

function pointerEnabled() {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(dataDir, 'config.json'), 'utf8'));
    return !(config && config.ai && config.ai.pointer === false);
  } catch {
    return true;
  }
}

function ensurePointerWindow() {
  const display = screen.getPrimaryDisplay();
  const bounds = display.bounds;
  if (pointerWindow && !pointerWindow.isDestroyed()) {
    const current = pointerWindow.getBounds();
    if (current.width !== bounds.width || current.height !== bounds.height
      || current.x !== bounds.x || current.y !== bounds.y) {
      pointerWindow.setBounds(bounds);
    }
    return pointerWindow;
  }

  pointerWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    focusable: false,
    hasShadow: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  pointerWindow.setAlwaysOnTop(true, 'screen-saver');
  pointerWindow.setIgnoreMouseEvents(true, { forward: true });
  pointerWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  pointerReady = pointerWindow.loadFile(path.join(APP_DIR, 'pointer.html')).catch(() => {});
  pointerWindow.on('closed', () => {
    pointerWindow = null;
    pointerReady = null;
  });
  return pointerWindow;
}

async function waitPointerReady() {
  if (pointerReady) await pointerReady;
}

function pointerCall(script) {
  if (!pointerWindow || pointerWindow.isDestroyed()) return;
  pointerWindow.webContents.executeJavaScript(script, true).catch(() => {});
}

function pointerToCss(physicalX, physicalY) {
  const display = screen.getPrimaryDisplay();
  const scale = display.scaleFactor || 1;
  return {
    x: Math.max(0, Math.round((physicalX - display.bounds.x * scale) / scale)),
    y: Math.max(0, Math.round((physicalY - display.bounds.y * scale) / scale)),
  };
}

async function animatePointer(targetX, targetY, label, pressed) {
  if (!pointerEnabled()) return;
  const win = ensurePointerWindow();
  await waitPointerReady();
  if (!win || win.isDestroyed()) return;
  if (!win.isVisible()) win.showInactive();
  if (pointerHideTimer) {
    clearTimeout(pointerHideTimer);
    pointerHideTimer = null;
  }

  const target = pointerToCss(targetX, targetY);
  const startX = pointerPos.x;
  const startY = pointerPos.y;
  const steps = 16;
  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
    const x = Math.round(startX + (target.x - startX) * eased);
    const y = Math.round(startY + (target.y - startY) * eased);
    pointerCall(`window.setPointer && window.setPointer(${x},${y},${JSON.stringify(label)},false)`);
    await delay(14);
  }
  pointerPos = target;
  pointerCall(`window.setPointer && window.setPointer(${target.x},${target.y},${JSON.stringify(label)},${pressed ? 'true' : 'false'})`);
}

function schedulePointerHide(ms = 1400) {
  if (pointerHideTimer) clearTimeout(pointerHideTimer);
  pointerHideTimer = setTimeout(() => {
    pointerCall('window.hidePointer && window.hidePointer()');
    if (pointerWindow && !pointerWindow.isDestroyed()) pointerWindow.hide();
    pointerHideTimer = null;
  }, ms);
}

function vkForToken(token) {
  const value = String(token || '').trim().toLowerCase();
  if (!value) return null;
  if (VK_CODES[value] !== undefined) return VK_CODES[value];
  if (/^f([1-9]|1[0-9]|2[0-4])$/.test(value)) return 0x6f + Number(value.slice(1));
  if (/^[a-z]$/.test(value)) return value.toUpperCase().charCodeAt(0);
  if (/^[0-9]$/.test(value)) return value.charCodeAt(0);
  if (VK_PUNCT[value] !== undefined) return VK_PUNCT[value];
  return null;
}

async function pressKeys(combo) {
  const tokens = String(combo || '').split('+').map((item) => item.trim()).filter(Boolean);
  const codes = [];
  for (const token of tokens) {
    const code = vkForToken(token);
    if (code === null) throw new Error(`Неизвестная клавиша: ${token}`);
    codes.push(code);
  }
  if (!codes.length) throw new Error('Клавиши не указаны.');
  const script = [
    INPUT_PS_PRELUDE,
    `$keys = @(${codes.join(',')})`,
    'foreach ($k in $keys) { [LumenInput]::keybd_event([byte]$k, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 30 }',
    'Start-Sleep -Milliseconds 60',
    '[array]::Reverse($keys)',
    'foreach ($k in $keys) { [LumenInput]::keybd_event([byte]$k, 0, 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 30 }',
    'Write-Output "ok"',
  ].join('\r\n');
  return runShell(script, TOOL_ROOT);
}

async function typeText(text) {
  const encoded = Buffer.from(String(text || ''), 'utf8').toString('base64');
  const script = [
    INPUT_PS_PRELUDE,
    `$text = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${encoded}'))`,
    'if (-not $text) { throw "Текст пустой." }',
    'try { [System.Windows.Forms.Clipboard]::SetText($text) } catch { Set-Clipboard -Value $text }',
    'Start-Sleep -Milliseconds 80',
    "[System.Windows.Forms.SendKeys]::SendWait('^v')",
    'Write-Output "ok"',
  ].join('\r\n');
  return runShell(script, TOOL_ROOT);
}

function screenInfo() {
  const primary = screen.getPrimaryDisplay();
  return {
    width: Math.round(primary.size.width * primary.scaleFactor),
    height: Math.round(primary.size.height * primary.scaleFactor),
    scaleFactor: primary.scaleFactor,
    displays: screen.getAllDisplays().map((display) => ({
      x: Math.round(display.bounds.x * display.scaleFactor),
      y: Math.round(display.bounds.y * display.scaleFactor),
      width: Math.round(display.size.width * display.scaleFactor),
      height: Math.round(display.size.height * display.scaleFactor),
      primary: display.id === primary.id,
    })),
  };
}

async function listWindows() {
  const script = [
    '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
    'Get-Process | Where-Object { $_.MainWindowTitle } | Select-Object ProcessName, MainWindowTitle | ConvertTo-Json -Compress',
  ].join('\r\n');
  const result = await runShell(script, TOOL_ROOT);
  let items = [];
  try {
    const parsed = JSON.parse(result.stdout || '[]');
    items = Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    items = [];
  }
  return { windows: items.slice(0, 40).map((item) => ({ app: item.ProcessName, title: item.MainWindowTitle })) };
}

async function captureScreen() {
  const target = path.join(os.tmpdir(), `lumen-screen-${Date.now()}.png`);
  const script = [
    '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
    'Add-Type -AssemblyName System.Windows.Forms | Out-Null',
    'Add-Type -AssemblyName System.Drawing | Out-Null',
    '$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds',
    '$bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height',
    '$g = [System.Drawing.Graphics]::FromImage($bmp)',
    '$g.CopyFromScreen($b.X, $b.Y, 0, 0, $bmp.Size)',
    `$bmp.Save('${target.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png)`,
    '$g.Dispose(); $bmp.Dispose()',
    `Write-Output '${target.replace(/'/g, "''")}'`,
  ].join('\r\n');
  const result = await runShell(script, TOOL_ROOT);
  if (result.code !== 0) throw new Error(result.stderr || 'Не удалось сделать снимок экрана.');
  let size = 0;
  try {
    size = fs.statSync(target).size;
  } catch {
    size = 0;
  }
  return { path: target, bytes: size };
}

async function runTool(name, args = {}) {
  switch (name) {
    case 'list_dir': {
      const target = resolveToolPath(args.path || TOOL_ROOT);
      const stat = await fs.promises.stat(target);
      if (!stat.isDirectory()) throw new Error('Это не папка.');
      const entries = await fs.promises.readdir(target, { withFileTypes: true });
      return {
        path: target,
        entries: entries.slice(0, 300).map((entry) => describeEntry(entry, target)),
      };
    }
    case 'read_file': {
      const target = resolveToolPath(args.path);
      const stat = await fs.promises.stat(target);
      if (!stat.isFile()) throw new Error('Это не файл.');
      if (stat.size > TOOL_TEXT_LIMIT) throw new Error('Файл больше 200 КБ — прочитать целиком нельзя.');
      const text = await fs.promises.readFile(target, 'utf8');
      return { path: target, size: stat.size, text: text.slice(0, 60000) };
    }
    case 'write_file': {
      const target = resolveToolPath(args.path);
      const content = String(args.content || '');
      if (content.length > TOOL_TEXT_LIMIT) throw new Error('Текст больше 200 КБ.');
      await fs.promises.mkdir(path.dirname(target), { recursive: true });
      await fs.promises.writeFile(target, content, 'utf8');
      return { path: target, bytes: Buffer.byteLength(content, 'utf8') };
    }
    case 'make_dir': {
      const target = resolveToolPath(args.path);
      await fs.promises.mkdir(target, { recursive: true });
      return { path: target };
    }
    case 'copy_path': {
      const from = resolveToolPath(args.from);
      const to = resolveToolPath(args.to);
      await fs.promises.cp(from, to, { recursive: true });
      return { from, to };
    }
    case 'move_path': {
      const from = resolveToolPath(args.from);
      const to = resolveToolPath(args.to);
      await fs.promises.rename(from, to);
      return { from, to };
    }
    case 'delete_path': {
      const target = resolveToolPath(args.path);
      if (target === path.resolve(TOOL_ROOT)) throw new Error('Домашнюю папку удалять нельзя.');
      await fs.promises.rm(target, { recursive: true, force: true });
      return { deleted: target };
    }
    case 'open_path': {
      const target = resolveToolPath(args.path);
      await shell.openPath(target);
      return { opened: target };
    }
    case 'run_command': {
      const command = String(args.command || '').trim();
      if (!command) throw new Error('Команда пустая.');
      const cwd = args.cwd ? resolveToolPath(args.cwd) : TOOL_ROOT;
      const result = await runShell(command, cwd);
      return { cwd, ...result };
    }
    case 'screen_info': {
      return screenInfo();
    }
    case 'window_list': {
      return listWindows();
    }
    case 'screenshot': {
      const shot = await captureScreen();
      return { ...shot, note: 'Снимок сохранён файлом. Прикрепи его в чат, если нужно, чтобы Люмен посмотрел.' };
    }
    case 'mouse_move': {
      const info = screenInfo();
      const x = Math.round(Number(args.x));
      const y = Math.round(Number(args.y));
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Координаты не указаны.');
      if (x < 0 || y < 0 || x > info.width || y > info.height) {
        throw new Error(`Точка (${x}, ${y}) за пределами экрана ${info.width}×${info.height}.`);
      }
      await animatePointer(x, y, 'Люмен', false);
      const script = [
        INPUT_PS_PRELUDE,
        `[LumenInput]::SetCursorPos(${x},${y}) | Out-Null`,
        'Write-Output "ok"',
      ].join('\r\n');
      const result = await runShell(script, TOOL_ROOT);
      schedulePointerHide();
      return { x, y, ...result };
    }
    case 'mouse_click': {
      const info = screenInfo();
      const x = Math.round(Number(args.x));
      const y = Math.round(Number(args.y));
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Координаты не указаны.');
      if (x < 0 || y < 0 || x > info.width || y > info.height) {
        throw new Error(`Точка (${x}, ${y}) за пределами экрана ${info.width}×${info.height}.`);
      }
      const button = ['left', 'right', 'middle'].includes(args.button) ? args.button : 'left';
      const count = Math.min(3, Math.max(1, Math.round(Number(args.count) || 1)));
      const down = button === 'right' ? 0x0008 : button === 'middle' ? 0x0020 : 0x0002;
      const up = button === 'right' ? 0x0010 : button === 'middle' ? 0x0040 : 0x0004;
      await animatePointer(x, y, 'Люмен', true);
      const script = [
        INPUT_PS_PRELUDE,
        `[LumenInput]::SetCursorPos(${x},${y}) | Out-Null`,
        'Start-Sleep -Milliseconds 70',
        `for ($i = 0; $i -lt ${count}; $i++) {`,
        `  [LumenInput]::mouse_event(${down}, 0, 0, 0, [UIntPtr]::Zero)`,
        '  Start-Sleep -Milliseconds 45',
        `  [LumenInput]::mouse_event(${up}, 0, 0, 0, [UIntPtr]::Zero)`,
        '  Start-Sleep -Milliseconds 70',
        '}',
        'Write-Output "ok"',
      ].join('\r\n');
      const result = await runShell(script, TOOL_ROOT);
      pointerCall(`window.setPointer && window.setPointer(${pointerPos.x},${pointerPos.y},"Люмен",false)`);
      schedulePointerHide();
      return { x, y, button, count, ...result };
    }
    case 'mouse_scroll': {
      const x = Math.round(Number(args.x));
      const y = Math.round(Number(args.y));
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Координаты не указаны.');
      const delta = Math.max(-2400, Math.min(2400, Math.round(Number(args.delta) || 120)));
      await animatePointer(x, y, 'Люмен', false);
      const script = [
        INPUT_PS_PRELUDE,
        `[LumenInput]::SetCursorPos(${x},${y}) | Out-Null`,
        'Start-Sleep -Milliseconds 60',
        `[LumenInput]::mouse_event(0x0800, 0, 0, ${delta}, [UIntPtr]::Zero)`,
        'Write-Output "ok"',
      ].join('\r\n');
      const result = await runShell(script, TOOL_ROOT);
      schedulePointerHide();
      return { x, y, delta, ...result };
    }
    case 'type_text': {
      const text = String(args.text || '');
      if (!text) throw new Error('Текст пустой.');
      if (text.length > 4000) throw new Error('Текст длиннее 4000 символов.');
      const result = await typeText(text);
      return { chars: text.length, ...result };
    }
    case 'press_keys': {
      const combo = String(args.keys || '').trim();
      if (!combo) throw new Error('Клавиши не указаны.');
      const result = await pressKeys(combo);
      return { keys: combo, ...result };
    }
    default:
      throw new Error('Неизвестный инструмент: ' + name);
  }
}

function registerIpc() {
  ipcMain.handle('app:version', () => CURRENT_VERSION);

  ipcMain.handle('app:setAlwaysOnTop', (event, value) => {
    if (!mainWindow || event.sender !== mainWindow.webContents) {
      throw new Error('Недоступное действие.');
    }
    mainWindow.setAlwaysOnTop(Boolean(value));
    return Boolean(value);
  });

  ipcMain.handle('lumen:tool', async (event, payload) => {
    if (!mainWindow || event.sender !== mainWindow.webContents) {
      throw new Error('Недоступное действие.');
    }
    const name = String((payload && payload.name) || '');
    const args = payload && typeof payload.args === 'object' && payload.args ? payload.args : {};
    try {
      return { ok: true, result: await runTool(name, args) };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });

  ipcMain.handle('lumen:pointer', async (event, payload) => {
    if (!mainWindow || event.sender !== mainWindow.webContents) {
      throw new Error('Недоступное действие.');
    }
    const action = String((payload && payload.action) || 'hide');
    if (action === 'hide') {
      pointerCall('window.hidePointer && window.hidePointer()');
      return { ok: true };
    }
    if (action === 'show') {
      const win = ensurePointerWindow();
      win.showInactive();
      pointerCall('window.showPointer && window.showPointer()');
      schedulePointerHide(2500);
      return { ok: true };
    }
    return { ok: true };
  });


  ipcMain.handle('update:check', async (event) => {
    if (!mainWindow || event.sender !== mainWindow.webContents) {
      throw new Error('Недоступное действие.');
    }
    return checkForUpdates({ silent: false });
  });

  ipcMain.handle('setup:check', async (event) => {

    ensureSetupSender(event);
    await ensureOllamaRunning();
    return checkSetup();
  });

  ipcMain.handle('setup:open-ollama', async (event) => {
    ensureSetupSender(event);
    await shell.openExternal('https://ollama.com/download');
    return true;
  });

  ipcMain.handle('setup:install-ollama', async (event) => {
    ensureSetupSender(event);
    try {
      return await installOllama();
    } catch (error) {
      const state = await checkSetup().catch(() => ({
        ollama: false,
        models: MODEL_CATALOG.map((model) => ({ ...model, present: false })),
        ready: false,
      }));
      sendToSetup('setup:done', { ...state, error: error.message });
      throw error;
    }
  });

  ipcMain.handle('setup:pull', async (event) => {
    ensureSetupSender(event);
    return pullModels();
  });

  ipcMain.handle('setup:pull-model', async (event, modelId) => {
    ensureSetupSender(event);
    try {
      return await pullSingleModel(String(modelId || ''));
    } catch (error) {
      const state = await checkSetup().catch(() => ({
        ollama: false,
        models: MODEL_CATALOG.map((model) => ({ ...model, present: false })),
        ready: false,
      }));
      sendToSetup('setup:done', { ...state, error: error.message });
      throw error;
    }
  });

  ipcMain.handle('setup:remove-model', async (event, modelId) => {
    ensureSetupSender(event);
    try {
      return await removeSingleModel(String(modelId || ''));
    } catch (error) {
      sendToSetup('setup:log', `Ошибка удаления: ${error.message}`);
      throw error;
    }
  });

  ipcMain.handle('setup:start', async (event) => {
    ensureSetupSender(event);
    const state = await checkSetup();
    if (!state.ready) throw new Error('Сначала скачайте обязательные модели.');
    createChatWindow();
    if (setupWindow) {
      const window = setupWindow;
      setupWindow = null;
      window.close();
    }
    return true;
  });

  ipcMain.handle('app:open-setup', async (event) => {
    if (!mainWindow || event.sender !== mainWindow.webContents) {
      throw new Error('Недоступное действие.');
    }
    await ensureOllamaRunning();
    createSetupWindow();
    return true;
  });

}

async function bootstrap() {
  app.setAppUserModelId('ru.lumen.chat');
  Menu.setApplicationMenu(null);
  const integrity = verifyAppIntegrity();
  if (!integrity.ok) {
    await dialog.showMessageBox({
      type: 'error',
      title: 'Люмен повреждён',
      message: 'Файлы приложения изменены или повреждены.',
      detail: `${integrity.errors.slice(0, 6).join('\n')}\n\nЗапуск остановлен. Переустановите Люмен с официального сайта.`,
      buttons: ['Закрыть'],
    });
    app.quit();
    return;
  }
  ensureDataDir();
  await startBackend();
  await ensureOllamaRunning();
  const state = await checkSetup();
  if (state.ready) {
    createChatWindow();
    setTimeout(() => {
      checkForUpdates({ silent: true }).catch(() => {});
    }, 6000);
  } else {
    createSetupWindow();
  }
}


const hasLock = app.requestSingleInstanceLock();

if (!hasLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const window = mainWindow || setupWindow;
    if (!window || window.isDestroyed()) return;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
  });

  app.whenReady()
    .then(() => {
      registerIpc();
      return bootstrap();
    })
    .catch((error) => {
      dialog.showErrorBox('Люмен не запустился', error.message || String(error));
      app.quit();
    });
}

app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', () => {
  quitting = true;
  if (pointerWindow && !pointerWindow.isDestroyed()) pointerWindow.destroy();
  pointerWindow = null;
  if (pullProcess) {
    try { pullProcess.kill(); } catch {}
    pullProcess = null;
  }
  if (serverProcess) {
    try { serverProcess.kill(); } catch {}
    serverProcess = null;
  }
});

