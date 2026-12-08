'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  assignTab,
  buildTree,
  createDefaultLayout,
  createFolder,
  deleteFolder,
  pruneTabs,
  removeCatalogTag,
  renameFolder,
  setFolderMetadata,
  setCatalogTag,
  setTabMetadata,
  validateLayout
} = require('../../lib/layout.js');

test('default layout validates and supports one to three folder levels', () => {
  const layout = createDefaultLayout();
  assert.deepEqual(validateLayout(layout), { errors: [] });
  const nested = createFolder(layout, 'CRM/Rider');
  assert.deepEqual(Object.keys(nested.folders.items), ['CRM', 'CRM/Rider']);
  assert.throws(() => createFolder(nested, 'CRM/Rider/Events'), { code: 'FOLDER_PATH_INVALID' });
});

test('tab assignment preserves metadata and can return a tab to the root', () => {
  let layout = createFolder(createDefaultLayout(), 'CRM');
  layout.tabs.tab1 = { tags: ['critical'], owner: 'team' };
  layout.folders.tagCatalog.critical = 'Critical';
  layout = assignTab(layout, 'tab1', 'CRM');
  assert.deepEqual(layout.tabs.tab1, { tags: ['critical'], owner: 'team', path: 'CRM' });
  layout = assignTab(layout, 'tab1', '');
  assert.deepEqual(layout.tabs.tab1, { tags: ['critical'], owner: 'team' });
});

test('tree groups tabs, preserves unassigned tabs, and warns about stale metadata', () => {
  let layout = createFolder(createDefaultLayout(), 'CRM/Rider');
  layout.tabs.tab1 = { path: 'CRM/Rider/Events', tags: ['unknown'] };
  const tree = buildTree(layout, [
    { id: 'tab1', label: 'Riders' },
    { id: 'tab2', label: 'Unassigned' }
  ]);
  assert.equal(tree.folders[0].path, 'CRM');
  assert.equal(tree.folders[0].folders[0].tabs[0].id, 'tab1');
  assert.equal(tree.unassigned[0].id, 'tab2');
  assert.deepEqual(tree.warnings, [
    { type: 'depth', tabId: 'tab1', path: 'CRM/Rider/Events' },
    { type: 'tag', tabId: 'tab1', tag: 'unknown' }
  ]);
});

test('pruning removes only tabs that no longer exist', () => {
  const layout = createDefaultLayout();
  layout.tabs.removed = { path: 'Old' };
  layout.tabs.present = { owner: 'team' };
  const result = pruneTabs(layout, ['present']);
  assert.equal(result.removed, 1);
  assert.deepEqual(result.layout.tabs, { present: { owner: 'team' } });
  assert.ok(layout.tabs.removed);
});

test('tag catalog IDs are stable and cannot be removed while in use', () => {
  let layout = setCatalogTag(createDefaultLayout(), 'critical', 'Critical');
  layout = setTabMetadata(layout, 'tab1', { tags: ['critical'] });
  assert.throws(() => removeCatalogTag(layout, 'critical'), { code: 'TAG_IN_USE' });
  assert.equal(setCatalogTag(layout, 'critical', 'High priority').folders.tagCatalog.critical, 'High priority');
  assert.throws(() => setCatalogTag(layout, 'Bad_ID', 'Invalid'), { code: 'TAG_ID_INVALID' });
  assert.throws(() => setCatalogTag(layout, 'empty-label', ''), { code: 'TAG_LABEL_INVALID' });
  const withoutTag = setTabMetadata(layout, 'tab1', { tags: [] });
  assert.ok(!removeCatalogTag(withoutTag, 'critical').folders.tagCatalog.critical);
});

test('tab metadata enforces tag references, owner length, and HTTPS runbooks', () => {
  let layout = setCatalogTag(createDefaultLayout(), 'sox', 'SOX');
  layout = setTabMetadata(layout, 'tab1', {
    tags: ['sox'],
    owner: 'risk',
    runbook: 'https://docs.example.test/runbook'
  });
  assert.deepEqual(layout.tabs.tab1, {
    tags: ['sox'],
    owner: 'risk',
    runbook: 'https://docs.example.test/runbook'
  });
  assert.throws(() => setTabMetadata(layout, 'tab1', { tags: ['unknown'] }), { code: 'TAB_TAGS_INVALID' });
  assert.throws(() => setTabMetadata(layout, 'tab1', { owner: 'x'.repeat(65) }), { code: 'TAB_OWNER_INVALID' });
  assert.throws(() => setTabMetadata(layout, 'tab1', { runbook: 'http://example.test' }), { code: 'TAB_RUNBOOK_INVALID' });
});

test('folder rename preserves descendants and tab paths', () => {
  let layout = createFolder(createDefaultLayout(), 'CRM/Rider');
  layout = assignTab(layout, 'tab1', 'CRM/Rider');
  layout = renameFolder(layout, 'CRM', 'Sales');
  assert.deepEqual(Object.keys(layout.folders.items), ['Sales', 'Sales/Rider']);
  assert.equal(layout.tabs.tab1.path, 'Sales/Rider');
  assert.throws(() => renameFolder(layout, 'Sales', 'Sales/Rider'), { code: 'FOLDER_EXISTS' });
});

test('folder delete moves descendant tabs to the parent folder', () => {
  const defaultLayout = createDefaultLayout();
  defaultLayout.maxDepth = 3;
  let layout = createFolder(defaultLayout, 'CRM/Rider/Events');
  layout = assignTab(layout, 'tab1', 'CRM/Rider');
  layout = assignTab(layout, 'tab2', 'CRM/Rider/Events');
  layout = deleteFolder(layout, 'CRM/Rider');
  assert.deepEqual(layout.tabs.tab1, { path: 'CRM' });
  assert.deepEqual(layout.tabs.tab2, { path: 'CRM' });
  layout = deleteFolder(layout, 'CRM');
  assert.equal(layout.tabs.tab1, undefined);
  assert.equal(layout.tabs.tab2, undefined);
});

test('folder metadata stores validated colors', () => {
  let layout = createFolder(createDefaultLayout(), 'CRM');
  layout = setFolderMetadata(layout, 'CRM', { color: '#c0392b', order: 10 });
  assert.equal(layout.folders.items.CRM.color, '#c0392b');
  assert.throws(() => setFolderMetadata(layout, 'CRM', { color: 'red' }), { code: 'FOLDER_COLOR_INVALID' });
});

test('180-tab tree builds within a practical threshold', () => {
  let layout = createFolder(createDefaultLayout(), 'Operations/Rider');
  const workspaces = [];
  for (let index = 0; index < 180; index += 1) {
    const id = `tab-${index}`;
    workspaces.push({ id, label: `Tab ${index}` });
    if (index % 3 === 0) layout = assignTab(layout, id, 'Operations/Rider');
  }
  const started = performance.now();
  const tree = buildTree(layout, workspaces);
  const elapsed = performance.now() - started;
  assert.equal(tree.unassigned.length + tree.folders[0].folders[0].tabs.length, 180);
  assert.ok(elapsed < 300, `180-tab tree took ${elapsed.toFixed(1)}ms`);
});
