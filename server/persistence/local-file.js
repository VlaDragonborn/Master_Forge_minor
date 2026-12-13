import fs from 'node:fs';
import path from 'node:path';

// Локальное хранилище снапшотов: папка вместо облака.
// Нужно для проверки прод-режима без Supabase и для тестов.
const MAX_VERSIONS = 5;

function pruneVersions(dir) {
  const versions = fs
    .readdirSync(dir)
    .filter((name) => name.startsWith('snapshot-') && name.endsWith('.db'))
    .sort();
  for (const name of versions.slice(0, Math.max(0, versions.length - MAX_VERSIONS))) {
    fs.rmSync(path.join(dir, name), { force: true });
  }
}

export function createLocalStore({ dir, objectName = 'latest.db' } = {}) {
  if (!dir) throw new Error('local-хранилищу нужен каталог (LOCAL_SNAPSHOT_DIR)');

  const latestPath = path.join(dir, objectName);

  return {
    mode: 'local',

    async downloadTo(targetPath) {
      if (!fs.existsSync(latestPath)) return { ok: true, downloaded: false };
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.copyFileSync(latestPath, targetPath);
      return { ok: true, downloaded: true };
    },

    async uploadFrom(sourcePath) {
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(sourcePath, latestPath);

      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      fs.copyFileSync(sourcePath, path.join(dir, `snapshot-${stamp}.db`));
      pruneVersions(dir);

      return { ok: true };
    },

    async health() {
      try {
        fs.mkdirSync(dir, { recursive: true });
        return 'ok';
      } catch {
        return 'degraded';
      }
    },

    // Для тестов и диагностики.
    get latestPath() {
      return latestPath;
    },
  };
}
