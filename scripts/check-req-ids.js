'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const spec = fs.readFileSync(path.join(root, 'docs/spec.md'), 'utf8');
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
const testText = fs.readdirSync(path.join(root, 'test/unit'))
  .map((file) => fs.readFileSync(path.join(root, 'test/unit', file), 'utf8'))
  .join('\n');
const ids = new Set([...spec.matchAll(/\bFLD-[A-Z]+-[0-9]+\b/g)].map((match) => match[0]));
const evidence = spec + readme + testText;
const missing = [...ids].filter((id) => !evidence.includes(id));
if (missing.length) {
  console.error(`missing requirement evidence: ${missing.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log(`verify:requirements: ${ids.size} FLD requirement IDs referenced`);
}
