# Changelog

## 1.0.3

- Keep all plugin and config-node editor strings in English regardless of the Node-RED locale.
- Redesign sidebar navigation with a collapsible tree, tag filters, and selected-tab metadata.
- Fix nested-folder focus and quick-switch prefix search.
- Improve sidebar form layout and spacing at narrow widths.

## 1.0.2

- Fix vertical scrolling in the Folders sidebar.
- Improve Ukrainian translations for tab and layout terminology.

## 1.0.1

- Add a packaged example flow demonstrating folder navigation and tab assignments.

## 1.0.0

- Stabilize folder navigation, hierarchy, tab metadata, and grouped-flows migration for Node-RED 4.1 and 5.
- Fix layout change notifications and keep the sidebar synchronized after undo/redo.
- Verify folder focus, folder creation, and grouped-flows migration undo/redo in isolated Node-RED 4.1.15 and 5.0.10 acceptance.

## 1.0.0-rc.2

- Prevent recursive focus updates when Node-RED emits workspace changes during tab visibility updates.
- Keep quick-picker keyboard events within the dialog and avoid reactivating the selected tab.
- Verify folder focus, fuzzy navigation, grouped-flows migration undo/redo, and deploy/reload persistence on Node-RED 5.

## 1.0.0-rc.1

- Release-candidate validation for 180-tab workspaces, packed-package installation, and Node-RED 4.1/5 smoke coverage.
- Promote the beta folder interactions without changing the public layout contract.

## 1.0.0-beta.1

- Add folder rename, delete, color metadata, drag-and-drop assignment, and parent-folder focus.
- Add quick switch/next/prev/clear-focus actions.
- Add grouped-flows layout import.
- Preserve undo/redo and deploy persistence for sidebar layout operations.

## 1.0.0-alpha.1

- Add the `redkern-flow-folders-layout` config node and public layout model.
- Add the Folders sidebar with folder tree navigation and tab assignment.
- Add managed tag catalog entries, tab owner/runbook metadata, search, and tag/owner filters.
- Preserve layout metadata in `flows.json` without modifying Node-RED tab-bar DOM or flow transport.
