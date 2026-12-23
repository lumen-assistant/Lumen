'use strict';

const api = window.lumenSetup;

const els = {
  ollamaStatus: document.getElementById('ollamaStatus'),
  ollamaText: document.getElementById('ollamaText'),
  downloadOllama: document.getElementById('downloadOllama'),
  manualOllama: document.getElementById('manualOllama'),
  recheck: document.getElementById('recheck'),
  ollamaProgress: document.getElementById('ollamaProgress'),
  ollamaProgressBar: document.getElementById('ollamaProgressBar'),
  modelsStatus: document.getElementById('modelsStatus'),
  modelList: document.getElementById('modelList'),
  pullModels: document.getElementById('pullModels'),
  log: document.getElementById('log'),
  start: document.getElementById('start'),
  statusLine: document.getElementById('statusLine'),
};

let state = { ollama: false, models: [], ready: false };
let busy = false;
let installing = false;
let modelBusy = '';
let errorMessage = '';
let logLines = [];

function setStatus(element, text, tone) {
  element.textContent = text;
  element.className = `status ${tone}`.trim();
}

function appendLog(line) {
  const text = String(line || '').trim();
  if (!text) return;
  logLines.push(text);
  if (logLines.length > 200) logLines.shift();
  els.log.hidden = false;
  els.log.textContent = logLines.join('\n');
  els.log.scrollTop = els.log.scrollHeight;
}

function setProgress(percent) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  if (els.ollamaProgress) els.ollamaProgress.hidden = false;
  if (els.ollamaProgressBar) els.ollamaProgressBar.style.width = `${value}%`;
}

function showError(error) {
  errorMessage = error && error.message ? error.message : String(error || 'Неизвестная ошибка');
  render();
}

function renderModels() {
  const models = Array.isArray(state.models) ? state.models : [];
  els.modelList.innerHTML = '';

  for (const model of models) {
    const row = document.createElement('div');
    row.className = 'model-row';

    const mark = document.createElement('span');
    mark.className = `model-mark${model.present ? ' ok' : ''}`;

    const copy = document.createElement('div');
    copy.className = 'model-copy';
    const name = document.createElement('strong');
    name.textContent = model.label + (model.required ? '' : ' · необязательно');
    const id = document.createElement('span');
    id.textContent = model.id;
    copy.append(name, id);

    const size = document.createElement('span');
    size.className = 'model-size';
    size.textContent = model.size;

    const status = document.createElement('span');
    status.className = `model-state${model.present ? ' ok' : ''}`;
    status.textContent = modelBusy === model.id
      ? 'Загрузка…'
      : (model.present ? 'Готово' : (state.ollama ? 'Не скачана' : 'Ждёт Ollama'));

    const action = document.createElement('button');
    action.type = 'button';
    action.className = `model-action ${model.present ? 'ghost' : 'primary'}`;
    if (modelBusy === model.id) {
      action.textContent = 'Загрузка…';
      action.disabled = true;
    } else if (!state.ollama) {
      action.textContent = 'Ждёт Ollama';
      action.disabled = true;
    } else if (model.present) {
      action.textContent = 'Удалить';
      action.addEventListener('click', () => removeOne(model.id));
    } else {
      action.textContent = 'Скачать';
      action.addEventListener('click', () => pullOne(model.id));
    }
    if (busy || installing) action.disabled = true;

    row.append(mark, copy, size, status, action);
    els.modelList.append(row);
  }
}

function render() {
  const models = Array.isArray(state.models) ? state.models : [];
  const required = models.filter((model) => model.required);
  const requiredPresent = required.filter((model) => model.present).length;
  const allRequired = required.length > 0 && requiredPresent === required.length;
  const present = models.filter((model) => model.present).length;
  const ollamaReady = Boolean(state.ollama);

  setStatus(els.ollamaStatus, ollamaReady ? 'Готово' : 'Не найден', ollamaReady ? 'ok' : 'warn');
  els.ollamaText.textContent = ollamaReady
    ? 'Ollama запущена и отвечает на 127.0.0.1:11434.'
    : (installing
      ? 'Скачиваю и устанавливаю Ollama. Это около 2 ГБ — подожди немного.'
      : 'Ollama не найдена. Можно установить автоматически или скачать вручную с ollama.com.');
  els.downloadOllama.hidden = ollamaReady;
  els.manualOllama.hidden = ollamaReady;
  els.downloadOllama.textContent = installing ? 'Устанавливаю…' : 'Установить Ollama автоматически';
  if (ollamaReady && els.ollamaProgress) els.ollamaProgress.hidden = true;

  setStatus(
    els.modelsStatus,
    ollamaReady ? `${present} / ${models.length}` : 'Ждёт Ollama',
    ollamaReady ? (allRequired ? 'ok' : 'warn') : 'muted',
  );

  renderModels();

  els.recheck.disabled = busy || installing;
  els.downloadOllama.disabled = busy || installing;
  els.manualOllama.disabled = busy || installing;
  els.pullModels.disabled = busy || installing || !ollamaReady || allRequired;
  els.start.disabled = busy || installing || !state.ready;

  if (installing) {
    setStatus(els.modelsStatus, 'Ждёт Ollama', 'muted');
  } else if (busy) {
    setStatus(els.modelsStatus, 'Работаю…', 'busy');
  }

  if (errorMessage) {
    els.statusLine.textContent = errorMessage;
    els.statusLine.classList.add('error');
  } else {
    els.statusLine.classList.remove('error');
    if (installing) els.statusLine.textContent = 'Устанавливаю Ollama…';
    else if (busy) els.statusLine.textContent = 'Проверяю окружение…';
    else if (state.ready) els.statusLine.textContent = 'Всё готово. Можно открывать Люмена.';
    else if (!ollamaReady) els.statusLine.textContent = 'Сначала установи и запусти Ollama.';
    else if (!allRequired) els.statusLine.textContent = 'Осталось скачать обязательные модели — около 8 ГБ.';
    else els.statusLine.textContent = 'Можно открывать Люмена.';
  }
}

async function refresh() {
  if (!api) {
    showError(new Error('Окно настройки открыто вне приложения.'));
    return;
  }
  busy = true;
  errorMessage = '';
  render();
  try {
    state = await api.check();
  } catch (error) {
    showError(error);
  } finally {
    busy = false;
    render();
  }
}

async function openOllama() {
  if (!api) return;
  try {
    await api.openOllama();
    errorMessage = '';
    els.ollamaText.textContent = 'После установки запусти Ollama и нажми «Проверить снова».';
    render();
  } catch (error) {
    showError(error);
  }
}

async function installOllamaAuto() {
  if (!api) return;
  installing = true;
  errorMessage = '';
  setProgress(0);
  appendLog('Начинаю установку Ollama…');
  render();
  try {
    const next = await api.installOllama();
    if (next) state = next;
    appendLog('Ollama установлена.');
  } catch (error) {
    errorMessage = error && error.message ? error.message : String(error);
    appendLog(`Ошибка: ${errorMessage}`);
  } finally {
    installing = false;
    render();
  }
}

async function pullModels() {
  if (!api || busy || installing) return;
  busy = true;
  errorMessage = '';
  els.log.hidden = false;
  appendLog('Начинаю загрузку обязательных моделей…');
  render();
  try {
    const next = await api.pull();
    if (next) state = next;
  } catch (error) {
    errorMessage = error && error.message ? error.message : String(error);
  } finally {
    busy = false;
    render();
  }
}

async function pullOne(modelId) {
  if (!api || busy || installing) return;
  busy = true;
  modelBusy = modelId;
  errorMessage = '';
  appendLog(`Скачиваю ${modelId}…`);
  render();
  try {
    const next = await api.pullModel(modelId);
    if (next) state = next;
    appendLog(`${modelId} готова.`);
  } catch (error) {
    errorMessage = error && error.message ? error.message : String(error);
    appendLog(`Ошибка: ${errorMessage}`);
  } finally {
    modelBusy = '';
    busy = false;
    render();
  }
}

async function removeOne(modelId) {
  if (!api || busy || installing) return;
  busy = true;
  modelBusy = modelId;
  errorMessage = '';
  appendLog(`Удаляю ${modelId}…`);
  render();
  try {
    const next = await api.removeModel(modelId);
    if (next) state = next;
    appendLog(`${modelId} удалена.`);
  } catch (error) {
    errorMessage = error && error.message ? error.message : String(error);
    appendLog(`Ошибка: ${errorMessage}`);
  } finally {
    modelBusy = '';
    busy = false;
    render();
  }
}

async function startApp() {
  if (!api) return;
  busy = true;
  errorMessage = '';
  render();
  try {
    await api.start();
  } catch (error) {
    busy = false;
    showError(error);
  }
}

if (!api) {
  showError(new Error('Окно настройки открыто вне приложения.'));
} else {
  api.onLog((line) => appendLog(line));
  api.onDone((next) => {
    if (next) state = next;
    busy = false;
    if (next && next.error) errorMessage = next.error;
    render();
  });
  if (typeof api.onOllamaProgress === 'function') {
    api.onOllamaProgress((data) => {
      if (!data) return;
      setProgress(data.percent || 0);
      if (installing && data.percent !== undefined) {
        els.ollamaText.textContent = `Скачиваю установщик Ollama… ${Math.round(data.percent)}%`;
      }
    });
  }

  els.downloadOllama.addEventListener('click', installOllamaAuto);
  els.manualOllama.addEventListener('click', openOllama);
  els.recheck.addEventListener('click', refresh);
  els.pullModels.addEventListener('click', pullModels);
  els.start.addEventListener('click', startApp);

  refresh();
}
