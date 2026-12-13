import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Единый источник настроек из окружения: пути, адрес и флаги.
// Читается и сервером, и точкой входа, чтобы они не расходились.

const here = path.dirname(fileURLToPath(import.meta.url));

export const rootDir = path.resolve(here, '..');
export const dataDir = path.join(rootDir, 'data');
export const dbPath = process.env.DM_FORGE_DB || path.join(dataDir, 'dmforge.db');
export const backupDir =
  process.env.DM_FORGE_BACKUP_DIR || path.join(rootDir, 'backups');

export const host = process.env.HOST || '127.0.0.1';
export const port = Number(process.env.PORT || 3001);
export const isProduction = process.env.NODE_ENV === 'production';

export function isRegistrationOpen(env = process.env) {
  const raw = String(env.REGISTRATION_OPEN ?? 'true').trim().toLowerCase();
  return !['false', '0', 'no', 'off'].includes(raw);
}

export function isSeedEnabled(env = process.env) {
  return String(env.SEED_DEMO ?? 'false').trim().toLowerCase() === 'true';
}

export function shouldResetDemoPassword(env = process.env) {
  return String(env.SEED_RESET_DEMO_PASSWORD ?? 'false').trim().toLowerCase() === 'true';
}

export function allowEmptyDb(env = process.env) {
  return String(env.ALLOW_EMPTY_DB ?? 'false').trim().toLowerCase() === 'true';
}

// Версия сборки для /api/health: Render прокидывает RENDER_GIT_COMMIT.
export const commit =
  process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT || 'unknown';
