'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const model = require('../../resources/layout.js');

function jqueryStub(onEmpty = () => {}) {
  const element = {
    appendTo() { return this; },
    empty() { onEmpty(); return this; },
    on() { return this; },
    text() { return this; },
    attr() { return this; }
  };
  return function $(selector) {
    assert.equal(typeof selector, 'string');
    return element;
  };
}

test('editor plugin registers its sidebar and folder navigation actions', () => {
  const html = fs.readFileSync(require.resolve('../../plugin.html'), 'utf8');
  const script = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/)[1];
  let plugin;
  let tab;
  let panelRenders = 0;
  const actions = new Map();
  const events = new Map();
  const $ = (selector) => jqueryStub(() => {
    if (selector === "<div class='redkern-folders'>") panelRenders++;
  })(selector);
  const RED = {
    _: (key) => key,
    actions: { add: (id, callback) => actions.set(id, callback) },
    events: { on: (id, callback) => events.set(id, callback) },
    nodes: {
      eachConfig() {},
      eachWorkspace() {},
      dirty: () => false
    },
    plugins: { registerPlugin: (_id, definition) => { plugin = definition; } },
    sidebar: { addTab: (definition) => { tab = definition; } }
  };
  const window = { RedkernFlowFoldersLayout: model };

  vm.runInNewContext(script, { RED, $, window, Object, JSON, Number, String });
  plugin.onadd();

  assert.equal(tab.id, 'redkern-flow-folders');
  assert.equal(typeof tab.onchange, 'function');
  assert.equal(typeof actions.get('redkern-flow-folders:assign'), 'function');
  assert.equal(typeof actions.get('redkern-flow-folders:switch'), 'function');
  assert.equal(typeof actions.get('redkern-flow-folders:next'), 'function');
  assert.equal(typeof actions.get('redkern-flow-folders:prev'), 'function');
  assert.equal(typeof actions.get('redkern-flow-folders:clear-focus'), 'function');
  assert.equal(typeof events.get('nodes:change'), 'function');
  const initialPanelRenders = panelRenders;
  events.get('nodes:change')({ type: 'redkern-flow-folders-layout' });
  assert.equal(panelRenders, initialPanelRenders + 1);
});

test('editor renders a collapsible folder tree and active-tab metadata panel', () => {
  const html = fs.readFileSync(require.resolve('../../plugin.html'), 'utf8');
  const script = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/)[1];
  const selectors = [];
  const textValues = [];
  let layout = model.createFolder(model.createDefaultLayout(), 'CRM');
  layout.folders.tagCatalog.sox = 'SOX';
  layout = model.assignTab(layout, 'tab1', 'CRM');
  layout = model.setTabMetadata(layout, 'tab1', {
    tags: ['sox'],
    owner: 'risk',
    runbook: 'https://example.test/runbook'
  });
  const layoutNode = { id: 'layout1', type: 'redkern-flow-folders-layout', layout };
  const workspace = { id: 'tab1', label: 'Orders', type: 'tab' };
  const actions = new Map();
  const events = new Map();
  let plugin;
  const $ = (selector) => {
    selectors.push(selector);
    const element = {};
    for (const method of [
      'appendTo', 'empty', 'on', 'attr', 'prop', 'toggleClass', 'css',
      'append', 'addClass', 'removeClass', 'remove', 'hide', 'show',
      'closest', 'focus', 'trigger', 'html', 'select', 'toggle'
    ]) {
      element[method] = () => element;
    }
    element.text = (value) => {
      if (value !== undefined) textValues.push(String(value));
      return element;
    };
    element.val = (value) => value === undefined ? '' : element;
    return element;
  };
  const RED = {
    _: (key) => key,
    actions: { add: (id, callback) => actions.set(id, callback) },
    events: { on: (id, callback) => events.set(id, callback), emit() {} },
    nodes: {
      eachConfig: (callback) => callback(layoutNode),
      eachWorkspace: (callback) => callback(workspace),
      dirty: () => false
    },
    workspaces: { active: () => 'tab1', isHidden: () => false, hide() {}, show() {} },
    plugins: {
      registerPlugin: (_id, definition) => { plugin = definition; },
      getPlugin: () => null
    },
    sidebar: { addTab() {} },
    history: { push() {} },
    notify() {}
  };

  vm.runInNewContext(script, { RED, $, window: { RedkernFlowFoldersLayout: model }, Object, JSON, Number, String });
  plugin.onadd();

  assert.ok(selectors.includes("<button type='button' class='redkern-folders-folder-label'>"));
  assert.ok(selectors.includes("<section class='redkern-folders-selected'>"));
  assert.ok(textValues.includes('Orders'));
  assert.ok(textValues.includes('CRM'));
  assert.ok(textValues.includes('risk'));
});

test('nested folder focus restores visibility and quick-switch accepts prefix matches', () => {
  const html = fs.readFileSync(require.resolve('../../plugin.html'), 'utf8');
  let script = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/)[1];
  script = script.replace(/\}\)\(\);\s*$/, 'window.folderTest = {setFocus, clearFocus, tabsInFocus, fuzzyScore};\n})();');
  let layout = model.createFolder(model.createDefaultLayout(), 'CRM/Rider');
  layout = model.assignTab(layout, 'one', 'CRM/Rider');
  layout = model.assignTab(layout, 'two', 'CRM');
  const layoutNode = { type: 'redkern-flow-folders-layout', layout };
  const tabs = [{ id: 'one', label: 'Rider' }, { id: 'two', label: 'CRM' }, { id: 'three', label: 'Hidden' }];
  const hidden = new Map([['one', false], ['two', false], ['three', true]]);
  const RED = {
    _: (key) => key,
    nodes: {
      eachConfig: (fn) => fn(layoutNode),
      eachWorkspace: (fn) => tabs.forEach(fn)
    },
    workspaces: {
      isHidden: (id) => hidden.get(id),
      hide: (id) => hidden.set(id, true),
      show: (id) => hidden.set(id, false)
    },
    plugins: { getPlugin: () => null, registerPlugin() {} },
    notify: (message) => assert.fail(message)
  };
  const window = { RedkernFlowFoldersLayout: model };
  vm.runInNewContext(script, { RED, $, window, Object, JSON, Number, String });

  window.folderTest.setFocus('CRM/Rider');
  assert.deepEqual([...hidden.entries()], [['one', false], ['two', true], ['three', true]]);
  assert.deepEqual(Array.from(window.folderTest.tabsInFocus(), (tab) => tab.id), ['one']);
  assert.ok(window.folderTest.fuzzyScore('CRM/Rider Rider', 'CRM') >= 0);
  assert.equal(window.folderTest.fuzzyScore('CRM/Rider Rider', 'xyz'), -1);
  window.folderTest.clearFocus();
  assert.deepEqual([...hidden.entries()], [['one', false], ['two', false], ['three', true]]);
});

function $(selector) {
  return jqueryStub()(selector);
}
