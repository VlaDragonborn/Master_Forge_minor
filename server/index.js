import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import {
  ITEM_TYPES,
  RULESETS,
  SORTS,
  backupTo,
  closeDb,
  copyItem,
  countUsers,
  createItem,
  createUserWithSession,
  deleteItem,
  deleteSession,
  exportCollection,
  findUserForAuth,
  getItem,
  insertSession,
  listItems,
  readSettings,
  resetUserPassword,
  updateItem,
  writeSettings,
} from './db.js';
import {
  COOKIE_NAME,
  clearSessionCookie,
  createRateLimiter,
  generateSession,
  hashPassword,
  hashToken,
  originGuard,
  readCookie,
  requireAuth,
  setSessionCookie,
  verifyDummy,
  verifyPassword,
} from './auth.js';
import {
  validateDisplayName,
  validateHint,
  validatePassword,
  validateRecoveryPhrase,
  validateUsername,
} from '../src/lib/authValidation.js';
import { getMeta } from '../src/data/meta.js';
import { commit, host, isProduction, isRegistrationOpen, port } from './config.js';
import { createSnapshotStore } from './persistence/snapshot-store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.disable('x-powered-by');
// Один прокси Render: иначе rate limit считает всех по адресу прокси.
if (isProduction) app.set('trust proxy', 1);
app.use(originGuard);

// Базовые заголовки безопасности. CSP не добавляем: Mantine использует
// inline-стили, поспешная политика ломает экран.
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

app.use(express.json({ limit: '256kb' }));

// --- Сохранность SQLite: снапшот после успешных изменений ---
const snapshotStore = createSnapshotStore();
let persistenceState = snapshotStore.mode === 'none' ? 'disabled' : 'ok';

export async function flushSnapshot() {
  if (snapshotStore.mode === 'none') return;
  const tmp = path.join(os.tmpdir(), `dmforge-snapshot-${Date.now()}.db`);
  try {
    await backupTo(tmp);
    const result = await snapshotStore.uploadFrom(tmp);
    if (!result.ok) throw new Error(result.reason || 'upload failed');
    persistenceState = 'ok';
  } catch (error) {
    persistenceState = 'degraded';
    console.error('[persist] снапшот не сохранён:', error.message);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

// После успешного POST/PUT/DELETE ответ уходит только когда снапшот загружен.
// Так «сохранил карточку → упал процесс» не теряет запись.
app.use((req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  if (snapshotStore.mode === 'none') return next();

  const originalJson = res.json.bind(res);
  const originalEnd = res.end.bind(res);
  let pending = null;
  const flushOnce = () => {
    if (!pending) pending = flushSnapshot();
    return pending;
  };

  res.json = (body) => {
    if (res.statusCode >= 400) return originalJson(body);
    flushOnce().then(() => originalJson(body));
    return res;
  };
  res.end = (chunk, encoding) => {
    if (res.statusCode >= 400) return originalEnd(chunk, encoding);
    flushOnce().then(() => originalEnd(chunk, encoding));
    return res;
  };
  return next();
});

const registerLimiter = createRateLimiter({ name: 'register', max: 5 });
const loginLimiter = createRateLimiter({ name: 'login', max: 20 });
const recoveryHintLimiter = createRateLimiter({ name: 'recovery-hint', max: 10 });
const recoverLimiter = createRateLimiter({ name: 'recover', max: 5 });

function fail(res, status, message) {
  return res.status(status).json({ error: message });
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function singleQuery(value) {
  return typeof value === 'string' ? value : null;
}

function parseIntParam(value, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (value == null || value === '') return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min) return null;
  return Math.min(parsed, max);
}

function isUniqueUsernameError(err) {
  return (
    err?.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    /UNIQUE constraint failed: users\.username/.test(err?.message ?? '')
  );
}

function publicUserFromRow(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName ?? null,
    createdAt: row.createdAt,
  };
}

function validateItem(body) {
  if (!isPlainObject(body)) return 'Тело запроса должно быть объектом';
  if (!ITEM_TYPES.includes(body.type)) return `Неизвестный тип: ${body.type}`;
  if (!RULESETS.includes(body.ruleset)) return `Неизвестная редакция: ${body.ruleset}`;
  if (typeof body.title !== 'string' || body.title.trim().length === 0) return 'Нужен заголовок';
  if (body.title.trim().length > 200) return 'Заголовок слишком длинный';
  if (body.subtitle != null && typeof body.subtitle !== 'string') return 'Некорректный подзаголовок';
  if (!isPlainObject(body.content)) return 'Некорректное содержимое карточки';
  if (
    body.content.note != null &&
    (typeof body.content.note !== 'string' || body.content.note.length > 2000)
  ) {
    return 'Заметка должна быть строкой до 2000 символов';
  }
  return null;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'dm-forge',
    time: new Date().toISOString(),
    commit,
    persistence: persistenceState,
  });
});

app.get('/api/meta', (_req, res) => {
  res.json(getMeta());
});

app.get('/api/auth/status', (_req, res) => {
  res.json({
    needsSetup: countUsers() === 0,
    registrationOpen: isRegistrationOpen(),
  });
});

app.post('/api/auth/register', registerLimiter, async (req, res) => {
  if (!isRegistrationOpen()) return fail(res, 403, 'Регистрация закрыта');
  if (!isPlainObject(req.body)) return fail(res, 400, 'Тело запроса должно быть объектом');

  const username = validateUsername(req.body.username);
  if (username.error) return fail(res, 400, username.error);

  const password = validatePassword(req.body.password);
  if (password.error) return fail(res, 400, password.error);

  const phrase = validateRecoveryPhrase(req.body.recoveryPhrase);
  if (phrase.error) return fail(res, 400, phrase.error);

  const hint = validateHint(req.body.recoveryHint, req.body.recoveryPhrase);
  if (hint.error) return fail(res, 400, hint.error);

  const displayName = validateDisplayName(req.body.displayName);
  if (displayName.error) return fail(res, 400, displayName.error);

  const [passwordHash, recoveryPhraseHash] = await Promise.all([
    hashPassword(req.body.password),
    hashPassword(req.body.recoveryPhrase),
  ]);
  const session = generateSession();

  let user;
  try {
    user = createUserWithSession({
      username: username.value,
      passwordHash,
      recoveryPhraseHash,
      recoveryHint: hint.value,
      displayName: displayName.value,
      session,
    });
  } catch (err) {
    if (isUniqueUsernameError(err)) return fail(res, 409, 'Логин уже занят');
    throw err;
  }

  setSessionCookie(res, session.token);
  return res.status(201).json({ user });
});

app.post('/api/auth/login', loginLimiter, async (req, res) => {
  if (!isPlainObject(req.body)) return fail(res, 400, 'Тело запроса должно быть объектом');

  const username = validateUsername(req.body.username);
  if (username.error) return fail(res, 400, username.error);

  const password = validatePassword(req.body.password);
  if (password.error) return fail(res, 400, password.error);

  const found = findUserForAuth(username.value);
  if (!found) {
    await verifyDummy(req.body.password);
    return fail(res, 401, 'Неверный логин или пароль');
  }

  const valid = await verifyPassword(req.body.password, found.passwordHash);
  if (!valid) return fail(res, 401, 'Неверный логин или пароль');

  const previousToken = readCookie(req, COOKIE_NAME);
  if (previousToken) deleteSession(hashToken(previousToken));

  const session = generateSession();
  insertSession({
    id: session.id,
    userId: found.id,
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
  });
  setSessionCookie(res, session.token);
  return res.json({ user: publicUserFromRow(found) });
});

app.post('/api/auth/logout', (req, res) => {
  const token = readCookie(req, COOKIE_NAME);
  if (token) deleteSession(hashToken(token));
  clearSessionCookie(res);
  res.status(204).end();
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/recovery-hint', recoveryHintLimiter, (req, res) => {
  if (!isPlainObject(req.body)) return fail(res, 400, 'Тело запроса должно быть объектом');

  const username = validateUsername(req.body.username);
  if (username.error) return fail(res, 400, username.error);

  const found = findUserForAuth(username.value);
  if (!found) return fail(res, 404, 'Пользователь не найден');

  return res.json({ hint: found.recoveryHint });
});

app.post('/api/auth/recover', recoverLimiter, async (req, res) => {
  if (!isPlainObject(req.body)) return fail(res, 400, 'Тело запроса должно быть объектом');

  const username = validateUsername(req.body.username);
  if (username.error) return fail(res, 400, username.error);

  const phrase = validateRecoveryPhrase(req.body.recoveryPhrase);
  if (phrase.error) return fail(res, 400, phrase.error);

  const password = validatePassword(req.body.newPassword);
  if (password.error) return fail(res, 400, password.error);

  const found = findUserForAuth(username.value);
  if (!found) {
    await verifyDummy(req.body.recoveryPhrase);
    return fail(res, 401, 'Неверная кодовая фраза');
  }

  const valid = await verifyPassword(req.body.recoveryPhrase, found.recoveryPhraseHash);
  if (!valid) return fail(res, 401, 'Неверная кодовая фраза');

  const passwordHash = await hashPassword(req.body.newPassword);
  resetUserPassword(found.id, passwordHash);
  clearSessionCookie(res);
  res.status(204).end();
});

app.use('/api/items', requireAuth);
app.use('/api/settings', requireAuth);

app.get('/api/items', (req, res) => {
  const type = singleQuery(req.query.type);
  const q = singleQuery(req.query.q)?.trim() || null;
  const sort = singleQuery(req.query.sort) || 'created_desc';
  const limit = parseIntParam(req.query.limit, 100, { min: 1, max: 500 });
  const offset = parseIntParam(req.query.offset, 0, { min: 0 });

  if (type && !ITEM_TYPES.includes(type)) return fail(res, 400, 'Неизвестный тип');
  if (limit == null) return fail(res, 400, 'limit должен быть числом от 1 до 500');
  if (offset == null) return fail(res, 400, 'offset должен быть неотрицательным числом');
  if (!SORTS.includes(sort)) return fail(res, 400, 'Неизвестная сортировка');
  if (q && q.length > 200) return fail(res, 400, 'Слишком длинный поисковый запрос');

  const data = listItems({
    userId: req.user.id,
    type,
    q,
    limit,
    offset,
    sort,
  });
  res.json(data);
});

app.get('/api/items/:id', (req, res) => {
  const item = getItem(req.user.id, req.params.id);
  if (!item) return fail(res, 404, 'Карточка не найдена');
  res.json({ item });
});

app.put('/api/items/:id', (req, res) => {
  if (!isPlainObject(req.body)) return fail(res, 400, 'Тело запроса должно быть объектом');
  const hasTitle = Object.prototype.hasOwnProperty.call(req.body, 'title');
  const hasNote = Object.prototype.hasOwnProperty.call(req.body, 'note');
  if (!hasTitle && !hasNote) return fail(res, 400, 'Нужно передать title или note');

  if (hasTitle) {
    if (typeof req.body.title !== 'string') return fail(res, 400, 'Название должно быть строкой');
    const title = req.body.title.trim();
    if (title.length < 1 || title.length > 200) {
      return fail(res, 400, 'Название должно быть от 1 до 200 символов');
    }
  }
  if (hasNote) {
    if (typeof req.body.note !== 'string') return fail(res, 400, 'Заметка должна быть строкой');
    if (req.body.note.length > 2000) return fail(res, 400, 'Заметка длиннее 2000 символов');
  }

  const item = updateItem(req.user.id, req.params.id, {
    ...(hasTitle ? { title: req.body.title.trim() } : {}),
    ...(hasNote ? { note: req.body.note } : {}),
  });
  if (!item) return fail(res, 404, 'Карточка не найдена');
  res.json({ item });
});

app.post('/api/items/:id/copy', (req, res) => {
  const item = copyItem(req.user.id, req.params.id);
  if (!item) return fail(res, 404, 'Карточка не найдена');
  res.status(201).json({ item });
});

app.post('/api/items', (req, res) => {
  const error = validateItem(req.body);
  if (error) return fail(res, 400, error);
  const item = createItem(req.user.id, {
    type: req.body.type,
    ruleset: req.body.ruleset,
    title: req.body.title,
    subtitle: req.body.subtitle ?? '',
    content: req.body.content,
  });
  res.status(201).json({ item });
});

app.delete('/api/items/:id', (req, res) => {
  if (!deleteItem(req.user.id, req.params.id)) {
    return fail(res, 404, 'Карточка не найдена');
  }
  res.status(204).end();
});

app.get('/api/export', requireAuth, (req, res) => {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: readSettings(req.user.id),
    items: exportCollection(req.user.id),
  };
  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="dmforge-export-${stamp}.json"`);
  res.json(payload);
});

app.get('/api/settings', (req, res) => {
  res.json({ settings: readSettings(req.user.id) });
});

app.put('/api/settings', (req, res) => {
  if (!isPlainObject(req.body)) return fail(res, 400, 'Ожидается объект настроек');
  writeSettings(req.user.id, req.body);
  res.json({ settings: readSettings(req.user.id) });
});

app.use('/api', (_req, res) => {
  fail(res, 404, 'Маршрут API не найден');
});

// Продакшн-режим: отдаём собранный клиент, если он есть.
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(400).json({ error: 'Тело запроса слишком большое' });
  }
  console.error('[api]', err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

// Приложение экспортируется для тестов: импорт не поднимает порт.
export { app };

export async function shutdown(signal = 'manual') {
  console.log(`[api] остановка (${signal}): сохраняю снапшот`);
  await flushSnapshot();
  closeDb();
  console.log('[api] остановлено');
}

export function start(listenPort = port, listenHost = host) {
  const server = app.listen(listenPort, listenHost, () => {
    console.log(`[api] Кузница Мастера: http://${listenHost}:${listenPort}`);
    console.log(
      `[api] регистрация: ${isRegistrationOpen() ? 'открыта' : 'закрыта'}; сохранность: ${snapshotStore.mode}/${persistenceState}`,
    );
  });

  let stopping = false;
  const onSignal = (signal) => {
    if (stopping) return;
    stopping = true;
    server.close(() => {});
    shutdown(signal)
      .catch((error) => console.error('[api] ошибка остановки:', error.message))
      .finally(() => process.exit(0));
  };
  process.once('SIGTERM', () => onSignal('SIGTERM'));
  process.once('SIGINT', () => onSignal('SIGINT'));

  return server;
}

// Порт слушаем только при прямом запуске `node server/index.js`.
const entryPoint = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';
if (entryPoint === import.meta.url) start();
