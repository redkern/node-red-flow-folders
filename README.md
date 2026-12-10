# @redkern/node-red-flow-folders

Folder-based navigation for large Node-RED workspaces. The palette stores layout metadata in a single
`redkern-flow-folders-layout` config node in `flows.json`; it uses the stable sidebar API and does not patch the
editor's tab bar or flow transport.

## Requirements

- Node.js 22, 24, or 26+
- Node-RED 4.1.x or 5.x

## Install

```sh
npm install @redkern/node-red-flow-folders
```

Restart Node-RED, open the **Folders** sidebar, and create a layout node. Organize tabs in the collapsible folder tree,
filter by tags or owner, and inspect the active tab's metadata in the sidebar. Changes are saved with the normal
Node-RED deploy workflow.
The plugin and config-node editor interface stays in English regardless of the Node-RED locale.

## Example

Import **Folder navigation** from the Node-RED Examples menu to see a two-level folder layout with tabs assigned to
**Getting Started** and **Operations/Monitoring**.

## Editor actions

The action menu exposes `redkern-flow-folders:switch`, `:next`, `:prev`, `:clear-focus`, and `:assign`. The switch
action opens a searchable picker with folder paths. Bind keyboard shortcuts through the Node-RED keyboard settings;
the palette does not claim default shortcuts.

Folder focus temporarily hides tabs outside the selected folder and restores their prior hidden state when cleared.
It is disabled while the legacy `grouped-flows` plugin is present because both plugins control tab visibility.

## Layout contract

The public version 1 layout schema is in [`schema/layout.schema.json`](schema/layout.schema.json). Its `tabs` map is
keyed by workspace ID; folder metadata and the shared tag catalog are stored under `folders`.

## Development

```sh
npm test
npm run check:editor
```

The palette is in release candidate 2. Tab import/export and keyboard shortcut keybindings remain for later releases.

## Security

Report vulnerabilities through GitHub Private Vulnerability Reporting or privately to
[security@redkern.com](mailto:security@redkern.com). Do not open a public issue for an unpatched vulnerability.
