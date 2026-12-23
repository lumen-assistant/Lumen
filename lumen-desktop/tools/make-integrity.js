'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const keysDir = path.join(root, 'keys');
const buildDir = path.join(root, 'build');
const privateKeyPath = path.join(keysDir, 'integrity-private.pem');
const publicKeyPath = path.join(keysDir, 'integrity-public.pem');
const manifestPath = path.join(buildDir, 'integrity.json');

fs.mkdirSync(keysDir, { recursive: true });
fs.mkdirSync(buildDir, { recursive: true });

if (process.argv.includes('--gen-keys') || !fs.existsSync(privateKeyPath)) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  fs.writeFileSync(privateKeyPath, privateKey, 'utf8');
  fs.writeFileSync(publicKeyPath, publicKey, 'utf8');
  console.log('Сгенерированы новые ключи целостности.');
}

const publicKeyPem = fs.readFileSync(publicKeyPath, 'utf8');
fs.writeFileSync(path.join(buildDir, 'integrity-public.pem'), publicKeyPem, 'utf8');

const files = [];
function walk(dir, base) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const relative = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      walk(full, relative);
    } else if (entry.isFile()) {
      files.push({ full, relative });
    }
  }
}

for (const name of ['main.js', 'pointer.html', 'preload.js', 'preload-chat.js', 'setup.html', 'setup.css', 'setup.js']) {
  const full = path.join(root, name);
  if (fs.existsSync(full)) files.push({ full, relative: name });
}
for (const name of ['icon.ico', 'integrity-public.pem']) {
  const full = path.join(buildDir, name);
  if (fs.existsSync(full)) files.push({ full, relative: `build/${name}` });
}
walk(path.join(root, 'app'), 'app');
walk(path.join(root, 'cloud'), 'cloud');

const manifest = {
  version: JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version,
  createdAt: new Date().toISOString(),
  files: {},
};
files.sort((a, b) => a.relative.localeCompare(b.relative));
for (const item of files) {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(item.full)).digest('hex');
  manifest.files[item.relative] = hash;
}

const payload = Buffer.from(JSON.stringify(manifest), 'utf8');
const privateKey = crypto.createPrivateKey(fs.readFileSync(privateKeyPath, 'utf8'));
const signature = crypto.sign(null, payload, privateKey).toString('base64');
fs.writeFileSync(manifestPath, JSON.stringify({ manifest, signature }, null, 2), 'utf8');
console.log(`Подписан манифест: ${Object.keys(manifest.files).length} файлов, версия ${manifest.version}`);
