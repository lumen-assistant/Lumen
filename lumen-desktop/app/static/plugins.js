(function () {
  'use strict';

  const WIDGET_DEFAULTS = {
    button: { w: 150, h: 42, text: 'Кнопка', color: '#ffffff', bg: '#7c6cff', radius: 12, fontSize: 15 },
    text: { w: 220, h: 26, text: 'Текст', color: '#e8ecf7', bg: 'transparent', radius: 0, fontSize: 16 },
    image: { w: 180, h: 120, text: '', color: '#e8ecf7', bg: 'transparent', radius: 10, fontSize: 14, src: '' },
    input: { w: 220, h: 40, text: 'Введи текст', color: '#e8ecf7', bg: '#151827', radius: 10, fontSize: 14 },
    panel: { w: 240, h: 140, text: '', color: '#e8ecf7', bg: 'rgba(124, 108, 255, 0.14)', radius: 16, fontSize: 14 },
    circle: { w: 96, h: 96, text: '', color: '#e8ecf7', bg: 'rgba(124, 108, 255, 0.35)', radius: 48, fontSize: 14 },
    divider: { w: 240, h: 2, text: '', color: '#7c6cff', bg: '#7c6cff', radius: 1, fontSize: 14 },
  };

  const WIDGET_TITLES = {
    button: 'Кнопка',
    text: 'Текст',
    image: 'Картинка',
    input: 'Поле ввода',
    panel: 'Панель',
    circle: 'Круг',
    divider: 'Линия',
  };

  const studio = {
    plugins: [],
    current: null,
    selectedId: null,
    drag: null,
    checkTimer: null,
    previewToken: '',
    codeDirty: true,
    appBackground: '',
    activeTab: 0,
  };

  function maxTabs() {
    return 6;
  }

  function tabLabelDefault(index) {
    return `Вкладка ${index + 1}`;
  }

  function activeTab() {
    const scene = currentScene();
    if (!scene || !Array.isArray(scene.tabs) || !scene.tabs.length) return null;
    const idx = Math.min(Math.max(0, studio.activeTab), scene.tabs.length - 1);
    return scene.tabs[idx];
  }

  function activeTabWidgets() {
    const scene = currentScene();
    if (scene && Array.isArray(scene.tabs) && scene.tabs.length) {
      const tab = activeTab();
      if (!tab) return [];
      if (!Array.isArray(tab.widgets)) tab.widgets = [];
      return tab.widgets;
    }
    if (scene) {
      if (!Array.isArray(scene.widgets)) scene.widgets = [];
      return scene.widgets;
    }
    return [];
  }

  const el = (id) => document.getElementById(id);

  function notify(text, tone) {
    if (typeof window.toast === 'function') window.toast(text, tone || '');
  }

  async function api(pathname, options) {
    const response = await fetch(pathname, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || 'Ошибка запроса');
      error.issues = data.issues || null;
      throw error;
    }
    return data;
  }

  function defaultScene() {
    return {
      width: 360,
      height: 400,
      background: '#0e1018',
      tabs: [
        {
          id: 'login',
          label: 'Вход',
          widgets: [
            { id: 'title', type: 'text', x: 16, y: 14, w: 240, h: 26, text: 'Мой плагин', color: '#e8ecf7', bg: 'transparent', radius: 0, fontSize: 18 },
            { id: 'user', type: 'input', x: 40, y: 64, w: 240, h: 40, text: 'Логин', color: '#e8ecf7', bg: '#151827', radius: 10, fontSize: 14 },
            { id: 'pass', type: 'input', x: 40, y: 116, w: 240, h: 40, text: 'Пароль', color: '#e8ecf7', bg: '#151827', radius: 10, fontSize: 14 },
            { id: 'go', type: 'button', x: 40, y: 172, w: 160, h: 42, text: 'Войти', color: '#ffffff', bg: '#7c6cff', radius: 12, fontSize: 15 },
            { id: 'status', type: 'text', x: 40, y: 232, w: 250, h: 24, text: 'Готово', color: '#9aa4bf', bg: 'transparent', radius: 0, fontSize: 13 },
          ],
        },
        {
          id: 'register',
          label: 'Регистрация',
          widgets: [
            { id: 'r-name', type: 'input', x: 40, y: 40, w: 240, h: 40, text: 'Имя', color: '#e8ecf7', bg: '#151827', radius: 10, fontSize: 14 },
            { id: 'r-mail', type: 'input', x: 40, y: 92, w: 240, h: 40, text: 'Почта', color: '#e8ecf7', bg: '#151827', radius: 10, fontSize: 14 },
            { id: 'r-pass', type: 'input', x: 40, y: 144, w: 240, h: 40, text: 'Пароль', color: '#e8ecf7', bg: '#151827', radius: 10, fontSize: 14 },
            { id: 'r-go', type: 'button', x: 40, y: 200, w: 160, h: 42, text: 'Создать', color: '#ffffff', bg: '#2fb36b', radius: 12, fontSize: 15 },
          ],
        },
        {
          id: 'chat',
          label: 'Чат',
          widgets: [
            { id: 'log', type: 'panel', x: 16, y: 16, w: 330, h: 220, text: '', color: '#e8ecf7', bg: 'rgba(124,108,255,0.10)', radius: 12, fontSize: 14 },
            { id: 'say', type: 'button', x: 16, y: 252, w: 160, h: 40, text: 'Отправить', color: '#ffffff', bg: '#7c6cff', radius: 10, fontSize: 14 },
            { id: 'hello', type: 'circle', x: 296, y: 26, w: 40, h: 40, text: '', color: '#e8ecf7', bg: '#2fb36b', radius: 20, fontSize: 14 },
          ],
        },
      ],
    };
  }

  function defaultCode() {
    return [
      "lumen.on('go', 'click', function () {",
      "  var name = lumen.getValue('user');",
      "  lumen.setText('status', name ? 'Привет, ' + name + '!' : 'Введи имя');",
      "  lumen.toast('Главный экран работает');",
      '});',
      "lumen.on('say', 'click', function () {",
      "  lumen.toast('Сообщение отправлено');",
      '});',
    ].join('\n');
  }

  function makeDraft() {
    return {
      id: null,
      name: 'Новый плагин',
      icon: '🧩',
      version: '1.0.0',
      author: '',
      launcher: false,
      enabled: true,
      description: '',
      scene: defaultScene(),
      app: { background: '', models: [] },
      code: defaultCode(),
      issues: [],
      safe: true,
    };
  }

  function parsePluginModels(text) {
    const models = [];
    for (const line of String(text || '').split(/\r?\n/)) {
      const raw = line.trim();
      if (!raw) continue;
      const parts = raw.split('|').map((part) => part.trim());
      if (parts.length < 3) continue;
      const [id, label, providerModel, accent] = parts;
      if (!id || !label || !providerModel) continue;
      models.push({
        id: id.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40),
        label: label.slice(0, 60),
        provider_model: providerModel.slice(0, 160),
        accent: accent || '#7c6cff',
      });
      if (models.length >= 5) break;
    }
    return models;
  }

  function modelsToText(models) {
    return (Array.isArray(models) ? models : [])
      .map((model) => `${model.id} | ${model.label} | ${model.provider_model}${model.accent ? ' | ' + model.accent : ''}`)
      .join('\n');
  }

  function renderPluginApp(plugin) {
    const app = plugin && plugin.app && typeof plugin.app === 'object' ? plugin.app : {};
    studio.appBackground = app.background || '';
    const preview = el('pluginBackgroundPreview');
    if (preview) {
      if (studio.appBackground) {
        preview.src = studio.appBackground;
        preview.hidden = false;
      } else {
        preview.removeAttribute('src');
        preview.hidden = true;
      }
    }
    const modelsField = el('pluginModels');
    if (modelsField) modelsField.value = modelsToText(app.models);
    const fileField = el('pluginBackgroundFile');
    if (fileField) fileField.value = '';
  }

  function readImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('Файл не выбран.'));
      if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
        return reject(new Error('Нужна картинка PNG, JPEG или WebP.'));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Не удалось прочитать картинку.'));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error('Не удалось открыть картинку.'));
        image.onload = () => {
          const limit = 1600;
          const scale = Math.min(1, limit / Math.max(image.width, image.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext('2d');
          context.fillStyle = '#0b0d16';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          if (dataUrl.length > 2800000) {
            reject(new Error('Картинка слишком тяжёлая — выбери файл поменьше.'));
            return;
          }
          resolve(dataUrl);
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- окно ---------- */

  function openPlugins() {
    const modal = el('pluginsModal');
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('brain-open');
    loadPlugins();
  }

  function closePlugins() {
    const modal = el('pluginsModal');
    if (!modal) return;
    stopPreview();
    modal.hidden = true;
    document.body.classList.remove('brain-open');
  }

  async function loadPlugins() {
    try {
      const data = await api('/api/plugins');
      studio.plugins = Array.isArray(data.plugins) ? data.plugins : [];
      if (data.catalogUrl) studio.catalogUrl = data.catalogUrl;
      renderList();
      renderLaunchers();
      if (!studio.current && studio.plugins.length) {
        selectPlugin(studio.plugins[0].id);
      } else if (!studio.current) {
        el('pluginStudio').hidden = true;
      }
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  function renderList() {
    const list = el('pluginList');
    if (!list) return;
    list.innerHTML = '';
    if (!studio.plugins.length) {
      const empty = document.createElement('p');
      empty.className = 'plugin-list-empty';
      empty.textContent = 'Плагинов пока нет. Нажми «Новый плагин».';
      list.appendChild(empty);
      return;
    }
    for (const plugin of studio.plugins) {
      const item = document.createElement('div');
      item.className = 'plugin-item';
      if (studio.current && studio.current.id === plugin.id) item.classList.add('active');

      const main = document.createElement('button');
      main.type = 'button';
      main.className = 'plugin-item-main';

      const icon = document.createElement('span');
      icon.className = 'plugin-item-icon';
      icon.textContent = plugin.icon || '🧩';

      const copy = document.createElement('span');
      copy.className = 'plugin-item-copy';
      const name = document.createElement('strong');
      name.textContent = plugin.name;
      const meta = document.createElement('span');
      const bits = [];
      if (plugin.version) bits.push('v' + plugin.version);
      if (plugin.author) bits.push(plugin.author);
      if (plugin.safe === false) bits.push('заблокирован');
      else if (plugin.enabled) bits.push('включён');
      meta.textContent = bits.join(' · ') || `${sceneWidgetCount(plugin.scene)} элементов`;
      if (plugin.safe === false) meta.classList.add('warn');
      copy.append(name, meta);

      main.append(icon, copy);
      main.addEventListener('click', () => selectPlugin(plugin.id));
      item.appendChild(main);

      const actions = document.createElement('div');
      actions.className = 'plugin-item-actions';

      if (plugin.enabled && plugin.safe !== false) {
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'plugin-mini-btn';
        open.textContent = '▶';
        open.title = 'Открыть плагин';
        open.addEventListener('click', (event) => {
          event.stopPropagation();
          openRunner(plugin);
        });
        actions.appendChild(open);
      }

      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'plugin-mini-btn';
      toggle.textContent = plugin.enabled ? 'выкл' : 'вкл';
      toggle.title = plugin.enabled ? 'Выключить плагин' : 'Включить плагин';
      toggle.disabled = plugin.safe === false;
      toggle.addEventListener('click', (event) => {
        event.stopPropagation();
        togglePlugin(plugin.id, !plugin.enabled);
      });
      actions.appendChild(toggle);

      item.appendChild(actions);
      list.appendChild(item);
    }
  }

  async function togglePlugin(id, enabled) {
    const plugin = studio.plugins.find((item) => item.id === id);
    if (!plugin) return;
    try {
      const data = await api(`/api/plugins/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ enabled }),
      });
      Object.assign(plugin, data.plugin);
      if (studio.current && studio.current.id === id) studio.current.enabled = data.plugin.enabled;
      renderList();
      renderLaunchers();
      notify(enabled ? 'Плагин включён' : 'Плагин выключен');
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  function renderLaunchers() {
    const box = el('pluginLaunchers');
    if (!box) return;
    box.innerHTML = '';
    const active = studio.plugins.filter((plugin) => plugin.enabled && plugin.launcher && plugin.safe !== false).slice(0, 4);
    box.hidden = active.length === 0;
    for (const plugin of active) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'icon-btn plugin-launcher';
      button.title = `${plugin.name} v${plugin.version || '1.0.0'}`;
      button.textContent = plugin.icon || '🧩';
      button.addEventListener('click', () => openRunner(plugin));
      box.appendChild(button);
    }
  }

  function selectPlugin(id) {
    const plugin = studio.plugins.find((item) => item.id === id);
    if (!plugin) return;
    studio.current = JSON.parse(JSON.stringify(plugin));
    studio.selectedId = null;
    studio.activeTab = 0;
    studio.codeDirty = true;
    el('pluginStudio').hidden = false;
    el('pluginName').value = plugin.name;
    el('pluginVersion').value = plugin.version || '1.0.0';
    el('pluginAuthor').value = plugin.author || '';
    el('pluginLauncher').checked = plugin.launcher === true;
    el('pluginCode').value = plugin.code || '';
    renderPluginApp(plugin);
    renderCanvas();
    renderProps();
    renderSafety();
    renderList();
    renderBadge();
    stopPreview();
  }

  function startDraft() {
    studio.current = makeDraft();
    studio.selectedId = null;
    studio.activeTab = 0;
    studio.codeDirty = true;
    el('pluginStudio').hidden = false;
    el('pluginName').value = studio.current.name;
    el('pluginVersion').value = studio.current.version;
    el('pluginAuthor').value = '';
    el('pluginLauncher').checked = false;
    el('pluginCode').value = studio.current.code;
    renderPluginApp(studio.current);
    renderCanvas();
    renderProps();
    renderSafety();
    renderList();
    renderBadge();
    stopPreview();
  }

  /* ---------- сцена ---------- */

  function currentScene() {
    return studio.current ? studio.current.scene : null;
  }

  function sceneWidgetCount(scene) {
    if (!scene) return 0;
    if (Array.isArray(scene.tabs) && scene.tabs.length) {
      return scene.tabs.reduce((sum, tab) => sum + (Array.isArray(tab.widgets) ? tab.widgets.length : 0), 0);
    }
    return Array.isArray(scene.widgets) ? scene.widgets.length : 0;
  }

  function findWidget(id) {
    const widgets = activeTabWidgets();
    return widgets.find((widget) => widget.id === id) || null;
  }

  function nextWidgetId(type) {
    const widgets = activeTabWidgets();
    let index = 1;
    let id = `${type}-${index}`;
    while (widgets.some((widget) => widget.id === id)) {
      index += 1;
      id = `${type}-${index}`;
    }
    return id;
  }

  function addWidget(type) {
    const widgets = activeTabWidgets();
    if (!widgets) return;
    if (widgets.length >= 40) {
      notify('Больше 40 элементов нельзя', 'error');
      return;
    }
    const scene = currentScene();
    const defaults = WIDGET_DEFAULTS[type] || WIDGET_DEFAULTS.button;
    const widget = {
      id: nextWidgetId(type),
      type,
      x: 16,
      y: Math.min(scene.height - defaults.h - 8, 16 + widgets.length * 12),
      w: defaults.w,
      h: defaults.h,
      text: defaults.text,
      color: defaults.color,
      bg: defaults.bg,
      radius: defaults.radius,
      fontSize: defaults.fontSize,
    };
    if (type === 'image') widget.src = '';
    widgets.push(widget);
    studio.selectedId = widget.id;
    renderCanvas();
    renderProps();
  }

  function renderTabs() {
    const box = el('pluginTabs');
    const addBtn = el('pluginAddTab');
    const scene = currentScene();
    if (!box) return;
    box.innerHTML = '';
    const tabs = scene && Array.isArray(scene.tabs) ? scene.tabs : [];
    if (addBtn) {
      addBtn.disabled = !scene || tabs.length >= maxTabs();
      addBtn.hidden = !scene;
    }
    if (!scene) return;
    if (!tabs.length) {
      const label = document.createElement('span');
      label.className = 'studio-tab-note';
      label.textContent = 'Одна вкладка (без переключения)';
      box.appendChild(label);
      return;
    }
    tabs.forEach((tab, index) => {
      const wrap = document.createElement('div');
      wrap.className = `studio-tab${index === studio.activeTab ? ' active' : ''}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'studio-tab-btn';
      btn.textContent = tab.label || tabLabelDefault(index);
      btn.addEventListener('click', () => {
        if (studio.activeTab === index) return;
        studio.activeTab = index;
        studio.selectedId = null;
        renderTabs();
        renderCanvas();
        renderProps();
      });
      btn.addEventListener('dblclick', () => renameTab(index));
      wrap.appendChild(btn);
      if (tabs.length > 1) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'studio-tab-del';
        del.title = 'Удалить вкладку';
        del.textContent = '×';
        del.addEventListener('click', (event) => {
          event.stopPropagation();
          removeTab(index);
        });
        wrap.appendChild(del);
      }
      box.appendChild(wrap);
    });
  }

  function renameTab(index) {
    const scene = currentScene();
    if (!scene || !Array.isArray(scene.tabs)) return;
    const tab = scene.tabs[index];
    if (!tab) return;
    const value = window.prompt('Название вкладки:', tab.label || tabLabelDefault(index));
    if (value === null) return;
    tab.label = String(value).trim().slice(0, 40) || tabLabelDefault(index);
    renderTabs();
  }

  function addTab() {
    const scene = currentScene();
    if (!scene) return;
    if (!Array.isArray(scene.tabs)) scene.tabs = [];
    if (scene.tabs.length >= maxTabs()) {
      notify(`Больше ${maxTabs()} вкладок нельзя`, 'error');
      return;
    }
    let n = scene.tabs.length + 1;
    let id = `tab-${n}`;
    while (scene.tabs.some((tab) => tab.id === id)) {
      n += 1;
      id = `tab-${n}`;
    }
    scene.tabs.push({ id, label: tabLabelDefault(scene.tabs.length), widgets: [] });
    studio.activeTab = scene.tabs.length - 1;
    studio.selectedId = null;
    renderTabs();
    renderCanvas();
    renderProps();
  }

  function removeTab(index) {
    const scene = currentScene();
    if (!scene || !Array.isArray(scene.tabs) || scene.tabs.length <= 1) return;
    if (!window.confirm(`Удалить вкладку «${scene.tabs[index].label || tabLabelDefault(index)}»?`)) return;
    scene.tabs.splice(index, 1);
    studio.activeTab = Math.min(studio.activeTab, scene.tabs.length - 1);
    studio.selectedId = null;
    renderTabs();
    renderCanvas();
    renderProps();
  }

  function renderCanvas() {
    const canvas = el('pluginCanvas');
    if (!canvas || !studio.current) return;
    const scene = studio.current.scene;
    const tabCount = Array.isArray(scene.tabs) ? scene.tabs.length : 0;
    if (tabCount) studio.activeTab = Math.min(Math.max(0, studio.activeTab), tabCount - 1);
    renderTabs();
    canvas.innerHTML = '';
    canvas.style.width = `${scene.width}px`;
    canvas.style.height = `${scene.height}px`;
    canvas.style.background = scene.background;

    for (const widget of activeTabWidgets()) {
      const node = buildSceneNode(widget);
      if (widget.id === studio.selectedId) node.classList.add('selected');
      canvas.appendChild(node);
    }
  }

  function buildSceneNode(widget) {
    const node = document.createElement('div');
    node.className = `scene-node scene-node-${widget.type}`;
    node.dataset.widgetId = widget.id;
    paintNode(node, widget);

    node.addEventListener('pointerdown', (event) => {
      if (event.target.closest('.scene-resize')) {
        event.stopPropagation();
        startDrag(event, widget.id, 'resize');
        return;
      }
      startDrag(event, widget.id, 'move');
    });
    return node;
  }

  function paintNode(node, widget) {
    node.innerHTML = '';
    node.style.left = `${widget.x}px`;
    node.style.top = `${widget.y}px`;
    node.style.width = `${widget.w}px`;
    node.style.height = `${widget.h}px`;
    node.style.borderRadius = widget.type === 'circle' ? '50%' : `${widget.radius}px`;
    node.style.fontSize = `${widget.fontSize}px`;
    node.style.color = widget.color;
    node.style.background = widget.bg;

    if (widget.type === 'image') {
      if (widget.src) {
        const img = document.createElement('img');
        img.src = widget.src;
        img.alt = '';
        node.appendChild(img);
      } else {
        const empty = document.createElement('span');
        empty.className = 'scene-placeholder';
        empty.textContent = 'картинка';
        node.appendChild(empty);
      }
    } else if (widget.type === 'input') {
      const input = document.createElement('div');
      input.className = 'scene-input-fake';
      input.textContent = widget.text || 'Введи текст';
      node.appendChild(input);
    } else if (widget.type !== 'divider' && widget.type !== 'circle') {
      node.textContent = widget.text || '';
    }

    const handle = document.createElement('span');
    handle.className = 'scene-resize';
    node.appendChild(handle);
  }

  function startDrag(event, id, mode) {
    if (event.button !== 0) return;
    const widget = findWidget(id);
    if (!widget) return;
    event.preventDefault();
    studio.selectedId = id;
    markSelected();
    renderProps();

    const scene = currentScene();
    const startX = event.clientX;
    const startY = event.clientY;
    const origin = { x: widget.x, y: widget.y, w: widget.w, h: widget.h };
    const node = el('pluginCanvas').querySelector(`[data-widget-id="${id}"]`);

    const onMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (mode === 'move') {
        widget.x = Math.round(Math.min(Math.max(0, origin.x + dx), scene.width - 8));
        widget.y = Math.round(Math.min(Math.max(0, origin.y + dy), scene.height - 8));
      } else {
        widget.w = Math.round(Math.min(Math.max(8, origin.w + dx), scene.width - widget.x));
        widget.h = Math.round(Math.min(Math.max(1, origin.h + dy), scene.height - widget.y));
      }
      if (node) {
        node.style.left = `${widget.x}px`;
        node.style.top = `${widget.y}px`;
        node.style.width = `${widget.w}px`;
        node.style.height = `${widget.h}px`;
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      studio.drag = null;
      syncPropsValues();
    };

    studio.drag = id;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function markSelected() {
    const canvas = el('pluginCanvas');
    if (!canvas) return;
    canvas.querySelectorAll('.scene-node').forEach((node) => {
      node.classList.toggle('selected', node.dataset.widgetId === studio.selectedId);
    });
  }

  /* ---------- свойства ---------- */

  function renderProps() {
    const box = el('pluginProps');
    if (!box) return;
    const widget = studio.selectedId ? findWidget(studio.selectedId) : null;
    if (!widget) {
      box.innerHTML = '<p class="studio-empty">Выбери элемент на сцене</p>';
      return;
    }

    box.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'studio-props-head';
    head.textContent = WIDGET_TITLES[widget.type] || widget.type;
    box.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'studio-props-grid';
    grid.append(
      numberField('X', 'x', widget.x, 0, 4000),
      numberField('Y', 'y', widget.y, 0, 4000),
      numberField('Ширина', 'w', widget.w, 8, 4000),
      numberField('Высота', 'h', widget.h, 1, 4000),
    );
    box.appendChild(grid);

    if (widget.type !== 'divider' && widget.type !== 'panel' && widget.type !== 'circle') {
      const textField = document.createElement('label');
      textField.className = 'studio-field';
      const caption = document.createElement('span');
      caption.textContent = 'Текст';
      const input = document.createElement('input');
      input.type = 'text';
      input.value = widget.text || '';
      input.maxLength = 200;
      input.dataset.prop = 'text';
      input.addEventListener('input', () => updateWidget({ text: input.value }));
      textField.append(caption, input);
      box.appendChild(textField);
    }

    if (widget.type === 'image') {
      const upload = document.createElement('label');
      upload.className = 'studio-field studio-upload';
      const caption = document.createElement('span');
      caption.textContent = 'Картинка (PNG, JPG, WebP до 500 КБ)';
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/jpeg,image/webp,image/gif';
      input.addEventListener('change', () => loadImage(input, widget));
      upload.append(caption, input);
      box.appendChild(upload);
    }

    const colorGrid = document.createElement('div');
    colorGrid.className = 'studio-props-grid';
    colorGrid.append(colorField('Цвет текста', 'color', widget.color), colorField('Фон', 'bg', widget.bg));
    box.appendChild(colorGrid);

    const styleGrid = document.createElement('div');
    styleGrid.className = 'studio-props-grid';
    styleGrid.append(
      numberField('Скругление', 'radius', widget.radius, 0, 200),
      numberField('Размер шрифта', 'fontSize', widget.fontSize, 8, 72),
    );
    box.appendChild(styleGrid);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'ghost-btn danger studio-remove';
    remove.textContent = 'Удалить элемент';
    remove.addEventListener('click', () => {
      const widgets = activeTabWidgets();
      const index = widgets.findIndex((item) => item.id === widget.id);
      if (index !== -1) widgets.splice(index, 1);
      studio.selectedId = null;
      renderCanvas();
      renderProps();
    });
    box.appendChild(remove);
  }

  function numberField(label, prop, value, min, max) {
    const wrap = document.createElement('label');
    wrap.className = 'studio-field';
    const caption = document.createElement('span');
    caption.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.min = String(min);
    input.max = String(max);
    input.value = String(value);
    input.dataset.prop = prop;
    input.addEventListener('input', () => {
      const num = Number(input.value);
      if (!Number.isFinite(num)) return;
      const clamped = Math.min(max, Math.max(min, Math.round(num)));
      updateWidget({ [prop]: clamped });
    });
    wrap.append(caption, input);
    return wrap;
  }

  function colorField(label, prop, value) {
    const wrap = document.createElement('label');
    wrap.className = 'studio-field';
    const caption = document.createElement('span');
    caption.textContent = label;
    const input = document.createElement('input');
    input.type = 'color';
    input.value = /^#[0-9a-f]{6}$/i.test(value) ? value : '#7c6cff';
    input.dataset.prop = prop;
    input.addEventListener('input', () => updateWidget({ [prop]: input.value }));
    wrap.append(caption, input);
    return wrap;
  }

  function syncPropsValues() {
    const widget = studio.selectedId ? findWidget(studio.selectedId) : null;
    if (!widget) return;
    el('pluginProps').querySelectorAll('[data-prop]').forEach((input) => {
      const prop = input.dataset.prop;
      if (['x', 'y', 'w', 'h', 'radius', 'fontSize'].includes(prop)) {
        if (document.activeElement !== input) input.value = String(widget[prop]);
      }
    });
  }

  function updateWidget(patch) {
    const widget = studio.selectedId ? findWidget(studio.selectedId) : null;
    if (!widget) return;
    Object.assign(widget, patch);
    const node = el('pluginCanvas').querySelector(`[data-widget-id="${widget.id}"]`);
    if (!node) return;
    paintNode(node, widget);
    if (widget.id === studio.selectedId) node.classList.add('selected');
  }

  function loadImage(input, widget) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      notify('Картинка больше 500 КБ', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      widget.src = String(reader.result || '');
      renderCanvas();
    };
    reader.readAsDataURL(file);
  }

  /* ---------- код и защита ---------- */

  function renderSafety(issuesOverride) {
    const box = el('pluginSafety');
    const badge = el('pluginSafeBadge');
    if (!box) return;
    const issues = issuesOverride || (studio.current && studio.current.issues) || [];
    const blocked = issues.filter((issue) => issue.level === 'block');
    const warns = issues.filter((issue) => issue.level === 'warn');
    const safe = blocked.length === 0;

    box.innerHTML = '';
    const title = document.createElement('div');
    title.className = `studio-safety-title ${safe ? 'ok' : 'bad'}`;
    title.textContent = safe ? 'Проверка пройдена' : 'Есть запрещённые вызовы';
    box.appendChild(title);

    if (!issues.length) {
      const hint = document.createElement('p');
      hint.className = 'studio-safety-hint';
      hint.textContent = 'Код чистый: без файлов, сети и системных вызовов.';
      box.appendChild(hint);
    }

    for (const issue of issues) {
      const row = document.createElement('p');
      row.className = `studio-safety-row ${issue.level}`;
      const name = document.createElement('code');
      name.textContent = issue.label;
      const note = document.createElement('span');
      note.textContent = issue.note;
      row.append(name, note);
      box.appendChild(row);
    }

    if (badge) {
      badge.textContent = safe ? (warns.length ? 'безопасно, есть замечания' : 'безопасно') : 'заблокировано';
      badge.className = `studio-badge ${safe ? 'ok' : 'bad'}`;
    }
    const runBtn = el('pluginRun');
    const saveBtn = el('pluginSave');
    if (runBtn) runBtn.disabled = !safe;
    if (saveBtn) saveBtn.disabled = !safe;
    if (!safe) stopPreview();
  }

  function scheduleCheck() {
    if (studio.checkTimer) clearTimeout(studio.checkTimer);
    studio.checkTimer = setTimeout(runCheck, 600);
  }

  async function runCheck() {
    if (!studio.current) return;
    const code = el('pluginCode').value;
    studio.current.code = code;
    try {
      const data = await api('/api/plugins/check', { method: 'POST', body: JSON.stringify({ code }) });
      studio.current.issues = data.issues || [];
      studio.current.safe = data.safe !== false;
      renderSafety();
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  /* ---------- предпросмотр ---------- */

  function widgetMarkup(list) {
    return JSON.stringify(list).replace(/</g, '\\u003c');
  }

  function toBase64Utf8(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
    return btoa(binary);
  }

  function buildSrcdocFor(plugin, target) {
    const scene = plugin.scene;
    const code = plugin.code || '';
    const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (target === 'runner') studio.runnerToken = token;
    else studio.previewToken = token;

    const sceneJson = JSON.stringify({
      width: scene.width,
      height: scene.height,
      background: scene.background,
      hasTabs: Array.isArray(scene.tabs) && scene.tabs.length > 0,
      tabs: scene.tabs,
      widgets: scene.widgets,
    }).replace(/</g, '\\u003c');

    const codeB64 = toBase64Utf8(code);

    return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'unsafe-eval'; connect-src 'none'; form-action 'none'; base-uri 'none'">
<style>
  html,body{margin:0;padding:0;background:transparent;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif}
  #stage{position:relative;overflow:hidden}
  .w{position:absolute;box-sizing:border-box;display:flex;align-items:center;justify-content:center;overflow:hidden;user-select:none}
  .w-text{align-items:flex-start;justify-content:flex-start;white-space:pre-wrap;word-break:break-word}
  .w-button{cursor:pointer;font-weight:600;transition:transform .12s ease,filter .12s ease}
  .w-button:hover{filter:brightness(1.08)}
  .w-button:active{transform:scale(.98)}
  .w-panel{pointer-events:none}
  .w-image img{width:100%;height:100%;object-fit:contain;border-radius:inherit;pointer-events:none}
  .w-image span{font-size:12px;opacity:.55}
  .w-input input{width:100%;height:100%;border:0;outline:0;background:transparent;color:inherit;font:inherit;padding:0 10px;border-radius:inherit}
  .w-divider{pointer-events:none}
  #tabs{position:absolute;left:0;right:0;top:0;display:flex;gap:6px;padding:6px 8px;z-index:5;background:rgba(10,12,20,.4);box-sizing:border-box}
  #tabs.hidden{display:none}
  .tabbtn{border:0;background:rgba(124,108,255,.18);color:#cdd4e6;font:600 12px "Segoe UI",system-ui,sans-serif;padding:5px 12px;border-radius:8px;cursor:pointer;min-width:0;white-space:nowrap}
  .tabbtn.active{background:#7c6cff;color:#fff}
  #stage{position:relative;overflow:hidden}
</style></head>
<body><div id="tabs" class="hidden"></div><div id="stage"></div>
<script>
(function(){
  var TOKEN = ${JSON.stringify(token)};
  var SCENE = ${sceneJson};
  var SRC = '${codeB64}';
  var stage = document.getElementById('stage');
  var tabsEl = document.getElementById('tabs');
  var TAB_HEIGHT = 34;
  var nodes = {};
  var handlers = {};
  var activeTab = 0;
  var tabs = (SCENE.hasTabs && SCENE.tabs) ? SCENE.tabs : [];

  function decode(b64){
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function layout(){
    var hasTabs = tabs.length > 0;
    tabsEl.classList.toggle('hidden', !hasTabs);
    var top = hasTabs ? TAB_HEIGHT : 0;
    document.documentElement.style.height = 'auto';
    document.body.style.height = 'auto';
    tabsEl.style.width = SCENE.width + 'px';
    stage.style.width = SCENE.width + 'px';
    stage.style.height = SCENE.height + 'px';
    stage.style.marginTop = top + 'px';
    stage.style.background = SCENE.background;
  }

  function bind(node, id){
    var list = handlers[id] || [];
    for (var i = 0; i < list.length; i++) {
      (function (item) {
        node.addEventListener(item.type, function (event) {
          try { item.handler(event); } catch (err) { lumen.toast('Ошибка: ' + err.message); }
        });
      })(list[i]);
    }
  }

  function currentWidgets(){
    if (tabs.length) {
      var tab = tabs[activeTab] || tabs[0];
      return (tab && tab.widgets) || [];
    }
    return SCENE.widgets || [];
  }

  function paint(w){
    var node = document.createElement('div');
    node.className = 'w w-' + w.type;
    node.style.left = w.x + 'px';
    node.style.top = w.y + 'px';
    node.style.width = w.w + 'px';
    node.style.height = w.h + 'px';
    node.style.borderRadius = w.type === 'circle' ? '50%' : (w.radius + 'px');
    node.style.fontSize = w.fontSize + 'px';
    node.style.color = w.color;
    node.style.background = w.bg;
    if (w.type === 'text' || w.type === 'button') node.textContent = w.text || '';
    if (w.type === 'panel' || w.type === 'circle') node.textContent = '';
    if (w.type === 'divider') node.style.background = w.bg;
    if (w.type === 'image') {
      if (w.src) {
        var img = document.createElement('img');
        img.src = w.src;
        node.appendChild(img);
      } else {
        var ph = document.createElement('span');
        ph.textContent = 'картинка';
        node.appendChild(ph);
      }
    }
    if (w.type === 'input') {
      var input = document.createElement('input');
      input.type = 'text';
      input.placeholder = w.text || '';
      node.appendChild(input);
    }
    bind(node, w.id);
    stage.appendChild(node);
    nodes[w.id] = node;
    return node;
  }

  function paintTab(){
    stage.innerHTML = '';
    nodes = {};
    tabsEl.querySelectorAll('.tabbtn').forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.tab) === activeTab);
    });
    currentWidgets().forEach(paint);
  }

  function buildTabBar(){
    tabsEl.innerHTML = '';
    if (!tabs.length) return;
    tabs.forEach(function (tab, index) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tabbtn' + (index === activeTab ? ' active' : '');
      btn.dataset.tab = String(index);
      btn.textContent = tab.label || ('Вкладка ' + (index + 1));
      btn.addEventListener('click', function () { lumen.tab(index); });
      tabsEl.appendChild(btn);
    });
  }

  layout();
  buildTabBar();
  paintTab();

  var lumen = {
    on: function (id, type, handler) {
      if (typeof handler !== 'function') return false;
      var key = String(id);
      handlers[key] = handlers[key] || [];
      handlers[key].push({ type: type || 'click', handler: handler });
      if (nodes[key]) bind(nodes[key], key);
      return true;
    },
    tab: function (which) {
      if (!tabs.length) return false;
      var index = typeof which === 'number' ? which : -1;
      if (typeof which === 'string') {
        for (var i = 0; i < tabs.length; i++) {
          if (tabs[i].id === which || tabs[i].label === which) { index = i; break; }
        }
      }
      if (index < 0 || index >= tabs.length) return false;
      activeTab = index;
      paintTab();
      return true;
    },
    tabs: function () {
      return tabs.map(function (tab, i) { return { index: i, id: tab.id, label: tab.label, active: i === activeTab }; });
    },
    currentTab: function () {
      return tabs.length ? { index: activeTab, id: tabs[activeTab].id, label: tabs[activeTab].label } : null;
    },
    setText: function (id, text) {
      var node = nodes[id];
      if (!node) return false;
      if (node.tagName === 'INPUT') { node.value = String(text); return true; }
      if (node.querySelector && node.querySelector('input')) { node.querySelector('input').value = String(text); return true; }
      if (node.classList.contains('w-button') || node.classList.contains('w-text')) {
        node.textContent = String(text);
        return true;
      }
      return false;
    },
    setValue: function (id, value) {
      var node = nodes[id];
      var input = node && node.querySelector ? node.querySelector('input') : null;
      if (input) { input.value = String(value); return true; }
      return false;
    },
    getValue: function (id) {
      var node = nodes[id];
      if (!node) return '';
      var input = node.querySelector ? node.querySelector('input') : null;
      return input ? input.value : (node.textContent || '');
    },
    setColor: function (id, color) {
      var node = nodes[id];
      if (!node) return false;
      node.style.color = String(color);
      return true;
    },
    setBg: function (id, color) {
      var node = nodes[id];
      if (!node) return false;
      node.style.background = String(color);
      return true;
    },
    show: function (id) {
      var node = nodes[id];
      if (!node) return false;
      node.style.display = 'flex';
      return true;
    },
    hide: function (id) {
      var node = nodes[id];
      if (!node) return false;
      node.style.display = 'none';
      return true;
    },
    move: function (id, x, y) {
      var node = nodes[id];
      if (!node) return false;
      node.style.left = Number(x) + 'px';
      node.style.top = Number(y) + 'px';
      return true;
    },
    toast: function (text) {
      parent.postMessage({ lumen: 'toast', token: TOKEN, text: String(text).slice(0, 300) }, '*');
    },
    send: function (text) {
      parent.postMessage({ lumen: 'send', token: TOKEN, text: String(text).slice(0, 2000) }, '*');
    },
    close: function () {
      parent.postMessage({ lumen: 'close', token: TOKEN }, '*');
    }
  };

  try {
    var factory = new Function('lumen', 'scene', 'document', 'window', decode(SRC));
    factory(lumen, SCENE, document, window);
  } catch (err) {
    lumen.toast('Ошибка в коде: ' + err.message);
  }
})();
</script></body></html>`;
  }

  function buildSrcdoc() {
    const code = el('pluginCode').value || '';
    studio.current.code = code;
    return buildSrcdocFor({ ...studio.current, code }, 'preview');
  }

  let runnerPlugin = null;

  function openRunner(plugin) {
    if (!plugin || plugin.safe === false) return;
    runnerPlugin = plugin;
    el('pluginRunTitle').textContent = plugin.name;
    el('pluginRunIcon').textContent = plugin.icon || '🧩';
    el('pluginRunMeta').textContent = [
      plugin.version ? 'v' + plugin.version : '',
      plugin.author || '',
      'песочница: без файлов и сети',
    ].filter(Boolean).join(' · ');
    el('pluginRunModal').hidden = false;
    document.body.classList.add('brain-open');
    el('pluginRunFrame').srcdoc = buildSrcdocFor(plugin, 'runner');
  }

  function closeRunner() {
    const modal = el('pluginRunModal');
    if (modal) modal.hidden = true;
    const frame = el('pluginRunFrame');
    if (frame) frame.removeAttribute('srcdoc');
    document.body.classList.remove('brain-open');
    runnerPlugin = null;
  }

  function stopPreview() {
    const frame = el('pluginPreview');
    if (frame) frame.removeAttribute('srcdoc');
    const stopBtn = el('pluginStop');
    const runBtn = el('pluginRun');
    if (stopBtn) stopBtn.hidden = true;
    if (runBtn) runBtn.hidden = false;
  }

  function runPreview() {
    if (!studio.current) return;
    const code = el('pluginCode').value;
    studio.current.code = code;
    if (!studio.current.safe) {
      notify('Сначала исправь запрещённые вызовы', 'error');
      return;
    }
    const frame = el('pluginPreview');
    frame.srcdoc = buildSrcdoc();
    el('pluginStop').hidden = false;
    el('pluginRun').hidden = true;
  }

  window.addEventListener('message', (event) => {
    const preview = el('pluginPreview');
    const runner = el('pluginRunFrame');
    const fromPreview = preview && event.source === preview.contentWindow;
    const fromRunner = runner && event.source === runner.contentWindow;
    if (!fromPreview && !fromRunner) return;

    const data = event.data || {};
    if (!data || !data.lumen) return;
    const token = fromPreview ? studio.previewToken : studio.runnerToken;
    if (data.token !== token) return;

    if (data.lumen === 'toast') {
      notify(String(data.text || '').slice(0, 300));
    } else if (data.lumen === 'send') {
      const input = el('input');
      if (input) {
        const text = String(data.text || '').slice(0, 2000);
        input.value = input.value ? `${input.value}\n${text}` : text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        closePlugins();
        closeRunner();
        input.focus();
        notify('Текст вставлен в поле ввода — отправь, если всё верно');
      }
    } else if (data.lumen === 'close') {
      if (fromPreview) stopPreview();
      else closeRunner();
    }
  });

  /* ---------- сохранение ---------- */

  function collect() {
    const scene = JSON.parse(JSON.stringify(studio.current.scene));
    const app = {
      background: studio.appBackground || '',
      models: parsePluginModels(el('pluginModels') ? el('pluginModels').value : ''),
    };
    return {
      name: el('pluginName').value.trim() || 'Новый плагин',
      version: el('pluginVersion').value.trim() || '1.0.0',
      author: el('pluginAuthor').value.trim(),
      launcher: el('pluginLauncher').checked,
      icon: studio.current.icon || '🧩',
      description: studio.current.description || '',
      scene,
      app,
      code: el('pluginCode').value,
    };
  }

  function pluginFile(plugin) {
    return {
      format: 'lumen-plugin',
      formatVersion: 1,
      name: plugin.name,
      version: plugin.version || '1.0.0',
      author: plugin.author || '',
      icon: plugin.icon || '🧩',
      description: plugin.description || '',
      launcher: plugin.launcher === true,
      scene: plugin.scene,
      app: plugin.app || { background: '', models: [] },
      code: plugin.code || '',
    };
  }

  function setStatus(text) {
    const node = el('pluginStatus');
    if (node) node.textContent = text || '';
  }

  async function exportPlugin() {
    if (!studio.current) return;
    if (!studio.current.safe) {
      notify('Сначала исправь запрещённые вызовы', 'error');
      return;
    }
    const payload = collect();
    Object.assign(studio.current, payload);
    const data = JSON.stringify(pluginFile(studio.current), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(studio.current.name || 'plugin').replace(/[^\wа-яё\- ]/gi, '').trim().replace(/\s+/g, '-').toLowerCase() || 'plugin'}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify('Файл плагина сохранён');
  }

  async function importPluginFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      if (text.length > 4 * 1024 * 1024) throw new Error('Файл больше 400 КБ.');
      const parsed = JSON.parse(text);
      const data = await api('/api/plugins/import', { method: 'POST', body: JSON.stringify({ plugin: parsed }) });
      studio.plugins.push(data.plugin);
      renderList();
      renderLaunchers();
      selectPlugin(data.plugin.id);
      notify('Плагин установлен. Включи его, чтобы он появился в приложении.');
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  async function installByUrl() {
    const url = window.prompt('Ссылка на JSON-файл плагина (https://…)');
    if (!url) return;
    try {
      setStatus('Скачиваю…');
      const data = await api('/api/plugins/install', { method: 'POST', body: JSON.stringify({ url }) });
      studio.plugins.push(data.plugin);
      renderList();
      renderLaunchers();
      selectPlugin(data.plugin.id);
      notify('Плагин скачан. Включи его, чтобы он заработал.');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setStatus('');
    }
  }

  /* ---------- каталог ---------- */

  function openCatalog() {
    const modal = el('pluginCatalogModal');
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('brain-open');
    el('catalogUrl').value = el('catalogUrl').value || studio.catalogUrl || '';
    loadCatalog();
  }

  function closeCatalog() {
    const modal = el('pluginCatalogModal');
    if (modal) modal.hidden = true;
    document.body.classList.remove('brain-open');
  }

  async function loadCatalog() {
    const list = el('catalogList');
    if (!list) return;
    list.innerHTML = '<p class="plugins-hint">Загружаю каталог…</p>';
    const url = el('catalogUrl').value.trim();
    let entries = [];
    let error = '';
    try {
      const data = await api(`/api/plugins/catalog${url ? '?url=' + encodeURIComponent(url) : ''}`);
      if (data.url) {
        studio.catalogUrl = data.url;
        el('catalogUrl').value = data.url;
      }
      entries = data.entries || [];
      error = data.error || '';
    } catch (err) {
      error = err.message;
    }
    try {
      const globalData = await api('/api/plugins/global');
      const cloudEntries = (globalData.plugins || []).map((item) => ({ ...item, global: true }));
      entries = entries.concat(cloudEntries);
    } catch (err) {
      // облако необязательно
    }
    renderCatalog(entries, error);
  }

  function renderCatalog(entries, error) {
    const list = el('catalogList');
    if (!list) return;
    list.innerHTML = '';
    if (!entries.length) {
      const empty = document.createElement('p');
      empty.className = 'plugins-hint';
      empty.textContent = error || 'В каталоге пока нет плагинов. Установи по ссылке или добавь свой index.json.';
      list.appendChild(empty);
      return;
    }
    for (const entry of entries) {
      const row = document.createElement('div');
      row.className = 'catalog-item';

      const icon = document.createElement('span');
      icon.className = 'plugin-item-icon';
      icon.textContent = entry.icon || '🧩';

      const copy = document.createElement('div');
      copy.className = 'catalog-copy';
      const title = document.createElement('strong');
      title.textContent = entry.name;
      const meta = document.createElement('span');
      meta.textContent = [entry.version ? 'v' + entry.version : '', entry.author || '', entry.global ? 'общий каталог' : ''].filter(Boolean).join(' · ');
      const desc = document.createElement('p');
      desc.textContent = entry.description || '';
      copy.append(title, meta, desc);

      const install = document.createElement('button');
      install.type = 'button';
      install.className = 'primary-btn catalog-install';
      install.textContent = 'Установить';
      install.addEventListener('click', async () => {
        install.disabled = true;
        install.textContent = 'Ставлю…';
        try {
          const data = await api('/api/plugins/install', { method: 'POST', body: JSON.stringify({ url: entry.url }) });
          studio.plugins.push(data.plugin);
          renderList();
          renderLaunchers();
          install.textContent = 'Установлено';
          notify('Плагин установлен. Включи его в списке.');
        } catch (err) {
          install.disabled = false;
          install.textContent = 'Установить';
          notify(err.message, 'error');
        }
      });

      row.append(icon, copy, install);
      list.appendChild(row);
    }
  }

  async function publishPlugin() {
    if (!studio.current) return;
    if (!studio.current.safe) {
      notify('В коде есть запрещённые вызовы — исправь перед публикацией', 'error');
      return;
    }
    if (!studio.plugins.some((item) => item.id === studio.current.id)) {
      notify('Сначала сохрани плагин', 'error');
      return;
    }
    const payload = collect();
    Object.assign(studio.current, payload);
    setStatus('Публикую…');
    try {
      const data = await api('/api/plugins/publish', { method: 'POST', body: JSON.stringify(payload) });
      notify('Плагин опубликован — его увидят все пользователи Люмена', 'ok');
      if (data.url) {
        studio.publishedUrl = data.url;
      }
    } catch (error) {
      if (error.issues) {
        studio.current.issues = error.issues;
        studio.current.safe = false;
        renderSafety();
      }
      notify(error.message, 'error');
    } finally {
      setStatus('');
    }
  }

  async function savePlugin() {
    if (!studio.current) return;
    if (!studio.current.safe) {
      notify('В коде есть запрещённые вызовы', 'error');
      return;
    }
    const payload = collect();
    try {
      const data = studio.current.id
        ? await api(`/api/plugins/${studio.current.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await api('/api/plugins', { method: 'POST', body: JSON.stringify(payload) });
      studio.current = JSON.parse(JSON.stringify(data.plugin));
      if (!studio.plugins.some((item) => item.id === studio.current.id)) studio.plugins.push(data.plugin);
      else studio.plugins = studio.plugins.map((item) => (item.id === data.plugin.id ? data.plugin : item));
      renderList();
      renderLaunchers();
      renderSafety();
      notify('Плагин сохранён');
    } catch (error) {
      if (error.issues) {
        studio.current.issues = error.issues;
        studio.current.safe = false;
        renderSafety();
      }
      notify(error.message, 'error');
    }
  }

  async function deletePlugin() {
    if (!studio.current) return;
    if (!studio.current.id) {
      studio.current = null;
      el('pluginStudio').hidden = true;
      renderList();
      return;
    }
    if (!window.confirm('Удалить плагин «' + studio.current.name + '»?')) return;
    try {
      await api(`/api/plugins/${studio.current.id}`, { method: 'DELETE' });
      studio.plugins = studio.plugins.filter((item) => item.id !== studio.current.id);
      studio.current = null;
      el('pluginStudio').hidden = true;
      renderList();
      notify('Плагин удалён');
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  function renderBadge() {
    if (!studio.current) return;
    renderSafety();
  }

  /* ---------- инициализация ---------- */

  function init() {
    const openBtn = el('pluginsBtn');
    if (openBtn) openBtn.addEventListener('click', openPlugins);
    const closeBtn = el('pluginsClose');
    if (closeBtn) closeBtn.addEventListener('click', closePlugins);
    document.querySelectorAll('[data-close-plugins]').forEach((node) => {
      node.addEventListener('click', closePlugins);
    });

    const addTabBtn = el('pluginAddTab');
    if (addTabBtn) addTabBtn.addEventListener('click', addTab);

    const newBtn = el('pluginNew');
    if (newBtn) newBtn.addEventListener('click', startDraft);
    const saveBtn = el('pluginSave');
    if (saveBtn) saveBtn.addEventListener('click', savePlugin);
    const runBtn = el('pluginRun');
    if (runBtn) runBtn.addEventListener('click', runPreview);
    const stopBtn = el('pluginStop');
    if (stopBtn) stopBtn.addEventListener('click', stopPreview);
    const deleteBtn = el('pluginDelete');
    if (deleteBtn) deleteBtn.addEventListener('click', deletePlugin);

    const exportBtn = el('pluginExport');
    if (exportBtn) exportBtn.addEventListener('click', exportPlugin);
    const importBtn = el('pluginImport');
    if (importBtn) {
      importBtn.addEventListener('click', () => el('pluginImportFile').click());
    }
    const importFile = el('pluginImportFile');
    if (importFile) {
      importFile.addEventListener('change', () => {
        importPluginFile(importFile.files && importFile.files[0]);
        importFile.value = '';
      });
    }
    const installBtn = el('pluginInstall');
    if (installBtn) installBtn.addEventListener('click', installByUrl);
    const catalogBtn = el('pluginCatalogBtn');
    if (catalogBtn) catalogBtn.addEventListener('click', openCatalog);
    const publishBtn = el('pluginPublish');
    if (publishBtn) publishBtn.addEventListener('click', publishPlugin);

    const catalogClose = el('catalogClose');
    if (catalogClose) catalogClose.addEventListener('click', closeCatalog);
    document.querySelectorAll('[data-close-catalog]').forEach((node) => {
      node.addEventListener('click', closeCatalog);
    });
    const catalogReload = el('catalogReload');
    if (catalogReload) catalogReload.addEventListener('click', loadCatalog);
    const catalogUrl = el('catalogUrl');
    if (catalogUrl) {
      catalogUrl.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          loadCatalog();
        }
      });
    }

    const runnerClose = el('pluginRunClose');
    if (runnerClose) runnerClose.addEventListener('click', closeRunner);
    document.querySelectorAll('[data-close-runner]').forEach((node) => {
      node.addEventListener('click', closeRunner);
    });

    const palette = el('pluginPalette');
    if (palette) {
      palette.addEventListener('click', (event) => {
        const button = event.target.closest('[data-add]');
        if (!button || !studio.current) return;
        addWidget(button.dataset.add);
      });
    }

    const code = el('pluginCode');
    if (code) {
      code.addEventListener('input', () => {
        studio.codeDirty = true;
        scheduleCheck();
      });
    }

    const backgroundFile = el('pluginBackgroundFile');
    if (backgroundFile) {
      backgroundFile.addEventListener('change', async () => {
        const file = backgroundFile.files && backgroundFile.files[0];
        if (!file) return;
        try {
          const dataUrl = await readImageFile(file);
          studio.appBackground = dataUrl;
          if (studio.current) {
            studio.current.app = studio.current.app || { background: '', models: [] };
            studio.current.app.background = dataUrl;
          }
          const preview = el('pluginBackgroundPreview');
          if (preview) {
            preview.src = dataUrl;
            preview.hidden = false;
          }
          notify('Фон выбран. Не забудь сохранить плагин.');
        } catch (error) {
          notify(error.message, 'error');
        } finally {
          backgroundFile.value = '';
        }
      });
    }
    const backgroundClear = el('pluginBackgroundClear');
    if (backgroundClear) {
      backgroundClear.addEventListener('click', () => {
        studio.appBackground = '';
        if (studio.current) {
          studio.current.app = studio.current.app || { background: '', models: [] };
          studio.current.app.background = '';
        }
        const preview = el('pluginBackgroundPreview');
        if (preview) {
          preview.removeAttribute('src');
          preview.hidden = true;
        }
        notify('Фон убран. Не забудь сохранить плагин.');
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const runner = el('pluginRunModal');
      if (runner && !runner.hidden) {
        closeRunner();
        return;
      }
      const catalog = el('pluginCatalogModal');
      if (catalog && !catalog.hidden) {
        closeCatalog();
        return;
      }
      const modal = el('pluginsModal');
      if (!modal || modal.hidden) return;
      if (event.target === el('pluginCode')) return;
      closePlugins();
    });

    document.addEventListener('keydown', (event) => {
      const modal = el('pluginsModal');
      if (!modal || modal.hidden) return;
      if ((event.key === 'Delete' || event.key === 'Backspace') && studio.selectedId) {
        const tag = (event.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        const widgets = activeTabWidgets();
        const index = widgets.findIndex((item) => item.id === studio.selectedId);
        if (index !== -1) widgets.splice(index, 1);
        studio.selectedId = null;
        renderCanvas();
        renderProps();
        event.preventDefault();
      }
    });

    loadPlugins();
    window.lumenPlugins = { open: openPlugins, close: closePlugins, runner: openRunner };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
