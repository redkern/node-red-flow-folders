'use strict';

const TYPE = 'redkern-flow-folders-layout';

module.exports = function registerLayout(RED) {
  function Layout(config) {
    RED.nodes.createNode(this, config);
  }

  RED.nodes.registerType(TYPE, Layout);
};
