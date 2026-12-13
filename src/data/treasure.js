import { MAGIC_ITEMS_BY_RARITY } from './loot.js';
import { formatGp, formatSp, pluralizeRu } from '../lib/text.js';

// Гибрид таблиц DMG и собственных значений. Награда привязана к CR
// сильнейшего врага; для события — к уровню партии.
export const TREASURE_TIERS = [
  {
    tier: 1,
    minCr: 0,
    maxCr: 4,
    label: 'CR 0–4',
    coins: { dice: 2, sides: 6, multiplier: 10, unit: 'sp' },
    gem: { chance: 0.1, dice: 1, sides: 6, multiplier: 10 },
    art: { chance: 0.05, dice: 1, sides: 6, multiplier: 25 },
    magic: { chance: 0, rarities: [] },
  },
  {
    tier: 2,
    minCr: 5,
    maxCr: 10,
    label: 'CR 5–10',
    coins: { dice: 4, sides: 6, multiplier: 10, unit: 'gp' },
    gem: { chance: 0.2, dice: 1, sides: 6, multiplier: 50 },
    art: { chance: 0.1, dice: 1, sides: 6, multiplier: 75 },
    magic: { chance: 0.1, rarities: ['обычный', 'необычный'] },
  },
  {
    tier: 3,
    minCr: 11,
    maxCr: 16,
    label: 'CR 11–16',
    coins: { dice: 4, sides: 6, multiplier: 100, unit: 'gp' },
    gem: { chance: 0.3, dice: 1, sides: 6, multiplier: 250 },
    art: { chance: 0.2, dice: 1, sides: 6, multiplier: 750 },
    magic: { chance: 0.2, rarities: ['редкий'] },
  },
  {
    tier: 4,
    minCr: 17,
    maxCr: 30,
    label: 'CR 17+',
    coins: { dice: 4, sides: 6, multiplier: 1000, unit: 'gp' },
    gem: { chance: 0.4, dice: 1, sides: 6, multiplier: 1000 },
    art: { chance: 0.3, dice: 1, sides: 6, multiplier: 2500 },
    magic: { chance: 0.3, rarities: ['очень редкий'] },
  },
];

export const TREASURE_TIER_BY_CR = TREASURE_TIERS;

export function tierForCr(cr) {
  const value = Number(cr) || 0;
  if (value >= 17) return 4;
  if (value >= 11) return 3;
  if (value >= 5) return 2;
  return 1;
}

export function tierForLevel(level) {
  const value = Number(level) || 1;
  if (value >= 17) return 4;
  if (value >= 11) return 3;
  if (value >= 5) return 2;
  return 1;
}

export function getTreasureTier(tier) {
  return TREASURE_TIERS.find((entry) => entry.tier === tier) ?? TREASURE_TIERS[0];
}

function rollDie(rng, sides) {
  return 1 + Math.floor(rng() * sides);
}

function rollDice(rng, dice, sides) {
  let total = 0;
  for (let index = 0; index < dice; index += 1) {
    total += rollDie(rng, sides);
  }
  return total;
}

function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function magicItemFor(rng, rarities) {
  const available = rarities.flatMap((rarity) => MAGIC_ITEMS_BY_RARITY[rarity] ?? []);
  if (available.length === 0) return null;
  return pickOne(rng, available);
}

export function rollTreasure({ cr = 0, level = null, rng = Math.random } = {}) {
  const tier = level == null ? tierForCr(cr) : tierForLevel(level);
  const config = getTreasureTier(tier);
  const lines = [];
  const breakdown = {
    tier,
    coins: 0,
    gems: 0,
    art: 0,
    magic: 0,
    magicItem: null,
    totalGp: 0,
  };

  const coinsAmount = rollDice(rng, config.coins.dice, config.coins.sides) * config.coins.multiplier;
  const coinsGp = config.coins.unit === 'sp' ? coinsAmount / 10 : coinsAmount;
  breakdown.coins = coinsGp;
  if (config.coins.unit === 'sp') {
    lines.push(
      `Монеты: ${formatSp(coinsAmount)} (${formatGp(coinsGp)})`
    );
  } else {
    lines.push(`Монеты: ${formatGp(coinsGp)}`);
  }

  if (rng() < config.gem.chance) {
    const gemsGp = rollDice(rng, config.gem.dice, config.gem.sides) * config.gem.multiplier;
    breakdown.gems = gemsGp;
    lines.push(
      `${pluralizeRu(1, 'Камень', 'Камни', 'Камни')}: ${formatGp(gemsGp)}`
    );
  }

  if (rng() < config.art.chance) {
    const artGp = rollDice(rng, config.art.dice, config.art.sides) * config.art.multiplier;
    breakdown.art = artGp;
    lines.push(`Предмет искусства: ${formatGp(artGp)}`);
  }

  if (config.magic.chance > 0 && rng() < config.magic.chance) {
    const magicItem = magicItemFor(rng, config.magic.rarities);
    if (magicItem) {
      breakdown.magic = magicItem.price;
      breakdown.magicItem = magicItem;
      lines.push(
        `Магический предмет: ${magicItem.name} (${magicItem.rarity}, ${formatGp(magicItem.price)})`
      );
    }
  }

  breakdown.totalGp = Number(
    (breakdown.coins + breakdown.gems + breakdown.art + breakdown.magic).toFixed(1)
  );
  lines.push(`Итого: ${formatGp(breakdown.totalGp)}`);

  return {
    tier,
    label: `ярус ${tier} (${config.label})`,
    lines,
    ...breakdown,
  };
}

export function treasureSummary(reward) {
  return reward.lines.join(' ');
}
