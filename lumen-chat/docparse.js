'use strict';

const zlib = require('node:zlib');

const MAX_TEXT_CHARS = 400000;

function cleanText(value) {
  return String(value)
    .replace(/\r\n?/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_TEXT_CHARS);
}

/* ---------------- ZIP / DOCX ---------------- */

function findEocd(buffer) {
  const limit = Math.max(0, buffer.length - 66000);
  for (let index = buffer.length - 22; index >= limit; index -= 1) {
    if (buffer.readUInt32LE(index) === 0x06054b50) return index;
  }
  return -1;
}

function readZipEntries(buffer) {
  const eocd = findEocd(buffer);
  if (eocd === -1) throw new Error('это не ZIP-файл');
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.subarray(offset + 46, offset + 46 + nameLength).toString('utf8');
    entries.push({ name, method, compressedSize, localOffset });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function readZipFile(buffer, entry) {
  const local = entry.localOffset;
  if (buffer.readUInt32LE(local) !== 0x04034b50) throw new Error('повреждён ZIP');
  const nameLength = buffer.readUInt16LE(local + 26);
  const extraLength = buffer.readUInt16LE(local + 28);
  const start = local + 30 + nameLength + extraLength;
  const raw = buffer.subarray(start, start + entry.compressedSize);
  if (entry.method === 0) return raw;
  if (entry.method === 8) return zlib.inflateRawSync(raw);
  throw new Error('неподдерживаемое сжатие в DOCX');
}

function decodeXmlEntities(value) {
  return String(value)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, '&');
}

function extractDocxText(buffer) {
  const entries = readZipEntries(buffer);
  const documentEntry = entries.find((entry) => entry.name === 'word/document.xml');
  if (!documentEntry) throw new Error('в DOCX не найден word/document.xml');
  const xml = readZipFile(buffer, documentEntry).toString('utf8');
  const withBreaks = xml
    .replace(/<w:tab\b[^>]*\/>/g, '\t')
    .replace(/<w:br\b[^>]*\/>/g, '\n')
    .replace(/<\/w:p>\s*<\/w:tc>/g, ' | ')
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<\/w:p>/g, '\n\n');
  const text = withBreaks
    .replace(/<[^>]+>/g, '')
    .replace(/[ \t]*\|[ \t]*(?=\n)/g, '')
    .replace(/\|[ \t]*$/, '')
    .replace(/[ ]{2,}/g, ' ');
  return cleanText(decodeXmlEntities(text));
}

/* ---------------- PDF ---------------- */

function inflate(data) {
  try {
    return zlib.inflateSync(data);
  } catch {
    try {
      return zlib.inflateRawSync(data);
    } catch {
      return null;
    }
  }
}

function collectPdfStreams(text) {
  const streams = [];
  const re = /stream\r?\n/g;
  const seen = new Set();
  let match;
  let guard = 0;
  while ((match = re.exec(text)) !== null && guard < 4000) {
    guard += 1;
    const start = match.index + match[0].length;
    const end = text.indexOf('endstream', start);
    if (end === -1) continue;
    if (seen.has(start)) continue;
    seen.add(start);
    const head = text.slice(Math.max(0, match.index - 900), match.index);
    streams.push({ start, end, head, raw: text.slice(start, end) });
  }
  return streams;
}

function looksLikePdfData(value) {
  if (!value || !value.length) return false;
  const probe = value.subarray(0, 4096).toString('latin1');
  return /\bBT\b|beginbfchar|beginbfrange|\bendobj\b|<<\s*\/|\bobj\b/.test(probe);
}

function parseToUnicode(cmapText, map) {
  const bfchar = /beginbfchar([\s\S]*?)endbfchar/g;
  let block;
  while ((block = bfchar.exec(cmapText)) !== null) {
    const pairRe = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g;
    let pair;
    while ((pair = pairRe.exec(block[1])) !== null) {
      const key = pair[1].toLowerCase();
      const value = pair[2];
      const chars = [];
      for (let index = 0; index + 4 <= value.length; index += 4) {
        chars.push(String.fromCharCode(parseInt(value.slice(index, index + 4), 16)));
      }
      if (!chars.length) chars.push(String.fromCharCode(parseInt(value, 16)));
      map.set(key, chars.join(''));
    }
  }
  const bfrange = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((block = bfrange.exec(cmapText)) !== null) {
    const rangeRe = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<([0-9a-fA-F]+)>|\[([^\]]*)\])/g;
    let range;
    while ((range = rangeRe.exec(block[1])) !== null) {
      const from = parseInt(range[1], 16);
      const to = parseInt(range[2], 16);
      const width = range[1].length;
      const list = range[5];
      if (list) {
        const items = list.match(/<([0-9a-fA-F]+)>/g) || [];
        items.forEach((item, offset) => {
          const hex = item.replace(/[<>]/g, '');
          const chars = [];
          for (let index = 0; index + 4 <= hex.length; index += 4) {
            chars.push(String.fromCharCode(parseInt(hex.slice(index, index + 4), 16)));
          }
          map.set((from + offset).toString(16).padStart(width, '0').toLowerCase(), chars.join(''));
        });
        continue;
      }
      const base = parseInt(range[4], 16);
      for (let code = from; code <= to && code - from < 65535; code += 1) {
        map.set(code.toString(16).padStart(width, '0').toLowerCase(), String.fromCharCode(base + (code - from)));
      }
    }
  }
}

function decodeHexPdfString(hex, map) {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  const hasTwoByte = map.size > 0 && [...map.keys()].some((key) => key.length > 2);
  let out = '';
  if (hasTwoByte || clean.length % 4 === 0) {
    for (let index = 0; index + 4 <= clean.length; index += 4) {
      const key = clean.slice(index, index + 4).toLowerCase();
      const mapped = map.get(key);
      if (mapped !== undefined) {
        out += mapped;
      } else {
        const code = parseInt(key, 16);
        out += code > 0 && code < 0x3000 ? String.fromCharCode(code) : '';
      }
    }
    if (!out) {
      const code = parseInt(clean || '0', 16);
      if (code) out += String.fromCharCode(code);
    }
    return out;
  }
  for (let index = 0; index < clean.length; index += 2) {
    const key = clean.slice(index, index + 2).toLowerCase();
    const mapped = map.get(key);
    out += mapped !== undefined ? mapped : String.fromCharCode(parseInt(key, 16));
  }
  return out;
}

function decodeLiteralPdfString(raw, map) {
  const bytes = [];
  for (let index = 0; index < raw.length; index += 1) {
    const char = raw[index];
    if (char !== '\\') {
      bytes.push(char.charCodeAt(0));
      continue;
    }
    const next = raw[index + 1];
    index += 1;
    if (next === undefined) break;
    if (next === 'n') bytes.push(10);
    else if (next === 'r') bytes.push(13);
    else if (next === 't') bytes.push(9);
    else if (next === 'b') bytes.push(8);
    else if (next === 'f') bytes.push(12);
    else if (next >= '0' && next <= '7') {
      let octal = next;
      while (octal.length < 3 && raw[index + 1] >= '0' && raw[index + 1] <= '7') {
        octal += raw[index + 1];
        index += 1;
      }
      bytes.push(parseInt(octal, 8) & 0xff);
    } else bytes.push(next.charCodeAt(0));
  }
  const buffer = Buffer.from(bytes);
  if (map.size) {
    let out = '';
    for (let index = 0; index < buffer.length; index += 2) {
      const key = buffer.subarray(index, index + 2).toString('hex');
      const mapped = map.get(key);
      if (mapped !== undefined) out += mapped;
      else out += buffer[index] >= 32 ? buffer[index].toString(16).length <= 2 ? String.fromCharCode(buffer[index]) : '' : '';
    }
    if (out.trim()) return out;
  }
  const utf8 = buffer.toString('utf8');
  if (!utf8.includes('\ufffd')) return utf8;
  return buffer.toString('latin1');
}

function extractPdfText(buffer) {
  const source = buffer.toString('latin1');
  const streams = collectPdfStreams(source);
  const map = new Map();
  const decodedStreams = [];
  for (const stream of streams) {
    const rawBuffer = Buffer.from(stream.raw, 'latin1');
    let data = null;
    if (/\/FlateDecode/.test(stream.head)) {
      data = inflate(rawBuffer);
      if (!data) data = inflate(rawBuffer.subarray(rawBuffer[0] === 13 || rawBuffer[0] === 10 ? 1 : 0));
    } else if (!/\/Filter/.test(stream.head)) {
      data = rawBuffer;
    }
    if (!data || !looksLikePdfData(data)) continue;
    const asText = data.toString('latin1');
    if (/beginbfchar|beginbfrange/.test(asText)) parseToUnicode(asText, map);
    if (/\bBT\b/.test(asText)) decodedStreams.push(asText);
  }

  const pieces = [];
  const operators = new Set([
    'Tj', 'TJ', "'", '"', 'Td', 'TD', 'T*', 'Tm', 'Tf', 'BT', 'ET', 'BDC', 'BMC', 'EMC',
    'q', 'Q', 'cm', 're', 'rg', 'RG', 'g', 'G', 'gs', 'Do', 'W', 'W*', 'n', 'f', 'f*',
    'S', 's', 'B', 'b', 'c', 'v', 'y', 'l', 'm', 'h', 'cs', 'CS', 'sc', 'SC', 'scn', 'SCN',
  ]);
  const breaks = new Set(['Td', 'TD', 'T*', 'ET', "'", '"']);
  for (const content of decodedStreams) {
    const tokenRe = /\((?:\\[\s\S]|[^\\()])*\)|<[0-9a-fA-F\s]+>|\/[^\s/<>[\]()]+|[-+]?\d*\.?\d+|[A-Za-z*'"]+/g;
    let token;
    let line = '';
    let pending = '';
    while ((token = tokenRe.exec(content)) !== null) {
      const value = token[0];
      if (value.startsWith('(')) {
        pending += decodeLiteralPdfString(value.slice(1, -1), map);
      } else if (value.startsWith('<')) {
        pending += decodeHexPdfString(value.slice(1, -1), map);
      } else if (value.startsWith('/') || /^[-+]?\d*\.?\d+$/.test(value)) {
        continue;
      } else if (operators.has(value)) {
        if (value === 'Tj' || value === 'TJ' || value === "'" || value === '"') {
          line += pending;
          pending = '';
          if (value === "'" || value === '"') {
            if (line.trim()) pieces.push(line);
            line = '';
          }
        } else {
          pending = '';
          if (breaks.has(value)) {
            if (line.trim()) pieces.push(line);
            line = '';
          }
        }
      } else {
        pending = '';
      }
    }
    if (pending.trim()) line += pending;
    if (line.trim()) pieces.push(line);
  }

  let text = pieces.join('\n');
  if (!text.replace(/\s/g, '').length) throw new Error('в PDF нет текстового слоя — похоже, это скан');
  text = text.replace(/\u0000/g, '');
  const meaningful = (text.match(/[A-Za-zА-Яа-яЁё0-9]/g) || []).length;
  if (meaningful < text.length * 0.25) {
    throw new Error('не удалось распознать текст PDF (скан или нестандартный шрифт)');
  }
  return cleanText(text);
}

/* ---------------- диспетчер ---------------- */

function extractText(buffer, filename) {
  const name = String(filename || '').toLowerCase();
  if (name.endsWith('.docx')) return extractDocxText(buffer);
  if (name.endsWith('.pdf')) return extractPdfText(buffer);
  const text = buffer.toString('utf8').replace(/^\ufeff/, '');
  if (text.includes('\ufffd')) return cleanText(buffer.toString('latin1'));
  return cleanText(text);
}

module.exports = { extractText, extractDocxText, extractPdfText };
