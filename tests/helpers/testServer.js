import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Поднимает приложение на временной SQLite.
// Переменные окружения выставляются ДО импорта сервера: server/db.js читает
// DM_FORGE_DB на этапе загрузки модуля. Реальная data/dmforge.db не открывается.
export async function createTestServer() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dmforge-test-'));

  process.env.DM_FORGE_DB = path.join(dir, 'test.db');
  process.env.DM_FORGE_BACKUP_DIR = path.join(dir, 'backups');
  process.env.NODE_ENV = 'test';
  process.env.COOKIE_SECURE = 'false';

  const { app } = await import('../../server/index.js');
  const { closeDb } = await import('../../server/db.js');

  return {
    app,
    dir,
    dbPath: process.env.DM_FORGE_DB,
    closeDb,
    cleanup() {
      closeDb();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

// Очевидно вымышленные данные: настоящих паролей и токенов в тестах нет.
export const USER_A = {
  username: 'Master',
  password: 'test-parol-123',
  recoveryPhrase: 'тестовая кодовая фраза',
  recoveryHint: 'тестовая подсказка',
};

export const USER_B = {
  username: 'second-dm',
  password: 'test-parol-456',
  recoveryPhrase: 'вторая тестовая фраза',
  recoveryHint: 'вторая подсказка',
};
