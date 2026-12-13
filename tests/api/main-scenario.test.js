import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createRng } from '../../src/lib/rng.js';
import { generateNpc } from '../../src/generators/npc.js';
import { generateLoot } from '../../src/generators/loot.js';
import { createTestServer } from '../helpers/testServer.js';

// Сквозной тест основного сценария: сгенерированная карточка сохраняется,
// возвращается из списка и читается из карточки без искажений.
// Генераторы и API проверяются не по отдельности, а вместе — как у пользователя.

let server;
let app;
let agent;

beforeAll(async () => {
  server = await createTestServer();
  app = server.app;

  agent = request.agent(app);
  const registered = await agent.post('/api/auth/register').send({
    username: 'scenario-dm',
    password: 'test-parol-321',
    recoveryPhrase: 'scenarnaya kodovaya fraza',
    recoveryHint: 'scenarnaya podskazka',
  });
  expect(registered.status).toBe(201);
});

afterAll(() => server.cleanup());

const save = (card) =>
  agent.post('/api/items').send({
    type: card.type,
    ruleset: card.ruleset,
    title: card.title,
    subtitle: card.subtitle ?? '',
    content: card,
  });

describe('Основной сценарий: генерация → сохранение → чтение', () => {
  it('сгенерированный NPC сохраняется и возвращается без искажений', async () => {
    for (const seed of [1, 4, 9]) {
      const card = generateNpc({ raceMode: 'fixed', race: 'дварф', level: 5 }, createRng(seed));

      const saved = await save(card);
      expect(saved.status).toBe(201);
      const id = saved.body.item.id;

      const list = await agent.get('/api/items');
      expect(list.status).toBe(200);
      const fromList = list.body.items.find((item) => item.id === id);
      expect(fromList).toBeTruthy();
      expect(fromList.content).toEqual(card);
      expect(fromList.type).toBe('npc');
      expect(fromList.ruleset).toBe('5e');

      const single = await agent.get(`/api/items/${id}`);
      expect(single.status).toBe(200);
      expect(single.body.item.content).toEqual(card);
      expect(single.body.item.content.title).toBe(card.title);
      expect(single.body.item.content.sections).toHaveLength(3);
    }
  });

  it('сгенерированный лут сохраняет содержимое, механику и бейджи', async () => {
    const card = generateLoot({ category: 'jewel', level: 7 }, createRng(3));

    const saved = await save(card);
    expect(saved.status).toBe(201);
    const id = saved.body.item.id;

    const single = await agent.get(`/api/items/${id}`);
    expect(single.status).toBe(200);
    expect(single.body.item.content).toEqual(card);
    expect(single.body.item.content.mechanics.lines.length).toBeGreaterThan(0);
    expect(single.body.item.content.badges).toEqual(card.badges);
    expect(single.body.item.content.sections[0].items).toEqual(card.sections[0].items);
  });

  it('сохранённые карточки находятся в коллекции по поиску и фильтру типа', async () => {
    const card = generateNpc({ level: 3 }, createRng(21));
    const saved = await save(card);
    expect(saved.status).toBe(201);

    const byType = await agent.get('/api/items?type=npc');
    expect(byType.status).toBe(200);
    expect(byType.body.items.every((item) => item.type === 'npc')).toBe(true);
    expect(byType.body.items.some((item) => item.id === saved.body.item.id)).toBe(true);

    const word = card.title.split(' ')[0];
    const bySearch = await agent.get(`/api/items?q=${encodeURIComponent(word)}`);
    expect(bySearch.status).toBe(200);
    expect(bySearch.body.items.some((item) => item.id === saved.body.item.id)).toBe(true);
  });
});
