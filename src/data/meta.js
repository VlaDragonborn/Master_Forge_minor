import { LOCATIONS } from './locations.js';
import { RACES } from './npc.js';
import { TONES } from './tones.js';
import { LOOT_CATEGORIES, LOOT_SOURCES } from './loot.js';

export const TYPE_LABELS = {
  npc: 'NPC',
  event: 'Событие',
  loot: 'Лут',
  encounter: 'Бой',
};

// Внутренние значения difficulty остаются easy/medium/high/deadly.
// high — единое значение для 5e «тяжёлая» и 5.5 «высокая».
export const DIFFICULTIES = [
  { value: 'any', label: 'Любая', labels: { '5e': 'Любая', '5.5': 'Любая' }, color: 'gray' },
  { value: 'easy', label: 'Лёгкая', labels: { '5e': 'Лёгкая', '5.5': 'Низкая' }, color: 'forest' },
  { value: 'medium', label: 'Средняя', labels: { '5e': 'Средняя', '5.5': 'Умеренная' }, color: 'brass' },
  { value: 'high', label: 'Тяжёлая', labels: { '5e': 'Тяжёлая', '5.5': 'Высокая' }, color: 'ember' },
  {
    value: 'deadly',
    label: 'Смертельная',
    labels: { '5e': 'Смертельная', '5.5': 'Высокая' },
    color: 'oxblood',
  },
];

export const DIFFICULTY_VALUES = DIFFICULTIES.map((difficulty) => difficulty.value);
export const DIFFICULTY_MAP = Object.fromEntries(
  DIFFICULTIES.map((difficulty) => [difficulty.value, difficulty])
);

export const RULESETS = [
  { value: '5e', label: '5e (2014)' },
  { value: '5.5', label: '5.5 (2024)' },
];
export const RULESET_VALUES = RULESETS.map((ruleset) => ruleset.value);

export const MAX_MONSTERS = 12;

export const DIFFICULTY_WEIGHTS_5E = {
  easy: 0.15,
  medium: 0.4,
  high: 0.35,
  deadly: 0.1,
};

export const DIFFICULTY_WEIGHTS_5_5 = {
  easy: 0.15,
  medium: 0.4,
  high: 0.45,
};

// Совместимость: старый импорт без редакции означает 5e.
export const DIFFICULTY_WEIGHTS = DIFFICULTY_WEIGHTS_5E;

export function difficultiesFor(ruleset = '5e') {
  return DIFFICULTIES.filter(
    (difficulty) => ruleset !== '5.5' || difficulty.value !== 'deadly'
  );
}

export function difficultyLabel(value, ruleset = '5e') {
  const item = DIFFICULTY_MAP[value] ?? DIFFICULTY_MAP.any;
  return item.labels[ruleset] ?? item.label;
}

export function actualDifficultyLabel(value, ruleset = '5e') {
  if (value === 'below') return 'Ниже лёгкой';
  if (value === 'above') return ruleset === '5.5' ? 'Выше высокой' : 'Выше смертельной';
  return difficultyLabel(value, ruleset);
}

export function getMeta() {
  return {
    locations: LOCATIONS.map(({ value, label, prepositional, flavor }) => ({
      value,
      label,
      prepositional,
      flavor,
    })),
    races: RACES.map((race) => ({ value: race, label: race })),
    tones: TONES.map(({ value, label }) => ({ value, label })),
    sources: LOOT_SOURCES.map(({ value, label }) => ({ value, label })),
    lootCategories: LOOT_CATEGORIES.map(({ value, label }) => ({ value, label })),
    difficulties: DIFFICULTIES.map(({ value, label, labels, color }) => ({
      value,
      label,
      labels,
      color,
    })),
    rulesets: RULESETS,
    monsterCountMax: MAX_MONSTERS,
    typeLabels: TYPE_LABELS,
  };
}
