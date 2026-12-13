import { createLocalStore } from './local-file.js';
import { createNoneStore } from './none.js';
import { createSupabaseStore } from './supabase-storage.js';

// Общий интерфейс хранилища снапшотов SQLite:
//   mode                                — строка для health и логов
//   downloadTo(targetPath)              — { ok, downloaded, reason? }
//   uploadFrom(sourcePath)              — { ok, reason? }
//   health()                            — 'ok' | 'degraded' | 'disabled'
export const PERSISTENCE_MODES = ['none', 'local', 'supabase'];

export function createSnapshotStore(env = process.env) {
  const mode = String(env.PERSISTENCE || 'none').trim().toLowerCase();

  if (mode === 'none') return createNoneStore();

  if (mode === 'local') {
    return createLocalStore({
      dir: env.LOCAL_SNAPSHOT_DIR || '.tmp/snapshots',
      objectName: env.LOCAL_SNAPSHOT_OBJECT || 'latest.db',
    });
  }

  if (mode === 'supabase') {
    return createSupabaseStore({
      url: env.SUPABASE_URL,
      key: env.SUPABASE_SERVICE_ROLE_KEY,
      bucket: env.SUPABASE_BUCKET,
      object: env.SUPABASE_DB_OBJECT || 'dmforge/latest.db',
    });
  }

  throw new Error(
    `Неизвестный PERSISTENCE: "${mode}". Допустимо: ${PERSISTENCE_MODES.join(', ')}`,
  );
}
