'use strict';

const els = {
  app: document.getElementById('app'),
  appBg: document.getElementById('appBg'),
  authScreen: document.getElementById('authScreen'),
  authTabs: document.querySelectorAll('.auth-tab'),
  authLoginForm: document.getElementById('authLoginForm'),
  authRegisterForm: document.getElementById('authRegisterForm'),
  loginName: document.getElementById('loginName'),
  loginPassword: document.getElementById('loginPassword'),
  regEmail: document.getElementById('regEmail'),
  regName: document.getElementById('regName'),
  regPassword: document.getElementById('regPassword'),
  regRepeat: document.getElementById('regRepeat'),
  authError: document.getElementById('authError'),
  aboutAccount: document.getElementById('aboutAccount'),
  logoutBtn: document.getElementById('logoutBtn'),
  brandUser: document.getElementById('brandUser'),
  settingsTabs: document.querySelectorAll('.settings-tab'),
  settingsPanels: document.querySelectorAll('.settings-pane'),
  adminTabBtn: document.getElementById('adminTabBtn'),
  adminUsers: document.getElementById('adminUsers'),
  adminHint: document.getElementById('adminHint'),
  adminModeNote: document.getElementById('adminModeNote'),
  adminSearch: document.getElementById('adminSearch'),
  adminReload: document.getElementById('adminReload'),
  adminCloudStatus: document.getElementById('adminCloudStatus'),
  accountNameDisplay: document.getElementById('accountNameDisplay'),
  accountVerified: document.getElementById('accountVerified'),
  accountMeta: document.getElementById('accountMeta'),
  accountRoleBadge: document.getElementById('accountRoleBadge'),
  accountNameForm: document.getElementById('accountNameForm'),
  accountNameInput: document.getElementById('accountNameInput'),
  accountNameHint: document.getElementById('accountNameHint'),
  accountPasswordForm: document.getElementById('accountPasswordForm'),
  accountOldPassword: document.getElementById('accountOldPassword'),
  accountNewPassword: document.getElementById('accountNewPassword'),
  accountRepeatPassword: document.getElementById('accountRepeatPassword'),
  accountPasswordHint: document.getElementById('accountPasswordHint'),
  accountEmailForm: document.getElementById('accountEmailForm'),
  accountEmailInput: document.getElementById('accountEmailInput'),
  accountLogout: document.getElementById('accountLogout'),
  accountDelete: document.getElementById('accountDelete'),
  appTheme: document.getElementById('appTheme'),
  accentSwatches: document.getElementById('accentSwatches'),
  appFontScale: document.getElementById('appFontScale'),
  appFontScaleValue: document.getElementById('appFontScaleValue'),
  appZoom: document.getElementById('appZoom'),
  appZoomValue: document.getElementById('appZoomValue'),
  appBackgroundDim: document.getElementById('appBackgroundDim'),
  appBackgroundDimValue: document.getElementById('appBackgroundDimValue'),
  appSettingsToggles: document.querySelectorAll('[data-app-toggle]'),
  appCloudUrl: document.getElementById('appCloudUrl'),
  appCloudSave: document.getElementById('appCloudSave'),
  appCloudTest: document.getElementById('appCloudTest'),
  appCloudHint: document.getElementById('appCloudHint'),
  appResetSettings: document.getElementById('appResetSettings'),
  scrim: document.getElementById('scrim'),
  menuBtn: document.getElementById('menuBtn'),
  newChat: document.getElementById('newChat'),
  brainBtn: document.getElementById('brainBtn'),
  brainBadge: document.getElementById('brainBadge'),
  brainModal: document.getElementById('brainModal'),
  brainClose: document.getElementById('brainClose'),
  settingsBtn: document.getElementById('settingsBtn'),
  settingsModal: document.getElementById('settingsModal'),
  settingsClose: document.getElementById('settingsClose'),
  settingsDone: document.getElementById('settingsDone'),
  settingsModels: document.getElementById('settingsModels'),
  openModelSetup: document.getElementById('openModelSetup'),
  reasoningToggle: document.getElementById('reasoningToggle'),
  reasoningLevels: document.getElementById('reasoningLevels'),
  reasoningHint: document.getElementById('reasoningHint'),
  internetToggle: document.getElementById('internetToggle'),
  memoryToggle: document.getElementById('memoryToggle'),
  agentToggle: document.getElementById('agentToggle'),
  pointerToggle: document.getElementById('pointerToggle'),
  pointerPreview: document.getElementById('pointerPreview'),
  pluginsBtn: document.getElementById('pluginsBtn'),
  temperatureRange: document.getElementById('temperatureRange'),
  temperatureValue: document.getElementById('temperatureValue'),
  settingsSaved: document.getElementById('settingsSaved'),
  settingsUpdates: document.getElementById('settingsUpdates'),
  appVersion: document.getElementById('appVersion'),
  checkUpdates: document.getElementById('checkUpdates'),
  updateHint: document.getElementById('updateHint'),
  personaInput: document.getElementById('personaInput'),
  personaSave: document.getElementById('personaSave'),
  memoryForm: document.getElementById('memoryForm'),
  memoryInput: document.getElementById('memoryInput'),
  memoryList: document.getElementById('memoryList'),
  memoryCount: document.getElementById('memoryCount'),
  docInput: document.getElementById('docInput'),
  docUpload: document.getElementById('docUpload'),
  docList: document.getElementById('docList'),
  docsCount: document.getElementById('docsCount'),
  uploadStatus: document.getElementById('uploadStatus'),
  embedStatus: document.getElementById('embedStatus'),
  chatList: document.getElementById('chatList'),
  chatSearch: document.getElementById('chatSearch'),
  chatTitle: document.getElementById('chatTitle'),
  chatMeta: document.getElementById('chatMeta'),
  messages: document.getElementById('messages'),
  messagesInner: document.getElementById('messagesInner'),
  composer: document.getElementById('composer'),
  input: document.getElementById('input'),
  send: document.getElementById('send'),
  stop: document.getElementById('stop'),
  attachBtn: document.getElementById('attachBtn'),
  imageInput: document.getElementById('imageInput'),
  attachPreview: document.getElementById('attachPreview'),
  apiBtn: document.getElementById('apiBtn'),
  apiModal: document.getElementById('apiModal'),
  apiClose: document.getElementById('apiClose'),
  apiCompany: document.getElementById('apiCompany'),
  apiBase: document.getElementById('apiBase'),
  apiKey: document.getElementById('apiKey'),
  apiKeyHint: document.getElementById('apiKeyHint'),
  apiModels: document.getElementById('apiModels'),
  apiLoadModels: document.getElementById('apiLoadModels'),
  apiAddModels: document.getElementById('apiAddModels'),
  apiAdded: document.getElementById('apiAdded'),
  apiStatus: document.getElementById('apiStatus'),
  rate: document.getElementById('rate'),
  ratePips: document.getElementById('ratePips'),
  rateLabel: document.getElementById('rateLabel'),
  limitHint: document.getElementById('limitHint'),
  modelPicker: document.getElementById('modelPicker'),
  modelBtn: document.getElementById('modelBtn'),
  modelMenu: document.getElementById('modelMenu'),
  modelName: document.getElementById('modelName'),
  modelDot: document.getElementById('modelDot'),
  providerDot: document.getElementById('providerDot'),
  providerLabel: document.getElementById('providerLabel'),
  footerLimit: document.getElementById('footerLimit'),
  demoNotice: document.getElementById('demoNotice'),
  toast: document.getElementById('toast'),
  moreBtn: document.getElementById('moreBtn'),
  moreModal: document.getElementById('moreModal'),
  moreClose: document.getElementById('moreClose'),
  templateGrid: document.getElementById('templateGrid'),
  appVersionMore: document.getElementById('appVersionMore'),
};

const state = {
  models: [],
  modelId: null,
  modelGroupsOpen: {},
  chats: [],
  searchQuery: '',
  searchResults: null,
  chatId: null,
  messages: [],
  sending: false,
  rate: { limit: 10, remaining: 10, window: 60 },
  provider: { configured: false, baseUrl: '' },
  brain: null,
  attachments: [],
  visionModel: null,
  settings: {
    reasoning: true,
    level: 'normal',
    internet: false,
    temperature: 0.7,
    useMemory: true,
    agent: false,
    pointer: true,
  },
  updating: false,
  toolBusy: false,
  streamAbort: null,
  appBackground: '',
  appSettings: {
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
  auth: { hasAccounts: false, authenticated: false, user: null },
  adminUsers: [],
  adminQuery: '',
  adminCloud: false,
  apiProviders: [],
  apiModelChoices: [],
  apiCompany: '',
};

let toastTimer = null;

/* ---------- helpers ---------- */

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function safeColor(value) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value || '') ? value : '#7c6cff';
}

function formatTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function modelLabel(id) {
  const model = state.models.find((item) => item.id === id);
  return model ? model.label : 'Люмен';
}

const AVATAR_SVG = '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 5.5l3.9 10.6L34.5 20l-10.6 3.9L20 34.5l-3.9-10.6L5.5 20l10.6-3.9L20 5.5z" fill="rgba(255,255,255,.94)"/><circle cx="29.6" cy="10.4" r="2.6" fill="rgba(255,255,255,.55)"/></svg>';

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Не удалось открыть изображение.'));
      image.onload = () => {
        const limit = 2000;
        const scale = Math.min(1, limit / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderAttachments() {
  els.attachPreview.innerHTML = '';
  els.attachPreview.hidden = state.attachments.length === 0;
  state.attachments.forEach((item, index) => {
    const thumb = document.createElement('div');
    thumb.className = 'attach-thumb';
    const image = document.createElement('img');
    image.src = item.dataUrl;
    image.alt = item.name;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Убрать ${item.name}`);
    remove.addEventListener('click', () => {
      state.attachments.splice(index, 1);
      renderAttachments();
      updateSendState();
    });
    thumb.append(image, remove);
    els.attachPreview.appendChild(thumb);
  });
}

async function addAttachmentFiles(files) {
  const images = [...files].filter((file) => file.type.startsWith('image/'));
  if (!images.length) return;
  for (const file of images) {
    if (state.attachments.length >= 4) {
      toast('Можно прикрепить не больше 4 фото.', 'warn');
      break;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast(`Файл ${file.name} больше 12 МБ.`, 'warn');
      continue;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      state.attachments.push({ dataUrl, name: file.name || 'Фото' });
    } catch (error) {
      toast(error.message, 'error');
    }
  }
  renderAttachments();
  updateSendState();
}

function clearAttachments() {
  state.attachments = [];
  if (els.imageInput) els.imageInput.value = '';
  renderAttachments();
  updateSendState();
}

function toast(text, tone = '') {
  clearTimeout(toastTimer);
  els.toast.textContent = text;
  els.toast.className = `toast show ${tone}`.trim();
  toastTimer = setTimeout(() => {
    els.toast.className = 'toast';
  }, 4200);
}

async function api(pathname, options = {}) {
  const request = { method: options.method || 'GET', headers: {} };
  if (options.body !== undefined) {
    request.headers['Content-Type'] = 'application/json';
    request.body = options.body;
  }
  const response = await fetch(pathname, request);
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const error = new Error((data && data.error) || `Ошибка ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

/* ---------- markdown ---------- */

function renderCodeBlock(block) {
  const language = block.lang ? `<span class="code-lang">${escapeHtml(block.lang)}</span>` : '';
  return (
    `<div class="code-block">${language}` +
    '<button type="button" class="copy-btn" data-copy>Копировать</button>' +
    `<pre><code>${escapeHtml(block.code.replace(/\n$/, ''))}</code></pre></div>`
  );
}

function renderMarkdown(source) {
  const codeBlocks = [];
  let text = String(source || '').replace(/```([a-zA-Z0-9#+._-]*)[ \t]*\r?\n?([\s\S]*?)```/g, (_, lang, code) => {
    const index = codeBlocks.length;
    codeBlocks.push({ lang: lang || '', code });
    return `\u0000C${index}\u0000`;
  });

  text = escapeHtml(text);

  const inline = (value) => value
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(«"])\*([^*\n]+)\*(?=[\s).,!?:;»"]|$)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  const lines = text.split('\n');
  const output = [];
  let paragraph = [];
  let list = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      output.push(`<p>${inline(paragraph.join(' '))}</p>`);
      paragraph = [];
    }
  };

  const flushList = () => {
    if (list) {
      const items = list.items.map((item) => `<li>${inline(item)}</li>`).join('');
      output.push(`<${list.tag}>${items}</${list.tag}>`);
      list = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }

    const codeMatch = line.trim().match(/^\u0000C(\d+)\u0000$/);
    if (codeMatch) {
      flushParagraph();
      flushList();
      output.push(renderCodeBlock(codeBlocks[Number(codeMatch[1])]));
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const level = Math.min(6, heading[1].length + 2);
      output.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      flushParagraph();
      flushList();
      output.push('<hr>');
      continue;
    }

    if (/^>\s?/.test(line)) {
      flushParagraph();
      flushList();
      output.push(`<blockquote>${inline(line.replace(/^>\s?/, ''))}</blockquote>`);
      continue;
    }

    const unordered = line.match(/^\s*[-*]\s+(.*)$/);
    if (unordered) {
      flushParagraph();
      if (!list || list.tag !== 'ul') {
        flushList();
        list = { tag: 'ul', items: [] };
      }
      list.items.push(unordered[1]);
      continue;
    }

    const ordered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ordered) {
      flushParagraph();
      if (!list || list.tag !== 'ol') {
        flushList();
        list = { tag: 'ol', items: [] };
      }
      list.items.push(ordered[1]);
      continue;
    }

    flushList();
    paragraph.push(line.trim());
  }

  flushParagraph();
  flushList();

  return output.join('').replace(/\u0000C(\d+)\u0000/g, (_, index) => renderCodeBlock(codeBlocks[Number(index)]));
}

/* ---------- rendering ---------- */

function renderRate() {
  const { limit, remaining, window } = state.rate;
  const period = window === 60 ? 'в минуту' : `за ${window} с`;
  els.rateLabel.textContent = `${remaining} / ${limit}`;
  els.limitHint.textContent = `Лимит: ${limit} сообщений ${period}`;
  els.footerLimit.textContent = window === 60 ? `${limit}/мин` : `${limit}/${window}с`;
  els.rate.classList.toggle('low', remaining <= Math.max(1, Math.ceil(limit * 0.3)));
  const showPips = limit <= 24;
  els.ratePips.hidden = !showPips;
  els.ratePips.innerHTML = '';
  if (showPips) {
    for (let index = 0; index < limit; index += 1) {
      const pip = document.createElement('span');
      pip.className = index < remaining ? 'pip full' : 'pip';
      els.ratePips.appendChild(pip);
    }
  }
}

function syncModelButton() {
  const model = state.models.find((item) => item.id === state.modelId) || state.models[0];
  if (!model) return;
  els.modelName.textContent = model.label;
  els.modelDot.style.setProperty('--dot', safeColor(model.accent));
  els.modelBtn.title = model.tagline || model.label;
}

function modelGroupKey(model) {
  const id = String((model && model.id) || '').toLowerCase();
  const label = String((model && model.label) || '');
  if (id.startsWith('lumen-vornes') || /^lumen\s+vornes/i.test(label)) return 'vornes';
  if (id.startsWith('lumen-yoko') || /^lumen\s+yoko/i.test(label)) return 'yoko';
  return 'other';
}

function modelVersionScore(model) {
  const match = /yoko\D*(\d+)[.\-](\d+)/i.exec(String((model && (model.id || model.label)) || ''));
  if (!match) return 0;
  return Number(match[1]) * 100 + Number(match[2]);
}

function createModelOption(model) {
  const option = document.createElement('button');
  option.type = 'button';
  option.className = `model-option${model.id === state.modelId ? ' active' : ''}`;
  option.setAttribute('role', 'option');
  option.setAttribute('aria-selected', String(model.id === state.modelId));

  const dot = document.createElement('span');
  dot.className = 'model-dot';
  dot.style.setProperty('--dot', safeColor(model.accent));

  const copy = document.createElement('span');
  copy.className = 'model-copy';
  const label = document.createElement('span');
  label.className = 'model-label';
  label.textContent = model.label;
  const tagline = document.createElement('span');
  tagline.className = 'model-tagline';
  tagline.textContent = model.tagline || '';
  copy.append(label, tagline);

  const check = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  check.setAttribute('viewBox', '0 0 24 24');
  check.setAttribute('fill', 'none');
  check.classList.add('check');
  check.innerHTML = '<path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';

  option.append(dot, copy, check);
  option.addEventListener('click', () => selectModel(model.id));
  return option;
}

function renderModels() {
  els.modelMenu.innerHTML = '';
  const groups = new Map();
  for (const model of state.models) {
    const key = modelGroupKey(model);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(model);
  }
  const groupDefs = [
    { key: 'yoko', title: 'Yoko' },
    { key: 'vornes', title: 'Vornes' },
    { key: 'other', title: 'Другие' },
  ];
  for (const { key, title } of groupDefs) {
    const list = groups.get(key);
    if (!list || !list.length) continue;
    if (key === 'yoko') list.sort((a, b) => modelVersionScore(b) - modelVersionScore(a));

    const open = Boolean(state.modelGroupsOpen[key]);
    const group = document.createElement('div');
    group.className = `model-group${open ? ' open' : ''}`;
    group.dataset.group = key;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'model-group-toggle';
    if (list.some((model) => model.id === state.modelId)) toggle.classList.add('has-active');
    toggle.setAttribute('aria-expanded', String(open));

    const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chevron.setAttribute('viewBox', '0 0 24 24');
    chevron.setAttribute('fill', 'none');
    chevron.classList.add('model-group-chevron');
    chevron.innerHTML = '<path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';

    const name = document.createElement('span');
    name.className = 'model-group-title';
    name.textContent = title;

    const count = document.createElement('span');
    count.className = 'model-group-count';
    count.textContent = String(list.length);

    toggle.append(chevron, name, count);
    const items = document.createElement('div');
    items.className = 'model-group-items';
    items.hidden = !open;
    for (const model of list) items.appendChild(createModelOption(model));

    toggle.addEventListener('click', () => {
      const next = !state.modelGroupsOpen[key];
      state.modelGroupsOpen[key] = next;
      group.classList.toggle('open', next);
      toggle.setAttribute('aria-expanded', String(next));
      items.hidden = !next;
    });

    group.append(toggle, items);
    els.modelMenu.appendChild(group);
  }
  syncModelButton();
}

function renderHeader() {
  const chat = state.chats.find((item) => item.id === state.chatId);
  els.chatTitle.textContent = chat ? chat.title : 'Новый чат';
  const mode = state.provider.configured ? 'API' : 'демо';
  els.chatMeta.textContent = `${modelLabel(state.modelId)} · ${mode}`;
}

function renderChatList() {
  els.chatList.innerHTML = '';
  const searching = Boolean(state.searchQuery);
  const items = searching ? (state.searchResults || []) : state.chats;
  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'chat-empty';
    empty.textContent = searching ? 'Ничего не найдено' : 'Пока нет чатов';
    els.chatList.appendChild(empty);
    return;
  }

  for (const chat of items) {
    const item = document.createElement('div');
    item.className = `chat-item${chat.id === state.chatId ? ' active' : ''}`;
    item.dataset.id = String(chat.id);
    if (chat.messageId) item.dataset.messageId = String(chat.messageId);
    item.tabIndex = 0;
    item.setAttribute('role', 'button');

    const model = state.models.find((entry) => entry.id === chat.model);
    const dot = document.createElement('span');
    dot.className = 'chat-dot';
    dot.style.setProperty('--dot', safeColor(model ? model.accent : ''));

    const text = document.createElement('div');
    text.className = 'chat-text';
    const title = document.createElement('div');
    title.className = 'chat-title';
    title.textContent = chat.title || 'Новый чат';
    const preview = document.createElement('div');
    preview.className = 'chat-preview';
    const rawPreview = searching && chat.snippet ? chat.snippet : (chat.preview || 'Нет сообщений');
    const flat = rawPreview
      .replace(/[*_`#>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    preview.textContent = flat.length > 64 ? `${flat.slice(0, 64)}…` : flat;
    text.append(title, preview);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'chat-del';
    remove.dataset.del = String(chat.id);
    remove.title = 'Удалить чат';
    remove.setAttribute('aria-label', `Удалить чат ${chat.title}`);
    remove.textContent = '×';

    item.append(dot, text, remove);
    els.chatList.appendChild(item);
  }
}

function welcomeMarkup() {
  return `
    <div class="welcome">
      <span class="eyebrow">Люмен · локальный ИИ</span>
      <h2>Чем помочь<br>сегодня?</h2>
      <p class="welcome-sub">Спросите что угодно — от объяснения сложной темы до готового кода. Характер, память и знания настраиваются в «Мозге Люмена».</p>
      <button type="button" class="welcome-link" data-open-brain>Открыть мозг Люмена →</button>
      <div class="suggestions">
        <button type="button" class="suggestion" data-prompt="Объясни квантовую запутанность простыми словами, с примерами.">
          <span class="suggestion-tag">Объяснить</span>
          <span class="suggestion-text">Квантовую запутанность — простыми словами</span>
        </button>
        <button type="button" class="suggestion" data-prompt="Сравни PostgreSQL и SQLite для небольшого веб-проекта и подскажи, что выбрать.">
          <span class="suggestion-tag">Сравнить</span>
          <span class="suggestion-text">PostgreSQL и SQLite для нового проекта</span>
        </button>
        <button type="button" class="suggestion" data-prompt="Составь план домашних тренировок на неделю для новичка без оборудования.">
          <span class="suggestion-tag">Спланировать</span>
          <span class="suggestion-text">Домашние тренировки на неделю</span>
        </button>
        <button type="button" class="suggestion" data-prompt="Придумай 10 названий и слоганы для небольшой кофейни у парка.">
          <span class="suggestion-tag">Придумать</span>
          <span class="suggestion-text">Названия и слоганы для кофейни</span>
        </button>
      </div>
    </div>`;
}

function renderWelcome() {
  els.messagesInner.innerHTML = welcomeMarkup();
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    els.messages.scrollTop = els.messages.scrollHeight;
  });
}

const TOOL_TITLES = {
  list_dir: 'Показать содержимое папки',
  read_file: 'Прочитать файл',
  write_file: 'Создать или изменить файл',
  make_dir: 'Создать папку',
  copy_path: 'Скопировать',
  move_path: 'Переместить',
  delete_path: 'Удалить',
  open_path: 'Открыть в проводнике',
  run_command: 'Выполнить команду',
  screen_info: 'Размер экрана',
  window_list: 'Открытые окна',
  screenshot: 'Снимок экрана',
  mouse_move: 'Переместить курсор',
  mouse_click: 'Нажать мышью',
  mouse_scroll: 'Прокрутить',
  type_text: 'Напечатать текст',
  press_keys: 'Нажать клавиши',
};

function buildToolCard(message) {
  const call = message.toolCall || {};
  const card = document.createElement('div');
  card.className = 'tool-card';
  card.dataset.toolCard = String(message.id);

  const head = document.createElement('div');
  head.className = 'tool-head';
  head.textContent = TOOL_TITLES[call.name] || `Действие: ${call.name}`;

  const args = document.createElement('pre');
  args.className = 'tool-args';
  args.textContent = JSON.stringify(call.args || {}, null, 2).slice(0, 1400);

  const status = document.createElement('div');
  status.className = 'tool-status';

  card.append(head, args, status);

  if (message.toolResult) {
    status.textContent = message.toolResult.ok ? 'Выполнено' : 'Не выполнено';
    status.classList.add(message.toolResult.ok ? 'ok' : 'warn');
    return card;
  }

  const actions = document.createElement('div');
  actions.className = 'tool-actions';
  const allow = document.createElement('button');
  allow.type = 'button';
  allow.className = 'primary-btn';
  allow.textContent = 'Разрешить';
  const deny = document.createElement('button');
  deny.type = 'button';
  deny.className = 'ghost-btn';
  deny.textContent = 'Отменить';
  allow.addEventListener('click', () => decideTool(message, true, card));
  deny.addEventListener('click', () => decideTool(message, false, card));
  actions.append(allow, deny);
  card.appendChild(actions);
  if (!window.lumenApp || typeof window.lumenApp.tool !== 'function') {
    status.textContent = 'Действия доступны только в приложении для Windows/Linux.';
    allow.disabled = true;
    deny.disabled = true;
  }
  return card;
}

async function decideTool(message, approve, card) {
  if (state.toolBusy) return;
  state.toolBusy = true;
  const status = card.querySelector('.tool-status');
  const actions = card.querySelector('.tool-actions');
  if (actions) actions.remove();
  let ok = false;
  let result = '';

  if (!approve) {
    result = 'Пользователь отклонил действие.';
    if (status) { status.textContent = 'Отменено'; status.classList.add('warn'); }
  } else {
    if (status) status.textContent = 'Выполняю…';
    try {
      const response = await window.lumenApp.tool(message.toolCall.name, message.toolCall.args);
      ok = Boolean(response && response.ok);
      result = ok ? JSON.stringify(response.result) : (response && response.error) || 'Ошибка выполнения';
    } catch (error) {
      ok = false;
      result = error.message || 'Ошибка выполнения';
    }
    if (status) {
      status.textContent = ok ? 'Выполнено' : `Ошибка: ${String(result).slice(0, 200)}`;
      status.classList.add(ok ? 'ok' : 'warn');
    }
  }

  try {
    const data = await api(`/api/chats/${state.chatId}/tool`, {
      method: 'POST',
      body: JSON.stringify({ messageId: message.id, ok, result: String(result).slice(0, 4000) }),
    });
    if (data.chat) updateChatFromServer(data.chat);
    if (data.assistantMessage) {
      state.messages.push(data.assistantMessage);
      appendMessage(data.assistantMessage);
    }
  } catch (error) {
    toast(error.message || 'Не удалось продолжить ответ', 'error');
  } finally {
    state.toolBusy = false;
    updateSendState();
  }
}

function appendMessage(message) {
  const welcome = els.messagesInner.querySelector('.welcome');
  if (welcome) welcome.remove();

  const row = document.createElement('div');
  row.className = `msg ${message.role}`;
  if (message.id !== undefined && message.id !== null) row.dataset.messageId = String(message.id);

  if (message.role === 'assistant') {
    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.innerHTML = AVATAR_SVG;
    row.appendChild(avatar);
  }

  const bubble = document.createElement('div');
  bubble.className = 'bubble';

  if (message.role === 'assistant') {
    if (message.toolCall) {
      bubble.appendChild(buildToolCard(message));
    }
    if (message.thought) {
      const details = document.createElement('details');
      details.className = 'thoughts';
      const summary = document.createElement('summary');
      summary.textContent = 'Ход размышления';
      const body = document.createElement('div');
      body.className = 'thoughts-text';
      body.textContent = message.thought;
      details.append(summary, body);
      bubble.appendChild(details);
    }

    const md = document.createElement('div');
    md.className = 'md';
    md.innerHTML = renderMarkdown(message.content || '');
    bubble.appendChild(md);

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const label = modelLabel(message.model || state.modelId);
    const time = formatTime(message.createdAt);
    meta.textContent = time ? `${label} · ${time}` : label;
    bubble.appendChild(meta);

    if (Array.isArray(message.sources) && message.sources.length) {
      const sources = document.createElement('div');
      sources.className = 'msg-sources';
      const sourcesLabel = document.createElement('span');
      sourcesLabel.className = 'sources-label';
      sourcesLabel.textContent = 'Источники';
      sources.appendChild(sourcesLabel);
      for (const source of message.sources) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'source-chip';
        chip.textContent = source.name;
        if (source.url) {
          chip.dataset.sourceUrl = source.url;
          chip.title = 'Открыть источник';
          chip.setAttribute('aria-label', `Открыть источник: ${source.name}`);
        } else {
          chip.dataset.sourceName = source.name;
          chip.title = 'Источник из базы знаний';
        }
        sources.appendChild(chip);
      }
      bubble.appendChild(sources);
    }
  } else {
    bubble.classList.add('user-bubble');
    const images = Array.isArray(message.images) ? message.images : [];
    if (images.length) {
      const gallery = document.createElement('div');
      gallery.className = 'msg-images';
      for (const source of images) {
        const image = document.createElement('img');
        image.src = source;
        image.alt = 'Прикреплённое фото';
        image.loading = 'lazy';
        image.addEventListener('click', () => window.open(source, '_blank', 'noopener'));
        gallery.appendChild(image);
      }
      bubble.appendChild(gallery);
    }
    if (message.content) {
      const text = document.createElement('div');
      text.className = 'msg-text';
      text.textContent = message.content;
      bubble.appendChild(text);
    }
  }

  row.appendChild(bubble);
  els.messagesInner.appendChild(row);
  scrollToBottom();
  return row;
}

function renderMessages() {
  els.messagesInner.innerHTML = '';
  if (!state.messages.length) {
    renderWelcome();
    return;
  }
  for (const message of state.messages) {
    appendMessage(message);
  }
  scrollToBottom();
}

function showTyping() {
  removeTyping();
  const row = document.createElement('div');
  row.className = 'msg assistant typing';
  row.id = 'typing';
  row.innerHTML = '<div class="avatar">' + AVATAR_SVG + '</div><div class="bubble"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>';
  els.messagesInner.appendChild(row);
  scrollToBottom();
}

function removeTyping() {
  const typing = document.getElementById('typing');
  if (typing) typing.remove();
}

/* ---------- data flows ---------- */

async function loadChats() {
  const data = await api('/api/chats');
  state.chats = data.chats;
  renderChatList();
}

async function refreshChats() {
  const data = await api('/api/chats');
  state.chats = data.chats;
  renderChatList();
  renderHeader();
}

async function openChat(id, options = {}) {
  if (state.sending && !options.force) return;
  try {
    const data = await api(`/api/chats/${id}/messages`);
    const chat = state.chats.find((item) => item.id === id) || data.chat;
    state.chatId = id;
    state.messages = data.messages || [];
    if (chat) {
      state.modelId = chat.model;
      syncModelButton();
      renderModels();
    }
    renderMessages();
    renderHeader();
    renderChatList();
    closeNav();
    if (options.focusMessageId) {
      requestAnimationFrame(() => {
        const target = els.messagesInner.querySelector(`[data-message-id="${Number(options.focusMessageId)}"]`);
        if (target) {
          target.classList.add('msg-highlight');
          target.scrollIntoView({ block: 'center' });
          setTimeout(() => target.classList.remove('msg-highlight'), 2400);
        }
      });
    }
  } catch (error) {
    toast(error.message, 'error');
  }
}

function startNewChat() {
  state.chatId = null;
  state.searchQuery = '';
  state.searchResults = null;
  if (els.chatSearch) els.chatSearch.value = '';
  state.messages = [];
  els.input.value = '';
  clearAttachments();
  autoGrow();
  updateSendState();
  renderMessages();
  renderHeader();
  renderChatList();
  closeNav();
  els.input.focus();
}

async function deleteChat(id) {
  const chat = state.chats.find((item) => item.id === id);
  if (!chat) return;
  if (state.appSettings.confirmDelete !== false) {
    if (!window.confirm(`Удалить чат «${chat.title}»?`)) return;
  }
  const wasCurrent = state.chatId === id;
  if (wasCurrent && state.sending) {
    if (state.streamAbort) {
      try { state.streamAbort.abort(); } catch { /* уже завершён */ }
    }
    state.sending = false;
    state.sendChatId = null;
    state.streamAbort = null;
    updateSendState();
  }
  try {
    await api(`/api/chats/${id}`, { method: 'DELETE' });
    state.chats = state.chats.filter((item) => item.id !== id);
    if (wasCurrent) {
      state.chatId = null;
      state.messages = [];
      removeThoughts();
      removeTyping();
      renderChatList();
      const next = state.chats[0];
      if (next) await openChat(next.id, { force: true });
      else startNewChat();
    } else {
      renderChatList();
    }
  } catch (error) {
    toast(error.message, 'error');
  } finally {
    // Если удаление не удалось, но это был текущий чат — возвращаем его на экран,
    // чтобы не зависнуть на пустом экране с устаревшим state.messages.
    if (wasCurrent && state.chats.some((item) => item.id === id) && state.chatId === null) {
      await openChat(id, { force: true });
    }
  }
}

async function selectModel(id) {
  if (!state.models.some((model) => model.id === id)) return;
  const previous = state.modelId;
  state.modelId = id;
  renderModels();
  renderSettingsModels();
  closeModelMenu();
  renderHeader();

  const chat = state.chats.find((item) => item.id === state.chatId);
  if (!chat || chat.model === id) return;

  chat.model = id;
  renderChatList();
  try {
    await api(`/api/chats/${chat.id}`, { method: 'PATCH', body: JSON.stringify({ model: id }) });
    toast(`Модель: ${modelLabel(id)}`, 'ok');
  } catch (error) {
    chat.model = previous;
    state.modelId = previous;
    renderModels();
    renderChatList();
    renderHeader();
    toast(error.message, 'error');
  }
}

function showThinking() {
  removeTyping();
  removeThoughts();
  const row = document.createElement('div');
  row.className = 'msg assistant thinking-row';
  row.id = 'thinkingRow';
  const label = state.settings.reasoning ? 'Размышляю…' : 'Печатаю…';
  row.innerHTML = '<div class="avatar">' + AVATAR_SVG + '</div><div class="bubble thought-bubble"><div class="thought-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="thought-label">' + label + '</span></div><div class="thought-live" id="thoughtLive"></div></div>';
  els.messagesInner.appendChild(row);
  scrollToBottom();
}

function pushThought(text) {
  const box = document.getElementById('thoughtLive');
  if (!box || !text) return;
  box.textContent += text;
  const label = document.querySelector('.thought-label');
  if (label && label.textContent === 'Размышляю…') label.textContent = 'Размышляю';
  scrollToBottom();
}

function removeThoughts() {
  const row = document.getElementById('thinkingRow');
  if (row) row.remove();
}

function removeStreamingAnswer() {
  const row = document.getElementById('streamingRow');
  if (row) row.remove();
}

function renderStreamingAnswer(text) {
  let row = document.getElementById('streamingRow');
  if (!row) {
    removeTyping();
    removeThoughts();
    row = document.createElement('div');
    row.className = 'msg assistant streaming-row';
    row.id = 'streamingRow';
    row.innerHTML = '<div class="avatar">' + AVATAR_SVG + '</div><div class="bubble"><div class="md"></div></div>';
    els.messagesInner.appendChild(row);
  }
  const box = row.querySelector('.md');
  if (box) box.innerHTML = renderMarkdown(text);
  scrollToBottom();
}

async function sendStreaming(payload, handlers = {}) {
  const controller = new AbortController();
  state.streamAbort = controller;
  const response = await fetch(`/api/chats/${state.chatId}/messages/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: controller.signal,
  });
  if (!response.ok || !response.body) {
    const text = await response.text().catch(() => '');
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { /* not json */ }
    const error = new Error((parsed && parsed.error) || `Сервер вернул ${response.status}`);
    error.status = response.status;
    error.data = parsed || {};
    throw error;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let done = null;
  let received = false;
  showThinking();

  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    let cut;
    while ((cut = buffer.indexOf('\n\n')) !== -1) {
      const raw = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      const lines = raw.split('\n');
      const eventLine = lines.find((line) => line.startsWith('event:'));
      const dataLine = lines.find((line) => line.startsWith('data:'));
      const event = eventLine ? eventLine.slice(6).trim() : 'message';
      let data = {};
      if (dataLine) {
        try { data = JSON.parse(dataLine.slice(5).trim()); } catch { data = {}; }
      }
      if (event === 'thought') {
        received = true;
        pushThought(data.text);
      } else if (event === 'token') {
        received = true;
        if (typeof handlers.onToken === 'function' && data.text) handlers.onToken(data.text);
      } else if (event === 'done') {
        received = true;
        done = data;
      } else if (event === 'error') {
        const error = new Error(data.error || 'Не удалось получить ответ');
        error.data = data;
        error.partial = received;
        error.status = 502;
        throw error;
      }
    }
  }

  if (!done) {
    const error = new Error('Ответ не получен');
    error.partial = received;
    throw error;
  }
  return done;
}

async function sendMessage(rawText) {
  const content = String(rawText === undefined ? els.input.value : rawText).trim();
  const images = state.attachments.map((item) => item.dataUrl);
  if ((!content && !images.length) || state.sending) return;
  if (content.length > 8000) {
    toast('Слишком длинное сообщение — максимум 8000 символов.', 'warn');
    return;
  }

  if (!state.chatId) {
    try {
      const data = await api('/api/chats', { method: 'POST', body: JSON.stringify({ model: state.modelId }) });
      state.chats.unshift(data.chat);
      state.chatId = data.chat.id;
      state.modelId = data.chat.model;
      renderChatList();
      renderHeader();
      renderModels();
    } catch (error) {
      toast(error.message, 'error');
      return;
    }
  }

  document.querySelectorAll('.error-note').forEach((note) => note.remove());
  state.sending = true;
  state.stopRequested = false;
  // Привязываем отправку к чату: если пользователь его удалит или переключится,
  // запоздавший ответ не должен попасть в другой чат.
  const sendChatId = state.chatId;
  state.sendChatId = sendChatId;
  updateSendState();

  const optimistic = { role: 'user', content, model: null, images, createdAt: new Date().toISOString() };
  state.messages.push(optimistic);
  const userRow = appendMessage(optimistic);
  els.input.value = '';
  autoGrow();
  showTyping();

  const stale = () => state.chatId !== sendChatId;
  let streamedText = '';
  let stopped = false;
  try {
    let data;
    try {
      data = await sendStreaming({ content, model: state.modelId, images }, {
        onToken: (piece) => {
          if (stale()) return;
          streamedText += piece;
          renderStreamingAnswer(streamedText);
        },
      });
    } catch (streamError) {
      if (streamError && streamError.name === 'AbortError') throw streamError;
      if (stale()) throw streamError;
      if (streamError && streamError.partial) throw streamError;
      if (streamError && streamError.status === 429) throw streamError;
      removeTyping();
      data = await api(`/api/chats/${state.chatId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content, model: state.modelId, images }),
      });
    }
    removeStreamingAnswer();
    removeThoughts();
    removeTyping();
    if (stale()) return;
    clearAttachments();
    optimistic.id = data.userMessage.id;
    optimistic.createdAt = data.userMessage.createdAt;
    optimistic.images = data.userMessage.images || images;
    state.messages.push(data.assistantMessage);
    appendMessage(data.assistantMessage);
    state.rate = data.rate;
    renderRate();
    if (data.internet && data.internet.links) {
      if (!data.internet.enabled) {
        toast('Интернет выключен — ссылку не открывал. Включить можно в настройках ИИ.', 'warn');
      } else if (data.internet.errors && data.internet.errors.length) {
        toast(`Ссылка не открылась: ${data.internet.errors[0].error}`, 'warn');
      } else if (data.internet.opened && data.internet.opened.length) {
        toast(`Открыл: ${data.internet.opened.join(', ')}`, 'ok');
      }
    }
    updateChatFromServer(data.chat);
    renderHeader();
  } catch (error) {
    removeStreamingAnswer();
    removeThoughts();
    removeTyping();
    const aborted = state.stopRequested || (error && error.name === 'AbortError');
    if (aborted) {
      stopped = true;
      if (!stale()) {
        toast(streamedText.trim() ? 'Генерация остановлена — ответ сохранён частично.' : 'Генерация остановлена.', 'warn');
      }
      return;
    }
    if (stale()) return;
    const rollback = error.status >= 400 && error.status < 500;
    if (rollback) {
      state.messages.pop();
      userRow.remove();
      els.input.value = content;
      autoGrow();
      toast(error.message || 'Не удалось отправить сообщение', 'warn');
    } else {
      if (error.data && error.data.userMessage) Object.assign(optimistic, error.data.userMessage);
      const note = document.createElement('div');
      note.className = 'error-note';
      note.textContent = error.message || 'Не удалось получить ответ.';
      els.messagesInner.appendChild(note);
      scrollToBottom();
      toast('Ответ не получен', 'error');
    }
    if (error.data && error.data.rate) {
      state.rate = error.data.rate;
      renderRate();
    }
    refreshChats().catch(() => {});
  } finally {
    if (state.sendChatId === sendChatId) {
      state.sending = false;
      state.stopRequested = false;
      state.sendChatId = null;
      state.streamAbort = null;
      updateSendState();
      if (!stale()) els.input.focus();
      if (stopped && !stale()) {
        // Подтягиваем с сервера сохранённый частичный ответ после остановки.
        setTimeout(() => {
          if (state.chatId === sendChatId && !state.sending) openChat(sendChatId, { force: true });
        }, 900);
      }
    }
  }
}

function updateChatFromServer(chat) {
  if (!chat) return;
  const index = state.chats.findIndex((item) => item.id === chat.id);
  if (index === -1) state.chats.unshift(chat);
  else state.chats[index] = chat;
  state.chats.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  renderChatList();
  renderHeader();
}

/* ---------- brain ---------- */

function formatSize(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} Б`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} КБ`;
  return `${(value / 1024 / 1024).toFixed(1)} МБ`;
}

function updateBrainBadge() {
  if (!state.brain) {
    els.brainBadge.hidden = true;
    return;
  }
  const total = (state.brain.memory || []).length + (state.brain.documents || []).length;
  els.brainBadge.textContent = String(total);
  els.brainBadge.hidden = total === 0;
}

function renderTemplates() {
  if (!els.templateGrid) return;
  const templates = Array.isArray(state.brain && state.brain.templates) ? state.brain.templates : [];
  const current = String((state.brain && state.brain.persona) || '').trim();
  els.templateGrid.innerHTML = '';
  if (!templates.length) return;
  for (const template of templates) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'template-card';
    const active = current === String(template.persona || '').trim();
    card.classList.toggle('active', active);
    card.dataset.template = template.id;
    card.innerHTML = `<span class="template-emoji"></span><span class="template-name"></span><span class="template-tagline"></span>`;
    card.querySelector('.template-emoji').textContent = template.emoji || '•';
    card.querySelector('.template-name').textContent = template.name || template.id;
    card.querySelector('.template-tagline').textContent = template.tagline || '';
    card.title = active ? 'Этот характер уже выбран' : `Применить шаблон «${template.name}»`;
    els.templateGrid.appendChild(card);
  }
}

async function applyTemplate(id) {
  try {
    const data = await api('/api/brain/persona', {
      method: 'PUT',
      body: JSON.stringify({ templateId: id }),
    });
    if (state.brain) state.brain.persona = data.persona;
    els.personaInput.value = data.persona;
    renderTemplates();
    toast('Характер изменён', 'ok');
  } catch (error) {
    toast(error.message, 'error');
  }
}

function renderBrain() {
  const data = state.brain;
  if (!data) return;
  if (document.activeElement !== els.personaInput) {
    els.personaInput.value = data.persona || '';
  }
  renderTemplates();

  const memory = Array.isArray(data.memory) ? data.memory : [];
  const documents = Array.isArray(data.documents) ? data.documents : [];
  els.memoryCount.textContent = String(memory.length);
  els.docsCount.textContent = String(documents.length);

  els.memoryList.innerHTML = '';
  if (!memory.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Пока пусто. Добавь первый факт о себе.';
    els.memoryList.appendChild(empty);
  } else {
    for (const item of memory) {
      const row = document.createElement('div');
      row.className = 'memory-item';
      const text = document.createElement('div');
      text.className = 'memory-text';
      text.textContent = item.text;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'item-del';
      remove.dataset.memoryDel = String(item.id);
      remove.title = 'Удалить факт';
      remove.textContent = '×';
      row.append(text, remove);
      els.memoryList.appendChild(row);
    }
  }

  els.docList.innerHTML = '';
  if (!documents.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'База знаний пуста. Загрузи первый файл.';
    els.docList.appendChild(empty);
  } else {
    for (const doc of documents) {
      const row = document.createElement('div');
      row.className = 'doc-item';
      const meta = document.createElement('div');
      meta.className = 'doc-meta';
      const name = document.createElement('div');
      name.className = 'doc-name';
      name.textContent = doc.name;
      const sub = document.createElement('div');
      sub.className = 'doc-sub';
      sub.textContent = `${doc.chunkCount} фрагм. · ${formatSize(doc.size)}`;
      meta.append(name, sub);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'item-del';
      remove.dataset.docDel = String(doc.id);
      remove.title = 'Удалить документ';
      remove.textContent = '×';
      row.append(meta, remove);
      els.docList.appendChild(row);
    }
  }

  const embeddings = data.embeddings || {};
  els.embedStatus.textContent = embeddings.model
    ? `Векторный поиск: ${embeddings.model}${embeddings.ready ? ' · активен' : ' · пока по словам'}`
    : '';
  updateBrainBadge();
}

async function loadBrainData() {
  const data = await api('/api/brain');
  state.brain = data;
  renderBrain();
}

async function openBrain() {
  closeNav();
  closeModelMenu();
  closeMore();
  els.brainModal.hidden = false;
  document.body.classList.add('brain-open');
  switchBrainTab('persona');
  try {
    await loadBrainData();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function closeBrain() {
  els.brainModal.hidden = true;
  document.body.classList.remove('brain-open');
}

function switchBrainTab(name) {
  document.querySelectorAll('.brain-tab').forEach((tab) => {
    const active = tab.dataset.tab === name;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.brain-panel').forEach((panel) => {
    panel.hidden = panel.dataset.panel !== name;
  });
}

async function savePersona() {
  const persona = els.personaInput.value.trim();
  if (!persona) {
    toast('Инструкция не может быть пустой.', 'warn');
    return;
  }
  els.personaSave.disabled = true;
  try {
    const data = await api('/api/brain/persona', {
      method: 'PUT',
      body: JSON.stringify({ persona }),
    });
    if (state.brain) state.brain.persona = data.persona;
    toast('Характер сохранён', 'ok');
  } catch (error) {
    toast(error.message, 'error');
  } finally {
    els.personaSave.disabled = false;
  }
}

async function addMemory(event) {
  event.preventDefault();
  const text = els.memoryInput.value.trim();
  if (!text) return;
  try {
    const data = await api('/api/brain/memory', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    if (state.brain) state.brain.memory.push(data.item);
    els.memoryInput.value = '';
    renderBrain();
    toast('Запомнил', 'ok');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function deleteMemory(id) {
  try {
    await api(`/api/brain/memory/${id}`, { method: 'DELETE' });
    if (state.brain) state.brain.memory = state.brain.memory.filter((item) => item.id !== id);
    renderBrain();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function uploadDocuments() {
  const files = [...els.docInput.files];
  if (!files.length) {
    toast('Сначала выбери файлы.', 'warn');
    return;
  }

  els.docUpload.disabled = true;
  els.uploadStatus.hidden = false;
  let saved = 0;
  try {
    for (const file of files) {
      const isBinary = /\.(pdf|docx)$/i.test(file.name);
      if (file.size > 20 * 1024 * 1024) {
        toast(`${file.name}: больше 20 МБ`, 'warn');
        continue;
      }
      let data;
      if (isBinary) {
        els.uploadStatus.textContent = `Разбираю ${file.name}… Это может занять несколько секунд.`;
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
        data = await api('/api/brain/documents/file', {
          method: 'POST',
          body: JSON.stringify({ name: file.name, data: btoa(binary) }),
        });
      } else {
        els.uploadStatus.textContent = `Читаю ${file.name}…`;
        const content = await file.text();
        if (!content.trim()) {
          toast(`${file.name}: файл пустой`, 'warn');
          continue;
        }
        if (content.length > 200000) {
          toast(`${file.name}: больше 200 000 символов`, 'warn');
          continue;
        }
        els.uploadStatus.textContent = `Индексирую ${file.name}… Это может занять несколько секунд.`;
        data = await api('/api/brain/documents', {
          method: 'POST',
          body: JSON.stringify({ name: file.name, content }),
        });
      }
      saved += 1;
      if (data.warning) toast(data.warning, 'warn');
    }
    els.uploadStatus.textContent = saved ? `Готово: добавлено файлов — ${saved}.` : 'Ничего не добавлено.';
    await loadBrainData();
    els.docInput.value = '';
    if (saved) toast('База знаний обновлена', 'ok');
  } catch (error) {
    toast(error.message, 'error');
    els.uploadStatus.textContent = 'Ошибка загрузки.';
  } finally {
    els.docUpload.disabled = false;
  }
}

async function deleteDocument(id) {
  try {
    await api(`/api/brain/documents/${id}`, { method: 'DELETE' });
    await loadBrainData();
    toast('Документ удалён', 'ok');
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ---------- настройки ИИ ---------- */

const REASONING_HINTS = {
  normal: 'Быстро и по делу: короткая внутренняя проверка, без длинных рассуждений.',
  high: 'Больше шагов проверки: подходит для сложных вопросов и разбора задач.',
  max: 'Самый глубокий разбор: дольше думает, отвечает подробнее. Ответ может занять больше времени.',
};

let savedTimer = null;

function flashSaved() {
  if (!els.settingsSaved) return;
  els.settingsSaved.hidden = false;
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => {
    els.settingsSaved.hidden = true;
  }, 1600);
}

function renderSettingsModels() {
  if (!els.settingsModels) return;
  els.settingsModels.innerHTML = '';
  for (const model of state.models) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `model-card${model.id === state.modelId ? ' active' : ''}`;
    card.dataset.model = model.id;
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(model.id === state.modelId));

    const dot = document.createElement('span');
    dot.className = 'model-dot';
    dot.style.setProperty('--dot', safeColor(model.accent));

    const copy = document.createElement('span');
    copy.className = 'model-card-copy';
    const label = document.createElement('span');
    label.className = 'model-card-label';
    label.textContent = model.label;
    const tagline = document.createElement('span');
    tagline.className = 'model-card-tagline';
    tagline.textContent = model.tagline || '';
    copy.append(label, tagline);

    const check = document.createElement('span');
    check.className = 'model-card-check';
    check.textContent = '✓';

    card.append(dot, copy, check);
    els.settingsModels.appendChild(card);
  }
}

function syncSettingsUI() {
  const settings = state.settings;
  const toggles = [
    [els.reasoningToggle, settings.reasoning],
    [els.internetToggle, settings.internet],
    [els.memoryToggle, settings.useMemory],
    [els.agentToggle, settings.agent],
    [els.pointerToggle, settings.pointer],
  ];
  for (const [element, value] of toggles) {
    if (!element) continue;
    element.setAttribute('aria-checked', String(Boolean(value)));
    element.classList.toggle('on', Boolean(value));
  }

  if (els.reasoningLevels) {
    els.reasoningLevels.classList.toggle('disabled', !settings.reasoning);
    els.reasoningLevels.querySelectorAll('[data-level]').forEach((button) => {
      const active = button.dataset.level === settings.level;
      button.classList.toggle('active', active);
      button.setAttribute('aria-checked', String(active));
      button.disabled = !settings.reasoning;
    });
  }

  if (els.reasoningHint) {
    els.reasoningHint.textContent = settings.reasoning
      ? REASONING_HINTS[settings.level] || REASONING_HINTS.normal
      : 'Люмен отвечает сразу, без длинных рассуждений.';
  }

  if (els.temperatureRange) {
    els.temperatureRange.value = String(settings.temperature);
  }
  if (els.temperatureValue) {
    els.temperatureValue.textContent = Number(settings.temperature).toFixed(1);
  }
  renderSettingsModels();
}

async function openSettings() {
  closeNav();
  closeModelMenu();
  closeMore();
  els.settingsModal.hidden = false;
  document.body.classList.add('brain-open');
  syncSettingsUI();
  syncAppSettingsUI();
  rememberAccount(state.auth && state.auth.user);
  switchSettingsTab('ai');
  try {
    const data = await api('/api/settings');
    if (data && data.ai) state.settings = { ...state.settings, ...data.ai };
    if (data && data.app) state.appSettings = { ...state.appSettings, ...data.app };
    applyAppSettings();
    syncSettingsUI();
    syncAppSettingsUI();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function switchSettingsTab(tab) {
  els.settingsTabs.forEach((button) => {
    const active = button.dataset.settingsTab === tab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  els.settingsPanels.forEach((panel) => {
    panel.hidden = panel.dataset.settingsPanel !== tab;
  });
}

function closeSettings() {
  els.settingsModal.hidden = true;
  document.body.classList.remove('brain-open');
}

async function patchSettings(patch) {
  const previous = { ...state.settings };
  state.settings = { ...state.settings, ...patch };
  syncSettingsUI();
  try {
    const data = await api('/api/settings', { method: 'PUT', body: JSON.stringify(patch) });
    if (data && data.ai) state.settings = { ...state.settings, ...data.ai };
    syncSettingsUI();
    flashSaved();
  } catch (error) {
    state.settings = previous;
    syncSettingsUI();
    toast(error.message || 'Не удалось сохранить настройки', 'error');
  }
}

async function initUpdates() {
  if (!els.settingsUpdates) return;
  if (!window.lumenApp || typeof window.lumenApp.version !== 'function') return;
  els.settingsUpdates.hidden = false;
  try {
    const version = await window.lumenApp.version();
    els.appVersion.textContent = version ? `v${version}` : '—';
    if (els.appVersionMore) els.appVersionMore.textContent = version ? `Версия ${version}` : 'Веб-версия';
  } catch {
    els.appVersion.textContent = '—';
  }
}

function openMore() {
  closeNav();
  closeModelMenu();
  if (!els.moreModal) return;
  els.moreModal.hidden = false;
  document.body.classList.add('brain-open');
}

function closeMore() {
  if (!els.moreModal) return;
  els.moreModal.hidden = true;
  document.body.classList.remove('brain-open');
}

function switchMoreTab(name) {
  document.querySelectorAll('.more-tab').forEach((tab) => {
    const active = tab.dataset.moreTab === name;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('[data-more-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.morePanel !== name;
  });
}

async function checkUpdates() {
  if (!window.lumenApp || typeof window.lumenApp.checkUpdates !== 'function' || state.updating) return;
  state.updating = true;
  const original = els.checkUpdates.textContent;
  els.checkUpdates.disabled = true;
  els.checkUpdates.textContent = 'Проверяю…';
  els.updateHint.hidden = true;
  try {
    const result = await window.lumenApp.checkUpdates();
    if (result && result.status === 'up-to-date') {
      els.updateHint.textContent = 'Обновлений нет';
      els.updateHint.hidden = false;
    } else if (result && result.status === 'error') {
      els.updateHint.textContent = 'Не удалось проверить';
      els.updateHint.hidden = false;
    }
  } catch {
    els.updateHint.textContent = 'Не удалось проверить';
    els.updateHint.hidden = false;
  } finally {
    state.updating = false;
    els.checkUpdates.disabled = false;
    els.checkUpdates.textContent = original;
  }
}

/* ---------- UI state ---------- */

function autoGrow() {
  els.input.style.height = 'auto';
  els.input.style.height = `${Math.min(els.input.scrollHeight, 200)}px`;
}

function updateSendState() {
  const busy = Boolean(state.sending);
  if (els.send) {
    els.send.disabled = busy || (!els.input.value.trim() && !state.attachments.length);
    els.send.hidden = busy;
  }
  if (els.stop) els.stop.hidden = !busy;
}

function stopGeneration() {
  if (!state.sending) return;
  state.stopRequested = true;
  if (state.streamAbort) {
    try { state.streamAbort.abort(); } catch { /* уже завершён */ }
  }
}

function openNav() {
  els.app.classList.add('nav-open');
}

function closeNav() {
  els.app.classList.remove('nav-open');
}

function closeModelMenu() {
  els.modelPicker.classList.remove('open');
  els.modelBtn.setAttribute('aria-expanded', 'false');
}

function renderProvider() {
  const configured = Boolean(state.provider.configured);
  els.providerDot.classList.toggle('ok', configured);
  els.providerLabel.textContent = configured ? 'API подключён' : 'Демо-режим';
  els.providerLabel.title = configured ? state.provider.baseUrl : 'Ответы-заглушки: добавьте ключ в config.json';
  els.demoNotice.hidden = configured;
}

function renderApiModels(models) {
  els.apiModels.innerHTML = '';
  state.apiModelChoices = models || [];
  if (!state.apiModelChoices.length) {
    els.apiAddModels.hidden = true;
    return;
  }
  for (const model of state.apiModelChoices) {
    const row = document.createElement('label');
    row.className = 'api-model-row';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.value = model.id;
    check.dataset.label = model.label || model.id;
    const copy = document.createElement('span');
    const name = document.createElement('span');
    name.className = 'api-model-name';
    name.textContent = model.label || model.id;
    const idLine = document.createElement('span');
    idLine.className = 'api-model-id';
    idLine.textContent = model.id;
    copy.append(name, idLine);
    row.append(check, copy);
    els.apiModels.appendChild(row);
  }
  els.apiAddModels.hidden = false;
}

function renderApiAdded(models) {
  els.apiAdded.innerHTML = '';
  const added = (models || []).filter((model) => model.custom && model.provider && !model.plugin);
  if (!added.length) {
    const empty = document.createElement('span');
    empty.className = 'api-added-empty';
    empty.textContent = 'Пока ничего не добавлено.';
    els.apiAdded.appendChild(empty);
    return;
  }
  for (const model of added) {
    const row = document.createElement('div');
    row.className = 'api-added-row';
    const name = document.createElement('span');
    name.textContent = `${model.label || model.id} · ${model.provider}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Удалить';
    remove.dataset.removeModel = model.id;
    row.append(name, remove);
    els.apiAdded.appendChild(row);
  }
}

function currentApiProvider() {
  return state.apiProviders.find((item) => item.id === state.apiCompany) || state.apiProviders[0] || null;
}

function selectApiCompany(id) {
  const provider = state.apiProviders.find((item) => item.id === id) || state.apiProviders[0];
  if (!provider) return;
  state.apiCompany = provider.id;
  els.apiCompany.value = provider.id;
  els.apiBase.value = provider.baseUrl || provider.defaultBaseUrl || '';
  els.apiKey.value = '';
  els.apiKeyHint.textContent = provider.hasKey
    ? 'Ключ уже сохранён. Оставь поле пустым, чтобы использовать его, или вставь новый.'
    : 'Ключ ещё не сохранён. Вставь его из личного кабинета компании.';
}

async function openApi() {
  els.apiStatus.textContent = '';
  els.apiModels.innerHTML = '';
  els.apiAddModels.hidden = true;
  try {
    const data = await api('/api/provider');
    state.apiProviders = data.providers || [];
    els.apiCompany.innerHTML = '';
    for (const provider of state.apiProviders) {
      const option = document.createElement('option');
      option.value = provider.id;
      option.textContent = provider.label || provider.id;
      els.apiCompany.appendChild(option);
    }
    selectApiCompany(state.apiCompany || 'ollama');
    renderApiModels([]);
    renderApiAdded(data.models || []);
    els.apiModal.hidden = false;
  } catch (error) {
    toast(error.message, 'error');
  }
}

function closeApi() {
  els.apiModal.hidden = true;
}

async function loadApiModels() {
  const company = els.apiCompany.value;
  const baseUrl = els.apiBase.value.trim();
  const apiKey = els.apiKey.value.trim();
  els.apiStatus.textContent = 'Проверяю ключ и загружаю модели…';
  els.apiModels.innerHTML = '';
  els.apiAddModels.hidden = true;
  try {
    const data = await api('/api/provider/list-models', {
      method: 'POST',
      body: JSON.stringify({ company, baseUrl, apiKey }),
    });
    const models = data.models || [];
    renderApiModels(models);
    els.apiStatus.textContent = models.length
      ? `Нашёл моделей: ${models.length}. Отметь нужные и нажми «Добавить выбранные».`
      : 'Список моделей пуст. Можно прописать модель вручную в поле ниже.';
    if (!models.length) els.apiAddModels.hidden = true;
    toast(`Доступно моделей: ${models.length}`, 'ok');
  } catch (error) {
    els.apiStatus.textContent = '';
    toast(error.message, 'error');
  }
}

async function addApiModels() {
  const company = els.apiCompany.value;
  const baseUrl = els.apiBase.value.trim();
  const apiKey = els.apiKey.value.trim();
  const chosen = [];
  els.apiModels.querySelectorAll('input[type=checkbox]:checked').forEach((input) => {
    chosen.push({ id: input.value, label: input.dataset.label || input.value });
  });
  if (!chosen.length) {
    toast('Отметь хотя бы одну модель', 'warn');
    return;
  }
  els.apiStatus.textContent = 'Добавляю модели…';
  try {
    const data = await api('/api/provider/connect', {
      method: 'POST',
      body: JSON.stringify({ company, baseUrl, apiKey, models: chosen }),
    });
    state.models = data.models || [];
    if (!state.models.some((item) => item.id === state.modelId)) {
      state.modelId = state.models[0] ? state.models[0].id : null;
    }
    state.provider.configured = Boolean(state.models.some((item) => item.custom || item.provider));
    renderModels();
    renderSettingsModels();
    renderProvider();
    renderApiAdded(data.models || []);
    els.apiStatus.textContent = `Добавлено моделей: ${data.added || chosen.length}.`;
    toast('Модели добавлены в список', 'ok');
  } catch (error) {
    els.apiStatus.textContent = '';
    toast(error.message, 'error');
  }
}

async function removeApiModel(id) {
  try {
    const data = await api(`/api/provider/models/${encodeURIComponent(id)}`, { method: 'DELETE' });
    state.models = data.models || [];
    if (!state.models.some((item) => item.id === state.modelId)) {
      state.modelId = state.models[0] ? state.models[0].id : null;
    }
    renderModels();
    renderSettingsModels();
    renderApiAdded(data.models || []);
    toast('Модель удалена', 'ok');
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ---------- events ---------- */

function bindEvents() {
  els.newChat.addEventListener('click', startNewChat);
  els.menuBtn.addEventListener('click', openNav);
  els.scrim.addEventListener('click', closeNav);

  els.brainBtn.addEventListener('click', openBrain);
  els.brainClose.addEventListener('click', closeBrain);
  if (els.moreBtn) els.moreBtn.addEventListener('click', openMore);
  if (els.moreClose) els.moreClose.addEventListener('click', closeMore);
  document.querySelectorAll('[data-close-more]').forEach((element) => {
    element.addEventListener('click', closeMore);
  });
  document.querySelectorAll('.more-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchMoreTab(tab.dataset.moreTab));
  });
  if (els.moreModal) {
    els.moreModal.addEventListener('click', (event) => {
      const action = event.target.closest('[data-more-action]');
      if (!action) return;
      const name = action.dataset.moreAction;
      closeMore();
      if (name === 'brain') openBrain();
      if (name === 'settings') openSettings();
      if (name === 'api') openApi();
      if (name === 'new') startNewChat();
      if (name === 'updates') {
        openSettings();
        if (els.checkUpdates) checkUpdates();
      }
      if (name === 'backup') {
        api('/api/backups', { method: 'POST' })
          .then((data) => toast(`Резервная копия создана: ${data.backup.id}`, 'ok'))
          .catch((error) => toast(error.message || 'Не удалось создать резервную копию', 'error'));
      }
    });
  }
  if (els.templateGrid) {
    els.templateGrid.addEventListener('click', (event) => {
      const card = event.target.closest('[data-template]');
      if (card) applyTemplate(card.dataset.template);
    });
  }
  document.querySelectorAll('.brain-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchBrainTab(tab.dataset.tab));
  });
  els.personaSave.addEventListener('click', savePersona);
  els.memoryForm.addEventListener('submit', addMemory);
  els.memoryList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-memory-del]');
    if (button) deleteMemory(button.dataset.memoryDel);
  });
  els.docUpload.addEventListener('click', uploadDocuments);
  els.docList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-doc-del]');
    if (button) deleteDocument(button.dataset.docDel);
  });
  document.querySelectorAll('[data-close-brain]').forEach((element) => {
    element.addEventListener('click', closeBrain);
  });

  els.settingsBtn.addEventListener('click', openSettings);
  els.settingsClose.addEventListener('click', closeSettings);
  if (els.openModelSetup) {
    els.openModelSetup.addEventListener('click', async () => {
      if (!window.lumenApp || typeof window.lumenApp.openSetup !== 'function') {
        toast('Мастер моделей доступен в приложении Люмен.', 'warn');
        return;
      }
      try {
        await window.lumenApp.openSetup();
      } catch (error) {
        toast(error.message || 'Не удалось открыть мастер моделей', 'error');
      }
    });
  }
  els.settingsDone.addEventListener('click', closeSettings);
  document.querySelectorAll('[data-close-settings]').forEach((element) => {
    element.addEventListener('click', closeSettings);
  });
  els.settingsTabs.forEach((button) => {
    button.addEventListener('click', () => switchSettingsTab(button.dataset.settingsTab));
  });
  if (els.accountNameForm) els.accountNameForm.addEventListener('submit', submitAccountName);
  if (els.accountPasswordForm) els.accountPasswordForm.addEventListener('submit', submitAccountPassword);
  if (els.accountEmailForm) els.accountEmailForm.addEventListener('submit', submitAccountEmail);
  if (els.accountLogout) els.accountLogout.addEventListener('click', logoutAccount);
  if (els.accountDelete) els.accountDelete.addEventListener('click', deleteAccount);
  if (els.appTheme) els.appTheme.addEventListener('change', () => patchAppSettings({ theme: els.appTheme.value }));
  if (els.accentSwatches) {
    els.accentSwatches.addEventListener('click', (event) => {
      const swatch = event.target.closest('[data-accent]');
      if (swatch) patchAppSettings({ accent: swatch.dataset.accent });
    });
  }
  const rangeHandler = (element, key, transform) => {
    if (!element) return;
    element.addEventListener('input', () => {
      const value = Number(element.value);
      if (key === 'fontScale' && els.appFontScaleValue) els.appFontScaleValue.textContent = `${Math.round(value * 100)}%`;
      if (key === 'zoom' && els.appZoomValue) els.appZoomValue.textContent = `${Math.round(value * 100)}%`;
      if (key === 'backgroundDim' && els.appBackgroundDimValue) els.appBackgroundDimValue.textContent = `${Math.round(value)}%`;
    });
    element.addEventListener('change', () => {
      const value = Number(element.value);
      patchAppSettings({ [key]: transform ? transform(value) : value });
    });
  };
  rangeHandler(els.appFontScale, 'fontScale');
  rangeHandler(els.appZoom, 'zoom');
  rangeHandler(els.appBackgroundDim, 'backgroundDim');
  els.appSettingsToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const key = toggle.dataset.appToggle;
      if (key === 'compact') {
        patchAppSettings({ density: state.appSettings.density === 'compact' ? 'comfortable' : 'compact' });
        return;
      }
      patchAppSettings({ [key]: !state.appSettings[key] });
    });
  });
  if (els.appResetSettings) {
    els.appResetSettings.addEventListener('click', async () => {
      try {
        const data = await api('/api/app/reset', { method: 'POST', body: JSON.stringify({}) });
        if (data && data.app) state.appSettings = { ...state.appSettings, ...data.app };
        applyAppSettings();
        syncAppSettingsUI();
        toast('Настройки приложения сброшены', 'ok');
      } catch (error) {
        toast(error.message, 'error');
      }
    });
  }
  els.settingsModels.addEventListener('click', (event) => {
    const card = event.target.closest('[data-model]');
    if (card) selectModel(card.dataset.model);
  });
  els.reasoningToggle.addEventListener('click', () => {
    patchSettings({ reasoning: !state.settings.reasoning });
  });
  els.internetToggle.addEventListener('click', () => {
    patchSettings({ internet: !state.settings.internet });
  });
  els.memoryToggle.addEventListener('click', () => {
    patchSettings({ useMemory: !state.settings.useMemory });
  });
  if (els.agentToggle) {
    els.agentToggle.addEventListener('click', () => {
      patchSettings({ agent: !state.settings.agent });
    });
  }
  if (els.pointerToggle) {
    els.pointerToggle.addEventListener('click', () => {
      const next = !state.settings.pointer;
      patchSettings({ pointer: next });
      if (!next && window.lumenApp && typeof window.lumenApp.pointer === 'function') {
        window.lumenApp.pointer('hide').catch(() => {});
      }
    });
  }
  if (els.pointerPreview) {
    els.pointerPreview.addEventListener('click', () => {
      if (!window.lumenApp || typeof window.lumenApp.pointer !== 'function') {
        toast('Курсор доступен только в приложении для Windows/Linux', 'error');
        return;
      }
      window.lumenApp.pointer('show').catch(() => toast('Не удалось показать курсор', 'error'));
    });
  }
  els.reasoningLevels.addEventListener('click', (event) => {
    const button = event.target.closest('[data-level]');
    if (!button || button.disabled) return;
    patchSettings({ level: button.dataset.level });
  });
  els.temperatureRange.addEventListener('input', () => {
    els.temperatureValue.textContent = Number(els.temperatureRange.value).toFixed(1);
  });
  els.temperatureRange.addEventListener('change', () => {
    patchSettings({ temperature: Number(els.temperatureRange.value) });
  });
  if (els.checkUpdates) els.checkUpdates.addEventListener('click', checkUpdates);

  els.apiBtn.addEventListener('click', openApi);
  els.apiClose.addEventListener('click', closeApi);
  document.querySelectorAll('[data-close-api]').forEach((element) => {
    element.addEventListener('click', closeApi);
  });
  if (els.apiCompany) {
    els.apiCompany.addEventListener('change', () => selectApiCompany(els.apiCompany.value));
  }
  if (els.apiLoadModels) els.apiLoadModels.addEventListener('click', loadApiModels);
  if (els.apiAddModels) els.apiAddModels.addEventListener('click', addApiModels);
  if (els.apiAdded) {
    els.apiAdded.addEventListener('click', (event) => {
      const button = event.target.closest('[data-remove-model]');
      if (button) removeApiModel(button.dataset.removeModel);
    });
  }


  els.modelBtn.addEventListener('click', () => {
    const open = els.modelPicker.classList.toggle('open');
    els.modelBtn.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('click', (event) => {
    if (!els.modelPicker.contains(event.target)) closeModelMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!els.settingsModal.hidden) {
      closeSettings();
      return;
    }
    if (!els.apiModal.hidden) {
      closeApi();
      return;
    }
    if (!els.brainModal.hidden) {
      closeBrain();
      return;
    }
    if (els.moreModal && !els.moreModal.hidden) {
      closeMore();
      return;
    }
    closeModelMenu();
    closeNav();
  });

  els.attachBtn.addEventListener('click', () => els.imageInput.click());
  els.imageInput.addEventListener('change', () => {
    const files = els.imageInput.files;
    addAttachmentFiles(files).finally(() => {
      els.imageInput.value = '';
    });
  });
  els.composer.addEventListener('paste', (event) => {
    const files = [...(event.clipboardData ? event.clipboardData.files : [])]
      .filter((file) => file.type.startsWith('image/'));
    if (!files.length) return;
    event.preventDefault();
    addAttachmentFiles(files);
  });

  els.chatList.addEventListener('click', (event) => {
    const remove = event.target.closest('.chat-del');
    if (remove) {
      event.stopPropagation();
      deleteChat(Number(remove.dataset.del));
      return;
    }
    const item = event.target.closest('.chat-item');
    if (item) {
      const focus = item.dataset.messageId ? Number(item.dataset.messageId) : null;
      if (state.searchQuery) {
        state.searchQuery = '';
        state.searchResults = null;
        if (els.chatSearch) els.chatSearch.value = '';
      }
      openChat(Number(item.dataset.id), focus ? { focusMessageId: focus } : {});
    }
  });

  if (els.chatSearch) {
    let searchTimer = null;
    els.chatSearch.addEventListener('input', () => {
      clearTimeout(searchTimer);
      const query = els.chatSearch.value.trim();
      if (!query) {
        state.searchQuery = '';
        state.searchResults = null;
        renderChatList();
        return;
      }
      searchTimer = setTimeout(async () => {
        try {
          const data = await api(`/api/search?q=${encodeURIComponent(query)}`);
          if (els.chatSearch.value.trim() !== query) return;
          state.searchQuery = query;
          state.searchResults = data.results || [];
          renderChatList();
        } catch (error) {
          toast(error.message || 'Не удалось выполнить поиск', 'warn');
        }
      }, 180);
    });
    els.chatSearch.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      els.chatSearch.value = '';
      state.searchQuery = '';
      state.searchResults = null;
      renderChatList();
    });
  }

  els.chatList.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const item = event.target.closest('.chat-item');
    if (item) {
      event.preventDefault();
      const focus = item.dataset.messageId ? Number(item.dataset.messageId) : null;
      if (state.searchQuery) {
        state.searchQuery = '';
        state.searchResults = null;
        if (els.chatSearch) els.chatSearch.value = '';
      }
      openChat(Number(item.dataset.id), focus ? { focusMessageId: focus } : {});
    }
  });

  els.messagesInner.addEventListener('click', (event) => {
    const sourceChip = event.target.closest('.source-chip');
    if (sourceChip) {
      const url = sourceChip.dataset.sourceUrl;
      if (url) window.open(url, '_blank', 'noopener');
      else toast(sourceChip.dataset.sourceName ? `Источник: ${sourceChip.dataset.sourceName}` : 'У источника нет ссылки', 'warn');
      return;
    }
    const brainLink = event.target.closest('[data-open-brain]');
    if (brainLink) {
      openBrain();
      return;
    }
    const copy = event.target.closest('[data-copy]');
    if (copy) {
      const block = copy.closest('.code-block');
      const code = block && block.querySelector('pre code');
      if (code) {
        navigator.clipboard.writeText(code.textContent || '').then(() => {
          copy.textContent = 'Скопировано';
          setTimeout(() => { copy.textContent = 'Копировать'; }, 1600);
        }).catch(() => toast('Не удалось скопировать', 'warn'));
      }
      return;
    }
    const suggestion = event.target.closest('[data-prompt]');
    if (suggestion) sendMessage(suggestion.dataset.prompt);
  });

  els.composer.addEventListener('submit', (event) => {
    event.preventDefault();
    sendMessage();
  });

  if (els.stop) els.stop.addEventListener('click', stopGeneration);

  els.input.addEventListener('input', () => {
    autoGrow();
    updateSendState();
  });

  els.input.addEventListener('keydown', (event) => {
    const sendOnEnter = state.appSettings.sendOnEnter !== false;
    if (event.key !== 'Enter' || event.isComposing) return;
    if (sendOnEnter && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    } else if (!sendOnEnter && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      sendMessage();
    }
  });
}

function applyAppBackground(value) {
  const url = String(value || '').trim();
  if (!els.appBg) return;
  if (!url) {
    els.appBg.style.backgroundImage = '';
    els.appBg.style.backgroundColor = '';
    els.appBg.classList.remove('on');
    return;
  }
  if (/^#[0-9a-f]{3,8}$/i.test(url)) {
    els.appBg.style.backgroundImage = 'none';
    els.appBg.style.backgroundColor = url;
  } else {
    els.appBg.style.backgroundColor = '';
    els.appBg.style.backgroundImage = `url("${url.replace(/"/g, '%22')}")`;
  }
  els.appBg.classList.add('on');
}

/* ---------- аккаунт ---------- */

function setAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((button) => {
    const active = button.dataset.authTab === tab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  if (els.authLoginForm) els.authLoginForm.hidden = tab !== 'login';
  if (els.authRegisterForm) els.authRegisterForm.hidden = tab !== 'register';
  if (els.authError) {
    els.authError.hidden = true;
    els.authError.textContent = '';
  }
}

function showAuthError(message) {
  if (!els.authError) return;
  els.authError.textContent = message;
  els.authError.hidden = !message;
}

let appStarted = false;

async function startApp() {
  if (appStarted) return;
  appStarted = true;
  await init();
}

function onAuthenticated(data) {
  state.auth = data || { hasAccounts: true, authenticated: true, user: null };
  if (els.authScreen) els.authScreen.hidden = true;
  rememberAccount(state.auth.user);
  startApp();
}

async function submitLogin(event) {
  event.preventDefault();
  const name = (els.loginName.value || '').trim();
  const password = els.loginPassword.value || '';
  if (!name || !password) return showAuthError('Введи имя и пароль.');
  showAuthError('');
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ name, password }),
    });
    if (els.loginPassword) els.loginPassword.value = '';
    onAuthenticated(data);
  } catch (error) {
    showAuthError(error.message || 'Не удалось войти.');
  }
}

async function submitRegister(event) {
  event.preventDefault();
  const email = (els.regEmail.value || '').trim();
  const name = (els.regName.value || '').trim();
  const password = els.regPassword.value || '';
  const passwordRepeat = els.regRepeat.value || '';
  if (!email || !name || !password) return showAuthError('Заполни почту, имя и пароль.');
  if (password.length < 6) return showAuthError('Пароль должен быть не короче 6 символов.');
  if (password !== passwordRepeat) return showAuthError('Пароли не совпадают.');
  showAuthError('');
  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, name, password, passwordRepeat }),
    });
    if (els.regPassword) els.regPassword.value = '';
    if (els.regRepeat) els.regRepeat.value = '';
    onAuthenticated(data);
  } catch (error) {
    showAuthError(error.message || 'Не удалось создать аккаунт.');
  }
}

async function logoutAccount() {
  try {
    await api('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) });
  } catch {
    /* всё равно показываем экран входа */
  }
  window.location.reload();
}

/* ---------- настройки приложения ---------- */

const ACCENTS = ['#7c6cff', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#f87171', '#a3e635'];

function applyAppSettings() {
  const s = state.appSettings || {};
  const root = document.documentElement;
  const theme = s.theme || 'dark';
  let effective = theme;
  if (theme === 'auto') {
    effective = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  root.dataset.theme = effective;
  root.style.setProperty('--accent', s.accent || '#7c6cff');
  document.body.classList.toggle('density-compact', s.density === 'compact');
  document.body.classList.toggle('no-animations', s.animations === false);
  document.body.classList.toggle('hide-timestamps', s.showTimestamps === false);
  document.body.classList.toggle('hide-avatars', s.showAvatars === false);
  document.body.classList.toggle('code-no-wrap', s.codeWrap === false);
  root.style.fontSize = `${Math.round((s.fontScale || 1) * 100)}%`;
  if (els.app) {
    els.app.style.zoom = String(s.zoom || 1);
  }
  if (els.appBg) {
    els.appBg.style.setProperty('--bg-dim', `${Number(s.backgroundDim) || 0}%`);
  }
  if (window.lumenApp && typeof window.lumenApp.setAlwaysOnTop === 'function') {
    window.lumenApp.setAlwaysOnTop(Boolean(s.alwaysOnTop)).catch(() => {});
  }
}

function syncAppSettingsUI() {
  const s = state.appSettings || {};
  if (els.appTheme) els.appTheme.value = s.theme || 'dark';
  if (els.accentSwatches) {
    els.accentSwatches.innerHTML = '';
    for (const color of ACCENTS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `accent-swatch${s.accent === color ? ' active' : ''}`;
      button.style.background = color;
      button.dataset.accent = color;
      button.title = color;
      els.accentSwatches.appendChild(button);
    }
  }
  const bindRange = (element, output, value, suffix) => {
    if (!element) return;
    element.value = String(value);
    if (output) output.textContent = `${Math.round(Number(value) * (suffix === '%' ? 100 : 1))}%`;
  };
  bindRange(els.appFontScale, els.appFontScaleValue, s.fontScale || 1, '%');
  bindRange(els.appZoom, els.appZoomValue, s.zoom || 1, '%');
  bindRange(els.appBackgroundDim, els.appBackgroundDimValue, s.backgroundDim ?? 35, '%');
  els.appSettingsToggles.forEach((toggle) => {
    const key = toggle.dataset.appToggle;
    let value = Boolean(s[key]);
    if (key === 'compact') value = s.density === 'compact';
    toggle.classList.toggle('on', value);
    toggle.setAttribute('aria-checked', String(value));
  });
}

async function patchAppSettings(patch) {
  state.appSettings = { ...state.appSettings, ...patch };
  if (patch.density) state.appSettings.density = patch.density;
  applyAppSettings();
  try {
    const data = await api('/api/app/settings', { method: 'PUT', body: JSON.stringify(patch) });
    if (data && data.app) state.appSettings = { ...state.appSettings, ...data.app };
    applyAppSettings();
    syncAppSettingsUI();
    flashSaved();
  } catch (error) {
    toast(error.message || 'Не удалось сохранить настройки', 'error');
  }
}

/* ---------- аккаунт ---------- */

function roleLabel(role) {
  if (role === 'owner') return 'Владелец';
  if (role === 'admin') return 'Администратор';
  if (role === 'moderator') return 'Модератор';
  return 'Пользователь';
}

function rememberAccount(user) {
  if (els.aboutAccount) {
    els.aboutAccount.textContent = user ? `${user.name} · ${user.email}` : '—';
  }
  if (els.brandUser) {
    els.brandUser.textContent = user ? user.name : 'ИИ-ассистент';
  }
  if (els.accountNameDisplay) els.accountNameDisplay.textContent = user ? user.name : '—';
  if (els.accountVerified) els.accountVerified.hidden = !(user && user.verified);
  if (els.accountMeta) els.accountMeta.textContent = user ? user.email : '—';
  if (els.accountRoleBadge) {
    els.accountRoleBadge.textContent = user ? roleLabel(user.role) : '';
    els.accountRoleBadge.className = `account-role account-role-${user ? user.role : 'user'}`;
  }
  if (els.accountNameInput && user) els.accountNameInput.value = user.name || '';
  if (els.accountEmailInput && user) els.accountEmailInput.value = user.email || '';
}

async function submitAccountName(event) {
  event.preventDefault();
  const name = (els.accountNameInput.value || '').trim();
  if (!name) return;
  try {
    const data = await api('/api/account/name', { method: 'PUT', body: JSON.stringify({ name }) });
    state.auth = { ...state.auth, ...data };
    rememberAccount(state.auth.user);
    if (els.accountNameHint) els.accountNameHint.textContent = 'Имя сохранено.';
    toast('Имя изменено', 'ok');
  } catch (error) {
    if (els.accountNameHint) els.accountNameHint.textContent = error.message;
    toast(error.message, 'error');
  }
}

async function submitAccountPassword(event) {
  event.preventDefault();
  const oldPassword = els.accountOldPassword.value || '';
  const newPassword = els.accountNewPassword.value || '';
  const repeatPassword = els.accountRepeatPassword.value || '';
  if (!oldPassword) return toast('Введи старый пароль', 'warn');
  if (newPassword.length < 6) return toast('Новый пароль — не короче 6 символов', 'warn');
  if (newPassword !== repeatPassword) return toast('Новые пароли не совпадают', 'warn');
  try {
    const data = await api('/api/account/password', {
      method: 'PUT',
      body: JSON.stringify({ oldPassword, newPassword, repeatPassword }),
    });
    state.auth = { ...state.auth, ...data };
    els.accountOldPassword.value = '';
    els.accountNewPassword.value = '';
    els.accountRepeatPassword.value = '';
    if (els.accountPasswordHint) els.accountPasswordHint.textContent = 'Пароль изменён.';
    toast('Пароль изменён', 'ok');
  } catch (error) {
    if (els.accountPasswordHint) els.accountPasswordHint.textContent = error.message;
    toast(error.message, 'error');
  }
}

async function submitAccountEmail(event) {
  event.preventDefault();
  const email = (els.accountEmailInput.value || '').trim();
  if (!email) return;
  try {
    const data = await api('/api/account/email', { method: 'PUT', body: JSON.stringify({ email }) });
    state.auth = { ...state.auth, ...data };
    rememberAccount(state.auth.user);
    toast('Почта обновлена', 'ok');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function deleteAccount() {
  const password = window.prompt('Для удаления аккаунта введи пароль:');
  if (!password) return;
  if (!window.confirm('Удалить аккаунт без возможности восстановления?')) return;
  try {
    await api('/api/account/delete', { method: 'POST', body: JSON.stringify({ password }) });
    window.location.reload();
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ---------- секретная консоль ---------- */

const SECRET_COMMANDS = {
  add_model_lumen_vornes_1_0: 'Добавляет секретную модель Lumen Vornes 1.0 (живёт до перезапуска).',
  exit: 'Закрывает консоль.',
};

function secretConsoleEls() {
  return {
    root: document.getElementById('secretConsole'),
    out: document.getElementById('secretConsoleOut'),
    input: document.getElementById('secretConsoleInput'),
  };
}

function secretPrint(text, tone = '') {
  const { out } = secretConsoleEls();
  if (!out) return;
  const line = document.createElement('div');
  if (tone) line.className = tone === 'err' ? 'sc-err' : 'sc-dim';
  line.textContent = text;
  out.appendChild(line);
  out.scrollTop = out.scrollHeight;
}

function openSecretConsole() {
  const { root, input } = secretConsoleEls();
  if (!root || !root.hidden) return;
  root.hidden = false;
  document.body.classList.add('secret-console-open');
  const out = document.getElementById('secretConsoleOut');
  if (out && !out.childElementCount) {
    secretPrint('Lumen secret terminal v1.0');
    secretPrint('Команды: add_model_lumen_vornes_1_0, exit. Ctrl+Alt+X — выйти или открыть снова.');
  }
  if (input) {
    input.value = '';
    setTimeout(() => input.focus(), 20);
  }
}

function closeSecretConsole() {
  const { root, out, input } = secretConsoleEls();
  if (!root || root.hidden) return;
  root.hidden = true;
  document.body.classList.remove('secret-console-open');
  if (out) out.innerHTML = '';
  if (input) input.value = '';
}

async function refreshModelsState() {
  try {
    const data = await api('/api/state');
    if (Array.isArray(data.models)) {
      state.models = data.models;
      if (!state.models.some((model) => model.id === state.modelId)) {
        state.modelId = data.defaultModel || (state.models[0] && state.models[0].id) || null;
      }
      syncModelButton();
      renderModels();
      renderSettingsModels();
      renderHeader();
    }
  } catch { /* сервер недоступен — оставляем как есть */ }
}

async function runSecretCommand(raw) {
  const command = String(raw || '').trim();
  if (!command) return;
  secretPrint(`root@lumen:~# ${command}`, 'dim');
  if (command === 'exit') {
    closeSecretConsole();
    return;
  }
  if (command === 'help') {
    secretPrint(Object.entries(SECRET_COMMANDS).map(([name, desc]) => `${name} — ${desc}`).join('\n'));
    return;
  }
  if (command === 'add_model_lumen_vornes_1_0') {
    try {
      const result = await api('/api/secret/command', {
        method: 'POST',
        body: JSON.stringify({ command }),
      });
      await refreshModelsState();
      if (result && result.modelId && state.models.some((model) => model.id === result.modelId)) {
        await selectModel(result.modelId);
        secretPrint(`[ok] ${result.output || 'Модель Lumen Vornes 1.0 добавлена.'}`);
        secretPrint('Модель Lumen Vornes 1.0 выбрана. Она исчезнет после перезапуска приложения.');
      } else {
        secretPrint(`[ok] ${(result && result.output) || 'Команда выполнена.'}`);
      }
    } catch (error) {
      secretPrint(`[ошибка] ${error.message}`, 'err');
    }
    return;
  }
  secretPrint(`[ошибка] Неизвестная команда: ${command}. Доступно: ${Object.keys(SECRET_COMMANDS).join(', ')}.`, 'err');
}

function bindSecretConsole() {
  const { root, input } = secretConsoleEls();
  if (!root || root.dataset.bound === '1') return;
  root.dataset.bound = '1';
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.altKey && (event.code === 'KeyX' || String(event.key).toLowerCase() === 'x')) {
      event.preventDefault();
      if (root.hidden) openSecretConsole();
      else closeSecretConsole();
      return;
    }
    if (event.key === 'Escape' && !root.hidden) {
      event.preventDefault();
      closeSecretConsole();
    }
  });
  root.addEventListener('mousedown', (event) => {
    if (event.target === root) closeSecretConsole();
  });
  if (input) {
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        const value = input.value;
        input.value = '';
        runSecretCommand(value);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSecretConsole();
      }
    });
  }
}

async function init() {
  initUpdates();
  bindSecretConsole();
  try {
    const data = await api('/api/state');
    state.models = data.models;
    state.modelId = data.defaultModel;
    state.rate = data.rate;
    state.provider = data.provider;
    state.visionModel = data.visionModel || null;
    state.appBackground = data.appBackground || '';
    if (data.app) state.appSettings = { ...state.appSettings, ...data.app };
    applyAppSettings();
    applyAppBackground(state.appBackground);
    if (data.ai) state.settings = { ...state.settings, ...data.ai };
    syncSettingsUI();
    syncAppSettingsUI();
    renderModels();
    renderProvider();
    renderRate();
    renderAttachments();
    loadBrainData().catch(() => {});
    await loadChats();
    if (state.chats.length) await openChat(state.chats[0].id);
    else startNewChat();
  } catch (error) {
    toast('Сервер недоступен. Запустите node server.js', 'error');
    renderWelcome();
    updateSendState();
  }
}

async function boot() {
  bindEvents();
  document.querySelectorAll('.auth-tab').forEach((button) => {
    button.addEventListener('click', () => setAuthTab(button.dataset.authTab));
  });
  if (els.authLoginForm) els.authLoginForm.addEventListener('submit', submitLogin);
  if (els.authRegisterForm) els.authRegisterForm.addEventListener('submit', submitRegister);
  if (els.logoutBtn) els.logoutBtn.addEventListener('click', logoutAccount);
  applyAppSettings();

  let auth = null;
  try {
    auth = await api('/api/auth/state');
  } catch {
    auth = { hasAccounts: false, authenticated: true, user: null };
  }
  state.auth = auth;
  if (auth.authenticated) {
    if (els.authScreen) els.authScreen.hidden = true;
    rememberAccount(auth.user);
    startApp();
    return;
  }
  if (els.authScreen) els.authScreen.hidden = false;
  setAuthTab(auth.hasAccounts ? 'login' : 'register');
  if (els.authLoginForm) els.authLoginForm.hidden = auth.hasAccounts ? false : true;
}

boot();
