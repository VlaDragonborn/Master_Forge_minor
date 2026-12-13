import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  buildExportFile,
  escapeMd,
  safeFileName,
  toMarkdown,
  toTxt,
} from '../../src/lib/cardExport.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, 'fixtures');
const read = (name) => fs.readFileSync(path.join(fixtures, name), 'utf8');

// Эталонная карточка «Находка в ящике» из docs/idz2-plan/02-card-export.md.
const CARD = JSON.parse(read('nahodka-v-yashchike.json'));
const EXPECTED_MD = read('nahodka-v-yashchike.md');
const EXPECTED_TXT = read('nahodka-v-yashchike.txt');
const DATE = new Date(2026, 11, 13);

describe('cardExport: эталонная карточка', () => {
  it('toMarkdown совпадает с утверждённым примером побайтово', () => {
    expect(toMarkdown(CARD, { date: DATE })).toBe(EXPECTED_MD);
  });

  it('toTxt совпадает с утверждённым примером побайтово', () => {
    expect(toTxt(CARD, { date: DATE })).toBe(EXPECTED_TXT);
  });

  it('сохраняет неразрывный пробел в ценах и en dash в диапазоне', () => {
    const md = toMarkdown(CARD, { date: DATE });
    expect(md).toContain('150\u00A0gp');
    expect(md).toContain('уровни 5–10');
    expect(md).not.toContain('150 gp');
  });

  it('имя файла: тип, слаг и дата', () => {
    expect(safeFileName(CARD, 'md', { date: DATE })).toBe(
      'kuznitsa-loot-находка-в-ящике-2026-12-13.md',
    );
    expect(safeFileName(CARD, 'txt', { date: DATE })).toBe(
      'kuznitsa-loot-находка-в-ящике-2026-12-13.txt',
    );
  });

  it('buildExportFile отдаёт расширение, MIME и содержимое', () => {
    const md = buildExportFile(CARD, 'md', { date: DATE });
    expect(md.ext).toBe('md');
    expect(md.mime).toContain('text/markdown');
    expect(md.content).toBe(EXPECTED_MD);

    const txt = buildExportFile(CARD, 'txt', { date: DATE });
    expect(txt.ext).toBe('txt');
    expect(txt.mime).toContain('text/plain');
    expect(txt.content).toBe(EXPECTED_TXT);
  });
});

describe('cardExport: имя файла', () => {
  const name = (title, format = 'md') =>
    safeFileName({ type: 'npc', title }, format, { date: DATE });

  it('заменяет запрещённые для Windows символы', () => {
    const result = name('a/b\\c:d*e?f"g<h>i|j');
    expect(result).toBe('kuznitsa-npc-a-b-c-d-e-f-g-h-i-j-2026-12-13.md');
    expect(result).not.toMatch(/[<>:"/\\|?*]/);
  });

  it('пустое или пробельное название даёт kartochka', () => {
    expect(name('')).toBe('kuznitsa-npc-kartochka-2026-12-13.md');
    expect(name('   ')).toBe('kuznitsa-npc-kartochka-2026-12-13.md');
  });

  it('зарезервированные имена Windows получают подчёркивание', () => {
    expect(name('CON')).toContain('-_con-');
    expect(name('NUL')).toContain('-_nul-');
    expect(name('COM1')).toContain('-_com1-');
  });

  it('длинный слаг обрезается, имя остаётся разумным', () => {
    const result = name('я'.repeat(300));
    expect(result.length).toBeLessThan(130);
    expect(result.startsWith('kuznitsa-npc-яяя')).toBe(true);
    expect(result.endsWith('-2026-12-13.md')).toBe(true);
  });

  it('убирает двоеточия и точки по краям', () => {
    expect(name(':Тест.')).toBe('kuznitsa-npc-тест-2026-12-13.md');
  });
});

describe('cardExport: markdown', () => {
  it('экранирует спецсимволы разметки', () => {
    expect(escapeMd('a*b_c`d|e')).toBe('a\\*b\\_c\\`d\\|e');
    expect(escapeMd('обычный текст — с тире')).toBe('обычный текст — с тире');
  });

  it('не ломается на пустой карточке', () => {
    const md = toMarkdown({}, { date: DATE });
    expect(md).toContain('# Без названия');
    // Тип не указан — подставляется метка «Карточка», поэтому она есть в подвале.
    expect(md).toContain('*Выгружено из «Кузницы Мастера» 13.12.2026. Карточка.*');
    expect(md).not.toContain('undefined');
  });

  it('таблица боя идёт pipe-таблицей, остальные колонки по правому краю', () => {
    const md = toMarkdown(
      {
        type: 'encounter',
        typeLabel: 'Бой',
        ruleset: '5e',
        title: 'Столкновение',
        table: {
          head: ['Противник', 'CR', 'Кол-во', 'XP'],
          rows: [['Грифон', '2', '1', '450']],
        },
      },
      { date: DATE },
    );
    expect(md).toContain('| Противник | CR | Кол-во | XP |');
    expect(md).toContain('|---|---:|---:|---:|');
    expect(md).toContain('| Грифон | 2 | 1 | 450 |');
  });

  it('заметка выводится цитатой', () => {
    const md = toMarkdown({ type: 'npc', title: 'Т', note: 'Просто заметка' }, { date: DATE });
    expect(md).toContain('> **Заметка:** Просто заметка');
  });
});
