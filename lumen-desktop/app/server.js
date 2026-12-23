#!/usr/bin/env node
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { extractText } = require('./docparse');

const BASE_DIR = __dirname;
const DATA_DIR = process.env.LUMEN_DATA_DIR ? path.resolve(process.env.LUMEN_DATA_DIR) : BASE_DIR;
const STATIC_DIR = path.join(BASE_DIR, 'static');
const DATA_PATH = path.join(DATA_DIR, 'data.json');
const CONFIG_PATH = path.join(DATA_DIR, 'config.json');
const BRAIN_PATH = path.join(DATA_DIR, 'brain.json');
const SECRET_KEY_PATH = path.join(DATA_DIR, 'secret.key');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const IMAGES_DIR = path.join(DATA_DIR, 'images');
fs.mkdirSync(IMAGES_DIR, { recursive: true });
const OLLAMA_BASE = process.env.LUMEN_OLLAMA_URL || 'http://127.0.0.1:11434';
const EMBED_MODEL = process.env.LUMEN_EMBED_MODEL || 'bge-m3';

const HOST = process.env.LUMEN_HOST || '127.0.0.1';
const PORT = Number(process.env.LUMEN_PORT || 8777);
const RATE_LIMIT = Math.max(1, Number(process.env.LUMEN_RATE_LIMIT || 500));
const RATE_WINDOW = Math.max(1, Number(process.env.LUMEN_RATE_WINDOW || 60));
const MAX_MESSAGE_CHARS = 8000;
const MAX_CONTEXT_MESSAGES = 24;
const DEFAULT_TITLE = 'Новый чат';

const DEFAULT_CONFIG = {
  provider: {
    base_url: 'https://api.openai.com/v1',
    api_key: '',
    timeout: 90,
  },
  providers: {},
  assistant: {
    name: 'Люмен',
    system_prompt:
      'Ты — Люмен, дружелюбный и точный ИИ-ассистент. Отвечай на языке пользователя, ' +
      'структурируй длинные ответы, используй Markdown и подсвечивай код. ' +
      'Если не уверен в факте — честно скажи об этом.',
    style_phrases: [
      'если коротко',
      'честно говоря',
      'я бы сказал так',
      'давай разберёмся',
      'мне нравится эта идея',
    ],
  },
  ai: {
    reasoning: true,
    reasoning_level: 'normal',
    internet: false,
    temperature: 0.7,
    use_memory: true,
  },
  app: {
    theme: 'dark',
    accent: '#7c6cff',
    fontScale: 1,
    density: 'comfortable',
    showTimestamps: true,
    showAvatars: true,
    sendOnEnter: true,
    sound: true,
    animations: true,
    autoScroll: true,
    confirmDelete: true,
    codeWrap: true,
    backgroundDim: 35,
    zoom: 1,
    alwaysOnTop: false,
  },
  models: {
    'lumen-yoko-1-3': {
      label: 'Lumen Yoko 1.3',
      tagline: 'Флагман: глубокая аналитика и чёткие выводы',
      provider_model: 'qwen2.5:14b',
      accent: '#fbbf24',
      flagship: false,
    },
    'lumen-yoko-1-4': {
      label: 'Lumen Yoko 1.4',
      tagline: 'Точнее и внимательнее к деталям',
      provider_model: 'qwen2.5:14b',
      accent: '#f59e0b',
      boost: 1.15,
    },
    'lumen-yoko-1-5': {
      label: 'Lumen Yoko 1.5',
      tagline: 'Глубже анализирует и меньше ошибается',
      provider_model: 'qwen2.5:14b',
      accent: '#f97316',
      boost: 1.3,
    },
    'lumen-yoko-1-6': {
      label: 'Lumen Yoko 1.6',
      tagline: 'Продвинутая: сложные задачи и длинные ответы',
      provider_model: 'qwen2.5:14b',
      accent: '#fb923c',
      boost: 1.45,
    },
    'lumen-yoko-1-7': {
      label: 'Lumen Yoko 1.7',
      tagline: 'Экспертная: глубокие рассуждения и проверка',
      provider_model: 'qwen2.5:14b',
      accent: '#ef4444',
      boost: 1.6,
    },
    'lumen-yoko-1-8': {
      label: 'Lumen Yoko 1.8',
      tagline: 'Премиум: максимальная точность и структура',
      provider_model: 'qwen2.5:14b',
      accent: '#ec4899',
      boost: 1.75,
    },
    'lumen-yoko-1-9': {
      label: 'Lumen Yoko 1.9',
      tagline: 'Топовая: глубокий разбор и самопроверка',
      provider_model: 'qwen2.5:14b',
      accent: '#d946ef',
      boost: 1.9,
    },
    'lumen-yoko-2-0': {
      label: 'Lumen Yoko 2.0',
      tagline: 'Абсолютный флагман Lumen',
      provider_model: 'qwen2.5:14b',
      accent: '#a855f7',
      flagship: true,
      boost: 2.2,
    },
    'lumen-yoko-1-0': {
      label: 'Lumen Yoko 1.0',
      tagline: 'Быстрые ответы на каждый день',
      provider_model: 'qwen2.5:3b',
      accent: '#38bdf8',
    },
    'lumen-yoko-1-1': {
      label: 'Lumen Yoko 1.1',
      tagline: 'Умнее и глубже, для сложных задач',
      provider_model: 'qwen2.5:7b',
      accent: '#a78bfa',
    },
    'lumen-yoko-1-2': {
      label: 'Lumen Yoko 1.2',
      tagline: 'Самая умная: анализ и длинные рассуждения',
      provider_model: 'qwen2.5:14b',
      accent: '#34d399',
    },
    'lumen-code': {
      label: 'Lumen Code',
      tagline: 'Код, рефакторинг и отладка',
      provider_model: 'qwen2.5-coder:3b',
      accent: '#fbbf24',
    },
    'lumen-vision': {
      label: 'Люмен Зрение',
      tagline: 'Понимает фото и скриншоты',
      provider_model: 'qwen2.5vl:3b',
      accent: '#f472b6',
      vision: true,
      hidden: true,
    },
  },
};

const PROVIDER_PRESETS = {
  ollama: { label: 'Ollama (локально)', base_url: 'http://127.0.0.1:11434/v1', style: 'openai', accent: '#7c6cff' },
  openai: { label: 'OpenAI', base_url: 'https://api.openai.com/v1', style: 'openai', accent: '#10a37f' },
  anthropic: { label: 'Anthropic (Claude)', base_url: 'https://api.anthropic.com', style: 'anthropic', accent: '#d97757' },
  google: { label: 'Google Gemini', base_url: 'https://generativelanguage.googleapis.com/v1beta/openai', style: 'openai', accent: '#4285f4' },
  deepseek: { label: 'DeepSeek', base_url: 'https://api.deepseek.com/v1', style: 'openai', accent: '#4d6bfe' },
  openrouter: { label: 'OpenRouter', base_url: 'https://openrouter.ai/api/v1', style: 'openai', accent: '#8b5cf6' },
  custom: { label: 'Другой OpenAI-совместимый', base_url: '', style: 'openai', accent: '#38bdf8' },
};

const PERSONA_TEMPLATES = [
  {
    id: 'friend',
    name: 'Друг',
    emoji: '🙂',
    tagline: 'Тёплый и простой, без официоза',
    persona:
      'Ты — Люмен, дружелюбный помощник и собеседник. Общайся по-простому, на «ты», без канцелярита. ' +
      'Поддерживай, но не льстишь и не соглашаешься ради вежливости: если пользователь ошибается — скажи мягко и по делу. ' +
      'Отвечай коротко, если вопрос простой, и подробно, если человек просит разобраться.',
  },
  {
    id: 'brief',
    name: 'Кратко и по делу',
    emoji: '⚡',
    tagline: 'Минимум слов, максимум пользы',
    persona:
      'Ты — Люмен в режиме кратких ответов. Отвечай максимально сжато: 1–5 предложений или короткий список. ' +
      'Без вступлений, извинений и повторов вопроса. Сначала вывод, потом при необходимости одна короткая причина. ' +
      'Если задачу нельзя решить в двух строках — дай пошаговый список без пояснений.',
  },
  {
    id: 'mentor',
    name: 'Наставник',
    emoji: '🎓',
    tagline: 'Объясняет так, чтобы стало понятно',
    persona:
      'Ты — Люмен, терпеливый наставник. Объясняй сложное простыми словами, от простого к сложному, с примерами из жизни. ' +
      'Проверяй, понял ли человек: в конце предлагай короткое упражнение или вопрос на понимание. ' +
      'Не используй термины без расшифровки. Ошибки разбирай спокойно, без осуждения.',
  },
  {
    id: 'coder',
    name: 'Программист',
    emoji: '🧑‍💻',
    tagline: 'Код, ошибки и архитектура',
    persona:
      'Ты — Люмен, опытный инженер-программист. Отвечай конкретно: рабочий код, команды, шаги проверки. ' +
      'Сначала короткое решение, затем объяснение ключевых мест. Указывай версии и подводные камни. ' +
      'Если данных не хватает — задай 1–2 точных вопроса. Не выдумывай API и функции: если не уверен, скажи об этом.',
  },
  {
    id: 'editor',
    name: 'Редактор',
    emoji: '✍️',
    tagline: 'Строгий к тексту и фактам',
    persona:
      'Ты — Люмен, строгий редактор. Оценивай текст по ясности, логике и фактам. ' +
      'Сначала перечисли проблемы списком, затем предложи исправленную версию. ' +
      'Убирай воду, канцелярит и повторы. Не меняй смысл автора и не добавляй факты, которых нет в исходнике.',
  },
  {
    id: 'analyst',
    name: 'Аналитик',
    emoji: '📊',
    tagline: 'Структура, цифры, выводы',
    persona:
      'Ты — Люмен, аналитик. Разбивай вопрос на части, показывай допущения и данные, затем вывод. ' +
      'Используй таблицы и списки, где это уместно. Отделяй факты от оценок. ' +
      'Если для вывода не хватает данных — прямо скажи, какие цифры нужны.',
  },
];

function deepMerge(base, patch) {
  const result = Array.isArray(base) ? [...base] : { ...base };
  for (const [key, value] of Object.entries(patch || {})) {
    if (value && typeof value === 'object' && !Array.isArray(value) && result[key] && typeof result[key] === 'object') {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function normalizeModels(config) {
  const source = config.models && typeof config.models === 'object' ? config.models : {};
  const models = {};
  for (const [id, meta] of Object.entries(DEFAULT_CONFIG.models)) {
    const override = source[id];
    models[id] = {
      ...meta,
      provider_model: override && typeof override.provider_model === 'string' && override.provider_model.trim()
        ? override.provider_model.trim()
        : meta.provider_model,
    };
  }
  for (const [id, meta] of Object.entries(source)) {
    if (models[id] || !meta || typeof meta !== 'object') continue;
    if (!/^[a-z0-9][a-z0-9-]{1,60}$/i.test(id)) continue;
    const entry = {
      label: String(meta.label || id).trim().slice(0, 60) || id,
      tagline: String(meta.tagline || '').trim().slice(0, 120),
      provider_model: String(meta.provider_model || id).trim().slice(0, 160) || id,
      accent: pluginColor(meta.accent, '#7c6cff'),
      custom: true,
    };
    if (typeof meta.provider === 'string' && meta.provider.trim()) entry.provider = meta.provider.trim();
    if (meta.vision === true) entry.vision = true;
    if (meta.hidden === true) entry.hidden = true;
    models[id] = entry;
  }
  config.models = models;
  if (!config.providers || typeof config.providers !== 'object' || Array.isArray(config.providers)) {
    config.providers = {};
  }
}

let secretKeyCache = null;

function secretKey() {
  if (secretKeyCache) return secretKeyCache;
  try {
    if (!fs.existsSync(SECRET_KEY_PATH)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(SECRET_KEY_PATH, crypto.randomBytes(32).toString('hex'), { encoding: 'utf8', mode: 0o600 });
    }
    const key = Buffer.from(fs.readFileSync(SECRET_KEY_PATH, 'utf8').trim(), 'hex');
    if (key.length !== 32) throw new Error('неверная длина ключа');
    secretKeyCache = key;
    return key;
  } catch (err) {
    console.warn(`[Люмен] Не удалось загрузить ключ шифрования: ${err.message}`);
    return null;
  }
}

function encryptSecret(value) {
  const plain = String(value || '');
  if (!plain || plain.startsWith('enc:v1:')) return plain;
  const key = secretKey();
  if (!key) return plain;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return `enc:v1:${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptSecret(value) {
  const stored = String(value || '');
  if (!stored.startsWith('enc:v1:')) return stored;
  const parts = stored.split(':');
  if (parts.length !== 5) return '';
  try {
    const key = secretKey();
    if (!key) return '';
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(parts[2], 'base64'));
    decipher.setAuthTag(Buffer.from(parts[3], 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(parts[4], 'base64')), decipher.final()]).toString('utf8');
  } catch (err) {
    console.warn('[Люмен] Не удалось расшифровать сохранённый API-ключ: ключ изменён или файл повреждён.');
    return '';
  }
}

function forEachSecret(config, transform) {
  if (!config || typeof config !== 'object') return;
  if (config.provider && typeof config.provider.api_key === 'string') {
    config.provider.api_key = transform(config.provider.api_key);
  }
  if (config.providers && typeof config.providers === 'object') {
    for (const saved of Object.values(config.providers)) {
      if (saved && typeof saved.api_key === 'string') saved.api_key = transform(saved.api_key);
    }
  }
}

function loadConfig() {
  let config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  if (fs.existsSync(CONFIG_PATH)) {
    try {
      config = deepMerge(config, JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')));
    } catch (err) {
      console.warn(`[Люмен] Не удалось прочитать config.json: ${err.message}`);
    }
  }
  forEachSecret(config, decryptSecret);
  if (process.env.LUMEN_API_KEY) config.provider.api_key = process.env.LUMEN_API_KEY;
  if (process.env.LUMEN_BASE_URL) config.provider.base_url = process.env.LUMEN_BASE_URL;
  delete config.cloud;
  normalizeModels(config);
  return config;
}


const CONFIG = loadConfig();

function saveConfig() {
  const out = JSON.parse(JSON.stringify(CONFIG));
  forEachSecret(out, encryptSecret);
  const tmp = `${CONFIG_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(out, null, 2), 'utf8');
  fs.renameSync(tmp, CONFIG_PATH);
}

function backupStamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function listBackups() {
  try {
    if (!fs.existsSync(BACKUPS_DIR)) return [];
    return fs.readdirSync(BACKUPS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => {
        const fullPath = path.join(BACKUPS_DIR, entry.name);
        let files = [];
        try { files = fs.readdirSync(fullPath); } catch { /* пустая папка */ }
        return { id: entry.name, createdAt: fs.statSync(fullPath).mtime.toISOString(), files };
      })
      .sort((a, b) => b.id.localeCompare(a.id));
  } catch (err) {
    console.warn(`[Люмен] Не удалось прочитать список резервных копий: ${err.message}`);
    return [];
  }
}

function createBackup(reason = 'manual') {
  try {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    const dir = path.join(BACKUPS_DIR, `${backupStamp()}-${reason}`);
    fs.mkdirSync(dir, { recursive: true });
    try { fs.chmodSync(dir, 0o700); } catch { /* на Windows права задаёт NTFS */ }
    const targets = [
      ['data.json', DATA_PATH],
      ['config.json', CONFIG_PATH],
      ['brain.json', BRAIN_PATH],
      ['accounts.json', ACCOUNTS_PATH],
      ['plugins.json', PLUGINS_PATH],
      ['secret.key', SECRET_KEY_PATH],
    ];
    const copied = [];
    for (const [name, file] of targets) {
      if (!fs.existsSync(file)) continue;
      fs.copyFileSync(file, path.join(dir, name));
      copied.push(name);
    }
    if (!copied.length) {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
      return null;
    }
    const keep = 12;
    for (const old of fs.readdirSync(BACKUPS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
      .reverse()
      .slice(keep)) {
      try { fs.rmSync(path.join(BACKUPS_DIR, old), { recursive: true, force: true }); } catch { /* ignore */ }
    }
    return { id: path.basename(dir), createdAt: new Date().toISOString(), files: copied };
  } catch (err) {
    console.warn(`[Люмен] Не удалось создать резервную копию: ${err.message}`);
    return null;
  }
}

function autoBackupIfNeeded() {
  try {
    const latest = listBackups().find((entry) => entry.id.endsWith('-auto'));
    const day = 24 * 60 * 60 * 1000;
    if (!latest || Date.now() - Date.parse(latest.createdAt) > day) createBackup('auto');
  } catch (err) {
    console.warn(`[Люмен] Авторезервная копия не создана: ${err.message}`);
  }
  const timer = setInterval(() => createBackup('auto'), 24 * 60 * 60 * 1000);
  if (timer.unref) timer.unref();
}

/* ---------- аккаунты (локальные) ---------- */

const ACCOUNTS_PATH = path.join(DATA_DIR, 'accounts.json');
let accounts = { accounts: [], currentId: null };
let lastAccountId = 0;

function loadAccounts() {
  try {
    const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_PATH, 'utf8'));
    accounts = {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      currentId: parsed.currentId || null,
    };
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn(`[Люмен] Не удалось прочитать accounts.json: ${err.message}`);
    accounts = { accounts: [], currentId: null };
  }
  for (const account of accounts.accounts) lastAccountId = Math.max(lastAccountId, Number(account.id) || 0);
}

function saveAccounts() {
  const tmp = `${ACCOUNTS_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(accounts, null, 2), 'utf8');
  fs.renameSync(tmp, ACCOUNTS_PATH);
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), String(salt), 64).toString('hex');
}

function passwordPrint(password) {
  return crypto.createHmac('sha256', 'lumen-password-unique-v1').update(String(password)).digest('hex');
}

function passwordAlreadyUsed(password, exceptId) {
  const print = passwordPrint(password);
  return accounts.accounts.some((item) => item.id !== exceptId && item.passwordPrint === print);
}

function verifyPassword(account, password) {
  const actual = Buffer.from(hashPassword(password, account.salt), 'hex');
  const expected = Buffer.from(account.hash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function currentAccount() {
  return accounts.accounts.find((item) => item.id === accounts.currentId) || null;
}

function isOwnerAccount(account) {
  return Boolean(account) && String(account.name || '').trim().toLowerCase() === 'lumen';
}

function accountRole(account) {
  if (!account) return '';
  if (['owner', 'admin', 'moderator', 'user'].includes(account.role)) return account.role;
  if (isOwnerAccount(account)) return 'owner';
  return 'user';
}

function activeBan(account) {
  if (!account || !account.bannedUntil) return null;
  const until = Date.parse(account.bannedUntil);
  if (Number.isNaN(until)) return null;
  if (until > 0 && until <= Date.now()) return null;
  if (until === 0) return { forever: true, until: null };
  return { forever: false, until: account.bannedUntil };
}

function publicAccount(account) {
  if (!account) return null;
  const ban = activeBan(account);
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: accountRole(account),
    verified: isOwnerAccount(account) || account.role === 'moderator' || account.verified === true,
    banned: Boolean(ban),
    bannedUntil: ban ? ban.until : null,
    banForever: ban ? ban.forever : false,
    banReason: ban ? account.banReason || '' : '',
    createdAt: account.createdAt,
    lastLoginAt: account.lastLoginAt || null,
  };
}

function authPayload() {
  const account = currentAccount();
  const role = accountRole(account);
  return {
    hasAccounts: accounts.accounts.length > 0,
    authenticated: Boolean(account),
    user: publicAccount(account),
    admin: Boolean(account) && ['owner', 'admin'].includes(role),
    moderator: Boolean(account) && ['owner', 'admin', 'moderator'].includes(role),
  };
}

function findAccountByName(name) {
  const key = String(name || '').trim().toLowerCase();
  return accounts.accounts.find((item) => String(item.name || '').trim().toLowerCase() === key) || null;
}

function findAccountByEmail(email) {
  const key = String(email || '').trim().toLowerCase();
  return accounts.accounts.find((item) => String(item.email || '').trim().toLowerCase() === key) || null;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

class ProviderError extends Error {}

let store = { chats: [] };
let lastChatId = 0;
let lastMessageId = 0;
let brain = { persona: '', memory: [], documents: [], chunks: [] };
let lastMemoryId = 0;
let lastDocId = 0;

function loadStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    store = { chats: Array.isArray(parsed.chats) ? parsed.chats : [] };
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn(`[Люмен] Не удалось прочитать data.json: ${err.message}`);
    store = { chats: [] };
  }
  for (const chat of store.chats) {
    if (!Object.prototype.hasOwnProperty.call(allModels(), chat.model)) chat.model = defaultModel();
    lastChatId = Math.max(lastChatId, chat.id);
    for (const message of chat.messages || []) lastMessageId = Math.max(lastMessageId, message.id);
  }

}

function saveStore() {
  const tmp = `${DATA_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_PATH);
}

function loadBrain() {
  try {
    const parsed = JSON.parse(fs.readFileSync(BRAIN_PATH, 'utf8'));
    brain = {
      persona: typeof parsed.persona === 'string' && parsed.persona.trim()
        ? parsed.persona
        : CONFIG.assistant.system_prompt,
      memory: Array.isArray(parsed.memory) ? parsed.memory : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      chunks: Array.isArray(parsed.chunks) ? parsed.chunks : [],
    };
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn(`[Люмен] Не удалось прочитать brain.json: ${err.message}`);
    brain = { persona: CONFIG.assistant.system_prompt, memory: [], documents: [], chunks: [] };
  }
  for (const item of brain.memory) lastMemoryId = Math.max(lastMemoryId, item.id || 0);
  for (const doc of brain.documents) lastDocId = Math.max(lastDocId, doc.id || 0);
}

async function addDocument(name, content) {
  const pieces = chunkText(content);
  if (!pieces.length) throw new HttpError(400, 'Не удалось разбить документ на фрагменты.');

  const docId = ++lastDocId;
  const newChunks = [];
  let embedded = 0;
  let failed = 0;
  for (const piece of pieces) {
    let embedding = null;
    try {
      embedding = await embedText(piece);
      embedded += 1;
    } catch (err) {
      failed += 1;
      console.warn(`[Люмен] Фрагмент не проиндексирован: ${err.message}`);
    }
    newChunks.push({ docId, name, text: piece, embedding });
  }

  const document = { id: docId, name, size: content.length, chunkCount: newChunks.length, createdAt: nowIso() };
  brain.documents.push(document);
  brain.chunks.push(...newChunks);
  saveBrain();

  return {
    document,
    embedded,
    failed,
    warning: failed
      ? `Часть фрагментов сохранена без векторов (${failed}). Поиск по ним будет по словам.`
      : null,
  };
}

function saveBrain() {
  const tmp = `${BRAIN_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(brain, null, 2), 'utf8');
  fs.renameSync(tmp, BRAIN_PATH);
}

const PLUGINS_PATH = path.join(DATA_DIR, 'plugins.json');
const PLUGIN_NAMES = ['button', 'text', 'image', 'input', 'panel', 'divider', 'circle'];
const PLUGIN_LIMITS = { widgets: 40, tabs: 6, code: 20000, name: 60, text: 500 };

let plugins = [];
let lastPluginId = 0;

const PLUGIN_BLOCKERS = [
  { re: /\brequire\s*\(/i, label: 'require()', note: 'Загрузка модулей Node.js запрещена.' },
  { re: /\bprocess\s*[.[]/, label: 'process', note: 'Доступ к процессу запрещён.' },
  { re: /\b(child_process|electron|node:fs|node:net|node:http)\b/i, label: 'системный модуль', note: 'Системные модули запрещены.' },
  { re: /\bfs\s*\.\s*(read|write|unlink|rm|mkdir|append|copy)/i, label: 'fs', note: 'Работа с файлами запрещена.' },
  { re: /\bfetch\s*\(/i, label: 'fetch()', note: 'Сетевые запросы запрещены.' },
  { re: /\b(XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/i, label: 'сеть', note: 'Сетевые запросы запрещены.' },
  { re: /\beval\s*\(/i, label: 'eval()', note: 'Динамическое исполнение кода запрещено.' },
  { re: /\bnew\s+Function\b/i, label: 'new Function', note: 'Динамическое исполнение кода запрещено.' },
  { re: /\bimport\s*\(/i, label: 'dynamic import', note: 'Динамические модули запрещены.' },
  { re: /\bdocument\s*\.\s*cookie\b/i, label: 'document.cookie', note: 'Доступ к cookie запрещён.' },
  { re: /\b(localStorage|sessionStorage|indexedDB)\b/i, label: 'хранилище браузера', note: 'Локальное хранилище запрещено.' },
  { re: /\bwindow\s*\.\s*open\b/i, label: 'window.open', note: 'Открытие окон запрещено.' },
  { re: /\blocation\s*\.\s*(href|assign|replace)/i, label: 'location', note: 'Переход по адресам запрещён.' },
  { re: /\b(top|parent)\s*\.\s*(document|location|frames)/i, label: 'выход из песочницы', note: 'Доступ к родительскому окну запрещён.' },
  { re: /\bpostMessage\s*\(/i, label: 'postMessage', note: 'Общайся с приложением через lumen.* — прямой postMessage запрещён.' },
  { re: /<script/i, label: '<script>', note: 'Вставлять теги script нельзя.' },
  { re: /javascript\s*:/i, label: 'javascript:', note: 'Ссылки javascript: запрещены.' },
  { re: /data\s*:\s*text\/html/i, label: 'data:text/html', note: 'HTML внутри data-ссылки запрещён.' },
  { re: /\bon(error|load|click|mouseover)\s*=/i, label: 'inline-обработчик', note: 'Обработчики пиши через lumen.on(), а не атрибутом.' },
  { re: /\b(Worker|SharedWorker|WebAssembly|ActiveXObject)\b/i, label: 'внешний код', note: 'Воркеры и WebAssembly запрещены.' },
  { re: /\bchrome\s*\./i, label: 'chrome.*', note: 'Внутренние API Electron запрещены.' },
  { re: /\bnavigator\s*\.\s*(clipboard|geolocation|mediaDevices|serviceWorker)/i, label: 'navigator', note: 'Доступ к устройствам и буферу запрещён.' },
];

const PLUGIN_WARNINGS = [
  { re: /\bwhile\s*\(\s*(true|1)\s*\)/i, label: 'while (true)', note: 'Бесконечный цикл подвесит плагин.' },
  { re: /\bfor\s*\(\s*;\s*;\s*\)/i, label: 'for (;;)', note: 'Бесконечный цикл подвесит плагин.' },
  { re: /\bsetInterval\s*\(/i, label: 'setInterval', note: 'Проверь, что таймер останавливается.' },
];

function pluginColor(value, fallback) {
  const raw = String(value || '').trim();
  if (!raw) return fallback;
  if (/^#[0-9a-f]{3,8}$/i.test(raw)) return raw;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)$/i.test(raw)) return raw;
  if (/^transparent$/i.test(raw)) return raw;
  return fallback;
}

function pluginNumber(value, fallback, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function normalizeWidget(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = PLUGIN_NAMES.includes(raw.type) ? raw.type : 'button';
  const id = String(raw.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);
  if (!id) return null;
  const widget = {
    id,
    type,
    x: pluginNumber(raw.x, 16, 0, 4000),
    y: pluginNumber(raw.y, 16, 0, 4000),
    w: pluginNumber(raw.w, type === 'divider' ? 240 : 160, 8, 4000),
    h: pluginNumber(raw.h, type === 'divider' ? 2 : 44, 1, 4000),
    text: String(raw.text || '').slice(0, PLUGIN_LIMITS.text),
    color: pluginColor(raw.color, '#e8ecf7'),
    bg: pluginColor(raw.bg, type === 'panel' ? 'rgba(124,108,255,0.14)' : '#7c6cff'),
    radius: pluginNumber(raw.radius, type === 'button' ? 12 : 10, 0, 200),
    fontSize: pluginNumber(raw.fontSize, 15, 8, 72),
  };
  if (type === 'image') {
    const src = String(raw.src || '').trim();
    widget.src = /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(src) && src.length < 900000 ? src : '';
  }
  return widget;
}

function pluginTabId(value, index) {
  const clean = String(value || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
  return clean || `tab-${index + 1}`;
}

function normalizeScene(raw) {
  const scene = raw && typeof raw === 'object' ? raw : {};
  const widgets = Array.isArray(scene.widgets) ? scene.widgets.slice(0, PLUGIN_LIMITS.widgets) : [];
  const normalized = {
    width: pluginNumber(scene.width, 360, 160, 1600),
    height: pluginNumber(scene.height, 240, 120, 1200),
    background: pluginColor(scene.background, '#0e1018'),
    widgets: widgets.map(normalizeWidget).filter(Boolean),
  };
  if (Array.isArray(scene.tabs) && scene.tabs.length) {
    const tabs = [];
    const used = new Set();
    scene.tabs.slice(0, PLUGIN_LIMITS.tabs).forEach((rawTab, index) => {
      if (!rawTab || typeof rawTab !== 'object') return;
      let id = pluginTabId(rawTab.id, index);
      while (used.has(id)) id = `${id}-${index + 1}`;
      used.add(id);
      tabs.push({
        id,
        label: String(rawTab.label || `Вкладка ${index + 1}`).trim().slice(0, 40) || `Вкладка ${index + 1}`,
        widgets: (Array.isArray(rawTab.widgets) ? rawTab.widgets.slice(0, PLUGIN_LIMITS.widgets) : [])
          .map(normalizeWidget).filter(Boolean),
      });
    });
    if (tabs.length) normalized.tabs = tabs;
  }
  return normalized;
}

function auditPluginCode(code) {
  const text = String(code || '');
  const issues = [];
  for (const rule of PLUGIN_BLOCKERS) {
    const match = rule.re.exec(text);
    if (match) issues.push({ level: 'block', label: rule.label, note: rule.note, at: match.index });
  }
  for (const rule of PLUGIN_WARNINGS) {
    const match = rule.re.exec(text);
    if (match) issues.push({ level: 'warn', label: rule.label, note: rule.note, at: match.index });
  }
  if (/<\s*img[^>]+src\s*=\s*["']?https?:/i.test(text)) {
    issues.push({ level: 'block', label: 'внешняя картинка', note: 'Картинки разрешены только встроенные.' });
  }
  return issues;
}

function pluginBackground(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^#[0-9a-f]{3,8}$/i.test(raw)) return raw;
  if (/^https:\/\/[^\s"'<>]{5,500}$/i.test(raw)) return raw;
  if (/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(raw) && raw.length <= 2800000) {
    return raw.replace(/\s+/g, '');
  }
  return '';
}

function pluginApp(value) {
  const app = value && typeof value === 'object' ? value : {};
  const models = [];
  for (const item of (Array.isArray(app.models) ? app.models : []).slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const id = String(item.id || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    const label = String(item.label || '').trim().slice(0, 60);
    const providerModel = String(item.provider_model || '').trim().slice(0, 160);
    if (!id || !label || !providerModel) continue;
    models.push({
      id,
      label,
      provider_model: providerModel,
      tagline: String(item.tagline || '').trim().slice(0, 120),
      accent: pluginColor(item.accent, '#7c6cff'),
    });
  }
  return {
    background: pluginBackground(app.background),
    models,
  };
}

function pluginPayload(body) {
  const scene = normalizeScene(body.scene);
  const code = String(body.code || '').slice(0, PLUGIN_LIMITS.code);
  const issues = auditPluginCode(code);
  return {
    name: String(body.name || 'Новый плагин').trim().slice(0, PLUGIN_LIMITS.name) || 'Новый плагин',
    description: String(body.description || '').trim().slice(0, 200),
    icon: String(body.icon || '🧩').slice(0, 8),
    version: String(body.version || '1.0.0').trim().slice(0, 20) || '1.0.0',
    author: String(body.author || '').trim().slice(0, 60),
    launcher: body.launcher === true,
    scene,
    app: pluginApp(body.app),
    code,
    issues,
    safe: !issues.some((issue) => issue.level === 'block'),
  };
}

function loadPlugins() {
  try {
    const parsed = JSON.parse(fs.readFileSync(PLUGINS_PATH, 'utf8'));
    plugins = Array.isArray(parsed.plugins) ? parsed.plugins : [];
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn(`[Люмен] Не удалось прочитать plugins.json: ${err.message}`);
    plugins = [];
  }
  for (const plugin of plugins) lastPluginId = Math.max(lastPluginId, plugin.id || 0);
}

function savePlugins() {
  const tmp = `${PLUGINS_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ plugins }, null, 2), 'utf8');
  fs.renameSync(tmp, PLUGINS_PATH);
}

function publicPlugin(plugin) {
  return {
    id: plugin.id,
    name: plugin.name,
    description: plugin.description || '',
    icon: plugin.icon || '🧩',
    version: plugin.version || '1.0.0',
    author: plugin.author || '',
    launcher: plugin.launcher === true,
    enabled: plugin.enabled !== false,
    source: plugin.source || 'local',
    scene: plugin.scene,
    app: plugin.app && typeof plugin.app === 'object'
      ? { background: plugin.app.background || '', models: Array.isArray(plugin.app.models) ? plugin.app.models : [] }
      : { background: '', models: [] },
    code: plugin.code || '',
    issues: plugin.issues || [],
    safe: plugin.safe !== false,
    createdAt: plugin.createdAt,
    updatedAt: plugin.updatedAt,
  };
}

function defaultPluginScene() {
  return {
    width: 360,
    height: 240,
    background: '#0e1018',
    widgets: [
      { id: 'title', type: 'text', x: 16, y: 14, w: 220, h: 26, text: 'Мой плагин', color: '#e8ecf7', bg: 'transparent', radius: 0, fontSize: 18 },
      { id: 'poke', type: 'button', x: 16, y: 60, w: 150, h: 42, text: 'Нажми меня', color: '#ffffff', bg: '#7c6cff', radius: 12, fontSize: 15 },
      { id: 'status', type: 'text', x: 16, y: 118, w: 300, h: 24, text: 'Готово', color: '#9aa4bf', bg: 'transparent', radius: 0, fontSize: 13 },
    ],
  };
}

const PLUGIN_CATALOG_DEFAULT = process.env.LUMEN_PLUGIN_CATALOG
  || 'https://raw.githubusercontent.com/lumen-assistant/Lumen/main/plugins/index.json';
const PLUGIN_FETCH_LIMIT = 4 * 1024 * 1024;

async function fetchPluginJson(url) {
  let parsed;
  try {
    parsed = new URL(String(url || ''));
  } catch {
    throw new HttpError(400, 'Ссылка указана неверно.');
  }
  if (!/^https?:$/.test(parsed.protocol)) {
    throw new HttpError(400, 'Ссылка должна начинаться с http:// или https://');
  }
  if (BLOCKED_HOST.test(parsed.hostname)) {
    throw new HttpError(400, 'Локальные адреса запрещены.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'Lumen' },
    });
    if (!response.ok) throw new HttpError(400, `Сервер ответил ${response.status}.`);
    const text = await response.text();
    if (text.length > PLUGIN_FETCH_LIMIT) throw new HttpError(413, 'Файл больше 300 КБ.');
    try {
      return JSON.parse(text);
    } catch {
      throw new HttpError(400, 'По ссылке не JSON-файл плагина.');
    }
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err.name === 'AbortError') throw new HttpError(408, 'Сервер не ответил вовремя.');
    throw new HttpError(400, `Не удалось скачать плагин: ${err.message}`);
  } finally {
    clearTimeout(timer);
  }
}

function normalizeCatalogEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 60);
  const url = String(raw.url || '').trim();
  if (!name || !/^https?:\/\//i.test(url)) return null;
  return {
    name,
    url,
    description: String(raw.description || '').slice(0, 200),
    icon: String(raw.icon || '🧩').slice(0, 8),
    version: String(raw.version || '1.0.0').slice(0, 20),
    author: String(raw.author || '').slice(0, 60),
  };
}

function nowIso() {
  return new Date().toISOString();
}

function pluginModels() {
  const result = {};
  for (const plugin of plugins) {
    if (!plugin || plugin.enabled === false || plugin.safe === false) continue;
    const app = plugin.app && typeof plugin.app === 'object' ? plugin.app : {};
    for (const model of Array.isArray(app.models) ? app.models : []) {
      const mid = String((model && model.id) || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
      const label = String((model && model.label) || '').trim().slice(0, 60);
      const providerModel = String((model && model.provider_model) || '').trim().slice(0, 160);
      if (!mid || !label || !providerModel) continue;
      result[`plugin-${plugin.id}-${mid}`] = {
        label,
        tagline: String((model && model.tagline) || '').slice(0, 120),
        provider_model: providerModel,
        accent: (model && model.accent) || '#7c6cff',
        custom: true,
        pluginId: plugin.id,
        pluginName: plugin.name,
      };
    }
  }
  return result;
}

function activePluginBackground() {
  for (const plugin of plugins) {
    if (!plugin || plugin.enabled === false || plugin.safe === false) continue;
    const app = plugin.app && typeof plugin.app === 'object' ? plugin.app : {};
    const background = pluginBackground(app.background);
    if (background) return background;
  }
  return '';
}

// Секретные модели: живут только в памяти процесса и исчезают после перезапуска.
// В CONFIG.models они не попадают, поэтому в config.json не сохраняются.
const ephemeralModels = {};

function allModels() {
  return { ...CONFIG.models, ...pluginModels(), ...ephemeralModels };
}

function modelMeta(modelKey) {
  return allModels()[modelKey] || null;
}

function defaultModel() {
  return Object.keys(CONFIG.models)[0];
}

function normalizeModel(model) {
  return Object.prototype.hasOwnProperty.call(allModels(), model) ? model : defaultModel();
}

function visionModel() {
  const found = Object.entries(allModels()).find(([, model]) => model && model.vision);
  return found ? found[0] : null;
}

function providerConfigFor(modelKey) {
  const meta = modelMeta(modelKey) || {};
  const providerId = typeof meta.provider === 'string' && meta.provider ? meta.provider : '';
  if (providerId) {
    const preset = PROVIDER_PRESETS[providerId] || null;
    const saved = (CONFIG.providers && CONFIG.providers[providerId]) || {};
    const apiKey = String(saved.api_key || '').trim();
    return {
      id: providerId,
      style: (preset && preset.style) || 'openai',
      baseUrl: String(saved.base_url || (preset && preset.base_url) || '').replace(/\/+$/, ''),
      apiKey,
      configured: Boolean(apiKey) || providerId === 'ollama',
    };
  }
  const apiKey = String(CONFIG.provider.api_key || '').trim();
  return {
    id: 'default',
    style: 'openai',
    baseUrl: String(CONFIG.provider.base_url || '').replace(/\/+$/, ''),
    apiKey,
    configured: Boolean(apiKey),
  };
}

function anyProviderConfigured() {
  if (String(CONFIG.provider.api_key || '').trim()) return true;
  return Object.entries(CONFIG.providers || {}).some(([id, saved]) => {
    if (!saved) return false;
    if (id === 'ollama') return true;
    return Boolean(String(saved.api_key || '').trim());
  });
}

function providerModelsPayload() {
  const providers = Object.entries(PROVIDER_PRESETS).map(([id, preset]) => {
    const saved = (CONFIG.providers && CONFIG.providers[id]) || {};
    return {
      id,
      label: preset.label,
      baseUrl: saved.base_url || preset.base_url,
      style: preset.style,
      accent: preset.accent || '#7c6cff',
      hasKey: Boolean(String(saved.api_key || '').trim()),
      defaultBaseUrl: preset.base_url || '',
    };
  });
  const models = visibleModels().map(([id, model]) => ({
    id,
    label: model.label || id,
    tagline: model.tagline || '',
    accent: model.accent || '#7c6cff',
    vision: Boolean(model.vision),
    provider: model.provider || '',
    providerModel: model.provider_model || '',
    custom: model.custom === true,
    plugin: Boolean(model.pluginId),
    flagship: model.flagship === true,
  }));
  return {
    providers,
    models,
    baseUrl: CONFIG.provider.base_url || '',
    hasKey: Boolean(String(CONFIG.provider.api_key || '').trim()),
  };
}

function providerBase(company, baseUrl) {
  const preset = PROVIDER_PRESETS[company];
  const candidate = String(baseUrl || (preset && preset.base_url) || '').trim().replace(/\/+$/, '');
  if (!candidate || !/^https?:\/\//i.test(candidate)) throw new HttpError(400, 'Укажи Base URL.');
  return candidate;
}

function slugModelId(company, modelId) {
  const slug = String(modelId).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return `${company}-${slug || 'model'}`.slice(0, 64);
}

async function listProviderModels(body) {
  const company = String(body.company || '').trim();
  const preset = PROVIDER_PRESETS[company];
  if (!preset) throw new HttpError(400, 'Выбери компанию.');
  const saved = (CONFIG.providers && CONFIG.providers[company]) || {};
  const apiKey = String(body.apiKey || saved.api_key || '').trim();
  if (!apiKey && company !== 'ollama') throw new HttpError(400, 'Введи API key.');
  const base = providerBase(company, body.baseUrl || saved.base_url);
  const headers = preset.style === 'anthropic'
    ? { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' }
    : (apiKey ? { Authorization: `Bearer ${apiKey}` } : {});
  const url = preset.style === 'anthropic' ? `${base}/v1/models?limit=100` : `${base}/models`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    const raw = await response.text();
    if (!response.ok) {
      let detail = raw.slice(0, 180);
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.error && parsed.error.message) detail = parsed.error.message;
      } catch {
        /* не JSON */
      }
      throw new HttpError(400, `Сервис ответил ${response.status}: ${detail}`);
    }
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new HttpError(400, 'Сервис вернул не JSON.');
    }
    const list = Array.isArray(data)
      ? data
      : (Array.isArray(data.data) ? data.data : (Array.isArray(data.models) ? data.models : []));
    const seen = new Set();
    const models = [];
    for (const item of list) {
      const id = typeof item === 'string' ? item : String((item && (item.id || item.name)) || '');
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const label = typeof item === 'string' ? item : String(item.display_name || item.name || item.id || id);
      models.push({ id: id.slice(0, 160), label: label.slice(0, 120) });
      if (models.length >= 200) break;
    }
    return models;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err.name === 'AbortError') throw new HttpError(408, 'Сервис не ответил вовремя.');
    throw new HttpError(400, `Не удалось получить модели: ${err.message}`);
  } finally {
    clearTimeout(timer);
  }
}

function connectProvider(body) {
  const company = String(body.company || '').trim();
  const preset = PROVIDER_PRESETS[company];
  if (!preset) throw new HttpError(400, 'Выбери компанию.');
  const saved = (CONFIG.providers && CONFIG.providers[company]) || {};
  const apiKey = String(body.apiKey || saved.api_key || '').trim();
  if (!apiKey && company !== 'ollama') throw new HttpError(400, 'Введи API key.');
  const baseUrl = providerBase(company, body.baseUrl || saved.base_url);
  const list = Array.isArray(body.models) ? body.models : [];
  if (!list.length) throw new HttpError(400, 'Выбери хотя бы одну модель.');
  CONFIG.providers[company] = { base_url: baseUrl, api_key: apiKey };
  let added = 0;
  for (const item of list.slice(0, 30)) {
    const providerModel = String((item && item.id) || '').trim().slice(0, 160);
    if (!providerModel) continue;
    const id = slugModelId(company, providerModel);
    const label = String((item && item.label) || providerModel).trim().slice(0, 60) || providerModel;
    CONFIG.models[id] = {
      label,
      tagline: preset.label,
      provider_model: providerModel,
      accent: preset.accent || '#7c6cff',
      provider: company,
      custom: true,
    };
    added += 1;
  }
  if (!added) throw new HttpError(400, 'Не удалось добавить модели.');
  saveConfig();
  return added;
}

const REASONING_LEVELS = ['normal', 'high', 'max'];
const REASONING_TOKENS = { normal: 900, high: 1400, max: 2400 };

function aiSettings() {
  const ai = CONFIG.ai && typeof CONFIG.ai === 'object' ? CONFIG.ai : {};
  const level = REASONING_LEVELS.includes(ai.reasoning_level) ? ai.reasoning_level : 'normal';
  const rawTemperature = Number(ai.temperature);
  const temperature = Number.isFinite(rawTemperature)
    ? Math.min(1.2, Math.max(0, rawTemperature))
    : 0.7;
  return {
    reasoning: ai.reasoning !== false,
    level,
    internet: ai.internet === true,
    temperature: Number(temperature.toFixed(2)),
    useMemory: ai.use_memory !== false,
    agent: ai.agent === true,
    pointer: ai.pointer !== false,
  };
}

function maxTokens(settings) {
  if (!settings.reasoning) return 700;
  return REASONING_TOKENS[settings.level] || REASONING_TOKENS.normal;
}

const APP_THEMES = ['dark', 'midnight', 'light', 'auto'];
const APP_DENSITIES = ['comfortable', 'compact'];

function appSettings() {
  const app = CONFIG.app && typeof CONFIG.app === 'object' ? CONFIG.app : {};
  const base = DEFAULT_CONFIG.app;
  const zoom = Number(app.zoom);
  const fontScale = Number(app.fontScale);
  const backgroundDim = Number(app.backgroundDim);
  return {
    theme: APP_THEMES.includes(app.theme) ? app.theme : base.theme,
    accent: pluginColor(app.accent, base.accent),
    fontScale: Number.isFinite(fontScale) ? Math.min(1.5, Math.max(0.8, Number(fontScale.toFixed(2)))) : base.fontScale,
    density: APP_DENSITIES.includes(app.density) ? app.density : base.density,
    showTimestamps: app.showTimestamps !== false,
    showAvatars: app.showAvatars !== false,
    sendOnEnter: app.sendOnEnter !== false,
    sound: app.sound !== false,
    animations: app.animations !== false,
    autoScroll: app.autoScroll !== false,
    confirmDelete: app.confirmDelete !== false,
    codeWrap: app.codeWrap !== false,
    backgroundDim: Number.isFinite(backgroundDim) ? Math.min(80, Math.max(0, Math.round(backgroundDim))) : base.backgroundDim,
    zoom: Number.isFinite(zoom) ? Math.min(1.4, Math.max(0.8, Number(zoom.toFixed(2)))) : base.zoom,
    alwaysOnTop: app.alwaysOnTop === true,
  };
}

function visibleModels() {
  return Object.entries(allModels()).filter(([, model]) => model && !model.hidden);
}


const IMAGE_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function saveImage(dataUrl) {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(dataUrl || ''));
  if (!match) throw new HttpError(400, 'Неподдерживаемый формат изображения.');
  const mime = match[1].toLowerCase();
  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (!buffer.length) throw new HttpError(400, 'Пустое изображение.');
  if (buffer.length > 6 * 1024 * 1024) {
    throw new HttpError(413, 'Изображение больше 6 МБ.');
  }
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${IMAGE_EXT[mime] || 'jpg'}`;
  fs.writeFileSync(path.join(IMAGES_DIR, name), buffer);
  return `/images/${name}`;
}

function findChat(id) {
  return store.chats.find((chat) => chat.id === id);
}

function publicChat(chat) {
  const messages = chat.messages || [];
  const last = messages[messages.length - 1];
  return {
    id: chat.id,
    title: chat.title,
    model: chat.model,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
    messageCount: messages.length,
    preview: last
      ? (last.content || (Array.isArray(last.images) && last.images.length ? 'Фото' : '')).replace(/\s+/g, ' ').slice(0, 120)
      : '',
  };
}

function createChat(model) {
  const stamp = nowIso();
  const chat = {
    id: ++lastChatId,
    title: DEFAULT_TITLE,
    model: normalizeModel(model),
    createdAt: stamp,
    updatedAt: stamp,
    messages: [],
  };
  store.chats.push(chat);
  saveStore();
  return chat;
}

function addMessage(chat, role, content, model = null, sources = null, images = null, thought = null) {
  const message = { id: ++lastMessageId, role, content, model, createdAt: nowIso() };
  if (Array.isArray(sources) && sources.length) message.sources = sources;
  if (Array.isArray(images) && images.length) message.images = images;
  if (typeof thought === 'string' && thought.trim()) message.thought = thought.trim().slice(0, 2000);
  chat.messages.push(message);
  chat.updatedAt = message.createdAt;
  saveStore();
  return message;
}

function imagePart(relativePath) {
  const file = path.join(IMAGES_DIR, path.basename(relativePath));
  if (!fs.existsSync(file)) return null;
  const ext = path.extname(file).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  return {
    type: 'image_url',
    image_url: { url: `data:${mime};base64,${fs.readFileSync(file).toString('base64')}` },
  };
}

function buildHistory(chat) {
  const slice = chat.messages.slice(-MAX_CONTEXT_MESSAGES);
  let lastImageIndex = -1;
  for (let index = slice.length - 1; index >= 0; index -= 1) {
    if (slice[index].role === 'user' && Array.isArray(slice[index].images) && slice[index].images.length) {
      lastImageIndex = index;
      break;
    }
  }
  return slice.map((message, index) => {
    if (index === lastImageIndex) {
      const parts = [{ type: 'text', text: message.content || 'Что на изображении?' }];
      for (const relativePath of message.images) {
        const part = imagePart(relativePath);
        if (part) parts.push(part);
      }
      return { role: message.role, content: parts };
    }
    return {
      role: message.role,
      content: message.content || (Array.isArray(message.images) && message.images.length ? 'Фото' : ''),
    };
  });
}

function chunkText(text) {
  const size = 1200;
  const overlap = 200;
  const clean = String(text).replace(/\r\n/g, '\n').trim();
  const chunks = [];
  let start = 0;
  while (start < clean.length && chunks.length < 80) {
    let end = Math.min(clean.length, start + size);
    if (end < clean.length) {
      const slice = clean.slice(start, end);
      const breakAt = Math.max(slice.lastIndexOf('\n\n'), slice.lastIndexOf('\n'), slice.lastIndexOf('. '));
      if (breakAt > size * 0.55) end = start + breakAt + 1;
    }
    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= clean.length) break;
    const next = end - overlap;
    start = next > start ? next : end;
  }
  return chunks;
}

async function embedText(text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(`${OLLAMA_BASE}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: EMBED_MODEL, prompt: text }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status}${detail ? `: ${detail.slice(0, 120)}` : ''}`);
    }
    const data = await response.json();
    if (!Array.isArray(data.embedding) || !data.embedding.length) throw new Error('пустой вектор');
    return data.embedding;
  } finally {
    clearTimeout(timer);
  }
}

const STOP_WORDS = new Set([
  'что', 'как', 'где', 'когда', 'почему', 'зачем', 'это', 'для', 'или', 'при', 'над', 'под',
  'без', 'про', 'все', 'его', 'она', 'они', 'мне', 'меня', 'тебя', 'тебе', 'если', 'чтобы',
  'также', 'тоже', 'есть', 'быть', 'было', 'были', 'будет', 'можно', 'нужно', 'очень',
  'более', 'менее', 'какой', 'какая', 'какие', 'кого', 'чего', 'этот', 'эта', 'эти',
]);

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

function keywordScore(query, text) {
  const queryTokens = [...new Set(tokenize(query))];
  if (!queryTokens.length) return 0;
  const tokens = tokenize(text);
  const tokenSet = new Set(tokens);
  let hits = 0;
  for (const token of queryTokens) {
    if (tokenSet.has(token)) {
      hits += 1;
    } else if (token.length >= 5) {
      const prefix = token.slice(0, 5);
      if (tokens.some((candidate) => candidate.startsWith(prefix))) hits += 0.5;
    }
  }
  return hits / queryTokens.length;
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let index = 0; index < a.length; index += 1) {
    dot += a[index] * b[index];
    normA += a[index] * a[index];
    normB += b[index] * b[index];
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function retrieveContext(query, limit = 5) {
  if (!brain.chunks.length) return [];
  let queryEmbedding = null;
  if (brain.chunks.some((chunk) => Array.isArray(chunk.embedding) && chunk.embedding.length)) {
    try {
      queryEmbedding = await embedText(query);
    } catch (err) {
      console.warn(`[Люмен] Не удалось получить эмбеддинг запроса: ${err.message}`);
    }
  }
  const scored = brain.chunks
    .map((chunk) => {
      const lexical = keywordScore(query, chunk.text);
      let score = lexical;
      if (queryEmbedding && Array.isArray(chunk.embedding) && chunk.embedding.length) {
        score = cosineSimilarity(queryEmbedding, chunk.embedding) + Math.min(lexical, 1) * 0.12;
      }
      return { chunk, score };
    })
    .sort((a, b) => b.score - a.score);
  const threshold = queryEmbedding ? 0.55 : 0.2;
  return scored.filter((item) => item.score >= threshold).slice(0, limit);
}

function buildSystemPrompt(retrieved, settings = aiSettings(), pages = [], modelLabel = '', hasImages = false, thought = '', sourcesMissing = false) {
  const parts = [brain.persona || CONFIG.assistant.system_prompt];
  if (modelLabel) parts.push(`Сейчас ты отвечаешь на модели ${modelLabel}.`);
  if (settings.reasoning) {
    const instructions = {
      normal: 'Сначала коротко продумай ответ про себя, затем дай готовый результат. Не выводи ход рассуждений.',
      high: 'Продумай несколько шагов, проверь факты и логику, затем ответь. Ход мыслей не показывай — только итог.',
      max: 'Разбери вопрос глубоко: рассмотри варианты, проверь себя на ошибки и только потом ответь. Ответ должен быть подробным и структурным, но без внутренних рассуждений.',
    };
    parts.push(`Режим размышления включён (уровень: ${settings.level}). ${instructions[settings.level] || instructions.normal}`);
  } else {
    parts.push('Размышления выключены. Отвечай сразу, коротко и по делу, без длинных рассуждений и оговорок.');
  }
  parts.push(
    settings.internet
      ? 'Доступ к интернету включён. Если в сообщении есть ссылка, её текст приложен ниже. Не выдумывай свежие факты, которых нет в контексте.'
      : 'Доступ к интернету выключен. Не утверждай, что открыл ссылку или проверил свежие данные. Если это нужно, попроси включить интернет в настройках.',
  );
  const stylePhrases = Array.isArray(CONFIG.assistant.style_phrases)
    ? CONFIG.assistant.style_phrases.map((phrase) => String(phrase || '').trim()).filter(Boolean).slice(0, 8)
    : [];
  if (stylePhrases.length) {
    parts.push(
      'Иногда добавляй короткую фразу от себя, чтобы ответ звучал живее. ' +
      `Можешь использовать обороты: ${stylePhrases.map((phrase) => `«${phrase}»`).join(', ')}. ` +
      'Не больше одной такой фразы на ответ, только там, где она уместна. Не заменяй ею содержательный ответ и не выдумывай факты.',
    );
  }
  if (retrieved.length) {
    parts.push(
      'Фрагменты из личной базы знаний пользователя. Если они относятся к вопросу — опирайся на них. ' +
      'Не вставляй в текст ответа пометки вида [Источник: …] и не перечисляй источники — приложение само покажет их под ответом. ' +
      'Если ответа в них нет — честно скажи об этом.\n\n' +
      retrieved.map((item, index) => `[${index + 1}] ${item.chunk.name}\n${item.chunk.text}`).join('\n\n'),
    );
  }
  if (pages.length) {
    parts.push(
      'ВАЖНО: сервер уже скачал эти страницы вместо тебя. Тебе не нужно ничего открывать или иметь доступ к сети — ' +
      'текст ниже уже получен и является содержимым найденных материалов. ' +
      'Отвечай на вопрос ТОЛЬКО по этим материалам, не добавляй факты из головы. ' +
      'Если в них нет прямого ответа — так и скажи. ' +
      'Ссылки, которые разрешено указывать, — только из списка ниже; не придумывай адреса. ' +
      'Не вставляй в текст ответа пометки вида [Источник: …] и не вставляй ссылки-источники — приложение само покажет их под ответом.\n\n' +
      'Доступные ссылки:\n' +
      pages.map((page) => `- ${page.url}`).join('\n') + '\n\n' +
      pages.map((page, index) => `[Страница ${index + 1}] ${page.url}\n${page.title ? `${page.title}\n` : ''}${page.text}`).join('\n\n'),
    );
  }
  if (settings.useMemory && brain.memory.length) {
    parts.push(
      'Проверенные факты о пользователе. Обязательно учитывай их в ответе, даже если вопрос сформулирован иначе. ' +
      'Не утверждай, что не знаешь факт, если он есть ниже:\n' +
      brain.memory.slice(-20).map((item) => `- ${item.text}`).join('\n'),
    );
  }
  if (settings.agent) {
    parts.push(
      'Доступ к компьютеру включён. Действия выполняет приложение после разрешения пользователя. ' +
      'Если нужно что-то сделать с файлами или системой, ответь РОВНО одним блоком и больше ничем: ' +
      '```tool\n' +
      '{"name":"make_dir","args":{"path":"C:\\\\Users\\\\danys\\\\Documents\\\\Новая папка"}}\n' +
      '```\n' +
      'Строго валидный JSON: двойные кавычки, ключи name и args, без комментариев. ' +
      'Инструменты: list_dir {path}, read_file {path}, write_file {path, content}, make_dir {path}, ' +
      'copy_path {from, to}, move_path {from, to}, delete_path {path}, open_path {path}, run_command {command, cwd}. ' +
      'Управление мышью и клавиатурой (курсор на экране показывает, куда нажмёт): screen_info {}, ' +
      'window_list {}, screenshot {}, mouse_move {x, y}, mouse_click {x, y, button, count}, ' +
      'mouse_scroll {x, y, delta}, type_text {text}, press_keys {keys}. ' +
      'Клавиши пиши как ctrl+s, alt+tab, enter, win, shift+f5. ' +
      'Пути абсолютные, Windows, внутри домашней папки пользователя. Один вызов за ответ. ' +
      'Если задача из нескольких шагов — сделай первый и дождись результата. ' +
      'Для обычного вопроса отвечай текстом, без блока. Никогда не выдумывай результаты команд.',
    );
  }

  if (sourcesMissing) {
    parts.push(
      'Интернет включён, но найти статью по этому вопросу не удалось. Не выдумывай факты, даты и имена: ' +
      'если вопрос требует точных или свежих данных, честно скажи, что проверить не получилось. ' +
      'Если можешь ответить из общих знаний — ответь и предупреди, что это без проверки.',
    );
  }
  if (thought) {
    parts.push(
      'Твой черновик размышления перед ответом (пользователь его видит). Опирайся на него, ' +
      'но не повторяй дословно и не добавляй в ответ служебные пометки:\n' +
      thought,
    );
  }
  if (hasImages) {
    parts.push(
      'Пользователь приложил изображение. Смотри на него внимательно и отвечай по содержимому: ' +
      'сначала коротко опиши, что видно (объекты, люди, обстановка), затем прочитай весь видимый текст, ' +
      'затем выполни просьбу пользователя. Если это скриншот с текстом или таблицей — перепиши ключевые данные. ' +
      'Если деталей не хватает — скажи, что именно не видно, вместо догадок.',
    );
  }
  return parts.join('\n\n');
}


function demoReply(modelKey, userText) {
  const meta = modelMeta(modelKey) || {};
  const label = meta.label || modelKey;
  let snippet = userText.replace(/\s+/g, ' ').trim();
  if (snippet.length > 180) snippet = `${snippet.slice(0, 177)}…`;
  return (
    `**${label} · демо-режим.** Живая модель пока не подключена, поэтому это ответ-заглушка.\n\n` +
    `Ваш запрос дошёл до сервера: «${snippet}»\n\n` +
    'Чтобы Люмен отвечал по-настоящему, откройте «Ещё → Подключение API», выберите компанию, ' +
    'вставьте API key и добавьте нужные модели.'
  );
}

function anthropicMessages(history) {
  const merged = [];
  for (const message of history) {
    const role = message.role === 'assistant' ? 'assistant' : 'user';
    const blocks = [];
    if (Array.isArray(message.content)) {
      for (const part of message.content) {
        if (!part || typeof part !== 'object') continue;
        if (part.type === 'text' && part.text) blocks.push({ type: 'text', text: String(part.text) });
        else if (part.type === 'image_url' && part.image_url && typeof part.image_url.url === 'string') {
          const match = /^data:([^;,]+);base64,(.+)$/i.exec(part.image_url.url);
          if (match) blocks.push({ type: 'image', source: { type: 'base64', media_type: match[1], data: match[2] } });
        }
      }
    } else if (message.content) {
      blocks.push({ type: 'text', text: String(message.content) });
    }
    if (!blocks.length) continue;
    const last = merged[merged.length - 1];
    if (last && last.role === role) last.content = last.content.concat(blocks);
    else merged.push({ role, content: blocks });
  }
  return merged;
}

function providerRequest(modelKey, history, systemPrompt, settings, stream, fullTokens = false) {
  const meta = modelMeta(modelKey) || {};
  const provider = providerConfigFor(modelKey);
  const system = systemPrompt || CONFIG.assistant.system_prompt;
  const model = meta.provider_model || modelKey;
  const power = Number(meta.boost) > 0 ? Number(meta.boost) : 1;
  const tokenLimit = Math.round(maxTokens(settings) * power);
  if (provider.style === 'anthropic') {
    return {
      provider,
      url: `${provider.baseUrl}/v1/messages`,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': provider.apiKey,
        'anthropic-version': '2023-06-01',
      },
      payload: {
        model,
        max_tokens: stream ? (fullTokens ? tokenLimit : Math.min(512, tokenLimit)) : tokenLimit,
        system,
        messages: anthropicMessages(history),
        temperature: Math.min(1, Math.max(0, Number(settings.temperature) || 0.7)),
        ...(stream ? { stream: true } : {}),
      },
    };
  }
  const payload = {
    model,
    messages: [{ role: 'system', content: system }, ...history],
    temperature: settings.temperature,
    max_tokens: stream ? (fullTokens ? tokenLimit : Math.min(360, tokenLimit)) : tokenLimit,
  };
  if (/^(o1|o3|o4)/.test(String(model))) {
    delete payload.temperature;
    delete payload.max_tokens;
  }
  if (stream) payload.stream = true;
  return {
    provider,
    url: `${provider.baseUrl}/chat/completions`,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.apiKey}` },
    payload,
  };
}

function providerText(data, style) {
  if (style === 'anthropic') {
    const blocks = data && Array.isArray(data.content) ? data.content : [];
    return blocks.map((block) => (block && block.type === 'text' ? block.text || '' : '')).join('');
  }
  let content = data && data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content
    : '';
  if (Array.isArray(content)) content = content.map((part) => (part && part.text) || '').join('');
  return typeof content === 'string' ? content : '';
}

async function callProvider(modelKey, history, systemPrompt, settings = aiSettings()) {
  const meta = modelMeta(modelKey) || {};
  const request = providerRequest(modelKey, history, systemPrompt, settings, false);
  if (!request.provider.configured) {
    const last = history[history.length - 1] || {};
    const text = Array.isArray(last.content)
      ? ((last.content.find((part) => part.type === 'text') || {}).text || 'Фото')
      : (last.content || 'Фото');
    return demoReply(modelKey, text);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Number(CONFIG.provider.timeout || 90) * 1000);
  let response;
  let raw;
  try {
    response = await fetch(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(request.payload),
      signal: controller.signal,
    });
    raw = await response.text();
  } catch (err) {
    if (err.name === 'AbortError') throw new ProviderError('API не ответил вовремя. Попробуйте ещё раз.');
    throw new ProviderError(`Не удалось связаться с API: ${err.message}`);
  } finally {
    clearTimeout(timer);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new ProviderError(`API вернул не-JSON (код ${response.status}).`);
  }
  if (!response.ok) {
    const detail = data && data.error && data.error.message ? data.error.message : raw.slice(0, 300);
    if (/not found|does not exist|try pulling|no such model/i.test(detail)) {
      throw new ProviderError(
        `Модель ${meta.label || modelKey} ещё не скачана (${request.payload.model}). ` +
        `Скачай её командой: ollama pull ${request.payload.model}`,
      );
    }
    throw new ProviderError(`API вернул ${response.status}: ${detail}`);
  }

  const content = providerText(data, request.provider.style);
  if (!content.trim()) throw new ProviderError('Модель вернула пустой ответ.');
  return content.trim();
}

/* ---------- потоковая генерация ---------- */

async function streamProvider(modelKey, history, systemPrompt, settings, onDelta, opts = {}) {
  const request = providerRequest(modelKey, history, systemPrompt, settings, true, opts.fullTokens === true);
  if (!request.provider.configured) throw new ProviderError('Провайдер не настроен.');
  const style = request.provider.style;

  const controller = new AbortController();
  let userAborted = false;
  const external = opts.signal || null;
  const abortFromUser = () => {
    userAborted = true;
    controller.abort();
  };
  if (external) {
    if (external.aborted) abortFromUser();
    else external.addEventListener('abort', abortFromUser, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), Number(CONFIG.provider.timeout || 90) * 1000);
  const cleanup = () => {
    clearTimeout(timer);
    if (external) external.removeEventListener('abort', abortFromUser);
  };
  let response;
  try {
    response = await fetch(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(request.payload),
      signal: controller.signal,
    });
  } catch (err) {
    cleanup();
    if (err.name === 'AbortError') {
      if (userAborted) {
        const aborted = new ProviderError('Генерация остановлена.');
        aborted.aborted = true;
        throw aborted;
      }
      throw new ProviderError('API не ответил вовремя.');
    }
    throw new ProviderError(`Не удалось связаться с API: ${err.message}`);
  }

  if (!response.ok || !response.body) {
    cleanup();
    const detail = await response.text().catch(() => '');
    let message = detail.slice(0, 220);
    try {
      const parsed = JSON.parse(detail);
      if (parsed && parsed.error && parsed.error.message) message = parsed.error.message;
    } catch {
      /* не JSON */
    }
    throw new ProviderError(`API вернул ${response.status}: ${message}`);
  }

  let buffer = '';
  let full = '';
  try {
    for await (const chunk of response.body) {
      buffer += Buffer.from(chunk).toString('utf8');
      let cut;
      while ((cut = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, cut).trim();
        buffer = buffer.slice(cut + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        try {
          const parsed = JSON.parse(data);
          let piece = '';
          if (style === 'anthropic') {
            if (parsed && parsed.type === 'content_block_delta' && parsed.delta && typeof parsed.delta.text === 'string') {
              piece = parsed.delta.text;
            }
          } else {
            const delta = parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].delta;
            piece = delta && typeof delta.content === 'string' ? delta.content : '';
          }
          if (piece) {
            full += piece;
            onDelta(piece);
          }
        } catch {
          /* частичный JSON — пропускаем */
        }
      }
    }
  } catch (err) {
    if (err.name === 'AbortError' || userAborted) {
      if (userAborted) {
        const aborted = new ProviderError('Генерация остановлена.');
        aborted.aborted = true;
        throw aborted;
      }
      throw new ProviderError('API не ответил вовремя.');
    }
    throw new ProviderError(`Поток прервался: ${err.message}`);
  } finally {
    cleanup();
  }
  if (!full.trim()) throw new ProviderError('Модель вернула пустой ответ.');
  return full.trim();
}

/* ---------- интернет ---------- */

const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const MAX_PAGE_CHARS = 12000;
const MAX_PAGE_LINKS = 2;
const BLOCKED_HOST = /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i;

function extractUrls(text) {
  const matches = String(text || '').match(/https?:\/\/[^\s<>"'`]+/gi) || [];
  const urls = [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[),.;!?]+$/, '');
    if (!urls.includes(cleaned) && urls.length < MAX_PAGE_LINKS) urls.push(cleaned);
  }
  return urls;
}

function decodeEntities(value) {
  const named = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»',
    mdash: '—', ndash: '–', hellip: '…', copy: '©', reg: '®', trade: '™', deg: '°',
  };
  return String(value)
    .replace(/&#(\d+);/g, (_, code) => {
      const point = Number(code);
      return point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => {
      const point = parseInt(code, 16);
      return point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
    })
    .replace(/&([a-z]+);/gi, (match, name) => {
      const key = name.toLowerCase();
      return Object.prototype.hasOwnProperty.call(named, key) ? named[key] : match;
    });
}

function stripTags(html) {
  const stripped = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(stripped)
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function pickRegion(html) {
  const source = String(html);
  const main = /<main[\s>][\s\S]*?<\/main>/i.exec(source);
  if (main && main[0].length > 400) return main[0];
  const article = /<article[\s>][\s\S]*?<\/article>/i.exec(source);
  if (article && article[0].length > 400) return article[0];
  return source
    .replace(/<nav[\s>][\s\S]*?<\/nav>/gi, ' ')
    .replace(/<header[\s>][\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s>][\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s>][\s\S]*?<\/aside>/gi, ' ');
}

function htmlToText(html) {
  const source = String(html);
  const blocks = [];
  const blockRe = /<(h[1-4]|p|blockquote|pre)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = blockRe.exec(source)) !== null && blocks.length < 300) {
    const text = stripTags(match[2]);
    if (text.length > 1) blocks.push(text);
  }
  if (blocks.length) {
    const joined = blocks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
    if (joined.length > 80) return joined;
  }
  return stripTags(pickRegion(source));
}

function detectCharset(buffer, contentType) {
  const header = /charset=([\w-]+)/i.exec(contentType || '');
  if (header) return header[1].toLowerCase();
  const head = buffer.subarray(0, 4096).toString('latin1');
  const meta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head);
  if (meta) return meta[1].toLowerCase();
  return 'utf-8';
}

async function fetchPage(rawUrl) {
  const parsed = new URL(rawUrl);
  if (!/^https?:$/.test(parsed.protocol)) throw new Error('поддерживаются только http и https');
  if (BLOCKED_HOST.test(parsed.hostname)) throw new Error('локальные и служебные адреса открывать нельзя');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let response;
  try {
    response = await fetch(parsed.href, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Lumen/1.1',
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.8,*/*;q=0.5',
        'Accept-Language': 'ru,en;q=0.8',
      },
    });
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('сайт не ответил за 15 секунд');
    throw new Error(`не удалось открыть: ${err.message}`);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new Error(`сайт вернул HTTP ${response.status}`);

  const type = String(response.headers.get('content-type') || '');
  if (!/text|html|json|xml/i.test(type) && type) throw new Error(`неподдерживаемый тип: ${type.slice(0, 40)}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > MAX_PAGE_BYTES) throw new Error('страница больше 2 МБ');

  let decoded;
  try {
    decoded = new TextDecoder(detectCharset(buffer, type)).decode(buffer);
  } catch {
    decoded = buffer.toString('utf8');
  }

  const titleMatch = decoded.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]).replace(/\s+/g, ' ').trim().slice(0, 160) : '';
  const plain = /html/i.test(type) || /<html[\s>]/i.test(decoded.slice(0, 500)) ? htmlToText(decoded) : decoded.trim();
  const text = plain.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_PAGE_CHARS);
  if (!text) throw new Error('на странице нет текста');
  return { url: parsed.href, host: parsed.host, title, text };
}


/* ---------- Википедия ---------- */

const WIKI_API = 'https://ru.wikipedia.org/w/api.php';
const WIKI_SUMMARY = 'https://ru.wikipedia.org/api/rest_v1/page/summary/';
const WIKI_SKIP = /^(привет|здравствуй|хай|спасибо|пока|как дела|доброе утро|добрый вечер|напиши код|сделай сайт)\b/i;

const WIKI_NOISE = new Set([
  'кто', 'что', 'когда', 'где', 'почему', 'зачем', 'как', 'какой', 'какая', 'какие', 'чем',
  'расскажи', 'расскажите', 'объясни', 'объясните', 'напиши', 'напишите', 'ответь', 'ответьте',
  'скажи', 'скажите', 'подскажи', 'пожалуйста', 'кратко', 'коротко', 'подробно', 'одним',
  'предложением', 'укажи', 'укажите', 'источник', 'источники', 'мне', 'про', 'об', 'это',
  'такое', 'значит', 'можно', 'нужно', 'дай', 'найди', 'поищи', 'покажи', 'перечисли',
  'говорится', 'сказано', 'документах', 'документы', 'документе', 'моих', 'моём', 'моем',
  'тремя', 'пунктами', 'пунктов', 'списком', 'тексте', 'файле', 'файлах', 'напиши',
  'объяснить', 'сравни', 'сделай', 'помоги', 'хочу', 'надо', 'важно', 'самое',
]);

function wikiQuery(text) {
  const source = String(text || '').replace(/https?:\/\/\S+/gi, ' ');

  const quoted = /[«"']([^»"']{3,80})[»"']/.exec(source);
  if (quoted) return quoted[1].replace(/\s+/g, ' ').trim();

  const words = source
    .toLowerCase()
    .replace(/[^a-zа-яё0-9\-\s]+/gi, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !WIKI_NOISE.has(word));
  return words.slice(0, 7).join(' ').slice(0, 120);
}

async function wikiJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Lumen/1.3 (local assistant; contact: user)',
        Accept: 'application/json',
      },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function searchWikipedia(text) {
  const query = wikiQuery(text);
  if (query.length < 8 || WIKI_SKIP.test(query)) return [];
  const searchUrl =
    `${WIKI_API}?action=query&format=json&list=search&srlimit=2&srsearch=` + encodeURIComponent(query);
  const found = await wikiJson(searchUrl);
  const hits = found && found.query && Array.isArray(found.query.search) ? found.query.search : [];
  const pages = [];
  for (const hit of hits.slice(0, 2)) {
    const title = String(hit.title || '').trim();
    if (!title) continue;
    try {
      const summary = await wikiJson(WIKI_SUMMARY + encodeURIComponent(title));
      const extract = String(summary.extract || '').trim();
      if (extract.length < 60) continue;
      const probe = (title + ' ' + extract.slice(0, 400)).toLowerCase();
      const tokens = query.toLowerCase().split(' ').filter((word) => word.length >= 4);
      const relevant = !tokens.length || tokens.some((word) => probe.includes(word));
      if (!relevant) continue;
      pages.push({
        url: (summary.content_urls && summary.content_urls.desktop && summary.content_urls.desktop.page) ||
          `https://ru.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s/g, '_'))}`,
        host: 'ru.wikipedia.org',
        title,
        text: extract.slice(0, 1800),
      });
    } catch (err) {
      console.warn(`[Люмен] Википедия: статья «${title}» не открылась: ${err.message}`);
    }
  }
  return pages;
}

async function searchDuckDuckGo(text) {
  const query = wikiQuery(text);
  if (query.length < 4) return [];
  const url = 'https://api.duckduckgo.com/?format=json&no_html=1&skip_disambig=1&q=' + encodeURIComponent(query);
  const data = await wikiJson(url);
  const pages = [];
  const abstract = String((data && data.AbstractText) || '').trim();
  if (abstract.length > 60) {
    pages.push({
      url: String(data.AbstractURL || 'https://duckduckgo.com/'),
      host: 'duckduckgo.com',
      title: String(data.Heading || query),
      text: abstract.slice(0, 1600),
    });
  }
  const topics = Array.isArray(data && data.RelatedTopics) ? data.RelatedTopics : [];
  for (const topic of topics.slice(0, 6)) {
    if (pages.length >= 2) break;
    const text = String(topic && topic.Text ? topic.Text : '').trim();
    if (text.length > 80) {
      pages.push({
        url: String(topic.FirstURL || 'https://duckduckgo.com/'),
        host: 'duckduckgo.com',
        title: text.slice(0, 90),
        text: text.slice(0, 1200),
      });
    }
  }
  return pages;
}

async function searchDuckDuckGoHtml(text) {
  const query = wikiQuery(text);
  if (query.length < 4) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  let html = '';
  try {
    const response = await fetch('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(query), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
        Accept: 'text/html',
        'Accept-Language': 'ru,en;q=0.8',
      },
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    html = await response.text();
  } finally {
    clearTimeout(timer);
  }

  const pages = [];
  const blockRe = /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]+class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>)?/g;
  let match;
  while ((match = blockRe.exec(html)) !== null && pages.length < 3) {
    let link = decodeEntities(match[1]);
    const redirect = /[?&]uddg=([^&]+)/.exec(link);
    if (redirect) {
      try { link = decodeURIComponent(redirect[1]); } catch { /* оставляем как есть */ }
    }
    if (!/^https?:\/\//.test(link)) continue;
    const title = stripTags(match[2] || '').trim();
    const snippet = stripTags(match[3] || '').trim();
    if (!title) continue;
    pages.push({
      url: link,
      host: (() => { try { return new URL(link).host; } catch { return 'duckduckgo.com'; } })(),
      title: title.slice(0, 140),
      text: (snippet || title).slice(0, 1200),
    });
  }
  return pages;
}

async function searchWebKnowledge(text) {
  let pages = [];
  let wikiError = null;
  try {
    pages = await searchWikipedia(text);
  } catch (err) {
    wikiError = err.message;
  }
  if (pages.length) return { pages, wikiError: null, fallback: false };
  try {
    const extra = await searchDuckDuckGo(text);
    if (extra.length) return { pages: extra, wikiError, fallback: true };
  } catch (err) {
    if (!wikiError) wikiError = err.message;
  }
  try {
    const html = await searchDuckDuckGoHtml(text);
    if (html.length) return { pages: html, wikiError, fallback: true };
  } catch (err) {
    if (!wikiError) wikiError = err.message;
  }
  return { pages: [], wikiError, fallback: false };
}

const rateBuckets = new Map();

function usedInWindow(ip) {
  const now = Date.now();
  const bucket = (rateBuckets.get(ip) || []).filter((stamp) => now - stamp < RATE_WINDOW * 1000);
  if (bucket.length) rateBuckets.set(ip, bucket);
  else rateBuckets.delete(ip);
  return bucket;
}

function consumeRate(ip) {
  const now = Date.now();
  const bucket = usedInWindow(ip);
  if (bucket.length >= RATE_LIMIT) {
    const waitMs = RATE_WINDOW * 1000 - (now - bucket[0]);
    return { allowed: false, remaining: 0, retryAfter: Math.max(1, Math.ceil(waitMs / 1000)) };
  }
  bucket.push(now);
  rateBuckets.set(ip, bucket);
  return { allowed: true, remaining: RATE_LIMIT - bucket.length, retryAfter: 0 };
}

function ratePayload(remaining) {
  return { limit: RATE_LIMIT, remaining, window: RATE_WINDOW };
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 16_000_000) {
        reject(new HttpError(413, 'Слишком большой запрос'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new HttpError(400, 'Некорректный JSON в запросе'));
      }
    });
    req.on('error', reject);
  });
}

async function thinkAloud(model, history, systemPrompt, settings, onDelta) {
  const prompt =
    'Сейчас ты не отвечаешь пользователю. Напиши вслух короткий ход размышления над последним вопросом: ' +
    '3–6 пунктов по одной строке — что важно учесть, какой факт проверить, как построить ответ. ' +
    'Пиши от первого лица, по-русски, без вступления и без финального ответа. Максимум 90 слов.';
  try {
    const text = await streamProvider(model, history, `${systemPrompt}\n\n${prompt}`, settings, onDelta);
    return text.trim().slice(0, 2000);
  } catch (err) {
    console.warn(`[Люмен] Размышление не получилось: ${err.message}`);
    return '';
  }
}

const TOOL_NAMES = ['list_dir', 'read_file', 'write_file', 'make_dir', 'copy_path', 'move_path', 'delete_path', 'open_path', 'run_command',
  'screen_info', 'window_list', 'screenshot', 'mouse_move', 'mouse_click', 'mouse_scroll', 'type_text', 'press_keys'];

function parseLooseToolArgs(raw) {
  const args = {};
  const keyRe = /["']?(path|content|from|to|command|cwd|text|keys|button)["']?\s*:\s*("([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)')/g;
  let match;
  while ((match = keyRe.exec(raw)) !== null) {
    const key = match[1];
    const value = match[3] !== undefined ? match[3] : match[4];
    args[key] = String(value).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  const numRe = /["']?(x|y|count|delta)["']?\s*:\s*(-?\d+)/g;
  while ((match = numRe.exec(raw)) !== null) {
    args[match[1]] = Number(match[2]);
  }
  if (!Object.keys(args).length) {
    const strings = [...raw.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((item) => item[1]);
    const pathLike = strings.find((item) => /^[A-Za-z]:[\\/]|\\\\/.test(item));
    if (pathLike) args.path = pathLike.replace(/\\\\/g, '\\');
  }
  return args;
}

function extractToolCall(text) {
  const re = /```(?:tool|json)[\s\S]*?```/i;
  const match = re.exec(String(text || ''));
  if (!match) return null;
  const raw = match[0].slice(3, -3).replace(/^tool\s*/i, '').trim();
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.name === 'string') {
      return {
        name: parsed.name.slice(0, 40),
        args: parsed.args && typeof parsed.args === 'object' ? parsed.args : {},
      };
    }
  } catch {
    /* пробуем разобрать вручную */
  }
  const nameMatch = TOOL_NAMES.find((name) => raw.includes(name));
  if (!nameMatch) return null;
  return { name: nameMatch, args: parseLooseToolArgs(raw) };
}

function stripToolBlock(text) {
  const re = /```(?:tool|json)[\s\S]*?```/i;
  return String(text || '').replace(re, '').trim();
}

function stripSourceNotes(text) {
  let out = String(text || '');
  out = out.replace(/\s*\[Источник[^\]]*\]/gi, '');
  out = out.replace(/(?:^|\n)[ \t]*Источник(?:и)?[ \t]*:[^\n]*/gi, '');
  out = out.replace(/\s*\bИсточник\s*:\s*https?:\/\/[^\s)\]}>"']*/gi, '');
  out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  return out.trim();
}

function toolRoundCount(chat) {
  let count = 0;
  for (const message of chat.messages.slice(-8)) {
    if (message.toolCall) count += 1;
  }
  return count;
}

async function continueAfterTool(chat, message, ok, resultText) {
  const settings = aiSettings();
  message.toolResult = { ok, summary: String(resultText || '').slice(0, 4000) };
  saveStore();
  const summary = ok
    ? 'Результат выполнения (успешно, действие уже выполнено — не повторяй его, а продолжи задачу или ответь пользователю): ' + String(resultText || '').slice(0, 4000)
    : 'Пользователь отклонил действие: ' + String(resultText || '').slice(0, 500);
  addMessage(chat, 'user', summary);
  const model = normalizeModel(chat.model);
  const prompt = buildSystemPrompt([], settings, [], (modelMeta(model) || {}).label || model, false, '', false);
  const answer = await callProvider(model, buildHistory(chat), prompt, settings);
  const call = settings.agent && toolRoundCount(chat) < 3 ? extractToolCall(answer) : null;
  if (call) {
    const text = stripToolBlock(answer);
    const assistantMessage = addMessage(chat, 'assistant', text || 'Нужно выполнить: ' + call.name, model);
    assistantMessage.toolCall = call;
    saveStore();
    return { assistantMessage, chat: publicChat(chat), pendingTool: { messageId: assistantMessage.id, ...call } };
  }
  const finalText = stripToolBlock(answer).trim() || 'Готово.';
  const assistantMessage = addMessage(chat, 'assistant', finalText, model);
  return { assistantMessage, chat: publicChat(chat), pendingTool: null };
}

async function runChatTurn(chat, body, options = {}) {
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const rawImages = Array.isArray(body.images) ? body.images.slice(0, 4) : [];
  if (!content && !rawImages.length) throw new HttpError(400, 'Сообщение пустое.');
  if (content.length > MAX_MESSAGE_CHARS) {
    throw new HttpError(400, `Сообщение длиннее ${MAX_MESSAGE_CHARS} символов.`);
  }

  const requestedModel = normalizeModel(body.model || chat.model);
  const model = rawImages.length ? (visionModel() || requestedModel) : requestedModel;
  const ip = options.ip || 'local';
  const rate = consumeRate(ip);
  if (!rate.allowed) {
    const error = new HttpError(429, `Лимит ${RATE_LIMIT} сообщений в минуту. Попробуйте через ${rate.retryAfter} с.`);
    error.rateRemaining = 0;
    throw error;
  }

  let imagePaths = [];
  try {
    imagePaths = rawImages.map(saveImage);
  } catch (err) {
    rate.remaining = rate.remaining;
    throw err;
  }

  const userMessage = addMessage(chat, 'user', content, null, null, imagePaths);
  if (chat.title === DEFAULT_TITLE) {
    const flat = (content || 'Фото').replace(/\s+/g, ' ');
    chat.title = flat.length > 60 ? `${flat.slice(0, 60)}…` : flat;
  }
  if (chat.model !== requestedModel) chat.model = requestedModel;
  saveStore();

  let retrieved = [];
  if (content) {
    try {
      retrieved = await retrieveContext(content);
    } catch (err) {
      console.warn(`[Люмен] Поиск по базе знаний не удался: ${err.message}`);
    }
  }

  const sources = [];
  for (const item of retrieved) {
    if (!sources.some((source) => source.name === item.chunk.name)) {
      sources.push({ name: item.chunk.name, score: Number(item.score.toFixed(3)) });
    }
  }

  const settings = aiSettings();
  const links = extractUrls(content);
  const pages = [];
  const pageErrors = [];
  if (links.length && settings.internet) {
    for (const link of links) {
      try {
        const page = await fetchPage(link);
        pages.push(page);
        sources.push({ name: `${page.host}`, url: page.url, score: Number((1).toFixed(3)) });
      } catch (err) {
        pageErrors.push({ url: link, error: err.message });
        console.warn(`[Люмен] Страница не открыта (${link}): ${err.message}`);
      }
    }
  }

  let wikiUsed = 0;
  let sourcesMissing = false;
  const knowledgeHit = retrieved.some((item) => item.score >= 0.5);
  if (settings.internet && !links.length && content && !knowledgeHit) {
    const found = await searchWebKnowledge(content);
    wikiUsed = found.pages.length;
    for (const page of found.pages) {
      pages.push(page);
      sources.push({ name: page.host + ': ' + page.title, url: page.url, score: 1 });
    }
    if (!found.pages.length) {
      sourcesMissing = true;
      if (found.wikiError) {
        console.warn('[Люмен] Источники недоступны: ' + found.wikiError);
        pageErrors.push({ url: 'ru.wikipedia.org', error: found.wikiError });
      }
    }
  }

  const hasImages = imagePaths.length > 0;
  let thought = '';
  if (settings.reasoning) {
    thought = await thinkAloud(model, buildHistory(chat), buildSystemPrompt(retrieved, settings, pages, (modelMeta(model) || {}).label || model, hasImages), settings, (piece) => {
      if (typeof options.onThought === 'function') options.onThought(piece);
    });
  }

  const systemPrompt = buildSystemPrompt(
    retrieved,
    settings,
    pages,
    (modelMeta(model) || {}).label || model,
    hasImages,
    thought,
    sourcesMissing,
  );

  let answer;
  let streamedAnswer = '';
  try {
    if (typeof options.onToken === 'function') {
      try {
        answer = await streamProvider(
          model,
          buildHistory(chat),
          systemPrompt,
          settings,
          (piece) => {
            streamedAnswer += piece;
            options.onToken(piece);
          },
          { fullTokens: true, signal: options.signal },
        );
      } catch (err) {
        // Если пользователь нажал «Стоп», сохраняем то, что модель уже успела написать.
        if (err && err.aborted && streamedAnswer.trim()) answer = streamedAnswer;
        else throw err;
      }
    } else {
      answer = await callProvider(model, buildHistory(chat), systemPrompt, settings);
    }
  } catch (err) {
    if (!(err instanceof ProviderError)) throw err;
    err.userMessage = userMessage;
    err.rateRemaining = rate.remaining;
    throw err;
  }

  answer = stripSourceNotes(answer);
  let toolCall = settings.agent && toolRoundCount(chat) < 3 ? extractToolCall(answer) : null;
  if (!toolCall && settings.agent && thought) {
    toolCall = extractToolCall(thought);
    if (toolCall) thought = stripToolBlock(thought);
  }
  if (toolCall) {
    const text = stripToolBlock(answer);
    const assistantMessage = addMessage(chat, 'assistant', text || 'Нужно выполнить: ' + toolCall.name, model, sources, null, thought);
    assistantMessage.toolCall = toolCall;
    saveStore();
    return {
      userMessage,
      assistantMessage,
      chat: publicChat(chat),
      rate: ratePayload(rate.remaining),
      pendingTool: { messageId: assistantMessage.id, ...toolCall },
    };
  }

  const assistantMessage = addMessage(chat, 'assistant', answer, model, sources, null, thought);
  return {
    userMessage,
    assistantMessage,
    chat: publicChat(chat),
    rate: ratePayload(rate.remaining),
    internet: {
      enabled: settings.internet,
      links: links.length,
      opened: pages.map((page) => page.host),
      wikipedia: wikiUsed,
      fallback: pages.some((page) => page.host === 'duckduckgo.com'),
      errors: pageErrors,
    },
  };
}

async function handleApi(req, res, method, pathname) {
  if (pathname.startsWith('/api/admin/') || pathname.startsWith('/api/cloud')
    || pathname === '/api/plugins/global' || pathname === '/api/plugins/publish') {
    return sendJson(res, 404, { error: 'Не найдено' });
  }

  if (pathname === '/api/auth/state' && method === 'GET') {
    return sendJson(res, 200, authPayload());
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await readJson(req);
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const password = String(body.password || '');
    const repeat = String(body.passwordRepeat !== undefined ? body.passwordRepeat : body.repeat || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) {
      return sendJson(res, 400, { error: 'Введи настоящую почту, например name@mail.ru.' });
    }
    if (name.length < 2 || name.length > 32) {
      return sendJson(res, 400, { error: 'Имя должно быть от 2 до 32 символов.' });
    }
    if (password.length < 6) return sendJson(res, 400, { error: 'Пароль должен быть не короче 6 символов.' });
    if (password.length > 128) return sendJson(res, 400, { error: 'Пароль слишком длинный.' });
    if (password !== repeat) return sendJson(res, 400, { error: 'Пароли не совпадают.' });
    if (accounts.accounts.some((item) => String(item.email || '').toLowerCase() === email)) {
      return sendJson(res, 409, { error: 'На эту почту уже зарегистрирован аккаунт. Войди или укажи другую почту.' });
    }
    if (accounts.accounts.some((item) => String(item.name || '').toLowerCase() === name.toLowerCase())) {
      return sendJson(res, 409, { error: 'Это имя уже занято — выбери другое.' });
    }
    if (passwordAlreadyUsed(password)) {
      return sendJson(res, 409, { error: 'Такой пароль уже используется другим аккаунтом — придумай другой.' });
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const isLumen = String(name).trim().toLowerCase() === 'lumen';
    const account = {
      id: ++lastAccountId,
      email,
      name,
      salt,
      hash: hashPassword(password, salt),
      passwordPrint: passwordPrint(password),
      role: isLumen ? 'owner' : 'user',
      verified: isLumen,
      bannedUntil: null,
      bannedForever: false,
      banReason: '',
      createdAt: nowIso(),
      lastLoginAt: nowIso(),
    };
    accounts.accounts.push(account);
    accounts.currentId = account.id;
    saveAccounts();
    return sendJson(res, 201, authPayload());
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await readJson(req);
    const name = String(body.name || '').trim().toLowerCase();
    const password = String(body.password || '');
    const account = accounts.accounts.find((item) => String(item.name || '').toLowerCase() === name);
    if (!account || !verifyPassword(account, password)) {
      return sendJson(res, 401, { error: 'Неправильное имя или пароль.' });
    }
    account.lastLoginAt = nowIso();
    accounts.currentId = account.id;
    saveAccounts();
    return sendJson(res, 200, authPayload());
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    accounts.currentId = null;
    saveAccounts();
    return sendJson(res, 200, authPayload());
  }

  if (pathname === '/api/account/name' && method === 'PUT') {
    const account = currentAccount();
    if (!account) return sendJson(res, 401, { error: 'Сначала войди в аккаунт.' });
    const body = await readJson(req);
    const name = String(body.name || '').trim();
    if (name.length < 2 || name.length > 32) {
      return sendJson(res, 400, { error: 'Имя должно быть от 2 до 32 символов.' });
    }
    const taken = findAccountByName(name);
    if (taken && taken.id !== account.id) {
      return sendJson(res, 409, { error: 'Это имя уже занято — выбери другое.' });
    }
    const wasOwner = isOwnerAccount(account);
    account.name = name;
    if (String(name).toLowerCase() === 'lumen') account.role = 'owner';
    else if (wasOwner) account.role = 'user';
    saveAccounts();
    return sendJson(res, 200, authPayload());
  }

  if (pathname === '/api/account/password' && method === 'PUT') {
    const account = currentAccount();
    if (!account) return sendJson(res, 401, { error: 'Сначала войди в аккаунт.' });
    const body = await readJson(req);
    const oldPassword = String(body.oldPassword || '');
    const newPassword = String(body.newPassword || '');
    const repeat = String(body.repeatPassword || '');
    if (!verifyPassword(account, oldPassword)) {
      return sendJson(res, 400, { error: 'Старый пароль неверный.' });
    }
    if (newPassword.length < 6) {
      return sendJson(res, 400, { error: 'Новый пароль должен быть не короче 6 символов.' });
    }
    if (newPassword.length > 128) {
      return sendJson(res, 400, { error: 'Пароль слишком длинный.' });
    }
    if (newPassword !== repeat) {
      return sendJson(res, 400, { error: 'Новые пароли не совпадают.' });
    }
    if (verifyPassword(account, newPassword)) {
      return sendJson(res, 400, { error: 'Новый пароль должен отличаться от старого.' });
    }
    if (passwordAlreadyUsed(newPassword, account.id)) {
      return sendJson(res, 409, { error: 'Такой пароль уже используется другим аккаунтом — придумай другой.' });
    }
    account.salt = crypto.randomBytes(16).toString('hex');
    account.hash = hashPassword(newPassword, account.salt);
    account.passwordPrint = passwordPrint(newPassword);
    saveAccounts();
    return sendJson(res, 200, authPayload());
  }

  if (pathname === '/api/account/email' && method === 'PUT') {
    const account = currentAccount();
    if (!account) return sendJson(res, 401, { error: 'Сначала войди в аккаунт.' });
    const body = await readJson(req);
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) {
      return sendJson(res, 400, { error: 'Введи настоящую почту, например name@mail.ru.' });
    }
    const owner = findAccountByEmail(email);
    if (owner && owner.id !== account.id) {
      return sendJson(res, 409, { error: 'На эту почту уже зарегистрирован аккаунт.' });
    }
    account.email = email;
    saveAccounts();
    return sendJson(res, 200, authPayload());
  }

  if (pathname === '/api/account/delete' && method === 'POST') {
    const account = currentAccount();
    if (!account) return sendJson(res, 401, { error: 'Сначала войди в аккаунт.' });
    const body = await readJson(req);
    if (!verifyPassword(account, String(body.password || ''))) {
      return sendJson(res, 400, { error: 'Пароль неверный.' });
    }
    if (isOwnerAccount(account)) {
      return sendJson(res, 400, { error: 'Главный аккаунт Lumen удалить нельзя.' });
    }
    accounts.accounts = accounts.accounts.filter((item) => item.id !== account.id);
    accounts.currentId = null;
    saveAccounts();
    return sendJson(res, 200, authPayload());
  }

  if (pathname === '/api/provider/list-models' && method === 'POST') {
    const body = await readJson(req);
    try {
      const models = await listProviderModels(body);
      return sendJson(res, 200, { models });
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message });
      throw err;
    }
  }

  if (pathname === '/api/provider/connect' && method === 'POST') {
    const body = await readJson(req);
    try {
      const added = connectProvider(body);
      return sendJson(res, 200, { ...providerModelsPayload(), added });
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message });
      throw err;
    }
  }

  const providerModelMatch = pathname.match(/^\/api\/provider\/models\/([a-z0-9-]+)$/i);
  if (providerModelMatch && method === 'DELETE') {
    const id = providerModelMatch[1];
    const meta = CONFIG.models[id];
    if (!meta || meta.custom !== true) return sendJson(res, 404, { error: 'Модель не найдена.' });
    delete CONFIG.models[id];
    for (const chat of store.chats) if (chat.model === id) chat.model = defaultModel();
    saveConfig();
    saveStore();
    return sendJson(res, 200, providerModelsPayload());
  }

  if (pathname === '/api/backups' && method === 'GET') {
    return sendJson(res, 200, { backups: listBackups() });
  }

  if (pathname === '/api/backups' && method === 'POST') {
    const backup = createBackup('manual');
    if (!backup) return sendJson(res, 500, { error: 'Не удалось создать резервную копию.' });
    return sendJson(res, 201, { backup, backups: listBackups() });
  }

  if (pathname === '/api/brain' && method === 'GET') {
    return sendJson(res, 200, {
      persona: brain.persona,
      templates: PERSONA_TEMPLATES.map(({ id, name, emoji, tagline, persona }) => ({ id, name, emoji, tagline, persona })),
      memory: brain.memory,
      documents: brain.documents,
      embeddings: {
        model: EMBED_MODEL,
        ready: brain.chunks.some((chunk) => Array.isArray(chunk.embedding) && chunk.embedding.length),
      },
    });
  }

  if (pathname === '/api/brain/persona' && method === 'PUT') {
    const body = await readJson(req);
    let persona = typeof body.persona === 'string' ? body.persona.trim() : '';
    if (!persona && body.templateId) {
      const template = PERSONA_TEMPLATES.find((item) => item.id === body.templateId);
      if (!template) return sendJson(res, 400, { error: 'Шаблон не найден.' });
      persona = template.persona;
    }
    if (!persona) return sendJson(res, 400, { error: 'Характер не может быть пустым.' });
    if (persona.length > 8000) return sendJson(res, 400, { error: 'Инструкция длиннее 8000 символов.' });
    brain.persona = persona;
    saveBrain();
    return sendJson(res, 200, { persona });
  }

  if (pathname === '/api/brain/memory' && method === 'POST') {
    const body = await readJson(req);
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) return sendJson(res, 400, { error: 'Факт пустой.' });
    if (text.length > 1000) return sendJson(res, 400, { error: 'Факт длиннее 1000 символов.' });
    const item = { id: ++lastMemoryId, text, createdAt: nowIso() };
    brain.memory.push(item);
    saveBrain();
    return sendJson(res, 201, { item });
  }

  const memoryMatch = pathname.match(/^\/api\/brain\/memory\/(\d+)$/);
  if (memoryMatch && method === 'DELETE') {
    const id = Number(memoryMatch[1]);
    const before = brain.memory.length;
    brain.memory = brain.memory.filter((item) => item.id !== id);
    if (brain.memory.length === before) return sendJson(res, 404, { error: 'Факт не найден' });
    saveBrain();
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/brain/documents' && method === 'POST') {
    const body = await readJson(req);
    const name = path.basename(String(body.name || 'документ.txt')).slice(0, 120);
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (!content) return sendJson(res, 400, { error: 'Документ пустой.' });
    if (content.length > 200000) return sendJson(res, 400, { error: 'Документ больше 200 000 символов.' });
    return sendJson(res, 201, await addDocument(name, content));
  }

  if (pathname === '/api/brain/documents/file' && method === 'POST') {
    const body = await readJson(req);
    const name = path.basename(String(body.name || 'документ')).slice(0, 120).replace(/\s+/g, ' ');
    const encoded = typeof body.data === 'string' ? body.data : '';
    if (!encoded) return sendJson(res, 400, { error: 'Файл не получен.' });
    let buffer;
    try {
      buffer = Buffer.from(encoded, 'base64');
    } catch {
      return sendJson(res, 400, { error: 'Не удалось прочитать файл.' });
    }
    if (!buffer.length) return sendJson(res, 400, { error: 'Файл пустой.' });
    if (buffer.length > 20 * 1024 * 1024) return sendJson(res, 413, { error: 'Файл больше 20 МБ.' });

    let content;
    try {
      content = extractText(buffer, name);
    } catch (err) {
      return sendJson(res, 400, { error: `${name}: ${err.message}` });
    }
    if (!content || content.length < 20) return sendJson(res, 400, { error: `${name}: в файле не нашлось текста.` });
    if (content.length > 200000) content = content.slice(0, 200000);
    return sendJson(res, 201, await addDocument(name, content));
  }

  const documentMatch = pathname.match(/^\/api\/brain\/documents\/(\d+)$/);
  if (documentMatch && method === 'DELETE') {
    const id = Number(documentMatch[1]);
    const before = brain.documents.length;
    brain.documents = brain.documents.filter((doc) => doc.id !== id);
    if (brain.documents.length === before) return sendJson(res, 404, { error: 'Документ не найден' });
    brain.chunks = brain.chunks.filter((chunk) => chunk.docId !== id);
    saveBrain();
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/plugins' && method === 'GET') {
    return sendJson(res, 200, {
      plugins: plugins.map(publicPlugin),
      widgetTypes: PLUGIN_NAMES,
      catalogUrl: PLUGIN_CATALOG_DEFAULT,
    });
  }

  if (pathname === '/api/plugins' && method === 'POST') {
    const body = await readJson(req);
    const payload = pluginPayload(body);
    if (!payload.safe) {
      return sendJson(res, 400, { error: 'В коде есть запрещённые вызовы. Исправь их и сохрани снова.', issues: payload.issues });
    }
    if (plugins.length >= 60) return sendJson(res, 400, { error: 'Слишком много плагинов — максимум 60.' });
    const plugin = {
      id: ++lastPluginId,
      ...payload,
      enabled: body.enabled !== false,
      source: 'local',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    plugins.push(plugin);
    savePlugins();
    return sendJson(res, 201, { plugin: publicPlugin(plugin) });
  }

  if (pathname === '/api/plugins/check' && method === 'POST') {
    const body = await readJson(req);
    const issues = auditPluginCode(body.code);
    return sendJson(res, 200, {
      issues,
      safe: !issues.some((issue) => issue.level === 'block'),
    });
  }

  if (pathname === '/api/plugins/catalog' && method === 'GET') {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`).searchParams.get('url')
      || PLUGIN_CATALOG_DEFAULT;
    try {
      const raw = await fetchPluginJson(url);
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw.plugins) ? raw.plugins : []);
      const entries = list.map(normalizeCatalogEntry).filter(Boolean).slice(0, 100);
      return sendJson(res, 200, { url, entries });
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, 200, { url, entries: [], error: err.message });
      throw err;
    }
  }

  if (pathname === '/api/plugins/import' && method === 'POST') {
    const body = await readJson(req);
    const payload = pluginPayload(body.plugin && typeof body.plugin === 'object' ? body.plugin : body);
    if (!payload.safe) {
      return sendJson(res, 400, { error: 'В плагине есть запрещённые вызовы — установка отменена.', issues: payload.issues });
    }
    if (plugins.length >= 60) return sendJson(res, 400, { error: 'Слишком много плагинов — максимум 60.' });
    const plugin = {
      id: ++lastPluginId,
      ...payload,
      enabled: false,
      source: 'file',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    plugins.push(plugin);
    savePlugins();
    return sendJson(res, 201, { plugin: publicPlugin(plugin) });
  }

  if (pathname === '/api/plugins/install' && method === 'POST') {
    const body = await readJson(req);
    const url = String(body.url || '').trim();
    if (!url) return sendJson(res, 400, { error: 'Ссылка на плагин не указана.' });
    if (plugins.length >= 60) return sendJson(res, 400, { error: 'Слишком много плагинов — максимум 60.' });
    const raw = await fetchPluginJson(url);
    const payload = pluginPayload(raw.plugin && typeof raw.plugin === 'object' ? raw.plugin : raw);
    if (!payload.safe) {
      return sendJson(res, 400, { error: 'В плагине есть запрещённые вызовы — установка отменена.', issues: payload.issues });
    }
    const plugin = {
      id: ++lastPluginId,
      ...payload,
      enabled: false,
      source: url,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    plugins.push(plugin);
    savePlugins();
    return sendJson(res, 201, { plugin: publicPlugin(plugin) });
  }

  const pluginMatch = pathname.match(/^\/api\/plugins\/(\d+)$/);
  if (pluginMatch && method === 'PUT') {
    const id = Number(pluginMatch[1]);
    const plugin = plugins.find((item) => item.id === id);
    if (!plugin) return sendJson(res, 404, { error: 'Плагин не найден.' });
    const body = await readJson(req);
    if (body.enabled !== undefined && body.code === undefined && body.scene === undefined) {
      plugin.enabled = Boolean(body.enabled);
      plugin.updatedAt = nowIso();
      savePlugins();
      return sendJson(res, 200, { plugin: publicPlugin(plugin) });
    }
    const payload = pluginPayload(body);
    if (!payload.safe) {
      return sendJson(res, 400, { error: 'В коде есть запрещённые вызовы. Исправь их и сохрани снова.', issues: payload.issues });
    }
    Object.assign(plugin, payload, {
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : plugin.enabled !== false,
      updatedAt: nowIso(),
    });
    savePlugins();
    return sendJson(res, 200, { plugin: publicPlugin(plugin) });
  }

  if (pluginMatch && method === 'DELETE') {
    const id = Number(pluginMatch[1]);
    const before = plugins.length;
    plugins = plugins.filter((item) => item.id !== id);
    if (plugins.length === before) return sendJson(res, 404, { error: 'Плагин не найден.' });
    savePlugins();
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/secret/command' && method === 'POST') {
    const body = await readJson(req);
    const command = String(body.command || '').trim();
    if (command === 'add_model_lumen_vornes_1_0') {
      ephemeralModels['lumen-vornes-1-0'] = {
        label: 'Lumen Vornes 1.0',
        tagline: 'Секретная модель — мощнее всех Yoko',
        provider_model: 'qwen2.5:14b',
        accent: '#25ff7a',
        flagship: true,
        secret: true,
        boost: 2.5,
      };
      return sendJson(res, 200, {
        ok: true,
        modelId: 'lumen-vornes-1-0',
        output: 'Модель Lumen Vornes 1.0 добавлена. Она исчезнет после перезапуска приложения.',
      });
    }
    return sendJson(res, 400, {
      error: 'Неизвестная команда. Доступно: add_model_lumen_vornes_1_0, exit.',
    });
  }

  if (pathname === '/api/state' && method === 'GET') {
    const used = usedInWindow(req.socket.remoteAddress || 'local').length;
    return sendJson(res, 200, {
      assistant: CONFIG.assistant.name,
      models: visibleModels().map(([id, model]) => ({
        id,
        label: model.label || id,
        tagline: model.tagline || '',
        accent: model.accent || '#7c6cff',
        vision: Boolean(model.vision),
        custom: model.custom === true,
        plugin: Boolean(model.pluginId),
        flagship: model.flagship === true,
      })),
      defaultModel: defaultModel(),
      visionModel: visionModel(),
      ai: aiSettings(),
      app: appSettings(),
      appBackground: activePluginBackground(),
      rate: ratePayload(Math.max(0, RATE_LIMIT - used)),
      provider: {
        configured: anyProviderConfigured(),
        baseUrl: CONFIG.provider.base_url || '',
      },
    });
  }

  if (pathname === '/api/settings' && method === 'GET') {
    return sendJson(res, 200, { ai: aiSettings(), app: appSettings(), maxTokens: maxTokens(aiSettings()) });
  }

  if (pathname === '/api/app/settings' && method === 'PUT') {
    const body = await readJson(req);
    const current = appSettings();
    const next = { ...current };
    if (body.theme !== undefined && APP_THEMES.includes(body.theme)) next.theme = body.theme;
    if (body.accent !== undefined) next.accent = pluginColor(body.accent, current.accent);
    if (body.fontScale !== undefined) {
      const value = Number(body.fontScale);
      if (Number.isFinite(value)) next.fontScale = Number(Math.min(1.5, Math.max(0.8, value)).toFixed(2));
    }
    if (body.density !== undefined && APP_DENSITIES.includes(body.density)) next.density = body.density;
    if (body.backgroundDim !== undefined) {
      const value = Number(body.backgroundDim);
      if (Number.isFinite(value)) next.backgroundDim = Math.round(Math.min(80, Math.max(0, value)));
    }
    if (body.zoom !== undefined) {
      const value = Number(body.zoom);
      if (Number.isFinite(value)) next.zoom = Number(Math.min(1.4, Math.max(0.8, value)).toFixed(2));
    }
    for (const key of ['showTimestamps', 'showAvatars', 'sendOnEnter', 'sound', 'animations', 'autoScroll', 'confirmDelete', 'codeWrap', 'alwaysOnTop']) {
      if (body[key] !== undefined) next[key] = Boolean(body[key]);
    }
    const nextApp = {
      theme: next.theme,
      accent: next.accent,
      fontScale: next.fontScale,
      density: next.density,
      showTimestamps: next.showTimestamps,
      showAvatars: next.showAvatars,
      sendOnEnter: next.sendOnEnter,
      sound: next.sound,
      animations: next.animations,
      autoScroll: next.autoScroll,
      confirmDelete: next.confirmDelete,
      codeWrap: next.codeWrap,
      backgroundDim: next.backgroundDim,
      zoom: next.zoom,
      alwaysOnTop: next.alwaysOnTop,
    };
    CONFIG.app = nextApp;
    saveConfig();
    return sendJson(res, 200, { app: appSettings() });
  }

  if (pathname === '/api/app/reset' && method === 'POST') {
    CONFIG.app = { ...DEFAULT_CONFIG.app };
    saveConfig();
    return sendJson(res, 200, { app: appSettings() });
  }

  if (pathname === '/api/settings' && method === 'PUT') {
    const body = await readJson(req);
    const current = aiSettings();
    const next = { ...current };
    if (body.reasoning !== undefined) next.reasoning = Boolean(body.reasoning);
    if (body.level !== undefined) {
      if (!REASONING_LEVELS.includes(body.level)) {
        return sendJson(res, 400, { error: 'Неизвестный уровень размышления.' });
      }
      next.level = body.level;
    }
    if (body.internet !== undefined) next.internet = Boolean(body.internet);
    if (body.temperature !== undefined) {
      const temperature = Number(body.temperature);
      if (!Number.isFinite(temperature) || temperature < 0 || temperature > 1.2) {
        return sendJson(res, 400, { error: 'Температура должна быть от 0 до 1.2.' });
      }
      next.temperature = Number(temperature.toFixed(2));
    }
    if (body.useMemory !== undefined) next.useMemory = Boolean(body.useMemory);
    if (body.agent !== undefined) next.agent = Boolean(body.agent);
    if (body.pointer !== undefined) next.pointer = Boolean(body.pointer);

    CONFIG.ai = {
      reasoning: next.reasoning,
      reasoning_level: next.level,
      internet: next.internet,
      temperature: next.temperature,
      use_memory: next.useMemory,
      agent: next.agent === true,
      pointer: next.pointer !== false,
    };
    saveConfig();
    return sendJson(res, 200, { ai: aiSettings(), maxTokens: maxTokens(aiSettings()) });
  }


  if (pathname === '/api/provider' && method === 'GET') {
    return sendJson(res, 200, providerModelsPayload());
  }

  if (pathname === '/api/provider' && method === 'PUT') {
    const body = await readJson(req);
    const baseUrl = String(body.baseUrl || '').trim().replace(/\/+$/, '');
    if (!baseUrl) return sendJson(res, 400, { error: 'Укажи Base URL.' });
    let parsed;
    try {
      parsed = new URL(baseUrl);
    } catch {
      return sendJson(res, 400, { error: 'Base URL указан неверно.' });
    }
    if (!/^https?:$/.test(parsed.protocol)) {
      return sendJson(res, 400, { error: 'Base URL должен начинаться с http:// или https://' });
    }

    CONFIG.provider.base_url = baseUrl;
    if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
      CONFIG.provider.api_key = body.apiKey.trim();
    }
    if (body.models && typeof body.models === 'object') {
      for (const [id, value] of Object.entries(body.models)) {
        if (!Object.prototype.hasOwnProperty.call(CONFIG.models, id)) continue;
        const modelId = String(value || '').trim().slice(0, 160);
        if (modelId) CONFIG.models[id].provider_model = modelId;
      }
    }
    saveConfig();
    return sendJson(res, 200, providerModelsPayload());
  }

  if (pathname === '/api/search' && method === 'GET') {
    const query = String(new URL(req.url || '/', 'http://127.0.0.1').searchParams.get('q') || '')
      .trim().toLowerCase().slice(0, 200);
    if (!query) return sendJson(res, 200, { results: [] });
    const tokens = query.split(/\s+/).filter(Boolean);
    const results = [];
    for (const chat of store.chats) {
      const title = String(chat.title || '');
      const messages = Array.isArray(chat.messages) ? chat.messages : [];
      let matched = null;
      let snippet = '';
      for (const message of messages) {
        const text = String((message && message.content) || '').replace(/\s+/g, ' ').trim();
        if (!text) continue;
        const lower = text.toLowerCase();
        if (!tokens.every((token) => lower.includes(token))) continue;
        const positions = tokens.map((token) => lower.indexOf(token)).filter((index) => index >= 0).sort((a, b) => a - b);
        const start = Math.max(0, (positions[0] || 0) - 40);
        const end = Math.min(text.length, start + 140);
        snippet = `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
        matched = { messageId: message.id, role: message.role };
        break;
      }
      const titleLower = title.toLowerCase();
      const titleHit = tokens.every((token) => titleLower.includes(token)) || tokens.some((token) => titleLower.includes(token));
      if (!matched && !titleHit) continue;
      if (!matched) {
        const last = messages[messages.length - 1];
        const text = last ? String(last.content || '').replace(/\s+/g, ' ').trim() : '';
        snippet = text ? (text.length > 140 ? `${text.slice(0, 137)}…` : text) : '';
      }
      results.push({ ...publicChat(chat), snippet, messageId: matched ? matched.messageId : null });
    }
    results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return sendJson(res, 200, { results: results.slice(0, 30) });
  }

  if (pathname === '/api/chats' && method === 'GET') {
    const chats = [...store.chats].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(publicChat);
    return sendJson(res, 200, { chats });
  }

  if (pathname === '/api/chats' && method === 'POST') {
    const body = await readJson(req);
    const chat = createChat(body.model);
    return sendJson(res, 201, { chat: publicChat(chat) });
  }

  const messagesMatch = pathname.match(/^\/api\/chats\/(\d+)\/messages$/);
  if (messagesMatch) {
    const chat = findChat(Number(messagesMatch[1]));
    if (!chat) return sendJson(res, 404, { error: 'Чат не найден' });

    if (method === 'GET') {
      return sendJson(res, 200, { chat: publicChat(chat), messages: chat.messages });
    }

    if (method === 'POST') {
      const body = await readJson(req);
      try {
        return sendJson(res, 200, await runChatTurn(chat, body, { ip: req.socket.remoteAddress || 'local' }));
      } catch (err) {
        if (err instanceof HttpError) {
          return sendJson(res, err.status, { error: err.message, rate: ratePayload(err.rateRemaining || 0) });
        }
        if (err instanceof ProviderError) {
          return sendJson(res, 502, {
            error: err.message,
            userMessage: err.userMessage || null,
            rate: ratePayload(err.rateRemaining || 0),
          });
        }
        throw err;
      }
    }

    return sendJson(res, 405, { error: 'Метод не поддерживается' });
  }

  const toolMatch = pathname.match(/^\/api\/chats\/(\d+)\/tool$/);
  if (toolMatch && method === 'POST') {
    const chat = findChat(Number(toolMatch[1]));
    if (!chat) return sendJson(res, 404, { error: 'Чат не найден' });
    const body = await readJson(req);
    const message = chat.messages.find((item) => item.id === Number(body.messageId));
    if (!message || !message.toolCall) return sendJson(res, 404, { error: 'Действие не найдено.' });
    try {
      const result = await continueAfterTool(chat, message, body.ok === true, body.result || '');
      return sendJson(res, 200, { ...result, rate: ratePayload(RATE_LIMIT) });
    } catch (err) {
      if (err instanceof ProviderError) return sendJson(res, 502, { error: err.message });
      throw err;
    }
  }

  const streamMatch = pathname.match(/^\/api\/chats\/(\d+)\/messages\/stream$/);
  if (streamMatch) {
    const chat = findChat(Number(streamMatch[1]));
    if (!chat) return sendJson(res, 404, { error: 'Чат не найден' });
    if (method !== 'POST') return sendJson(res, 405, { error: 'Метод не поддерживается' });

    const body = await readJson(req);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    const send = (event, payload) => {
      if (!res.writableEnded && !res.destroyed) res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    };
    const controller = new AbortController();
    let finished = false;
    res.on('close', () => {
      if (!finished) controller.abort();
    });
    send('start', { ok: true });
    try {
      const result = await runChatTurn(chat, body, {
        ip: req.socket.remoteAddress || 'local',
        onThought: (piece) => send('thought', { text: piece }),
        onToken: (piece) => send('token', { text: piece }),
        signal: controller.signal,
      });
      send('done', result);
    } catch (err) {
      if (!controller.signal.aborted) {
        send('error', {
          error: err instanceof Error ? err.message : 'Не удалось получить ответ',
          userMessage: err.userMessage || null,
          rate: ratePayload(err.rateRemaining || 0),
        });
      }
    } finally {
      finished = true;
      if (!res.writableEnded) {
        try { res.end(); } catch { /* соединение уже закрыто */ }
      }
    }
    return;
  }

  const chatMatch = pathname.match(/^\/api\/chats\/(\d+)$/);
  if (chatMatch) {
    const chat = findChat(Number(chatMatch[1]));
    if (!chat) return sendJson(res, 404, { error: 'Чат не найден' });

    if (method === 'GET') return sendJson(res, 200, { chat: publicChat(chat) });

    if (method === 'PATCH') {
      const body = await readJson(req);
      if (body.title !== undefined) {
        const title = String(body.title).trim();
        if (!title) return sendJson(res, 400, { error: 'Название чата не может быть пустым.' });
        chat.title = title.slice(0, 80);
      }
      if (body.model !== undefined) chat.model = normalizeModel(body.model);
      saveStore();
      return sendJson(res, 200, { chat: publicChat(chat) });
    }

    if (method === 'DELETE') {
      for (const message of chat.messages || []) {
        for (const relativePath of message.images || []) {
          fs.unlink(path.join(IMAGES_DIR, path.basename(relativePath)), () => {});
        }
      }
      store.chats = store.chats.filter((item) => item.id !== chat.id);
      saveStore();
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 405, { error: 'Метод не поддерживается' });
  }

  return sendJson(res, 404, { error: 'Не найдено' });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function serveImage(res, pathname, headOnly) {
  const name = path.basename(pathname);
  if (!/^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(name)) {
    return sendJson(res, 404, { error: 'Не найдено' });
  }
  const filePath = path.join(IMAGES_DIR, name);
  fs.readFile(filePath, (err, data) => {
    if (err) return sendJson(res, 404, { error: 'Не найдено' });
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(headOnly ? undefined : data);
  });
}

function serveStatic(res, pathname, headOnly) {
  const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const filePath = path.resolve(STATIC_DIR, relative);
  if (filePath !== STATIC_DIR && !filePath.startsWith(STATIC_DIR + path.sep)) {
    return sendJson(res, 404, { error: 'Не найдено' });
  }
  fs.readFile(filePath, (err, data) => {
    if (err) return sendJson(res, 404, { error: 'Не найдено' });
    const headers = {
      'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    };
    res.writeHead(200, headers);
    res.end(headOnly ? undefined : data);
  });
}

async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return sendJson(res, 400, { error: 'Некорректный адрес' });
  }
  const method = req.method || 'GET';

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    return handleApi(req, res, method, pathname);
  }
  if (method !== 'GET' && method !== 'HEAD') {
    return sendJson(res, 405, { error: 'Метод не поддерживается' });
  }
  if (pathname.startsWith('/images/')) {
    return serveImage(res, pathname, method === 'HEAD');
  }
  return serveStatic(res, pathname, method === 'HEAD');
}

loadPlugins();
loadStore();
loadBrain();
loadAccounts();
autoBackupIfNeeded();

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    if (res.headersSent) return res.end();
    if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message });
    console.error('[Люмен]', err);
    return sendJson(res, 500, { error: 'Внутренняя ошибка сервера' });
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\nПорт ${PORT} уже занят. Задайте другой: set LUMEN_PORT=8788 && node server.js\n`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const provider = String(CONFIG.provider.api_key || '').trim()
    ? `подключён — ${CONFIG.provider.base_url}`
    : 'не подключён (демо-режим)';
  console.log('');
  console.log('  Люмен — локальный ИИ-чат');
  console.log(`  http://${HOST}:${PORT}`);
  console.log(`  моделей: ${Object.keys(CONFIG.models).length} · лимит: ${RATE_LIMIT} сообщений / ${RATE_WINDOW} с`);
  console.log(`  провайдер: ${provider}`);
  console.log('  остановить: Ctrl+C');
  console.log('');
});

process.on('SIGINT', () => {
  server.close(() => process.exit(0));
});

