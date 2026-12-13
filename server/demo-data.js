import { createRng } from '../src/lib/rng.js';
import { generateNpc } from '../src/generators/npc.js';
import { generateLoot } from '../src/generators/loot.js';
import { generateEvent } from '../src/generators/event.js';
import { generateEncounter } from '../src/generators/encounter.js';

// Демонстрационные карточки: по одной каждого типа, с фиксированными seed.
// Одинаковый seed → одинаковая карточка, поэтому проверяющий видит одно и то
// же при каждом деплое, а не случайный набор.
export function buildDemoCards() {
  return [
    generateNpc(
      { location: 'деревня', raceMode: 'fixed', race: 'дварф', level: 5, tone: 'gloomy' },
      createRng(1001),
    ),
    generateEvent({ location: 'пещера', level: 5, tone: 'gloomy' }, createRng(1002)),
    generateLoot({ level: 7, location: 'пещера', source: 'сундук' }, createRng(1003)),
    generateEncounter(
      { level: 5, players: 4, allies: 0, difficulty: 'medium', location: 'дорога' },
      createRng(1004),
    ),
  ];
}
