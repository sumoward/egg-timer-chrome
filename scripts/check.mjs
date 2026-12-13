import { readFile, access, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const extension = path.join(root, 'extension');
const manifest = JSON.parse(await readFile(path.join(extension, 'manifest.json'), 'utf8'));
assert.equal(manifest.manifest_version, 3);
assert.deepEqual(manifest.permissions.toSorted(), ['alarms', 'notifications', 'offscreen', 'storage']);
assert.equal(manifest.host_permissions, undefined, 'No access to websites needed');
for (const file of [manifest.background.service_worker, manifest.action.default_popup, 'offscreen.html', 'audio/alarm.wav', ...Object.values(manifest.icons)]) {
  await access(path.join(extension, file));
}
for (const file of await readdir(extension)) {
  if (file.endsWith('.js')) execFileSync(process.execPath, ['--check', path.join(extension, file)]);
}
for (const page of ['popup.html', 'recipes.html']) {
  const html = await readFile(path.join(extension, page), 'utf8');
  assert(!/\son\w+=|<script(?![^>]*\bsrc=)/i.test(html), `Manifest V3 forbids inline scripts (${page})`);
  for (const [, file] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const target = file.split('#')[0];
    if (target && !target.startsWith('https://')) await access(path.join(extension, target));
  }
  assert(!/<(?:script|link|img|audio|iframe)[^>]+(?:src|href)="https?:/i.test(html), `No remote code or assets (${page})`);
}
console.log('Extension manifest, packaged assets, CSP and JavaScript syntax checked.');
