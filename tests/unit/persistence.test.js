import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSnapshotStore } from '../../server/persistence/snapshot-store.js';
import { createLocalStore } from '../../server/persistence/local-file.js';
import { createNoneStore } from '../../server/persistence/none.js';
import { createSupabaseStore } from '../../server/persistence/supabase-storage.js';

let dir;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dmforge-persist-'));
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('хранилище снапшотов: none', () => {
  it('ничего не скачивает и не сохраняет', async () => {
    const store = createNoneStore();
    expect(await store.health()).toBe('disabled');
    expect(await store.downloadTo(path.join(dir, 'x.db'))).toEqual({
      ok: true,
      downloaded: false,
    });
    expect(await store.uploadFrom(path.join(dir, 'x.db'))).toEqual({ ok: true });
  });
});

describe('хранилище снапшотов: local', () => {
  const writeDb = (name, content) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, content);
    return file;
  };

  it('первый запуск: снапшота нет, это не ошибка', async () => {
    const store = createLocalStore({ dir: path.join(dir, 'snaps') });
    const result = await store.downloadTo(path.join(dir, 'restored.db'));
    expect(result).toEqual({ ok: true, downloaded: false });
    expect(fs.existsSync(path.join(dir, 'restored.db'))).toBe(false);
  });

  it('upload → download возвращает то же содержимое', async () => {
    const snaps = path.join(dir, 'snaps');
    const store = createLocalStore({ dir: snaps });

    const source = writeDb('source.db', 'SQLite-подобное содержимое');
    expect(await store.uploadFrom(source)).toEqual({ ok: true });

    const target = path.join(dir, 'restored.db');
    const result = await store.downloadTo(target);
    expect(result).toEqual({ ok: true, downloaded: true });
    expect(fs.readFileSync(target, 'utf8')).toBe('SQLite-подобное содержимое');
  });

  it('держит не больше пяти версий и всегда обновляет latest', async () => {
    const snaps = path.join(dir, 'snaps');
    const store = createLocalStore({ dir: snaps });
    const source = writeDb('source.db', 'v1');

    for (let i = 0; i < 8; i += 1) {
      fs.writeFileSync(source, `версия ${i}`);
      await store.uploadFrom(source);
    }

    const versions = fs.readdirSync(snaps).filter((name) => name.startsWith('snapshot-'));
    expect(versions.length).toBeLessThanOrEqual(5);
    expect(fs.readFileSync(store.latestPath, 'utf8')).toBe('версия 7');
  });
});

describe('хранилище снапшотов: supabase', () => {
  const fakeFetch = (handler) => {
    const calls = [];
    const impl = async (url, options = {}) => {
      calls.push({ url, options });
      return handler(url, options);
    };
    impl.calls = calls;
    return impl;
  };

  const makeStore = (fetchImpl) =>
    createSupabaseStore({
      url: 'https://demo.supabase.co',
      key: 'service-role-test-key',
      bucket: 'dmforge-backups',
      object: 'dmforge/latest.db',
      fetchImpl,
    });

  it('upload шлёт POST с upsert и серверным ключом', async () => {
    const fetchImpl = fakeFetch(() => new Response('{}', { status: 200 }));
    const store = makeStore(fetchImpl);

    const file = path.join(dir, 'snap.db');
    fs.writeFileSync(file, 'данные');
    const result = await store.uploadFrom(file);

    expect(result).toEqual({ ok: true });
    const [call] = fetchImpl.calls;
    expect(call.options.method).toBe('POST');
    expect(call.options.headers['x-upsert']).toBe('true');
    expect(call.options.headers.authorization).toBe('Bearer service-role-test-key');
    expect(call.url).toBe(
      'https://demo.supabase.co/storage/v1/object/dmforge-backups/dmforge/latest.db',
    );
  });

  it('download сохраняет файл при 200', async () => {
    const fetchImpl = fakeFetch(() => new Response('снапшот', { status: 200 }));
    const store = makeStore(fetchImpl);

    const target = path.join(dir, 'restored.db');
    const result = await store.downloadTo(target);

    expect(result).toEqual({ ok: true, downloaded: true });
    expect(fs.readFileSync(target, 'utf8')).toBe('снапшот');
  });

  it('отсутствие объекта (404 или 400 not_found) — не ошибка', async () => {
    const notFound = makeStore(fakeFetch(() => new Response('', { status: 404 })));
    expect(await notFound.downloadTo(path.join(dir, 'a.db'))).toEqual({
      ok: true,
      downloaded: false,
    });

    const supabaseStyle = makeStore(
      fakeFetch(
        () =>
          new Response(JSON.stringify({ statusCode: '404', error: 'not_found' }), {
            status: 400,
          }),
      ),
    );
    expect(await supabaseStyle.downloadTo(path.join(dir, 'b.db'))).toEqual({
      ok: true,
      downloaded: false,
    });
  });

  it('сбой сервера при download — ошибка, а не «нет данных»', async () => {
    const store = makeStore(fakeFetch(() => new Response('boom', { status: 500 })));
    const result = await store.downloadTo(path.join(dir, 'c.db'));
    expect(result.ok).toBe(false);
    expect(result.downloaded).toBe(false);
    expect(result.reason).toContain('500');
  });

  it('сетевая ошибка не роняет процесс', async () => {
    const store = makeStore(async () => {
      throw new Error('ECONNRESET');
    });
    const result = await store.downloadTo(path.join(dir, 'd.db'));
    expect(result.ok).toBe(false);
    expect(result.reason).toContain('сеть');
  });

  it('upload при 500 возвращает ok: false', async () => {
    const store = makeStore(fakeFetch(() => new Response('', { status: 500 })));
    const file = path.join(dir, 'snap.db');
    fs.writeFileSync(file, 'x');
    expect(await store.uploadFrom(file)).toEqual({ ok: false, reason: 'HTTP 500' });
  });
});

describe('выбор хранилища по env', () => {
  it('none по умолчанию', () => {
    expect(createSnapshotStore({}).mode).toBe('none');
  });

  it('local и supabase выбираются по PERSISTENCE', () => {
    expect(createSnapshotStore({ PERSISTENCE: 'local', LOCAL_SNAPSHOT_DIR: dir }).mode).toBe(
      'local',
    );
    expect(
      createSnapshotStore({
        PERSISTENCE: 'SUPABASE',
        SUPABASE_URL: 'https://demo.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'k',
        SUPABASE_BUCKET: 'b',
      }).mode,
    ).toBe('supabase');
  });

  it('supabase без ключа падает сразу, а не в момент записи', () => {
    expect(() =>
      createSnapshotStore({
        PERSISTENCE: 'supabase',
        SUPABASE_URL: 'https://demo.supabase.co',
        SUPABASE_BUCKET: 'b',
      }),
    ).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });

  it('неизвестный режим — понятная ошибка', () => {
    expect(() => createSnapshotStore({ PERSISTENCE: 'ftp' })).toThrow(/Неизвестный PERSISTENCE/);
  });
});
