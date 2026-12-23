#!/usr/bin/env node
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.LUMEN_CLOUD_PORT || 8790);
const HOST = process.env.LUMEN_CLOUD_HOST || '0.0.0.0';
const DATA_FILE = process.env.LUMEN_CLOUD_DATA || path.join(__dirname, 'cloud-data.json');
const MAX_BODY = 1024 * 1024;
const TOKEN_TTL = 30 * 24 * 3600 * 1000;
const PASSWORD_PEPPER = 'lumen-password-unique-v1';

function loadData() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      plugins: Array.isArray(parsed.plugins) ? parsed.plugins : [],
      nextUserId: Number(parsed.nextUserId) || 1,
      nextPluginId: Number(parsed.nextPluginId) || 1,
      secret: typeof parsed.secret === 'string' && parsed.secret ? parsed.secret : crypto.randomBytes(32).toString('hex'),
    };
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn('[Lumen Cloud] data read error:', err.message);
    return {
      users: [],
      plugins: [],
      nextUserId: 1,
      nextPluginId: 1,
      secret: crypto.randomBytes(32).toString('hex'),
    };
  }
}

let data = loadData();

function saveData() {
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_FILE);
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), String(salt), 64).toString('hex');
}

function verifyPassword(user, password) {
  try {
    const actual = Buffer.from(hashPassword(password, user.salt), 'hex');
    const expected = Buffer.from(user.hash, 'hex');
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function passwordPrint(password) {
  return crypto.createHmac('sha256', PASSWORD_PEPPER).update(String(password)).digest('hex');
}

function signToken(user) {
  const payload = Buffer.from(JSON.stringify({ uid: user.id, exp: Date.now() + TOKEN_TTL })).toString('base64url');
  const sig = crypto.createHmac('sha256', data.secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  const raw = String(token || '').replace(/^Bearer\s+/i, '').trim();
  if (!raw || !raw.includes('.')) return null;
  const [payload, sig] = raw.split('.');
  const expected = crypto.createHmac('sha256', data.secret).update(payload).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || parsed.exp < Date.now()) return null;
    return data.users.find((user) => user.id === parsed.uid) || null;
  } catch {
    return null;
  }
}

function userRole(user) {
  if (!user) return '';
  if (['owner', 'admin', 'moderator', 'user'].includes(user.role)) return user.role;
  if (String(user.name || '').trim().toLowerCase() === 'lumen') return 'owner';
  return 'user';
}

function isAdmin(user) {
  return ['owner', 'admin'].includes(userRole(user));
}

function isModerator(user) {
  return ['owner', 'admin', 'moderator'].includes(userRole(user));
}

function activeBan(user) {
  if (!user) return null;
  if (user.bannedForever) return { forever: true, until: null };
  if (!user.bannedUntil) return null;
  const until = Date.parse(user.bannedUntil);
  if (Number.isNaN(until) || until <= Date.now()) return null;
  return { forever: false, until: user.bannedUntil };
}

function publicUser(user, options = {}) {
  const ban = activeBan(user);
  const result = {
    id: user.id,
    name: user.name,
    role: userRole(user),
    verified: userRole(user) === 'owner' || user.verified === true,
    banned: Boolean(ban),
    bannedUntil: ban ? ban.until : null,
    bannedForever: ban ? ban.forever : false,
    banReason: ban ? user.banReason || '' : '',
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt || null,
  };
  if (options.email) result.email = user.email;
  return result;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text.trim()) return resolve({});
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function requireAuth(req, res) {
  const user = verifyToken(req.headers.authorization);
  if (!user) {
    sendJson(res, 401, { error: 'Нужно войти в аккаунт.' });
    return null;
  }
  const ban = activeBan(user);
  if (ban) {
    sendJson(res, 403, { error: 'Аккаунт забанен.' });
    return null;
  }
  return user;
}

function validateName(name) {
  return typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 32;
}

function validateEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && email.trim().length <= 120;
}

function nextRequestBase(req) {
  const proto = (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `127.0.0.1:${PORT}`;
  return `${proto}://${host}`;
}

async function handleApi(req, res, method, pathname, url) {
  if (pathname === '/api/health' && method === 'GET') {
    return sendJson(res, 200, { ok: true, service: 'lumen-cloud', users: data.users.length, plugins: data.plugins.length });
  }

  if (pathname === '/api/register' && method === 'POST') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const password = String(body.password || '');
    const repeat = String(body.passwordRepeat !== undefined ? body.passwordRepeat : body.repeat || '');
    if (!validateEmail(email)) return sendJson(res, 400, { error: 'Введи настоящую почту, например name@mail.ru.' });
    if (!validateName(name)) return sendJson(res, 400, { error: 'Имя должно быть от 2 до 32 символов.' });
    if (password.length < 6) return sendJson(res, 400, { error: 'Пароль должен быть не короче 6 символов.' });
    if (password.length > 128) return sendJson(res, 400, { error: 'Пароль слишком длинный.' });
    if (password !== repeat) return sendJson(res, 400, { error: 'Пароли не совпадают.' });
    if (data.users.some((user) => String(user.name || '').toLowerCase() === name.toLowerCase())) {
      return sendJson(res, 409, { error: 'Это имя уже занято в любой точке мира — выбери другое.' });
    }
    if (data.users.some((user) => String(user.email || '').toLowerCase() === email)) {
      return sendJson(res, 409, { error: 'Эта почта уже используется другим аккаунтом.' });
    }
    if (data.users.some((user) => user.passwordPrint === passwordPrint(password))) {
      return sendJson(res, 409, { error: 'Такой пароль уже используется другим аккаунтом — придумай уникальный.' });
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const isLumen = name.toLowerCase() === 'lumen';
    const user = {
      id: data.nextUserId++,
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
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
    data.users.push(user);
    saveData();
    return sendJson(res, 201, { ok: true, token: signToken(user), user: publicUser(user, { email: true }) });
  }

  if (pathname === '/api/login' && method === 'POST') {
    const body = await readBody(req);
    const name = String(body.name || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = data.users.find((item) => String(item.name || '').toLowerCase() === name);
    if (!user || !verifyPassword(user, password)) {
      return sendJson(res, 401, { error: 'Неправильное имя или пароль.' });
    }
    const ban = activeBan(user);
    if (ban) {
      const untilText = ban.forever ? 'навсегда' : `до ${new Date(ban.until).toLocaleString('ru-RU')}`;
      return sendJson(res, 403, {
        error: `Аккаунт забанен ${untilText}.${user.banReason ? ` Причина: ${user.banReason}` : ''}`,
      });
    }
    user.lastLoginAt = new Date().toISOString();
    saveData();
    return sendJson(res, 200, { ok: true, token: signToken(user), user: publicUser(user, { email: true }) });
  }

  if (pathname === '/api/me' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    return sendJson(res, 200, { user: publicUser(user, { email: true }) });
  }

  if (pathname === '/api/account/name' && method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    if (!validateName(name)) return sendJson(res, 400, { error: 'Имя должно быть от 2 до 32 символов.' });
    const taken = data.users.find((item) => item.id !== user.id && String(item.name || '').toLowerCase() === name.toLowerCase());
    if (taken) return sendJson(res, 409, { error: 'Это имя уже занято в любой точке мира — выбери другое.' });
    if (name.toLowerCase() === 'lumen' && userRole(user) !== 'owner') {
      return sendJson(res, 409, { error: 'Имя Lumen зарезервировано.' });
    }
    user.name = name;
    if (name.toLowerCase() === 'lumen') user.role = 'owner';
    saveData();
    return sendJson(res, 200, { ok: true, user: publicUser(user, { email: true }) });
  }

  if (pathname === '/api/account/password' && method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = await readBody(req);
    const oldPassword = String(body.oldPassword || '');
    const newPassword = String(body.newPassword || '');
    const repeat = String(body.passwordRepeat !== undefined ? body.passwordRepeat : body.repeatPassword || '');
    if (!verifyPassword(user, oldPassword)) return sendJson(res, 400, { error: 'Старый пароль неверный.' });
    if (newPassword.length < 6) return sendJson(res, 400, { error: 'Новый пароль должен быть не короче 6 символов.' });
    if (newPassword.length > 128) return sendJson(res, 400, { error: 'Пароль слишком длинный.' });
    if (newPassword !== repeat) return sendJson(res, 400, { error: 'Новые пароли не совпадают.' });
    if (newPassword === oldPassword) return sendJson(res, 400, { error: 'Новый пароль должен отличаться от старого.' });
    if (data.users.some((item) => item.id !== user.id && item.passwordPrint === passwordPrint(newPassword))) {
      return sendJson(res, 409, { error: 'Такой пароль уже используется другим аккаунтом — придумай уникальный.' });
    }
    user.salt = crypto.randomBytes(16).toString('hex');
    user.hash = hashPassword(newPassword, user.salt);
    user.passwordPrint = passwordPrint(newPassword);
    saveData();
    return sendJson(res, 200, { ok: true, user: publicUser(user, { email: true }) });
  }

  if (pathname === '/api/users' && method === 'GET') {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (!isModerator(actor)) return sendJson(res, 403, { error: 'Недостаточно прав.' });
    const showEmail = isAdmin(actor);
    return sendJson(res, 200, {
      users: data.users.map((user) => publicUser(user, { email: showEmail })),
      role: userRole(actor),
    });
  }

  const lookupMatch = pathname.match(/^\/api\/users\/name\/(.+)$/);
  if (lookupMatch && method === 'GET') {
    const name = decodeURIComponent(lookupMatch[1]).trim().toLowerCase();
    const user = data.users.find((item) => String(item.name || '').toLowerCase() === name);
    if (!user) return sendJson(res, 404, { error: 'Пользователь не найден.' });
    const ban = activeBan(user);
    return sendJson(res, 200, {
      id: user.id,
      name: user.name,
      role: userRole(user),
      verified: userRole(user) === 'owner' || user.verified === true,
      banned: Boolean(ban),
      bannedUntil: ban ? ban.until : null,
      forever: ban ? ban.forever : false,
      banReason: ban ? user.banReason || '' : '',
    });
  }

  if (pathname === '/api/admin/ban' && method === 'POST') {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (!isModerator(actor)) return sendJson(res, 403, { error: 'Недостаточно прав.' });
    const body = await readBody(req);
    const target = data.users.find((item) => item.id === Number(body.userId));
    if (!target) return sendJson(res, 404, { error: 'Пользователь не найден.' });
    if (target.id === actor.id) return sendJson(res, 400, { error: 'Нельзя забанить себя.' });
    if (userRole(target) === 'owner') return sendJson(res, 403, { error: 'Владельца забанить нельзя.' });
    if (!isAdmin(actor) && userRole(target) !== 'user') {
      return sendJson(res, 403, { error: 'Модератор может банить только обычных пользователей.' });
    }
    const forever = body.forever === true || body.duration === 'forever';
    const minutes = Number(body.minutes);
    if (!forever && (!Number.isFinite(minutes) || minutes <= 0)) {
      return sendJson(res, 400, { error: 'Укажи срок бана или выбери «навсегда».' });
    }
    target.bannedForever = forever;
    target.bannedUntil = forever ? null : new Date(Date.now() + minutes * 60000).toISOString();
    target.banReason = String(body.reason || '').slice(0, 200);
    if (target.role === 'moderator' || target.role === 'admin') target.role = 'user';
    saveData();
    return sendJson(res, 200, { ok: true, user: publicUser(target, { email: isAdmin(actor) }) });
  }

  if (pathname === '/api/admin/unban' && method === 'POST') {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (!isModerator(actor)) return sendJson(res, 403, { error: 'Недостаточно прав.' });
    const body = await readBody(req);
    const target = data.users.find((item) => item.id === Number(body.userId));
    if (!target) return sendJson(res, 404, { error: 'Пользователь не найден.' });
    target.bannedForever = false;
    target.bannedUntil = null;
    target.banReason = '';
    saveData();
    return sendJson(res, 200, { ok: true, user: publicUser(target, { email: isAdmin(actor) }) });
  }

  if (pathname === '/api/admin/role' && method === 'POST') {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (!isAdmin(actor)) return sendJson(res, 403, { error: 'Только администратор может назначать роли.' });
    const body = await readBody(req);
    const target = data.users.find((item) => item.id === Number(body.userId));
    if (!target) return sendJson(res, 404, { error: 'Пользователь не найден.' });
    if (userRole(target) === 'owner') return sendJson(res, 403, { error: 'Роль владельца изменить нельзя.' });
    const role = body.role === 'moderator' ? 'moderator' : body.role === 'admin' ? 'admin' : 'user';
    target.role = role;
    if (role === 'moderator' || role === 'admin') target.verified = true;
    saveData();
    return sendJson(res, 200, { ok: true, user: publicUser(target, { email: true }) });
  }

  if (pathname === '/api/admin/verify' && method === 'POST') {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (!isAdmin(actor)) return sendJson(res, 403, { error: 'Только администратор может выдавать галочку.' });
    const body = await readBody(req);
    const target = data.users.find((item) => item.id === Number(body.userId));
    if (!target) return sendJson(res, 404, { error: 'Пользователь не найден.' });
    if (userRole(target) === 'owner') return sendJson(res, 400, { error: 'У владельца галочка всегда есть.' });
    target.verified = Boolean(body.verified);
    saveData();
    return sendJson(res, 200, { ok: true, user: publicUser(target, { email: true }) });
  }

  if (pathname === '/api/plugins' && method === 'GET') {
    const base = nextRequestBase(req);
    const plugins = data.plugins.map((plugin) => ({
      id: plugin.id,
      name: plugin.name,
      description: plugin.description || '',
      icon: plugin.icon || '🧩',
      version: plugin.version || '1.0.0',
      author: plugin.author || '',
      createdAt: plugin.createdAt,
      url: `${base}/api/plugins/${plugin.id}/json`,
    }));
    return sendJson(res, 200, { plugins });
  }

  if (pathname === '/api/plugins' && method === 'POST') {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const body = await readBody(req);
    const raw = body.plugin && typeof body.plugin === 'object' ? body.plugin : body;
    const name = String(raw.name || '').trim().slice(0, 60);
    if (!name) return sendJson(res, 400, { error: 'У плагина нет названия.' });
    if (data.plugins.length >= 500) return sendJson(res, 400, { error: 'В облаке уже слишком много плагинов.' });
    const plugin = {
      id: data.nextPluginId++,
      name,
      description: String(raw.description || '').slice(0, 200),
      icon: String(raw.icon || '🧩').slice(0, 8),
      version: String(raw.version || '1.0.0').slice(0, 20),
      author: actor.name,
      authorId: actor.id,
      launcher: raw.launcher === true,
      scene: raw.scene && typeof raw.scene === 'object' ? raw.scene : { width: 360, height: 240, background: '#0e1018', widgets: [] },
      app: raw.app && typeof raw.app === 'object' ? raw.app : { background: '', models: [] },
      code: String(raw.code || '').slice(0, 20000),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      downloads: 0,
    };
    data.plugins.push(plugin);
    saveData();
    return sendJson(res, 201, { ok: true, plugin: { id: plugin.id, name: plugin.name, author: plugin.author } });
  }

  const pluginJsonMatch = pathname.match(/^\/api\/plugins\/(\d+)\/json$/);
  if (pluginJsonMatch && method === 'GET') {
    const plugin = data.plugins.find((item) => item.id === Number(pluginJsonMatch[1]));
    if (!plugin) return sendJson(res, 404, { error: 'Плагин не найден.' });
    plugin.downloads = (plugin.downloads || 0) + 1;
    saveData();
    return sendJson(res, 200, {
      format: 'lumen-plugin',
      formatVersion: 1,
      name: plugin.name,
      version: plugin.version,
      author: plugin.author,
      icon: plugin.icon,
      description: plugin.description,
      launcher: plugin.launcher,
      scene: plugin.scene,
      app: plugin.app,
      code: plugin.code,
      cloudId: plugin.id,
      publishedAt: plugin.createdAt,
    });
  }

  const pluginMatch = pathname.match(/^\/api\/plugins\/(\d+)$/);
  if (pluginMatch && method === 'DELETE') {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const index = data.plugins.findIndex((item) => item.id === Number(pluginMatch[1]));
    if (index === -1) return sendJson(res, 404, { error: 'Плагин не найден.' });
    const plugin = data.plugins[index];
    if (plugin.authorId !== actor.id && !isAdmin(actor)) {
      return sendJson(res, 403, { error: 'Удалить плагин может только автор или администратор.' });
    }
    data.plugins.splice(index, 1);
    saveData();
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'Не найдено.' });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = req.method || 'GET';
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    });
    res.end();
    return;
  }
  try {
    await handleApi(req, res, method, pathname, url);
  } catch (err) {
    if (!res.headersSent) sendJson(res, 500, { error: err.message || 'Ошибка сервера.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Lumen Cloud: http://${HOST === '0.0.0.0' ? '127.0.0.1' : HOST}:${PORT}`);
  console.log(`Данные: ${DATA_FILE}`);
});

const READY_FILE = process.env.LUMEN_CLOUD_READY_FILE || '';
if (READY_FILE) {
  server.on('listening', () => {
    try {
      fs.writeFileSync(READY_FILE, JSON.stringify({ port: PORT, ready: true, at: new Date().toISOString() }), 'utf8');
    } catch (err) {
      console.warn('[Lumen Cloud] ready-file:', err.message);
    }
  });
}