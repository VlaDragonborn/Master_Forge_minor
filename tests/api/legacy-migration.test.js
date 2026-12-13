import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

// Проверка 12: старая БД версии v1 (без user_id и без авторизации).
// Работаем только на временной копии — реальная data/dmforge.db не участвует.

const LEGACY_ITEMS = [
  {
    id: 'legacy-npc-1',
    type: 'npc',
    ruleset: '5e',
    title: 'Старый NPC',
    subtitle: 'лес · уровень 3',
    content: {
      type: 'npc',
      typeLabel: 'NPC',
      ruleset: '5e',
      title: 'Старый NPC',
      sections: [{ label: 'Внешность', text: 'Худой, в плаще.' }],
    },
    createdAt: '2026-11-01T10:00:00.000Z',
  },
  {
    id: 'legacy-loot-1',
    type: 'loot',
    ruleset: '5e',
    title: 'Старый лут',
    subtitle: 'пещера · уровень 2',
    content: {
      type: 'loot',
      typeLabel: 'Лут',
      ruleset: '5e',
      title: 'Старый лут',
      sections: [{ label: 'Содержимое', items: ['верёвка — обычный, 1 gp'] }],
    },
    createdAt: '2026-11-02T10:00:00.000Z',
  },
];

const LEGACY_SETTINGS = { tone: 'gloomy', level: 4 };

let dir;
let dbPath;
let backupDir;
let app;
let closeDb;

const readMeta = () => {
  const db = new Database(dbPath, { readonly: true, fileMustExist: true });
  try {
    return {
      version: db.pragma('user_version', { simple: true }),
      integrity: db.pragma('integrity_check', { simple: true }),
      items: db.prepare('SELECT COUNT(*) AS count FROM items').get().count,
      hasSettings: Boolean(
        db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='settings'").get(),
      ),
      userSettings: db.prepare('SELECT key, value FROM user_settings').all(),
    };
  } finally {
    db.close();
  }
};

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dmforge-legacy-'));
  dbPath = path.join(dir, 'legacy.db');
  backupDir = path.join(dir, 'backups');

  const legacy = new Database(dbPath);
  legacy.exec(`
    CREATE TABLE items (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      ruleset TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  const insertItem = legacy.prepare(
    'INSERT INTO items (id, type, ruleset, title, subtitle, content, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  for (const item of LEGACY_ITEMS) {
    insertItem.run(
      item.id,
      item.type,
      item.ruleset,
      item.title,
      item.subtitle,
      JSON.stringify(item.content),
      item.createdAt,
    );
  }
  legacy
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
    .run('params', JSON.stringify(LEGACY_SETTINGS));
  legacy.close();

  process.env.DM_FORGE_DB = dbPath;
  process.env.DM_FORGE_BACKUP_DIR = backupDir;
  process.env.NODE_ENV = 'test';
  process.env.COOKIE_SECURE = 'false';

  ({ app } = await import('../../server/index.js'));
  ({ closeDb } = await import('../../server/db.js'));
});

afterAll(() => {
  closeDb();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('12. миграция старой БД', () => {
  it('до первого пользователя: схема v1, данные на месте, backup создан', () => {
    const meta = readMeta();
    expect(meta.version).toBe(1);
    expect(meta.items).toBe(LEGACY_ITEMS.length);
    expect(meta.hasSettings).toBe(true);
    expect(meta.integrity).toBe('ok');

    const backups = fs.existsSync(backupDir) ? fs.readdirSync(backupDir) : [];
    expect(backups.some((name) => name.includes('pre-auth') && name.endsWith('.db'))).toBe(true);
  });

  it('первый пользователь получает старые карточки и настройки', async () => {
    const agent = request.agent(app);
    const registered = await agent.post('/api/auth/register').send({
      username: 'pervyy-master',
      password: 'test-parol-777',
      recoveryPhrase: 'staraya kodovaya fraza',
      recoveryHint: 'staraya podskazka',
    });
    expect(registered.status).toBe(201);

    const list = await agent.get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(LEGACY_ITEMS.length);
    expect(list.body.items.map((item) => item.id).sort()).toEqual(
      LEGACY_ITEMS.map((item) => item.id).sort(),
    );
    // Содержимое не исказилось при пересоздании таблицы.
    const loot = list.body.items.find((item) => item.id === 'legacy-loot-1');
    expect(loot.content).toEqual(LEGACY_ITEMS[1].content);

    const settings = await agent.get('/api/settings');
    expect(settings.status).toBe(200);
    expect(settings.body.settings.params).toEqual(LEGACY_SETTINGS);
  });

  it('после переноса: схема v2, таблица settings удалена, integrity ok', () => {
    const meta = readMeta();
    expect(meta.version).toBe(2);
    expect(meta.items).toBe(LEGACY_ITEMS.length);
    expect(meta.hasSettings).toBe(false);
    expect(meta.integrity).toBe('ok');
    expect(meta.userSettings).toHaveLength(1);
    expect(meta.userSettings[0].key).toBe('params');
  });

  it('второй пользователь не получает чужих старых карточек', async () => {
    const second = request.agent(app);
    const registered = await second.post('/api/auth/register').send({
      username: 'vtoroy-master',
      password: 'test-parol-888',
      recoveryPhrase: 'vtoraya kodovaya fraza',
      recoveryHint: 'vtoraya podskazka',
    });
    expect(registered.status).toBe(201);

    const list = await second.get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body.items).toEqual([]);
  });
});
