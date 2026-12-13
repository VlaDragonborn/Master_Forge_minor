import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { USER_A, USER_B, createTestServer } from '../helpers/testServer.js';

const CARD = {
  type: 'npc',
  ruleset: '5e',
  title: 'Карточка для теста прав',
  content: { type: 'npc', typeLabel: 'NPC', ruleset: '5e', sections: [] },
};

// Регистрации вынесены в beforeAll: каждый тест можно запустить отдельно,
// не завися от порядка внутри файла.
let server;
let app;
let alice;
let bob;
let registerResponse;
let registeredCount;

beforeAll(async () => {
  server = await createTestServer();
  app = server.app;

  alice = request.agent(app);
  bob = request.agent(app);

  registerResponse = await alice.post('/api/auth/register').send(USER_A);
  expect(registerResponse.status).toBe(201);

  const second = await bob.post('/api/auth/register').send(USER_B);
  expect(second.status).toBe(201);

  // Сколько регистраций уже израсходовало окно rate limit.
  registeredCount = 2;
});

afterAll(() => server.cleanup());

describe('7. cookie, Origin и rate limit', () => {
  it('сессионная cookie помечена HttpOnly и SameSite=Lax', () => {
    expect(registerResponse).toBeTruthy();
    const cookie = (registerResponse.headers['set-cookie'] ?? []).join('; ');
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
    // Тест самодостаточен: свои настройки и своя карточка, без опоры на соседний тест.
    await alice.put('/api/settings').send({ params: { tone: 'export-tone' } });
    await bob.put('/api/settings').send({ params: { tone: 'bob-tone' } });

    const created = await alice.post('/api/items').send(CARD);
    expect(created.status).toBe(201);

    const a = await alice.get('/api/export');
    expect(a.status).toBe(200);
    expect(a.body.items.map((item) => item.id)).toContain(created.body.item.id);
    expect(a.body.settings.params.tone).toBe('export-tone');
    expect(a.body).toHaveProperty('version');
    expect(a.body).toHaveProperty('exportedAt');

    const b = await bob.get('/api/export');
    expect(b.status).toBe(200);
    expect(b.body.items.some((item) => item.id === created.body.item.id)).toBe(false);
    expect(b.body.settings.params.tone).toBe('bob-tone');
  });
});

describe('7. выход из аккаунта', () => {
  it('logout отвечает 204 и инвалидирует сессию', async () => {
    // Отдельная сессия через вход, чтобы не гасить основного агента файла.
    const session = request.agent(app);
    const login = await session
      .post('/api/auth/login')
      .send({ username: USER_A.username, password: USER_A.password });
    expect(login.status).toBe(200);

    const out = await session.post('/api/auth/logout');
    expect(out.status).toBe(204);
    expect((await session.get('/api/auth/me')).status).toBe(401);
  });
});

// Внимание: этот блок исчерпывает окно регистраций, поэтому идёт последним.
describe('7. rate limit на регистрацию', () => {
  it('после исчерпания лимита регистрация отвечает 429 с Retry-After', async () => {
    const statuses = [];
    for (let i = 0; i < 8; i += 1) {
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
    // Лимит не блокирует с нуля: до 429 должна пройти хотя бы одна регистрация.
    expect(statuses.slice(0, statuses.indexOf(429))).toContain(201);
    // Окно — 5 регистраций; сколько бы их ни было в beforeAll, успешных не больше пяти.
    expect(registeredCount + statuses.filter((status) => status === 201).length).toBeLessThanOrEqual(5);
  });
});
