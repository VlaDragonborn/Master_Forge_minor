import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { USER_A, USER_B, createTestServer } from '../helpers/testServer.js';

const CARD = {
  type: 'loot',
  ruleset: '5e',
  title: 'Тестовая находка',
  subtitle: 'пещера · уровень 3',
  content: {
    type: 'loot',
    typeLabel: 'Лут',
    ruleset: '5e',
    title: 'Тестовая находка',
    subtitle: 'пещера · уровень 3',
    badges: ['ящик', 'уровни 1–4'],
    sections: [
      { label: 'Содержимое', items: ['верёвка — обычный, 1 gp'] },
      { label: 'Деталь', text: 'На крышке мелом выведен номер.' },
    ],
    mechanics: { label: 'Ценность', lines: ['Итого: 1 gp.'] },
    note: 'Заметка для теста',
  },
};

let server;
let app;
let alice;
let bob;
let itemId;

beforeAll(async () => {
  server = await createTestServer();
  app = server.app;

  alice = request.agent(app);
  bob = request.agent(app);

  const a = await alice.post('/api/auth/register').send(USER_A);
  const b = await bob.post('/api/auth/register').send(USER_B);
  expect(a.status).toBe(201);
  expect(b.status).toBe(201);
});

afterAll(() => server.cleanup());

describe('3. изоляция карточек между пользователями', () => {
  it('A создаёт карточку, B её не видит и получает 404 на все операции', async () => {
    const created = await alice.post('/api/items').send(CARD);
    expect(created.status).toBe(201);
    itemId = created.body.item.id;
    expect(itemId).toBeTruthy();

    const listA = await alice.get('/api/items');
    expect(listA.status).toBe(200);
    expect(listA.body.total).toBe(1);

    const listB = await bob.get('/api/items');
    expect(listB.status).toBe(200);
    expect(listB.body.items).toEqual([]);
    expect(listB.body.total).toBe(0);

    expect((await bob.get(`/api/items/${itemId}`)).status).toBe(404);
    expect((await bob.put(`/api/items/${itemId}`).send({ title: 'Чужое' })).status).toBe(404);
    expect((await bob.post(`/api/items/${itemId}/copy`)).status).toBe(404);
    expect((await bob.delete(`/api/items/${itemId}`)).status).toBe(404);

    // Карточка A после попыток B не изменилась и не удалилась.
    const stillThere = await alice.get(`/api/items/${itemId}`);
    expect(stillThere.status).toBe(200);
    expect(stillThere.body.item.title).toBe(CARD.title);
  });
});

describe('4. сохранение и чтение без потерь', () => {
  it('content возвращается из списка и из карточки без искажений', async () => {
    const list = await alice.get('/api/items');
    const fromList = list.body.items.find((item) => item.id === itemId);
    expect(fromList).toBeTruthy();
    expect(fromList.content).toEqual(CARD.content);

    const single = await alice.get(`/api/items/${itemId}`);
    expect(single.body.item.content).toEqual(CARD.content);
    expect(single.body.item.type).toBe(CARD.type);
    expect(single.body.item.ruleset).toBe(CARD.ruleset);
  });

  it('заметка сохраняется и меняется через PUT', async () => {
    const updated = await alice
      .put(`/api/items/${itemId}`)
      .send({ title: 'Тестовая находка (ред.)', note: 'Новая заметка' });
    expect(updated.status).toBe(200);
    expect(updated.body.item.title).toBe('Тестовая находка (ред.)');
    expect(updated.body.item.content.note).toBe('Новая заметка');
    expect(updated.body.item.content.sections).toHaveLength(2);
  });
});

describe('5. невалидный ввод — 400', () => {
  it.each([
    ['неизвестный type', { ...CARD, type: 'dragon' }, /^Неизвестный тип: dragon$/],
    ['неизвестный ruleset', { ...CARD, ruleset: '3.5' }, /^Неизвестная редакция: 3\.5$/],
    ['пустой title', { ...CARD, title: '   ' }, /^Нужен заголовок$/],
  ])('%s', async (_name, body, expected) => {
    const res = await alice.post('/api/items').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(expected);
  });

  it('note длиннее 2000 — 400', async () => {
    const res = await alice.post('/api/items').send({
      ...CARD,
      content: { ...CARD.content, note: 'x'.repeat(2001) },
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/2000/);
  });

  it('битый limit, чужой sort и неизвестный type в query — 400', async () => {
    expect((await alice.get('/api/items?limit=abc')).status).toBe(400);
    expect((await alice.get('/api/items?limit=0')).status).toBe(400);
    expect((await alice.get('/api/items?sort=nope')).status).toBe(400);
    expect((await alice.get('/api/items?type=dragon')).status).toBe(400);
  });

  it('битый JSON в теле — 400', async () => {
    const res = await alice
      .post('/api/items')
      .set('Content-Type', 'application/json')
      .send('{"type":');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Некорректный JSON в теле запроса');
  });
});

describe('3. действия со своей карточкой: копия и удаление', () => {
  // Один тест, чтобы не зависеть от порядка остальных проверок в файле.
  it('copy создаёт копию с новым id, delete убирает карточку из коллекции', async () => {
    const created = await alice
      .post('/api/items')
      .send({ ...CARD, title: 'Карточка для копии' });
    expect(created.status).toBe(201);
    const sourceId = created.body.item.id;

    const copy = await alice.post(`/api/items/${sourceId}/copy`);
    expect(copy.status).toBe(201);
    expect(copy.body.item.id).not.toBe(sourceId);
    expect(copy.body.item.title).toBe('Карточка для копии (копия)');
    expect(copy.body.item.content).toEqual({
      ...CARD.content,
      title: 'Карточка для копии (копия)',
    });

    const list = await alice.get('/api/items');
    expect(list.body.items.some((item) => item.id === copy.body.item.id)).toBe(true);

    const before = list.body.total;
    const removed = await alice.delete(`/api/items/${sourceId}`);
    expect(removed.status).toBe(204);
    expect((await alice.get(`/api/items/${sourceId}`)).status).toBe(404);

    const after = await alice.get('/api/items');
    expect(after.body.total).toBe(before - 1);
    expect(after.body.items.some((item) => item.id === sourceId)).toBe(false);
    // Копия при удалении исходной остаётся.
    expect(after.body.items.some((item) => item.id === copy.body.item.id)).toBe(true);
  });
});

describe('5. границы полей', () => {
  it('title длиннее 200 символов — 400', async () => {
    const res = await alice
      .post('/api/items')
      .send({ ...CARD, title: 'я'.repeat(201) });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Заголовок слишком длинный');
  });

  it('title ровно 200 символов проходит', async () => {
    const res = await alice
      .post('/api/items')
      .send({ ...CARD, title: 'я'.repeat(200) });
    expect(res.status).toBe(201);
  });

  it('PUT: title 201 и note 2001 — 400', async () => {
    const created = await alice.post('/api/items').send(CARD);
    const id = created.body.item.id;

    const longTitle = await alice.put(`/api/items/${id}`).send({ title: 'я'.repeat(201) });
    expect(longTitle.status).toBe(400);
    expect(longTitle.body.error).toBe('Название должно быть от 1 до 200 символов');

    const longNote = await alice.put(`/api/items/${id}`).send({ note: 'x'.repeat(2001) });
    expect(longNote.status).toBe(400);
    expect(longNote.body.error).toMatch(/2000/);

    // Карточка после отвергнутых правок не изменилась.
    const still = await alice.get(`/api/items/${id}`);
    expect(still.body.item.title).toBe(CARD.title);
  });
});
