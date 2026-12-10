'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const pluginHtml = fs.readFileSync(path.join(root, 'plugin.html'), 'utf8');
const layoutHtml = fs.readFileSync(path.join(root, 'nodes/layout.html'), 'utf8');
const errors = [];

function scriptFrom(html, file) {
  const match = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/);
  if (!match) {
    errors.push(`${file}: JavaScript IIFE is missing`);
    return;
  }
  const source = match[1];
  if (!/^\s*\(function \(\) \{\s*"use strict";/.test(source)) errors.push(`${file}: script must be a strict-mode IIFE`);
  try {
    new vm.Script(source, { filename: file });
  } catch (error) {
    errors.push(`${file}: ${error.message}`);
  }
  return source;
}

function lookup(object, key) {
  return key.split('.').reduce((value, part) => value && value[part], object);
}

const pluginScript = scriptFrom(pluginHtml, 'plugin.html');
const layoutScript = scriptFrom(layoutHtml, 'nodes/layout.html');
const pluginCatalogs = {};
const layoutCatalogs = {};
if (!pluginHtml.includes('RED.sidebar.addTab')) errors.push('plugin.html: sidebar tab is not registered');
if (!pluginHtml.includes('redkern-flow-folders:assign')) errors.push('plugin.html: assign action is missing');
if (!pluginHtml.includes('RED.history.push')) errors.push('plugin.html: layout changes are not undoable');
if (!pluginHtml.includes('users: []')) errors.push('plugin.html: new config nodes must initialize their users list');
if (!pluginHtml.includes('resources/@redkern/node-red-flow-folders/layout.js')) errors.push('plugin.html: shared layout model is not loaded');
if (!layoutHtml.includes('data-template-name="redkern-flow-folders-layout"')) errors.push('nodes/layout.html: config editor template is missing');
if (!layoutHtml.includes('hasUsers: false')) errors.push('nodes/layout.html: config node must declare hasUsers false');
if (/XMLHttpRequest|red-ui-workspace-tabs|red-ui-tab-/.test(pluginScript || '')) errors.push('plugin.html: core tab bar or flow transport is modified');
if (!pluginScript || !layoutScript) process.exitCode = 1;

for (const language of ['en-US', 'uk']) {
  let pluginCatalog;
  let layoutCatalog;
  for (const [file, scope] of [
    [`locales/${language}/plugin.json`, 'sidebar'],
    [`nodes/locales/${language}/layout.json`, 'layout']
  ]) {
    try {
      const catalog = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
      if (!catalog[scope]) errors.push(`${file}: expected ${scope} catalog`);
      if (scope === 'sidebar') {
        pluginCatalog = catalog;
        pluginCatalogs[language] = catalog;
      } else {
        layoutCatalog = catalog;
        layoutCatalogs[language] = catalog;
      }
    } catch (error) {
      errors.push(`${file}: ${error.message}`);
    }
  }
  for (const match of (pluginScript || '').matchAll(/\bt\("([a-zA-Z.]+)"/g)) {
    if (lookup(pluginCatalog, match[1]) === undefined) errors.push(`locales/${language}/plugin.json: missing ${match[1]}`);
  }
  for (const match of (layoutHtml.matchAll(/data-i18n="(?:\[[a-z]+\])?([a-zA-Z.]+)"/g))) {
    if (lookup(layoutCatalog, match[1]) === undefined) errors.push(`nodes/locales/${language}/layout.json: missing ${match[1]}`);
  }
  if (lookup(layoutCatalog, 'layout.label.default') === undefined) {
    errors.push(`nodes/locales/${language}/layout.json: missing layout.label.default`);
  }
}

if (pluginCatalogs['en-US'] && pluginCatalogs.uk &&
    JSON.stringify(pluginCatalogs.uk) !== JSON.stringify(pluginCatalogs['en-US'])) {
  errors.push('uk editor catalog must match en-US so the editor UI stays in English');
}
if (layoutCatalogs['en-US'] && layoutCatalogs.uk &&
    JSON.stringify(layoutCatalogs.uk) !== JSON.stringify(layoutCatalogs['en-US'])) {
  errors.push('uk config-node catalog must match en-US so the editor UI stays in English');
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('check:editor: folders plugin editor assets are valid');
}
