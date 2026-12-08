'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const registerLayout = require('../../nodes/layout.js');

test('runtime registers an inert global layout config node', () => {
  let registered;
  let initialized = false;
  const RED = {
    nodes: {
      createNode(node, config) {
        initialized = true;
        node.id = config.id;
      },
      registerType(type, constructor) {
        registered = { type, constructor };
      }
    }
  };

  registerLayout(RED);

  assert.equal(registered.type, 'redkern-flow-folders-layout');
  const node = {};
  registered.constructor.call(node, { id: 'layout1', layout: { version: 1 } });
  assert.equal(initialized, true);
  assert.equal(node.id, 'layout1');
  assert.equal(node.layout, undefined);
});
