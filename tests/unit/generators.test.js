import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/lib/rng.js';
import { generateNpc } from '../../src/generators/npc.js';
import { generateLoot } from '../../src/generators/loot.js';
import { generateEvent } from '../../src/generators/event.js';
import { generateEncounter } from '../../src/generators/encounter.js';
import { LOOT_CATEGORY_LABELS } from '../../src/data/loot.js';
import { EVENT_TYPE_LABELS } from '../../src/data/events.js';

// Всегда передаём seeded rng: Math.random сделал бы тесты невоспроизводимыми.
const seeds = (count) => Array.from({ length: count }, (_, index) => index + 1);

// «30 gp», «0,5 gp» и неразрывный пробел из formatGp.
function priceOf(text) {
  const normalized = String(text).replace(/\u00A0/g, ' ');
  const matches = [...normalized.matchAll(/(\d+(?:[.,]\d+)?)\s*gp/g)];
  if (matches.length === 0) return null;
  return Number(matches[matches.length - 1][1].replace(',', '.'));
}

describe('9. генератор NPC', () => {
  const npc = (seed, params = {}) =>
    generateNpc({ raceMode: 'fixed', race: 'дварф', level: 5, ...params }, createRng(seed));

  it('при фиксированной расе всегда дварф (или дварфийка)', () => {
    for (const seed of seeds(20)) {
      const card = npc(seed);
      expect(['дварф', 'дварфийка']).toContain(card.badges[0]);
    }
  });

  it('контракт результата полный', () => {
    const card = npc(5);
    expect(card.type).toBe('npc');
    expect(card.typeLabel).toBe('NPC');
    expect(card.ruleset).toBe('5e');
    expect(card.title.length).toBeGreaterThan(0);
    expect(card.subtitle).toContain('уровень 5');
    expect(card.sections.map((section) => section.label)).toEqual([
      'Внешность',
      'Особенность',
      'Краткая предыстория',
    ]);
    for (const section of card.sections) {
      expect(typeof section.text).toBe('string');
      expect(section.text.length).toBeGreaterThan(0);
    }
    expect(card.mechanics.lines.length).toBeGreaterThan(0);
  });

  it('один seed — один результат, разные seed — разные карточки', () => {
    expect(JSON.stringify(npc(7))).toBe(JSON.stringify(npc(7)));

    const titles = new Set(seeds(10).map((seed) => npc(seed).title));
    expect(titles.size).toBeGreaterThanOrEqual(8);
  });

  it('параметры уровня и редакции доезжают до результата', () => {
    const card = generateNpc(
      { raceMode: 'any', level: 3, ruleset: '5.5' },
      createRng(11),
    );
    expect(card.subtitle).toContain('уровень 3');
    expect(card.ruleset).toBe('5.5');
  });
});

describe('10. генератор лута', () => {
  const loot = (seed, params = {}) =>
    generateLoot({ category: 'jewel', level: 7, location: 'пещера', ...params }, createRng(seed));

  it('категория «драгоценность» держится во всех генерациях', () => {
    const label = LOOT_CATEGORY_LABELS.jewel;
    for (const seed of seeds(15)) {
      const card = loot(seed);
      expect(card.badges[1]).toBe(label);
      expect(card.subtitle).toContain(label);
    }
  });

  it('итог в механике равен сумме предметов', () => {
    for (const seed of seeds(10)) {
      const card = loot(seed);
      const items = card.sections.find((section) => section.label === 'Содержимое').items;
      const sum = items.reduce((total, line) => total + priceOf(line), 0);
      const totalLine = card.mechanics.lines.find((line) => line.startsWith('Итого'));
      expect(priceOf(totalLine)).toBeCloseTo(sum, 6);
    }
  });

  it('число предметов в механике совпадает со списком', () => {
    for (const seed of seeds(10)) {
      const card = loot(seed);
      const items = card.sections.find((section) => section.label === 'Содержимое').items;
      const countLine = card.mechanics.lines.find((line) => line.startsWith('Предметов'));
      expect(countLine).toContain(String(items.length));
    }
  });

  it('ярус соответствует уровню', () => {
    expect(loot(1, { level: 2 }).mechanics.lines.join(' ')).toContain('Ярус 1');
    expect(loot(1, { level: 7 }).mechanics.lines.join(' ')).toContain('Ярус 2');
    expect(loot(1, { level: 12 }).mechanics.lines.join(' ')).toContain('Ярус 3');
    expect(loot(1, { level: 18 }).mechanics.lines.join(' ')).toContain('Ярус 4');
  });
});

describe('10. генератор события', () => {
  const event = (seed, params = {}) => generateEvent({ level: 5, ...params }, createRng(seed));

  it('за 60 детерминированных seed встречаются все 5 типов', () => {
    const seen = new Set(seeds(60).map((seed) => event(seed).badges[0]));
    const expected = Object.values(EVENT_TYPE_LABELS);
    expect([...seen].sort()).toEqual([...expected].sort());
  });

  it('у каждого события есть награда и последствия', () => {
    for (const seed of seeds(40)) {
      const labels = event(seed).sections.map((section) => section.label);
      expect(labels).toContain('Награда');
      expect(labels).toContain('Последствия');
    }
  });

  it('у ловушки есть Сл обнаружения', () => {
    const traps = seeds(200)
      .map((seed) => event(seed))
      .filter((card) => card.badges[0] === EVENT_TYPE_LABELS.trap);
    expect(traps.length).toBeGreaterThan(0);
    for (const trap of traps) {
      expect(trap.mechanics.label).toBe('Ловушка');
      expect(trap.mechanics.lines[0]).toMatch(/^Сл обнаружения: \d+\.$/);
    }
  });

  it('у события-боя есть таблица противников', () => {
    const battles = seeds(200)
      .map((seed) => event(seed))
      .filter((card) => card.badges[0] === EVENT_TYPE_LABELS.battle);
    expect(battles.length).toBeGreaterThan(0);
    for (const battle of battles) {
      expect(battle.table).toBeTruthy();
      expect(battle.table.head).toEqual(['Противник', 'CR', 'Кол-во', 'XP']);
      expect(battle.table.rows.length).toBeGreaterThanOrEqual(1);
      expect(battle.table.rows.length).toBeLessThanOrEqual(3);
    }
  });
});

describe('10. генератор боя', () => {
  const fight = (seed, params = {}) =>
    generateEncounter({ level: 5, players: 4, allies: 0, location: 'дорога', ...params }, createRng(seed));

  it('таблица 1–3 строки с корректными числами на уровнях 1/5/10/20', () => {
    for (const ruleset of ['5e', '5.5']) {
      for (const level of [1, 5, 10, 20]) {
        for (const seed of seeds(3)) {
          const card = fight(seed, { level, ruleset });
          expect(card.table.head).toEqual(['Противник', 'CR', 'Кол-во', 'XP']);
          expect(card.table.rows.length).toBeGreaterThanOrEqual(1);
          expect(card.table.rows.length).toBeLessThanOrEqual(3);
          for (const row of card.table.rows) {
            expect(Number(row[2])).toBeGreaterThan(0);
            expect(Number(row[3])).toBeGreaterThan(0);
            expect(row[0].length).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('5.5 не выдаёт «Смертельную» ни при какой сложности', () => {
    for (const difficulty of ['any', 'deadly', 'high']) {
      for (const seed of seeds(30)) {
        const card = fight(seed, { ruleset: '5.5', difficulty });
        expect(card.badges[0]).not.toBe('Смертельная');
      }
    }
  });

  it('подпись сложности совпадает с запрошенной, когда она достижима', () => {
    const card = fight(1, { difficulty: 'easy' });
    expect(card.badges[0]).toBe('Лёгкая');
    const medium = fight(2, { difficulty: 'medium' });
    expect(medium.badges[0]).toBe('Средняя');
  });

  it('механика содержит расчёт с множителем для 5e и без него для 5.5', () => {
    expect(fight(3, { ruleset: '5e' }).mechanics.lines.join(' ')).toMatch(/множитель ×/);
    expect(fight(3, { ruleset: '5.5' }).mechanics.lines.join(' ')).toContain(
      'множитель не применяется',
    );
  });
});
