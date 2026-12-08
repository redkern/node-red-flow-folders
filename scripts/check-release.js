'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const tag = process.env.GITHUB_REF_NAME;
const blockers = [];

if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(manifest.version)) blockers.push(`package version ${manifest.version} is invalid`);
if (tag && tag !== `v${manifest.version}`) blockers.push(`release tag ${tag} does not match v${manifest.version}`);
if (manifest.publishConfig?.access !== 'public') blockers.push('publishConfig.access must be public');
if (manifest.dependencies || manifest.optionalDependencies || manifest.peerDependencies) {
  blockers.push('runtime dependency fields must be empty');
}

if (blockers.length) {
  console.error(`Release blocked for ${manifest.name}@${manifest.version}:`);
  for (const blocker of blockers) console.error(`- ${blocker}`);
  process.exitCode = 1;
} else {
  console.log(`check:release: release metadata passed for ${manifest.name}@${manifest.version}`);
}
