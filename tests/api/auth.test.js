import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { USER_A, createTestServer } from '../helpers/testServer.js';

let server;
let app;
let agent; // агент с cookie-сессией первого пользователя
let userId;

beforeAll(async () => {
  server = await createTestServer();
  app = server.app;
});

afterAll(() => server.cleanup());

describe('1. регистрация, cookie, /api/auth/me', () => {
  it('создаёт пользователя, ставит HttpOnly-cookie и возвращает его в /me', async () => {
    agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send(USER_A);

    expect(res.status).toBe(201);
    expect(res.body.user.username).toBe('master');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    userId = res.body.user.id;

    const cookie = (res.headers['set-cookie'] ?? []).join('; ');
    expect(cookie).toMatch(/sid=/);
    expect(cookie).toMatch(/HttpOnly/i);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.id).toBe(userId);
    expect(me.body.user.username).toBe('master');
    expect(JSON.stringify(me.body)).not.toMatch(/password_hash|recovery|salt/i);
  });

  it('без cookie /api/auth/me отвечает 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

describe('2. уникальность логина и общий текст ошибки входа', () => {
  it('повторная регистрация MASTER после Master — 409', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...USER_A, username: 'MASTER' });
    expect(res.status).toBe(409);
  });

  it('неверный пароль и несуществующий логин дают одинаковый 401', async () => {
    const existing = await request(app)
      .post('/api/auth/login')
      .send({ username: 'master', password: 'nevernyy-parol' });
    const missing = await request(app)
      .post('/api/auth/login')
      .send({ username: 'takogo-neta', password: 'nevernyy-parol' });

    expect(existing.status).toBe(401);
    expect(missing.status).toBe(401);
    expect(existing.body.error).toBe('Неверный логин или пароль');
    expect(missing.body.error).toBe(existing.body.error);
  });
});

describe('6. восстановление по кодовой фразе', () => {
  it('подсказка → неверная фраза 401 → сброс → старые сессия и пароль не работают', async () => {
    const hint = await request(app)
      .post('/api/auth/recovery-hint')
      .send({ username: 'master' });
    expect(hint.status).toBe(200);
    expect(hint.body.hint).toBe(USER_A.recoveryHint);

    const wrong = await request(app).post('/api/auth/recover').send({
      username: 'master',
      recoveryPhrase: 'nepravilnaya fraza',
      newPassword: 'novyy-parol-789',
    });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error).toBe('Неверная кодовая фраза');

    // Неверная фраза не должна менять пароль.
    const stillOld = await request(app)
      .post('/api/auth/login')
      .send({ username: 'master', password: USER_A.password });
    expect(stillOld.status).toBe(200);

    const ok = await request(app).post('/api/auth/recover').send({
      username: 'master',
      recoveryPhrase: USER_A.recoveryPhrase,
      newPassword: 'novyy-parol-789',
    });
    expect(ok.status).toBe(204);

    const oldPassword = await request(app)
      .post('/api/auth/login')
      .send({ username: 'master', password: USER_A.password });
    expect(oldPassword.status).toBe(401);

    const oldSession = await agent.get('/api/auth/me');
    expect(oldSession.status).toBe(401);

    const fresh = request.agent(app);
    const login = await fresh
      .post('/api/auth/login')
      .send({ username: 'master', password: 'novyy-parol-789' });
    expect(login.status).toBe(200);

    const me = await fresh.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.id).toBe(userId);
  });
});
