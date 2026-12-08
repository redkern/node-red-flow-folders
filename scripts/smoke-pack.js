'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'redkern-folders-smoke-'));
try {
  const tarball = process.argv[2] || fs.readdirSync(root).find((file) => /^redkern-node-red-flow-folders-.*\.tgz$/.test(file));
  if (!tarball) throw new Error('packed tarball is required');
  execFileSync('npm', ['init', '-y'], { cwd: temp, stdio: 'ignore' });
  execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', path.resolve(root, tarball)], {
    cwd: temp,
    stdio: 'inherit'
  });
  const installed = require(path.join(temp, 'node_modules/@redkern/node-red-flow-folders/package.json'));
  if (installed.name !== '@redkern/node-red-flow-folders') throw new Error('packed package identity is incorrect');
  console.log(`smoke-pack: installed ${installed.name}@${installed.version}`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
