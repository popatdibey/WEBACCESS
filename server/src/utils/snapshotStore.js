import fs from 'fs';
import path from 'path';

function getSnapshotDir() {
  if (process.env.WEBACCESS_SNAPSHOT_DIR) {
    return path.resolve(process.env.WEBACCESS_SNAPSHOT_DIR);
  }
  if (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID) {
    return path.resolve(process.cwd(), '.data', `snapshots-test-${process.env.JEST_WORKER_ID || '1'}`);
  }
  return path.resolve(process.cwd(), '.data', 'snapshots');
}

function getSafeSnapshotPath(pageId) {
  if (typeof pageId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(pageId)) {
    throw new Error('Invalid pageId for snapshot storage');
  }
  const snapshotDir = getSnapshotDir();
  const resolved = path.resolve(snapshotDir, `${pageId}.html`);
  if (!resolved.startsWith(snapshotDir + path.sep)) {
    throw new Error('Snapshot path escapes confinement directory');
  }
  return { snapshotDir, resolved };
}

export function savePageSnapshot(pageId, html) {
  const { snapshotDir, resolved } = getSafeSnapshotPath(pageId);
  if (!fs.existsSync(snapshotDir)) {
    fs.mkdirSync(snapshotDir, { recursive: true });
  }
  fs.writeFileSync(resolved, typeof html === 'string' ? html : '', 'utf8');
  return resolved;
}

export function readPageSnapshot(pageId) {
  const { resolved } = getSafeSnapshotPath(pageId);
  if (!fs.existsSync(resolved)) {
    return null;
  }
  return fs.readFileSync(resolved, 'utf8');
}
