'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const model = require('../../resources/layout.js');

function jqueryStub() {
  const element = {
    appendTo() { return this; },
    empty() { return this; },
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
  const actions = new Map();
  const RED = {
    _: (key) => key,
    actions: { add: (id, callback) => actions.set(id, callback) },
    events: { on() {} },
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
});

function $(selector) {
  return jqueryStub()(selector);
}
