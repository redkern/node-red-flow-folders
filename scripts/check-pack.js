'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const required = [
  'plugin.js',
  'plugin.html',
  'nodes/layout.js',
  'nodes/layout.html',
  'examples/Folder navigation.json',
  'lib/layout.js',
  'resources/layout.js',
  'resources/plugin.css',
  'schema/layout.schema.json',
  'README.md',
  'CHANGELOG.md',
  'LICENSE',
  'SECURITY.md'
];

if (manifest.publishConfig?.access !== 'public') {
  throw new Error('publishConfig.access must be public');
}
if (manifest.repository?.url !== 'git+https://github.com/redkern/node-red-flow-folders.git') {
  throw new Error('package repository metadata is incorrect');
}
for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`missing package file: ${file}`);
}

const packed = execFileSync('npm', ['pack', '--dry-run', '--json'], {
  cwd: root,
  encoding: 'utf8'
});
const archive = JSON.parse(packed)[0];
const names = new Set(archive.files.map((file) => file.path));
for (const file of required) {
  if (!names.has(file) && file !== 'CHANGELOG.md') throw new Error(`packed archive missing: ${file}`);
}
console.log(`check:pack: ${archive.filename} contains ${names.size} package entries`);
