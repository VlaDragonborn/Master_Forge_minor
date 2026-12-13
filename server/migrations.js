import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import Database from 'better-sqlite3';

const AUTH_TABLES = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    recovery_phrase_hash TEXT NOT NULL,
    recovery_hint TEXT NOT NULL,
    display_name TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_settings (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (user_id, key)
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`;

function hasTable(db, name) {
  return Boolean(
    db
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(name)
  );
}

function hasColumn(db, table, column) {
  return db
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .some((row) => row.name === column);
}

function countRows(db, table) {
  if (!hasTable(db, table)) return 0;
  return db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
}

function assertIntegrity(db, stage) {
  const foreignKeys = db.pragma('foreign_key_check');
  if (foreignKeys.length > 0) {
    throw new Error(`Нарушение внешних ключей (${stage})`);
  }
  const integrity = db.pragma('integrity_check');
  if (!(integrity.length === 1 && integrity[0].integrity_check === 'ok')) {
    throw new Error(`PRAGMA integrity_check не прошёл (${stage})`);
  }
}

function backupName(label) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `dmforge-${label}-${stamp}-${randomBytes(2).toString('hex')}.db`;
}

export async function backupDatabase(db, backupDir, label) {
  fs.mkdirSync(backupDir, { recursive: true });
  const destination = path.join(backupDir, backupName(label));

  await db.backup(destination);

  const backup = new Database(destination, { readonly: true, fileMustExist: true });
  try {
    const integrity = backup.pragma('integrity_check', { simple: true });
    if (integrity !== 'ok') {
      throw new Error(`Резервная копия повреждена: ${destination}`);
    }
  } finally {
    backup.close();
  }

  for (const suffix of ['-wal', '-shm']) {
    try {
      fs.rmSync(`${destination}${suffix}`, { force: true });
    } catch {
      // sidecar-файлы не нужны для восстановления
    }
  }

  console.log(`[db] резервная копия: ${destination}`);
  return destination;
}

function migrateV1(db) {
  const beforeItems = countRows(db, 'items');
  const beforeSettings = countRows(db, 'settings');

  const tx = db.transaction(() => {
    db.exec(AUTH_TABLES);

    if (!hasTable(db, 'items')) {
      db.exec(`
        CREATE TABLE items (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          ruleset TEXT NOT NULL,
          title TEXT NOT NULL,
          subtitle TEXT,
          content TEXT NOT NULL,
          created_at TEXT NOT NULL,
          user_id TEXT REFERENCES users(id)
        );
      `);
    } else if (!hasColumn(db, 'items', 'user_id')) {
      db.exec('ALTER TABLE items ADD COLUMN user_id TEXT REFERENCES users(id)');
    }

    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_items_user_created
        ON items(user_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_items_user_type
        ON items(user_id, type, created_at DESC);
    `);

    db.pragma('user_version = 1');
    assertIntegrity(db, 'v1');
  });

  tx.immediate();
  console.log(
    `[db] схема v1: items=${beforeItems}, settings=${beforeSettings}, users=${countRows(db, 'users')}`
  );
}

export function finalizeLegacyTransfer(db, userId) {
  const beforeItems = countRows(db, 'items');
  const currentVersion = db.pragma('user_version', { simple: true });

  if (currentVersion >= 2) return;

  if (typeof userId !== 'string' || userId.length === 0) {
    throw new Error('Не передан владелец старых карточек');
  }

  db.prepare('UPDATE items SET user_id = ? WHERE user_id IS NULL').run(userId);

  const unowned = db
    .prepare('SELECT COUNT(*) AS count FROM items WHERE user_id IS NULL')
    .get().count;
  if (unowned !== 0) {
    throw new Error(`После переноса осталось карточек без владельца: ${unowned}`);
  }

  if (countRows(db, 'items') !== beforeItems) {
    throw new Error('Количество карточек изменилось во время переноса');
  }

  if (hasTable(db, 'settings')) {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const upsert = db.prepare(
      `INSERT INTO user_settings (user_id, key, value) VALUES (?, ?, ?)
       ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value`
    );
    for (const row of rows) {
      upsert.run(userId, row.key, row.value);
    }
  }

  db.exec(`
    DROP INDEX IF EXISTS idx_items_created_at;
    DROP INDEX IF EXISTS idx_items_type;
    DROP INDEX IF EXISTS idx_items_user_created;
    DROP INDEX IF EXISTS idx_items_user_type;

    ALTER TABLE items RENAME TO items_legacy;

    CREATE TABLE items (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      ruleset TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id)
    );

    INSERT INTO items (id, type, ruleset, title, subtitle, content, created_at, user_id)
    SELECT id, type, ruleset, title, subtitle, content, created_at, user_id
    FROM items_legacy;

    DROP TABLE items_legacy;

    CREATE INDEX idx_items_user_created
      ON items(user_id, created_at DESC);
    CREATE INDEX idx_items_user_type
      ON items(user_id, type, created_at DESC);
  `);

  if (countRows(db, 'items') !== beforeItems) {
    throw new Error('Количество карточек изменилось после пересоздания items');
  }

  const stillUnowned = db
    .prepare('SELECT COUNT(*) AS count FROM items WHERE user_id IS NULL')
    .get().count;
  if (stillUnowned !== 0) {
    throw new Error(`После пересоздания items осталось карточек без владельца: ${stillUnowned}`);
  }

  db.exec('DROP TABLE IF EXISTS settings');
  db.pragma('user_version = 2');
  assertIntegrity(db, 'v2');
  console.log(`[db] схема v2: старые карточки и настройки переданы пользователю ${userId}`);
}

export async function runMigrations(db, { backupDir } = {}) {
  const dir = backupDir || path.resolve(process.cwd(), 'backups');
  let version = db.pragma('user_version', { simple: true });

  if (version < 1) {
    const oldData = hasTable(db, 'items') || hasTable(db, 'settings');
    if (oldData) {
      await backupDatabase(db, dir, 'pre-auth');
    }
    migrateV1(db);
    version = db.pragma('user_version', { simple: true });
  }

  if (version < 2) {
    const users = countRows(db, 'users');
    if (users > 0) {
      const oldest = db
        .prepare('SELECT id FROM users ORDER BY created_at ASC, id ASC LIMIT 1')
        .get();
      if (!oldest) throw new Error('Не найден пользователь для переноса старых данных');
      await backupDatabase(db, dir, 'pre-finalize');
      const tx = db.transaction(() => finalizeLegacyTransfer(db, oldest.id));
      tx.immediate();
    } else {
      console.log('[db] схема v1: ждём первого пользователя для переноса старых карточек');
    }
  }

  const now = new Date().toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);

  return {
    version: db.pragma('user_version', { simple: true }),
    users: countRows(db, 'users'),
    items: countRows(db, 'items'),
    settings: countRows(db, 'user_settings'),
  };
}
