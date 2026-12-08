'use strict';

const TAG_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createDefaultLayout() {
  return {
    version: 1,
    maxDepth: 2,
    tabs: {},
    folders: {
      items: {},
      tagCatalog: {}
    }
  };
}

function assertLayout(layout) {
  if (!layout || typeof layout !== 'object' || Array.isArray(layout) || layout.version !== 1) {
    throw Object.assign(new Error('Layout must be an object with version 1'), { code: 'LAYOUT_INVALID' });
  }
  if (!Number.isInteger(layout.maxDepth) || layout.maxDepth < 1 || layout.maxDepth > 3) {
    throw Object.assign(new Error('Layout maxDepth must be an integer from 1 to 3'), { code: 'LAYOUT_INVALID' });
  }
  if (!layout.tabs || typeof layout.tabs !== 'object' || Array.isArray(layout.tabs)
    || !layout.folders || typeof layout.folders !== 'object' || Array.isArray(layout.folders)
    || !layout.folders.items || typeof layout.folders.items !== 'object' || Array.isArray(layout.folders.items)
    || !layout.folders.tagCatalog || typeof layout.folders.tagCatalog !== 'object' || Array.isArray(layout.folders.tagCatalog)) {
    throw Object.assign(new Error('Layout tabs, folders.items, and folders.tagCatalog must be objects'), { code: 'LAYOUT_INVALID' });
  }
  return layout;
}

function validateFolderPath(path, maxDepth) {
  if (typeof path !== 'string' || path.length === 0) {
    throw Object.assign(new Error('Folder path is required'), { code: 'FOLDER_PATH_INVALID' });
  }
  const segments = path.split('/');
  if (segments.length > maxDepth || segments.some((segment) => segment.length < 1 || segment.length > 40 || segment.includes('/'))) {
    throw Object.assign(new Error(`Folder path must have 1-${maxDepth} segments of 1-40 characters`), { code: 'FOLDER_PATH_INVALID' });
  }
  return segments;
}

function createFolder(layout, path) {
  assertLayout(layout);
  const segments = validateFolderPath(path, layout.maxDepth);
  const next = clone(layout);
  let current = '';
  for (const segment of segments) {
    current = current ? `${current}/${segment}` : segment;
    if (!Object.hasOwn(next.folders.items, current)) next.folders.items[current] = {};
  }
  return next;
}

function assignTab(layout, tabId, folderPath) {
  assertLayout(layout);
  if (typeof tabId !== 'string' || tabId.length === 0) {
    throw Object.assign(new Error('Tab ID is required'), { code: 'TAB_ID_INVALID' });
  }
  if (folderPath !== '' && folderPath !== null && folderPath !== undefined) {
    validateFolderPath(folderPath, layout.maxDepth);
    if (!Object.hasOwn(layout.folders.items, folderPath)) {
      throw Object.assign(new Error(`Unknown folder: ${folderPath}`), { code: 'FOLDER_NOT_FOUND' });
    }
  }

  const next = clone(layout);
  const entry = next.tabs[tabId] || {};
  if (folderPath === '' || folderPath === null || folderPath === undefined) {
    delete entry.path;
  } else {
    entry.path = folderPath;
  }
  if (Object.keys(entry).length) next.tabs[tabId] = entry;
  else delete next.tabs[tabId];
  return next;
}

function setTabMetadata(layout, tabId, metadata) {
  assertLayout(layout);
  if (typeof tabId !== 'string' || tabId.length === 0 || !metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw Object.assign(new Error('Tab ID and metadata are required'), { code: 'TAB_METADATA_INVALID' });
  }
  const tags = metadata.tags === undefined ? (layout.tabs[tabId]?.tags || []) : metadata.tags;
  const existingTags = new Set(layout.tabs[tabId]?.tags || []);
  if (!Array.isArray(tags) || tags.length > 10
    || tags.some((tag) => typeof tag !== 'string' || !TAG_ID.test(tag))
    || new Set(tags).size !== tags.length
    || tags.some((tag) => !Object.hasOwn(layout.folders.tagCatalog, tag) && !existingTags.has(tag))) {
    throw Object.assign(new Error('Tags must be unique catalog IDs, up to 10'), { code: 'TAB_TAGS_INVALID' });
  }
  if (metadata.owner !== undefined && (typeof metadata.owner !== 'string' || metadata.owner.length > 64)) {
    throw Object.assign(new Error('Owner must be a string up to 64 characters'), { code: 'TAB_OWNER_INVALID' });
  }
  if (metadata.runbook !== undefined && metadata.runbook !== '') {
    try {
      if (new URL(metadata.runbook).protocol !== 'https:') throw new Error('URL must use https');
    } catch {
      throw Object.assign(new Error('Runbook must be a valid https URL'), { code: 'TAB_RUNBOOK_INVALID' });
    }
  }

  const next = clone(layout);
  const entry = next.tabs[tabId] || {};
  if (metadata.tags !== undefined) {
    if (tags.length) entry.tags = [...tags];
    else delete entry.tags;
  }
  if (metadata.owner !== undefined) {
    if (metadata.owner) entry.owner = metadata.owner;
    else delete entry.owner;
  }
  if (metadata.runbook !== undefined) {
    if (metadata.runbook) entry.runbook = metadata.runbook;
    else delete entry.runbook;
  }
  if (Object.keys(entry).length) next.tabs[tabId] = entry;
  else delete next.tabs[tabId];
  return next;
}

function setCatalogTag(layout, id, label) {
  assertLayout(layout);
  if (typeof id !== 'string' || !TAG_ID.test(id)) {
    throw Object.assign(new Error('Tag ID is invalid'), { code: 'TAG_ID_INVALID' });
  }
  if (typeof label !== 'string' || label.length < 1 || label.length > 64) {
    throw Object.assign(new Error('Tag label must contain 1-64 characters'), { code: 'TAG_LABEL_INVALID' });
  }
  const next = clone(layout);
  next.folders.tagCatalog[id] = label;
  return next;
}

function removeCatalogTag(layout, id) {
  assertLayout(layout);
  if (!Object.hasOwn(layout.folders.tagCatalog, id)) {
    throw Object.assign(new Error(`Unknown tag: ${id}`), { code: 'TAG_NOT_FOUND' });
  }
  if (Object.values(layout.tabs).some((entry) => Array.isArray(entry.tags) && entry.tags.includes(id))) {
    throw Object.assign(new Error(`Tag is in use: ${id}`), { code: 'TAG_IN_USE' });
  }
  const next = clone(layout);
  delete next.folders.tagCatalog[id];
  return next;
}

function pruneTabs(layout, tabIds) {
  assertLayout(layout);
  const present = new Set(tabIds);
  const next = clone(layout);
  let removed = 0;
  for (const id of Object.keys(next.tabs)) {
    if (!present.has(id)) {
      delete next.tabs[id];
      removed += 1;
    }
  }
  return { layout: next, removed };
}

function renameFolder(layout, oldPath, newPath) {
  assertLayout(layout);
  validateFolderPath(oldPath, layout.maxDepth);
  validateFolderPath(newPath, layout.maxDepth);
  if (!Object.hasOwn(layout.folders.items, oldPath)) {
    throw Object.assign(new Error(`Unknown folder: ${oldPath}`), { code: 'FOLDER_NOT_FOUND' });
  }
  if (oldPath !== newPath && Object.hasOwn(layout.folders.items, newPath)) {
    throw Object.assign(new Error(`Folder already exists: ${newPath}`), { code: 'FOLDER_EXISTS' });
  }

  const next = clone(layout);
  const prefix = oldPath + '/';
  const replacements = {};
  for (const path of Object.keys(next.folders.items)) {
    if (path === oldPath || path.startsWith(prefix)) {
      const suffix = path === oldPath ? '' : path.slice(oldPath.length);
      replacements[path] = newPath + suffix;
    }
  }
  for (const [old, metadata] of Object.entries(next.folders.items)) {
    if (Object.hasOwn(replacements, old)) {
      delete next.folders.items[old];
      next.folders.items[replacements[old]] = metadata;
    }
  }
  for (const [tabId, metadata] of Object.entries(next.tabs)) {
    if (typeof metadata.path === 'string' && (metadata.path === oldPath || metadata.path.startsWith(prefix))) {
      metadata.path = replacements[metadata.path] || newPath;
    }
  }
  return next;
}

function deleteFolder(layout, folderPath) {
  assertLayout(layout);
  validateFolderPath(folderPath, layout.maxDepth);
  if (!Object.hasOwn(layout.folders.items, folderPath)) {
    throw Object.assign(new Error(`Unknown folder: ${folderPath}`), { code: 'FOLDER_NOT_FOUND' });
  }
  const next = clone(layout);
  const segments = folderPath.split('/');
  segments.pop();
  const parentPath = segments.join('/');
  const prefix = folderPath + '/';
  for (const path of Object.keys(next.folders.items)) {
    if (path === folderPath || path.startsWith(prefix)) delete next.folders.items[path];
  }
  for (const [tabId, metadata] of Object.entries(next.tabs)) {
    if (typeof metadata.path === 'string' && (metadata.path === folderPath || metadata.path.startsWith(prefix))) {
      const suffix = metadata.path.slice(folderPath.length).replace(/^\//, '');
      if (parentPath && suffix) metadata.path = parentPath + '/' + suffix;
      else if (parentPath) metadata.path = parentPath;
      else delete metadata.path;
      if (!Object.keys(metadata).length) delete next.tabs[tabId];
    }
  }
  return next;
}

function setFolderMetadata(layout, folderPath, metadata) {
  assertLayout(layout);
  validateFolderPath(folderPath, layout.maxDepth);
  if (!Object.hasOwn(layout.folders.items, folderPath) || !metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw Object.assign(new Error(`Unknown folder or invalid metadata: ${folderPath}`), { code: 'FOLDER_METADATA_INVALID' });
  }
  if (metadata.color !== undefined && metadata.color !== '' && !/^#[0-9a-fA-F]{6}$/.test(metadata.color)) {
    throw Object.assign(new Error('Folder color must be a 6-digit hex color'), { code: 'FOLDER_COLOR_INVALID' });
  }
  const next = clone(layout);
  next.folders.items[folderPath] = metadata;
  return next;
}

function buildTree(layout, workspaces) {
  assertLayout(layout);
  const root = { name: '', path: '', folders: new Map(), tabs: [] };
  const warnings = [];
  const maxDepth = layout.maxDepth;

  function ensureFolder(path, implicit) {
    const segments = path.split('/');
    let node = root;
    let current = '';
    for (const segment of segments) {
      current = current ? `${current}/${segment}` : segment;
      let child = node.folders.get(segment);
      if (!child) {
        child = {
          name: segment,
          path: current,
          folders: new Map(),
          tabs: [],
          metadata: layout.folders.items[current] || {},
          implicit: implicit && !Object.hasOwn(layout.folders.items, current)
        };
        node.folders.set(segment, child);
      }
      node = child;
    }
    return node;
  }

  for (const path of Object.keys(layout.folders.items)) {
    const visiblePath = path.split('/').slice(0, maxDepth).join('/');
    ensureFolder(visiblePath, false);
  }

  for (const workspace of workspaces) {
    const id = String(workspace.id);
    const metadata = layout.tabs[id] || {};
    const originalPath = typeof metadata.path === 'string' ? metadata.path : '';
    const segments = originalPath ? originalPath.split('/') : [];
    if (segments.length > maxDepth) warnings.push({ type: 'depth', tabId: id, path: originalPath });

    for (const tag of metadata.tags || []) {
      if (!Object.hasOwn(layout.folders.tagCatalog, tag)) warnings.push({ type: 'tag', tabId: id, tag });
    }

    const visiblePath = segments.slice(0, maxDepth).join('/');
    const tab = {
      id,
      label: workspace.label || workspace.name || id,
      disabled: Boolean(workspace.disabled),
      locked: Boolean(workspace.locked),
      metadata,
      path: originalPath
    };
    if (visiblePath) ensureFolder(visiblePath, true).tabs.push(tab);
    else root.tabs.push(tab);
  }

  function sortNode(node) {
    const folders = Array.from(node.folders.values()).sort((a, b) => {
      const order = Number(a.metadata.order || 0) - Number(b.metadata.order || 0);
      return order || a.name.localeCompare(b.name);
    });
    folders.forEach(sortNode);
    node.tabs.sort((a, b) => a.label.localeCompare(b.label));
    node.folders = folders;
  }
  sortNode(root);

  return {
    folders: root.folders,
    unassigned: root.tabs,
    warnings
  };
}

function validateLayout(layout) {
  const errors = [];
  try {
    assertLayout(layout);
  } catch (error) {
    return { errors: [error.message] };
  }

  for (const [path, metadata] of Object.entries(layout.folders.items)) {
    try {
      validateFolderPath(path, 3);
    } catch (error) {
      errors.push(`${path}: ${error.message}`);
    }
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
      errors.push(`${path}: folder metadata must be an object`);
    }
  }
  for (const [id, label] of Object.entries(layout.folders.tagCatalog)) {
    if (!TAG_ID.test(id)) errors.push(`${id}: tag ID is invalid`);
    if (typeof label !== 'string' || label.length > 64) errors.push(`${id}: tag label must be a string up to 64 characters`);
  }
  for (const [tabId, metadata] of Object.entries(layout.tabs)) {
    if (!tabId || !metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
      errors.push(`${tabId || '(empty)'}: tab metadata must be an object`);
      continue;
    }
    if (metadata.path !== undefined) {
      try {
        validateFolderPath(metadata.path, 3);
      } catch (error) {
        errors.push(`${tabId}: ${error.message}`);
      }
    }
    if (metadata.owner !== undefined && (typeof metadata.owner !== 'string' || metadata.owner.length > 64)) {
      errors.push(`${tabId}: owner must be a string up to 64 characters`);
    }
    if (metadata.runbook !== undefined) {
      try {
        if (new URL(metadata.runbook).protocol !== 'https:') errors.push(`${tabId}: runbook must use https`);
      } catch {
        errors.push(`${tabId}: runbook must be a valid https URL`);
      }
    }
    if (metadata.tags !== undefined && (!Array.isArray(metadata.tags) || metadata.tags.length > 10
      || metadata.tags.some((tag) => typeof tag !== 'string' || !TAG_ID.test(tag)))) {
      errors.push(`${tabId}: tags must contain up to 10 valid tag IDs`);
    }
  }
  return { errors };
}

const api = {
  TAG_ID,
  assertLayout,
  assignTab,
  buildTree,
  clone,
  createDefaultLayout,
  createFolder,
  pruneTabs,
  renameFolder,
  deleteFolder,
  setFolderMetadata,
  removeCatalogTag,
  setCatalogTag,
  setTabMetadata,
  validateFolderPath,
  validateLayout
};

if (typeof module === 'object' && module.exports) module.exports = api;
else window.RedkernFlowFoldersLayout = api;
