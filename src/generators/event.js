import {
  BATTLES,
  ENCOUNTERS,
  EVENT_CONSEQUENCES,
  EVENT_TYPE_LABELS,
  EVENT_TYPES,
  FINDS,
  RIDDLES,
  TRAPS,
} from '../data/events.js';
import { getLocation } from '../data/locations.js';
import { getTone } from '../data/tones.js';
import { TYPE_LABELS } from '../data/meta.js';
import { rollTreasure, tierForLevel } from '../data/treasure.js';
import { capitalize, formatGp, withPeriod } from '../lib/text.js';
import { pick } from '../lib/rng.js';
import { generateEncounter } from './encounter.js';

const TITLES = {
  encounter: 'Встреча',
  battle: 'Стычка',
  find: 'Находка',
  riddle: 'Загадка',
  trap: 'Ловушка',
};

const TRAP_DC = { 1: 12, 2: 14, 3: 16, 4: 18 };
const TRAP_DAMAGE = { 1: [1, 6], 2: [2, 6], 3: [3, 8], 4: [4, 10] };

function fillPlace(text, place) {
  return String(text ?? '').replaceAll('{loc}', place.prepositional);
}

function rollDamage(rng, [dice, sides]) {
  let total = 0;
  for (let index = 0; index < dice; index += 1) total += 1 + Math.floor(rng() * sides);
  return { total, formula: `${dice}d${sides}` };
}

export function generateEvent(
  { location = 'дорога', level = 1, tone = 'gloomy', ruleset = '5e' } = {},
  rng
) {
  const place = getLocation(location);
  const toneData = getTone(tone);
  const eventType = pick(rng, EVENT_TYPES);
  const atmosphere = `${pick(rng, place.atmosphere)} ${capitalize(
    pick(rng, toneData.eventAtmosphere)
  )}`;
  const consequence = pick(rng, EVENT_CONSEQUENCES);
  const reward = rollTreasure({ level, rng });
  const tier = tierForLevel(level);
  const sections = [
    { label: 'Атмосфера', text: atmosphere },
  ];
  let table;
  let mechanics = null;

  if (eventType.value === 'encounter') {
    const template = pick(rng, ENCOUNTERS);
    sections.push(
      { label: 'Кто встретился', text: fillPlace(capitalize(template.who), place) },
      { label: 'Чего хочет', text: capitalize(template.wants) },
      { label: 'Чем может помочь', text: capitalize(template.help) }
    );
  } else if (eventType.value === 'battle') {
    const hook = fillPlace(pick(rng, BATTLES), place);
    const encounter = generateEncounter(
      { level, players: 4, allies: 0, difficulty: 'any', location, ruleset },
      rng
    );
    sections.push(
      { label: 'Завязка', text: hook },
      { label: 'Тактика', text: encounter.sections.find((section) => section.label === 'Тактика')?.text ?? '' }
    );
    table = encounter.table;
    mechanics = {
      label: 'Состав для 4 игроков',
      lines: encounter.mechanics?.lines ?? [],
    };
  } else if (eventType.value === 'find') {
    const template = pick(rng, FINDS);
    const value = Math.max(1, Math.round((level * 8 + 10) * template.scale));
    sections.push(
      { label: 'Что нашли', text: capitalize(template.what) },
      { label: 'Сколько стоит', text: `Около ${formatGp(value)} по оценке сведущего человека.` }
    );
  } else if (eventType.value === 'riddle') {
    const template = pick(rng, RIDDLES);
    sections.push(
      { label: 'Загадка', text: template.riddle },
      { label: 'Ответ', text: capitalize(template.answer) },
      { label: 'Подсказка', text: template.hint }
    );
  } else {
    const template = pick(rng, TRAPS);
    const dc = TRAP_DC[tier];
    const damage = rollDamage(rng, TRAP_DAMAGE[tier]);
    sections.push(
      { label: 'Ловушка', text: capitalize(template.name) },
      { label: 'Эффект', text: capitalize(template.effect) },
      { label: 'Урон', text: `${damage.formula} (${damage.total}) — ${template.damageType}.` },
      { label: 'Как обезвредить', text: capitalize(template.disarm) }
    );
    mechanics = {
      label: 'Ловушка',
      lines: [
        `Сл обнаружения: ${dc}.`,
        `Эффект: ${template.effect}.`,
        `Урон: ${damage.formula} (${damage.total}), тип — ${template.damageType}.`,
        `Обезвреживание: ${template.disarm}.`,
      ],
    };
  }

  sections.push(
    { label: 'Награда', text: reward.lines.map(withPeriod).join(' ') },
    { label: 'Последствия', text: consequence }
  );

  return {
    type: 'event',
    typeLabel: TYPE_LABELS.event,
    ruleset,
    title: `${TITLES[eventType.value]} ${place.prepositional}`,
    subtitle: `${place.label} · уровень ${level} · ${toneData.label} · ${EVENT_TYPE_LABELS[eventType.value]}`,
    badges: [EVENT_TYPE_LABELS[eventType.value], place.label, toneData.label],
    sections,
    ...(table ? { table } : {}),
    mechanics,
  };
}
