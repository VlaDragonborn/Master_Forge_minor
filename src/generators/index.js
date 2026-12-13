import { generateEncounter } from './encounter.js';
import { generateEvent } from './event.js';
import { generateLoot } from './loot.js';
import { generateNpc } from './npc.js';
import { TYPE_LABELS } from '../data/meta.js';

export const GENERATORS = {
  npc: generateNpc,
  event: generateEvent,
  loot: generateLoot,
  encounter: generateEncounter,
};

export { TYPE_LABELS };

export function generate(type, params, rng) {
  const generator = GENERATORS[type];
  if (!generator) throw new Error(`Неизвестный тип генератора: ${type}`);
  return generator(params, rng);
}

export function toText(result) {
  if (!result) return '';
  const lines = [result.title];
  if (result.subtitle) lines.push(result.subtitle);
  lines.push('');
  for (const section of result.sections ?? []) {
    lines.push(`${section.label}:`);
    if (section.items) {
      for (const item of section.items) lines.push(`  — ${item}`);
    } else {
      lines.push(`  ${section.text}`);
    }
  }
  if (result.table) {
    lines.push('');
    lines.push(result.table.head.join(' | '));
    for (const row of result.table.rows) lines.push(row.join(' | '));
  }
  if (result.mechanics) {
    lines.push('');
    lines.push(result.mechanics.label);
    for (const line of result.mechanics.lines) lines.push(`  ${line}`);
  }
  if (result.note) {
    lines.push('');
    lines.push(`Заметка: ${result.note}`);
  }
  return lines.join('\n');
}
