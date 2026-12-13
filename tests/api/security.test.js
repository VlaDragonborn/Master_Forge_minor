import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { USER_A, USER_B, createTestServer } from '../helpers/testServer.js';

const CARD = {
  type: 'npc',
  ruleset: '5e',
  title: 'Карточка для теста прав',
  content: { type: 'npc', typeLabel: 'NPC', ruleset: '5e', sections: [] },
};

let server;
let app;
let alice;
let bob;

beforeAll(async () => {
  server = await createTestServer();
  app = server.app;
  alice = request.agent(app);
  bob = request.agent(app);
});

afterAll(() => server.cleanup());

describe('7. cookie, Origin и rate limit', () => {
  it('сессионная cookie помечена HttpOnly и SameSite=Lax', async () => {
    const res = await alice.post('/api/auth/register').send(USER_A);
    expect(res.status).toBe(201);

    const cookie = (res.headers['set-cookie'] ?? []).join('; ');
    expect(cookie).toMatch(/sid=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('POST с чужим Origin — 403, с разрешённым — доходит до авторизации (401)', async () => {
    const evil = await request(app)
      .post('/api/items')
      .set('Origin', 'https://evil.example')
      .send(CARD);
    expect(evil.status).toBe(403);
    expect(evil.body.error).toMatch(/источник/i);

    // Origin разрешён, поэтому запрос проходит guard и упирается в requireAuth.
    const allowed = await request(app)
      .post('/api/items')
      .set('Origin', 'http://127.0.0.1:5173')
      .send(CARD);
    expect(allowed.status).toBe(401);
  });
});

describe('8. изоляция настроек и экспорта', () => {
  beforeAll(async () => {
    const b = await bob.post('/api/auth/register').send(USER_B);
    expect(b.status).toBe(201);
  });

  it('настройки не пересекаются между пользователями', async () => {
    expect(
      (await alice.put('/api/settings').send({ params: { tone: 'gloomy' } })).status,
    ).toBe(200);
    expect(
      (await bob.put('/api/settings').send({ params: { tone: 'heroic' } })).status,
    ).toBe(200);

    const a = await alice.get('/api/settings');
    const b = await bob.get('/api/settings');
    expect(a.body.settings.params.tone).toBe('gloomy');
    expect(b.body.settings.params.tone).toBe('heroic');
  });

  it('export отдаёт только карточки и настройки текущего пользователя', async () => {
    const created = await alice.post('/api/items').send(CARD);
    expect(created.status).toBe(201);

    const a = await alice.get('/api/export');
    expect(a.status).toBe(200);
    expect(a.body.items).toHaveLength(1);
    expect(a.body.items[0].id).toBe(created.body.item.id);
    expect(a.body.settings.params.tone).toBe('gloomy');
    expect(a.body).toHaveProperty('version');
    expect(a.body).toHaveProperty('exportedAt');

    const b = await bob.get('/api/export');
    expect(b.status).toBe(200);
    expect(b.body.items).toEqual([]);
    expect(b.body.settings.params.tone).toBe('heroic');
  });
});

describe('7. выход из аккаунта', () => {
  it('logout отвечает 204 и инвалидирует сессию', async () => {
    const out = await alice.post('/api/auth/logout');
    expect(out.status).toBe(204);

    const me = await alice.get('/api/auth/me');
    expect(me.status).toBe(401);
  });
});

// Внимание: этот блок оставляет счётчик регистраций исчерпанным,
// поэтому идёт последним в файле.
describe('7. rate limit на регистрацию', () => {
  it('после исчерпания лимита регистрация отвечает 429 с Retry-After', async () => {
    const statuses = [];
    for (let i = 0; i < 6; i += 1) {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...USER_A, username: `flood-${i}` });
      statuses.push(res.status);
      if (res.status === 429) {
        expect(res.body.error).toMatch(/Слишком много попыток/);
        expect(res.headers['retry-after']).toBeTruthy();
        break;
      }
    }
    expect(statuses).toContain(429);
    // Лимит 5 за окно: после двух регистраций выше 429 должен прийти не позже 6-й попытки.
    expect(statuses.indexOf(429)).toBeLessThanOrEqual(4);
  });
});
