import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import Database from 'better-sqlite3';
import { runMigrations, finalizeLegacyTransfer } from './migrations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const dbPath = process.env.DM_FORGE_DB || path.join(dataDir, 'dmforge.db');
export const ITEM_TYPES = ['npc', 'event', 'loot', 'encounter'];
export const RULESETS = ['5e', '5.5'];
export const SORTS = ['created_desc', 'created_asc', 'title'];

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

await runMigrations(db, {
  backupDir:
    process.env.DM_FORGE_BACKUP_DIR || path.resolve(__dirname, '..', 'backups'),
});

const countUsersStmt = db.prepare('SELECT COUNT(*) AS count FROM users');
const selectUserByUsername = db.prepare(
  `SELECT id, username, password_hash AS passwordHash,
          recovery_phrase_hash AS recoveryPhraseHash,
          recovery_hint AS recoveryHint,
          display_name AS displayName, created_at AS createdAt
   FROM users WHERE username = ?`
);
const selectUserById = db.prepare(
  `SELECT id, username, display_name AS displayName, created_at AS createdAt
   FROM users WHERE id = ?`
);
const insertUserStmt = db.prepare(
  `INSERT INTO users
    (id, username, password_hash, recovery_phrase_hash, recovery_hint, display_name, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?)`
);
const updatePasswordStmt = db.prepare(
  'UPDATE users SET password_hash = ? WHERE id = ?'
);

const insertSessionStmt = db.prepare(
  'INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
);
const selectSessionStmt = db.prepare(
  `SELECT s.id AS sessionId, s.expires_at AS expiresAt,
          u.id AS id, u.username AS username,
          u.display_name AS displayName, u.created_at AS createdAt
   FROM sessions s
   JOIN users u ON u.id = s.user_id
   WHERE s.id = ?`
);
const deleteSessionStmt = db.prepare('DELETE FROM sessions WHERE id = ?');
const deleteUserSessionsStmt = db.prepare('DELETE FROM sessions WHERE user_id = ?');

const selectAll = db.prepare(
  `SELECT id, type, ruleset, title, subtitle, content, created_at AS createdAt
   FROM items
   WHERE user_id = ?
   ORDER BY created_at DESC`
);
const selectByType = db.prepare(
  `SELECT id, type, ruleset, title, subtitle, content, created_at AS createdAt
   FROM items
   WHERE user_id = ? AND type = ?
   ORDER BY created_at DESC`
);
const selectOne = db.prepare(
  `SELECT id, type, ruleset, title, subtitle, content, created_at AS createdAt
   FROM items WHERE id = ? AND user_id = ?`
);
const insertStmt = db.prepare(
  `INSERT INTO items (id, type, ruleset, title, subtitle, content, created_at, user_id)
   VALUES (@id, @type, @ruleset, @title, @subtitle, @content, @createdAt, @userId)`
);
const updateStmt = db.prepare(
  'UPDATE items SET title = ?, content = ? WHERE id = ? AND user_id = ?'
);
const deleteStmt = db.prepare('DELETE FROM items WHERE id = ? AND user_id = ?');

const selectSettings = db.prepare(
  'SELECT key, value FROM user_settings WHERE user_id = ?'
);
const upsertSetting = db.prepare(
  `INSERT INTO user_settings (user_id, key, value) VALUES (?, ?, ?)
   ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value`
);

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName ?? null,
    createdAt: row.createdAt,
  };
}

function rowToItem(row) {
  return {
    id: row.id,
    type: row.type,
    ruleset: row.ruleset,
    title: row.title,
    subtitle: row.subtitle ?? '',
    content: JSON.parse(row.content),
    createdAt: row.createdAt,
  };
}

function baseItems(userId, type = null) {
  const rows = type ? selectByType.all(userId, type) : selectAll.all(userId);
  return rows.map(rowToItem);
}

export function countUsers() {
  return countUsersStmt.get().count;
}

export function findUserForAuth(username) {
  return selectUserByUsername.get(username) ?? null;
}

export function getUserById(id) {
  const row = selectUserById.get(id);
  return row ? publicUser(row) : null;
}

export function createUserWithSession({
  username,
  passwordHash,
  recoveryPhraseHash,
  recoveryHint,
  displayName = null,
  session,
}) {
  const tx = db.transaction((data) => {
    const usersCount = countUsersStmt.get().count;
    const version = db.pragma('user_version', { simple: true });
    if (usersCount > 0 && version < 2) {
      throw new Error('Схема авторизации не завершена: остались данные без владельца');
    }

    const id = randomUUID();
    const createdAt = new Date().toISOString();
    insertUserStmt.run(
      id,
      data.username,
      data.passwordHash,
      data.recoveryPhraseHash,
      data.recoveryHint,
      data.displayName ?? null,
      createdAt
    );

    if (usersCount === 0 && version < 2) {
      finalizeLegacyTransfer(db, id);
    }

    insertSessionStmt.run(
      data.session.id,
      id,
      data.session.createdAt,
      data.session.expiresAt
    );

    return {
      id,
      username: data.username,
      displayName: data.displayName ?? null,
      createdAt,
    };
  });

  return tx.immediate({
    username,
    passwordHash,
    recoveryPhraseHash,
    recoveryHint,
    displayName,
    session,
  });
}

export function insertSession({ id, userId, createdAt, expiresAt }) {
  insertSessionStmt.run(id, userId, createdAt, expiresAt);
}

export function findSessionUser(sessionId) {
  const row = selectSessionStmt.get(sessionId);
  if (!row) return null;
  if (Date.parse(row.expiresAt) <= Date.now()) {
    deleteSessionStmt.run(sessionId);
    return null;
  }
  return {
    sessionId: row.sessionId,
    expiresAt: row.expiresAt,
    user: publicUser(row),
  };
}

export function deleteSession(sessionId) {
  return deleteSessionStmt.run(sessionId).changes > 0;
}

export function deleteUserSessions(userId) {
  return deleteUserSessionsStmt.run(userId).changes;
}

export function resetUserPassword(userId, passwordHash) {
  const tx = db.transaction(() => {
    updatePasswordStmt.run(passwordHash, userId);
    deleteUserSessionsStmt.run(userId);
  });
  tx.immediate();
}

export function listItems({
  userId,
  type = null,
  q = null,
  limit = 100,
  offset = 0,
  sort = 'created_desc',
} = {}) {
  let items = baseItems(userId, type);

  if (q) {
    const needle = q.toLocaleLowerCase('ru');
    items = items.filter((item) => item.title.toLocaleLowerCase('ru').includes(needle));
  }

  if (sort === 'created_asc') {
    items.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  } else if (sort === 'title') {
    items.sort(
      (a, b) =>
        a.title.localeCompare(b.title, 'ru', { sensitivity: 'base' }) ||
        String(b.createdAt).localeCompare(String(a.createdAt))
    );
  } else {
    items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  const total = items.length;
  const page = items.slice(offset, offset + limit);
  return { items: page, total, limit, offset };
}

export function getItem(userId, id) {
  const row = selectOne.get(id, userId);
  return row ? rowToItem(row) : null;
}

export function insertItem(item) {
  insertStmt.run({
    id: item.id,
    type: item.type,
    ruleset: item.ruleset,
    title: item.title,
    subtitle: item.subtitle ?? '',
    content: JSON.stringify(item.content),
    createdAt: item.createdAt,
    userId: item.userId,
  });
  return item;
}

export function createItem(userId, item) {
  const stored = {
    id: randomUUID(),
    type: item.type,
    ruleset: item.ruleset,
    title: item.title.trim(),
    subtitle: (item.subtitle ?? '').trim(),
    content: item.content,
    createdAt: new Date().toISOString(),
    userId,
  };
  return insertItem(stored);
}

export function updateItem(userId, id, { title, note } = {}) {
  const current = getItem(userId, id);
  if (!current) return null;
  const content = { ...(current.content ?? {}) };
  const nextTitle = title ?? current.title;
  if (note !== undefined) content.note = note;
  content.title = nextTitle;
  updateStmt.run(nextTitle, JSON.stringify(content), id, userId);
  return getItem(userId, id);
}

export function copyItem(userId, id) {
  const current = getItem(userId, id);
  if (!current) return null;
  const suffix = ' (копия)';
  const maxBase = 200 - suffix.length;
  const base = current.title.length > maxBase ? current.title.slice(0, maxBase) : current.title;
  const title = `${base}${suffix}`;
  const content = JSON.parse(JSON.stringify(current.content ?? {}));
  content.title = title;
  const copy = {
    id: randomUUID(),
    type: current.type,
    ruleset: current.ruleset,
    title,
    subtitle: current.subtitle,
    content,
    createdAt: new Date().toISOString(),
    userId,
  };
  return insertItem(copy);
}

export function deleteItem(userId, id) {
  return deleteStmt.run(id, userId).changes > 0;
}

export function readSettings(userId) {
  const result = {};
  for (const row of selectSettings.all(userId)) {
    try {
      result[row.key] = JSON.parse(row.value);
    } catch {
      result[row.key] = row.value;
    }
  }
  return result;
}

export function writeSettings(userId, settings) {
  const tx = db.transaction((entries) => {
    for (const [key, value] of entries) {
      upsertSetting.run(userId, key, JSON.stringify(value));
    }
  });
  tx(Object.entries(settings));
}

export function exportCollection(userId) {
  const items = baseItems(userId);
  items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return items;
}

export function countItems(userId) {
  return db
    .prepare('SELECT COUNT(*) AS count FROM items WHERE user_id = ?')
    .get(userId).count;
}

// Закрывает соединение. Нужно тестам, чтобы временный файл БД можно было удалить.
export function closeDb() {
  if (db.open) db.close();
}
