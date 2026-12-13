import { getLocation } from '../data/locations.js';
import { getMonsterPool, getTactics } from '../data/monsters.js';
import {
  DIFFICULTY_WEIGHTS_5E,
  DIFFICULTY_WEIGHTS_5_5,
  MAX_MONSTERS,
  TYPE_LABELS,
  actualDifficultyLabel,
} from '../data/meta.js';
import { rollTreasure } from '../data/treasure.js';
import { formatNumber, nounRu, withPeriod } from '../lib/text.js';
import { pick } from '../lib/rng.js';

// Пороги XP на персонажа по DMG 5e: лёгкий / средний / тяжёлый / смертельный.
const XP_5E = {
  1: [25, 50, 75, 100],
  2: [50, 100, 150, 200],
  3: [75, 150, 225, 400],
  4: [125, 250, 375, 500],
  5: [250, 500, 750, 1100],
  6: [300, 600, 900, 1400],
  7: [350, 750, 1100, 1700],
  8: [450, 900, 1400, 2100],
  9: [550, 1100, 1600, 2600],
  10: [600, 1200, 1900, 2800],
  11: [800, 1600, 2400, 3600],
  12: [1000, 2000, 3000, 4500],
  13: [1100, 2200, 3400, 5100],
  14: [1250, 2500, 3800, 5700],
  15: [1400, 2800, 4300, 6400],
  16: [1600, 3200, 4800, 7200],
  17: [2000, 3900, 5900, 8800],
  18: [2100, 4200, 6300, 9500],
  19: [2400, 4900, 7300, 10900],
  20: [2800, 5700, 8500, 12700],
};

// Бюджет XP на персонажа по DMG 2024 (низкий / умеренный / высокий).
const XP_2024 = {
  1: [50, 75, 100],
  2: [100, 150, 200],
  3: [150, 225, 400],
  4: [250, 375, 500],
  5: [500, 750, 1100],
  6: [600, 1000, 1400],
  7: [750, 1300, 1700],
  8: [1000, 1700, 2100],
  9: [1300, 2000, 2600],
  10: [1600, 2300, 3100],
  11: [1900, 2900, 4100],
  12: [2200, 3700, 4700],
  13: [2600, 4200, 5400],
  14: [2900, 4900, 6200],
  15: [3300, 5400, 7800],
  16: [3800, 6100, 9800],
  17: [4500, 7200, 11700],
  18: [5000, 8800, 14200],
  19: [5500, 9900, 17200],
  20: [6400, 11500, 22000],
};

const BANDS_5E = ['easy', 'medium', 'high', 'deadly'];
const MULTIPLIER_STEPS = [1, 1.5, 2, 2.5, 3, 4];
const RANKS = { below: 0, easy: 1, medium: 2, high: 3, deadly: 4, above: 5 };
const DEADLY_CAP = 1.5;
const WEAK_XP_SHARE = 0.05;
const CR_FLOOR = 3;
const CR_WIDE_FLOOR = 6;

function effectiveGroup(players, allies) {
  return players + allies * 0.5;
}

function thresholdsFor(level, ruleset, group) {
  const table = ruleset === '5.5' ? XP_2024 : XP_5E;
  return (table[level] ?? XP_5E[1]).map((value) => value * group);
}

function normalizeDifficulty(difficulty, ruleset) {
  if (ruleset === '5.5' && difficulty === 'deadly') return 'high';
  return difficulty;
}

function targetUpper(difficulty, ruleset, thresholds) {
  if (ruleset === '5.5') {
    const [low, moderate, high] = thresholds;
    return { easy: low, medium: moderate, high }[difficulty] ?? high;
  }
  const [easy, medium, high, deadly] = thresholds;
  return {
    easy: medium,
    medium: high,
    high: deadly,
    deadly: deadly * DEADLY_CAP,
  }[difficulty] ?? deadly * DEADLY_CAP;
}

function actualLabel(xp, ruleset, thresholds) {
  if (ruleset === '5.5') {
    const [low, moderate, high] = thresholds;
    if (xp <= low) return 'easy';
    if (xp <= moderate) return 'medium';
    if (xp <= high) return 'high';
    return 'above';
  }
  const [easy, medium, high, deadly] = thresholds;
  if (xp < easy) return 'below';
  if (xp < medium) return 'easy';
  if (xp < high) return 'medium';
  if (xp < deadly) return 'high';
  if (xp <= deadly * DEADLY_CAP) return 'deadly';
  return 'above';
}

function multiplierFor(count, group) {
  let index =
    count <= 1 ? 0 : count === 2 ? 1 : count <= 6 ? 2 : count <= 10 ? 3 : count <= 14 ? 4 : 5;
  const shift = group < 3 ? 1 : group >= 6 ? -1 : 0;
  index = Math.max(0, Math.min(MULTIPLIER_STEPS.length - 1, index + shift));
  return MULTIPLIER_STEPS[index];
}

function relevantCount(groups, totalCount, rawXp) {
  const threshold = rawXp * WEAK_XP_SHARE;
  const flags = groups.map((group) => group.monster.xp < threshold);
  if (!flags.some((isWeak) => !isWeak)) return totalCount;
  return groups.reduce(
    (sum, group, index) => sum + (flags[index] ? 0 : group.count),
    0
  );
}

function buildCandidate(groups, context) {
  const totalCount = groups.reduce((sum, group) => sum + group.count, 0);
  const rawXp = groups.reduce(
    (sum, group) => sum + group.monster.xp * group.count,
    0
  );
  const weakCount =
    context.ruleset === '5e' ? relevantCount(groups, totalCount, rawXp) : totalCount;
  const multiplier =
    context.ruleset === '5e' ? multiplierFor(weakCount, context.group) : 1;
  const adjustedXp = rawXp * multiplier;
  return {
    groups,
    totalCount,
    rawXp,
    multiplier,
    relevantCount: weakCount,
    adjustedXp,
    label: actualLabel(adjustedXp, context.ruleset, context.thresholds),
  };
}

function* typeCombinations(pool) {
  for (let first = 0; first < pool.length; first += 1) {
    yield [pool[first]];
    for (let second = first + 1; second < pool.length; second += 1) {
      yield [pool[first], pool[second]];
      for (let third = second + 1; third < pool.length; third += 1) {
        yield [pool[first], pool[second], pool[third]];
      }
    }
  }
}

function* compositions(total, parts, prefix = []) {
  if (parts === 1) {
    yield [...prefix, total];
    return;
  }
  for (let first = 1; first <= total - parts + 1; first += 1) {
    yield* compositions(total - first, parts - 1, [...prefix, first]);
  }
}

function* candidatesForCount(pool, count, context) {
  for (const types of typeCombinations(pool)) {
    if (types.length > count) continue;
    for (const counts of compositions(count, types.length)) {
      yield buildCandidate(
        types.map((monster, index) => ({ monster, count: counts[index] })),
        context
      );
    }
  }
}

function countOrder(requested) {
  const result = [requested];
  for (let offset = 1; offset < MAX_MONSTERS; offset += 1) {
    for (const count of [requested - offset, requested + offset]) {
      if (count >= 1 && count <= MAX_MONSTERS && !result.includes(count)) {
        result.push(count);
      }
    }
  }
  return result;
}

function poolTiers(pool, level) {
  const base = pool.filter((monster) => monster.cr <= level);
  const strict = base.filter(
    (monster) => monster.cr >= Math.max(0, level - CR_FLOOR)
  );
  const wide = base.filter(
    (monster) => monster.cr >= Math.max(0, level - CR_WIDE_FLOOR)
  );
  const tiers = [];
  for (const list of [strict, wide, base]) {
    if (list.length === 0) continue;
    const duplicate = tiers.some(
      (existing) =>
        existing.length === list.length &&
        existing.every((monster, index) => monster === list[index])
    );
    if (!duplicate) tiers.push(list);
  }
  return {
    tiers: tiers.length > 0 ? tiers : [pool],
    strictAvailable: strict.length > 0,
  };
}

function keepTop(entries, entry, limit = 2) {
  entries.push(entry);
  entries.sort((a, b) => a.gap - b.gap);
  return entries.slice(0, limit);
}

function findForCount(pool, count, target, context, rng) {
  let entries = [];
  for (const candidate of candidatesForCount(pool, count, context)) {
    if (candidate.label !== target.key) continue;
    if (candidate.adjustedXp > target.upper + 1e-9) continue;
    entries = keepTop(entries, {
      candidate,
      gap: target.upper - candidate.adjustedXp,
    });
  }
  if (entries.length === 0) return null;
  return { candidate: pick(rng, entries).candidate, count };
}

function searchTarget(tiers, requested, target, context, rng) {
  const orders = countOrder(requested);
  for (const pool of tiers) {
    for (const count of orders) {
      const found = findForCount(pool, count, target, context, rng);
      if (found) {
        return {
          candidate: found.candidate,
          count,
          relaxedCr: pool !== tiers[0],
        };
      }
    }
  }
  return null;
}

function chooseTarget(rng, ruleset) {
  const weights =
    ruleset === '5.5' ? DIFFICULTY_WEIGHTS_5_5 : DIFFICULTY_WEIGHTS_5E;
  const bands = ruleset === '5.5' ? ['easy', 'medium', 'high'] : BANDS_5E;
  const roll = rng();
  let cursor = 0;
  for (const band of bands) {
    cursor += weights[band];
    if (roll <= cursor) return band;
  }
  return bands[bands.length - 1];
}

function findMaxPossible(tiers, requested, context, allowAbove) {
  let best = null;
  for (const pool of tiers) {
    for (let count = 1; count <= MAX_MONSTERS; count += 1) {
      for (const candidate of candidatesForCount(pool, count, context)) {
        if (!allowAbove && candidate.label === 'above') continue;
        const rank = RANKS[candidate.label] ?? -1;
        if (rank < 0) continue;
        const countDiff = Math.abs(count - requested);
        if (
          !best ||
          rank > best.rank ||
          (rank === best.rank && countDiff < best.countDiff)
        ) {
          best = { candidate, rank, countDiff };
        }
      }
    }
  }
  return best?.candidate ?? null;
}

function fallbackSingle(pool, context) {
  const monster =
    [...pool].sort(
      (a, b) =>
        Math.abs(a.cr - context.level) - Math.abs(b.cr - context.level)
    )[0] ?? { name: 'Противник', cr: 0, crLabel: '0', xp: 10, role: 'minion' };
  return buildCandidate([{ monster, count: 1 }], context);
}

function resolveCount(monsterCount, players) {
  if (monsterCount === 'auto' || monsterCount == null) {
    return Math.min(MAX_MONSTERS, Math.max(1, players));
  }
  const value = Number(monsterCount);
  if (!Number.isFinite(value)) {
    return Math.min(MAX_MONSTERS, Math.max(1, players));
  }
  return Math.min(MAX_MONSTERS, Math.max(1, Math.trunc(value)));
}

export function generateEncounter(
  {
    level = 1,
    players = 4,
    allies = 0,
    difficulty = 'any',
    location = 'дорога',
    ruleset = '5e',
    monsterCount = 'auto',
  } = {},
  rng
) {
  const safeLevel = Math.min(20, Math.max(1, Number(level) || 1));
  const safePlayers = Math.min(8, Math.max(1, Number(players) || 1));
  const safeAllies = Math.min(6, Math.max(0, Number(allies) || 0));
  const group = effectiveGroup(safePlayers, safeAllies);
  const place = getLocation(location);
  const rawPool = getMonsterPool(location);
  const thresholds = thresholdsFor(safeLevel, ruleset, group);
  const normalized = normalizeDifficulty(difficulty, ruleset);
  const requestedCount = resolveCount(monsterCount, safePlayers);
  const targetKey = normalized === 'any' ? chooseTarget(rng, ruleset) : normalized;
  const target = {
    key: targetKey,
    upper: targetUpper(targetKey, ruleset, thresholds),
  };
  const context = {
    level: safeLevel,
    ruleset,
    group,
    thresholds,
  };
  const { tiers, strictAvailable } = poolTiers(rawPool, safeLevel);

  const found = searchTarget(tiers, requestedCount, target, context, rng);
  let chosen = found?.candidate;
  let relaxedCr = (found?.relaxedCr ?? false) || !strictAvailable;
  let actualCount = found?.count ?? requestedCount;

  if (!chosen) {
    chosen = findMaxPossible(tiers, requestedCount, context, ruleset === '5.5');
    if (!chosen && ruleset === '5e') {
      chosen = findMaxPossible(tiers, requestedCount, context, true);
    }
  }
  if (!chosen) chosen = fallbackSingle(tiers[0], context);

  actualCount = chosen.totalCount;
  const strongest = chosen.groups.reduce(
    (best, groupEntry) =>
      groupEntry.monster.cr > best.cr ? groupEntry.monster : best,
    chosen.groups[0].monster
  );
  const reward = rollTreasure({ cr: strongest.cr, rng });
  const actualName = actualDifficultyLabel(chosen.label, ruleset);
  const targetName = actualDifficultyLabel(targetKey, ruleset);
  const requestedName =
    difficulty === 'any'
      ? 'Любая'
      : actualDifficultyLabel(normalized, ruleset);
  const countChanged = actualCount !== requestedCount;
  const labelsDiffer = chosen.label !== targetKey;

  const rows = chosen.groups.map((groupEntry) => [
    groupEntry.monster.name,
    groupEntry.monster.crLabel,
    String(groupEntry.count),
    String(groupEntry.monster.xp * groupEntry.count),
  ]);

  const lines =
    ruleset === '5.5'
      ? [
          `Цель: ${requestedName}${difficulty === 'any' ? ` → ${targetName}` : ''}.`,
          `Эффективная группа: ${formatNumber(group)} (${safePlayers} ${nounRu(safePlayers, ['игрок', 'игрока', 'игроков'])}, ${safeAllies} ${nounRu(safeAllies, ['союзник', 'союзника', 'союзников'])}).`,
          `Бюджет 2024: до ${formatNumber(target.upper)} XP.`,
          `Сумма XP: ${formatNumber(chosen.rawXp)}; множитель не применяется; итог ${formatNumber(chosen.adjustedXp)} XP.`,
          `Фактическая сложность: ${actualName}.`,
          `Монстров: ${actualCount}${countChanged ? ` (запрошено ${requestedCount})` : ''}.`,
          `Награда: по CR ${strongest.crLabel} (${reward.label}).`,
        ]
      : [
          `Цель: ${requestedName}${difficulty === 'any' ? ` → ${targetName}` : ''}.`,
          `Эффективная группа: ${formatNumber(group)} (${safePlayers} ${nounRu(safePlayers, ['игрок', 'игрока', 'игроков'])}, ${safeAllies} ${nounRu(safeAllies, ['союзник', 'союзника', 'союзников'])}).`,
          `Пороги: лёгкая ${formatNumber(thresholds[0])}, средняя ${formatNumber(thresholds[1])}, тяжёлая ${formatNumber(thresholds[2])}, смертельная ${formatNumber(thresholds[3])} XP.`,
          `Сырой XP: ${formatNumber(chosen.rawXp)}; множитель ×${formatNumber(chosen.multiplier)} (${chosen.relevantCount} ${nounRu(chosen.relevantCount, ['враг', 'врага', 'врагов'])} в расчёте); итог ${formatNumber(chosen.adjustedXp)} XP.`,
          `Фактическая сложность: ${actualName}.`,
          `Монстров: ${actualCount}${countChanged ? ` (запрошено ${requestedCount})` : ''}.`,
          `Награда: по CR ${strongest.crLabel} (${reward.label}).`,
        ];

  if (relaxedCr) {
    lines.push('CR-окно расширено: в локации не хватило монстров в границах уровня.');
  }
  if (labelsDiffer && difficulty !== 'any') {
    lines.push(`Запрошенная сложность недостижима: цель ${targetName}, факт ${actualName}.`);
  }
  if (chosen.label === 'above') {
    lines.push(
      ruleset === '5.5'
        ? 'Бой выше верхней границы 2024 — проверьте состав вручную.'
        : 'Бой выше предела 1.5 × deadly — проверьте состав вручную.'
    );
  }
  if (chosen.label === 'below') {
    lines.push('Бой ниже лёгкой — для этой группы он может быть слишком простым.');
  }
  if (actualCount === 1 && safePlayers >= 3) {
    lines.push(
      `Один враг против ${safePlayers} ${nounRu(safePlayers, ['игрока', 'игроков', 'игроков'])}: добавьте миньонов или снизьте сложность.`
    );
  }
  if (actualCount > safePlayers * 2) {
    lines.push('Врагов больше, чем вдвое больше игроков: возможен эффект массовых заклинаний.');
  }

  return {
    type: 'encounter',
    typeLabel: TYPE_LABELS.encounter,
    ruleset,
    title: `Столкновение ${place.prepositional}`,
    subtitle: `${safePlayers} ${nounRu(safePlayers, ['игрок', 'игрока', 'игроков'])}, ${safeAllies} ${nounRu(
      safeAllies,
      ['союзник', 'союзника', 'союзников']
    )} · уровень ${safeLevel} · ${place.label}`,
    badges: [actualName, place.label, ruleset],
    table: {
      head: ['Противник', 'CR', 'Кол-во', 'XP'],
      rows,
    },
    sections: [
      { label: 'Тактика', text: pick(rng, getTactics(location)) },
      { label: 'Награда', text: reward.lines.map(withPeriod).join(' ') },
    ],
    mechanics: {
      label: ruleset === '5.5' ? 'Расчёт (2024, ориентировочно)' : 'Расчёт (5e)',
      lines,
    },
  };
}
