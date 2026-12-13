import {
  LOOT_CATEGORY_LABELS,
  LOOT_DETAILS,
  TIER_LABELS,
  getLootSource,
  itemsForTier,
} from '../data/loot.js';
import { getLocation } from '../data/locations.js';
import { getTone } from '../data/tones.js';
import { TYPE_LABELS } from '../data/meta.js';
import { capitalize, formatGp, nounRu } from '../lib/text.js';
import { int, pick } from '../lib/rng.js';

function tierForLevel(level) {
  if (level <= 4) return 1;
  if (level <= 10) return 2;
  if (level <= 16) return 3;
  return 4;
}

function weightedCategory(rng, weights) {
  const entries = Object.entries(weights).filter(([, weight]) => weight > 0);
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * total;
  for (const [category, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return category;
  }
  return entries[entries.length - 1]?.[0] ?? 'junk';
}

function chooseItems(rng, { tier, source, category, count }) {
  const pool = itemsForTier(tier);
  const selected = [];
  let guard = 0;
  while (selected.length < count && guard < 40) {
    guard += 1;
    const targetCategory = category === 'any' ? weightedCategory(rng, source.weights) : category;
    const candidates = pool.filter(
      (item) => item.category === targetCategory && !selected.some((entry) => entry.name === item.name)
    );
    if (candidates.length > 0) {
      selected.push(pick(rng, candidates));
    } else if (category !== 'any') {
      const fallback = pool.filter((item) => !selected.some((entry) => entry.name === item.name));
      if (fallback.length > 0) selected.push(pick(rng, fallback));
    }
  }
  return selected;
}

export function generateLoot(
  {
    level = 1,
    location = 'дорога',
    source = 'сундук',
    category = 'any',
    tone = 'gloomy',
    ruleset = '5e',
  } = {},
  rng
) {
  const tier = tierForLevel(level);
  const place = getLocation(location);
  const sourceData = getLootSource(source);
  const toneData = getTone(tone);
  const count = int(rng, sourceData.count[0], sourceData.count[1]);
  const items = chooseItems(rng, {
    tier,
    source: sourceData,
    category,
    count,
  });
  const total = Number(items.reduce((sum, item) => sum + item.price, 0).toFixed(1));
  const categoryLabel = LOOT_CATEGORY_LABELS[category] ?? LOOT_CATEGORY_LABELS.any;
  const scene = `${sourceData.scene} ${place.flavor} ${capitalize(pick(rng, toneData.lootScene))}`;
  const detail = pick(rng, LOOT_DETAILS);

  return {
    type: 'loot',
    typeLabel: TYPE_LABELS.loot,
    ruleset,
    title: `Находка ${sourceData.title}`,
    subtitle: `${place.label} · уровень ${level} · ${sourceData.label} · ${categoryLabel}`,
    badges: [sourceData.label, categoryLabel, TIER_LABELS[tier]],
    sections: [
      {
        label: 'Содержимое',
        items: items.map(
          (item) => `${item.name} — ${item.rarity}, ${formatGp(item.price)}`
        ),
      },
      { label: 'Сцена находки', text: scene },
      { label: 'Деталь', text: detail },
    ],
    mechanics: {
      label: 'Ценность',
      lines: [
        `Предметов: ${items.length} ${nounRu(items.length, ['штука', 'штуки', 'штук'])}.`,
        `Итого: ${formatGp(total)}.`,
        `Ярус ${tier}: ${TIER_LABELS[tier]}.`,
      ],
    },
  };
}
