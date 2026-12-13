// Сборка файла карточки для скачивания: .md и .txt.
// Модуль чистый: сборка текста не трогает DOM, DOM используется только
// в downloadCard — поэтому toMarkdown/toTxt/safeFileName проверяются в Node.

const MD_MIME = 'text/markdown;charset=utf-8';
const TXT_MIME = 'text/plain;charset=utf-8';
const ACCEPT_MIME = { md: 'text/markdown', txt: 'text/plain' };

const TYPE_FALLBACK = {
  npc: 'NPC',
  event: 'Событие',
  loot: 'Лут',
  encounter: 'Бой',
};

// Имена, которые Windows не даёт использовать как имя файла.
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

const SLUG_LIMIT = 80;

function pad2(value) {
  return String(value).padStart(2, '0');
}

export function formatDateDots(date = new Date()) {
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()}`;
}

export function formatDateIso(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function normalize(result) {
  const type = result?.type ?? 'card';
  const typeLabel = result?.typeLabel ?? TYPE_FALLBACK[type] ?? 'Карточка';
  const ruleset = typeof result?.ruleset === 'string' ? result.ruleset : '';
  const badges = Array.isArray(result?.badges) ? result.badges.filter(Boolean) : [];
  const sections = Array.isArray(result?.sections) ? result.sections.filter(Boolean) : [];
  const note = typeof result?.note === 'string' ? result.note.trim() : '';
  return {
    type,
    typeLabel,
    ruleset,
    badges,
    sections,
    note,
    title: String(result?.title ?? '').trim(),
    subtitle: String(result?.subtitle ?? '').trim(),
    table: result?.table ?? null,
    mechanics: result?.mechanics ?? null,
  };
}

function metaLine(card) {
  return [card.typeLabel, card.ruleset].filter(Boolean).join(', ');
}

// Экранирование inline-текста Markdown: минимум \ * _ ` | и угловые скобки,
// чтобы теги и ссылки в тексте карточки не ломали разметку.
export function escapeMd(text) {
  return String(text ?? '').replace(/([\\*_`|[\]<>])/g, '\\$1');
}

// Внутри code-span экранируется только обратная кавычка.
function codeSpan(text) {
  return `\`${String(text ?? '').replace(/`/g, '\\`')}\``;
}

function mdCell(text) {
  return escapeMd(String(text ?? '').replace(/\r?\n/g, ' ')).trim();
}

export function toMarkdown(result, { date = new Date() } = {}) {
  const card = normalize(result);
  const blocks = [];

  blocks.push(`# ${escapeMd(card.title || 'Без названия')}`);
  if (card.subtitle) blocks.push(`> ${escapeMd(card.subtitle)}`);

  const badgeLine = [card.typeLabel, ...card.badges].filter(Boolean).map(codeSpan).join(' · ');
  if (badgeLine) blocks.push(badgeLine);

  for (const section of card.sections) {
    const parts = [];
    if (section.label) parts.push(`## ${escapeMd(section.label)}`);
    if (Array.isArray(section.items) && section.items.length > 0) {
      parts.push(section.items.map((item) => `- ${escapeMd(item)}`).join('\n'));
    } else if (section.text) {
      parts.push(escapeMd(section.text));
    }
    if (parts.length > 0) blocks.push(parts.join('\n\n'));
  }

  if (Array.isArray(card.table?.head) && card.table.head.length > 0) {
    const head = card.table.head.map(mdCell);
    const separator = head.map((_, index) => (index === 0 ? '---' : '---:'));
    const rows = (card.table.rows ?? []).map(
      (row) => `| ${row.map(mdCell).join(' | ')} |`,
    );
    blocks.push([`| ${head.join(' | ')} |`, `|${separator.join('|')}|`, ...rows].join('\n'));
  }

  if (Array.isArray(card.mechanics?.lines) && card.mechanics.lines.length > 0) {
    const parts = [];
    if (card.mechanics.label) parts.push(`## ${escapeMd(card.mechanics.label)}`);
    parts.push(card.mechanics.lines.map((line) => `- ${escapeMd(line)}`).join('\n'));
    blocks.push(parts.join('\n\n'));
  }

  if (card.note) blocks.push(`> **Заметка:** ${escapeMd(card.note)}`);

  blocks.push('---');
  const meta = metaLine(card);
  blocks.push(
    `*Выгружено из «Кузницы Мастера» ${formatDateDots(date)}.${meta ? ` ${meta}.` : ''}*`,
  );

  return `${blocks.join('\n\n')}\n`;
}

export function toTxt(result, { date = new Date() } = {}) {
  const card = normalize(result);
  const header = [`Кузница Мастера — ${card.typeLabel}`, card.title || 'Без названия'];
  if (card.subtitle) header.push(card.subtitle);

  const blocks = [];

  for (const section of card.sections) {
    const lines = [];
    if (section.label) lines.push(`${section.label}:`);
    if (Array.isArray(section.items) && section.items.length > 0) {
      for (const item of section.items) lines.push(`  — ${item}`);
    } else if (section.text) {
      lines.push(`  ${section.text}`);
    }
    if (lines.length > 0) blocks.push(lines.join('\n'));
  }

  if (Array.isArray(card.table?.head) && card.table.head.length > 0) {
    const lines = [card.table.head.join(' | ')];
    for (const row of card.table.rows ?? []) lines.push(row.join(' | '));
    blocks.push(lines.join('\n'));
  }

  if (Array.isArray(card.mechanics?.lines) && card.mechanics.lines.length > 0) {
    const lines = [];
    if (card.mechanics.label) lines.push(`${card.mechanics.label}:`);
    for (const line of card.mechanics.lines) lines.push(`  ${line}`);
    blocks.push(lines.join('\n'));
  }

  if (card.note) blocks.push(`Заметка: ${card.note}`);

  const meta = metaLine(card);
  blocks.push(`Выгружено: ${formatDateDots(date)}.${meta ? ` ${meta}.` : ''}`);

  return `${[header.join('\n'), ...blocks].join('\n\n')}\n`;
}

export function safeFileName(result, format = 'md', { date = new Date() } = {}) {
  const card = normalize(result);
  const ext = format === 'txt' ? 'txt' : 'md';

  let slug = String(result?.title ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[<>:"/\\|?*]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .slice(0, SLUG_LIMIT)
    .replace(/^[-.]+/, '')
    .replace(/[-.]+$/, '');

  if (WINDOWS_RESERVED.test(slug)) slug = `_${slug}`;
  if (!slug) slug = 'kartochka';

  const type = String(card.type ?? 'card').replace(/[^a-z0-9-]/gi, '') || 'card';

  return `kuznitsa-${type}-${slug}-${formatDateIso(date)}.${ext}`;
}

export function buildExportFile(result, format = 'md', { date = new Date() } = {}) {
  const ext = format === 'txt' ? 'txt' : 'md';
  return {
    ext,
    mime: ext === 'md' ? MD_MIME : TXT_MIME,
    acceptMime: ACCEPT_MIME[ext],
    name: safeFileName(result, ext, { date }),
    content: ext === 'md' ? toMarkdown(result, { date }) : toTxt(result, { date }),
  };
}

// Скачивание: системный диалог в Chrome/Edge, иначе обычный <a download>.
// Возвращает { ok, canceled? }, чтобы вызывающий код решал, показывать ли тост.
export async function downloadCard(result, format = 'md', { date = new Date() } = {}) {
  const file = buildExportFile(result, format, { date });
  const blob = new Blob([file.content], { type: file.mime });

  const picker = typeof window !== 'undefined' ? window.showSaveFilePicker : undefined;

  if (typeof picker === 'function') {
    try {
      const handle = await picker.call(window, {
        suggestedName: file.name,
        types: [
          {
            description: file.ext === 'md' ? 'Markdown' : 'Текстовый файл',
            accept: { [file.acceptMime]: [`.${file.ext}`] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { ok: true, name: file.name, via: 'picker' };
    } catch (error) {
      // Отмена диалога — не ошибка и не повод для тоста.
      if (error?.name === 'AbortError') {
        return { ok: false, canceled: true, via: 'picker' };
      }
      // SecurityError, NotAllowedError, TypeError — уходим в обычное скачивание.
    }
  }

  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, name: file.name, via: 'anchor' };
  } catch (error) {
    return { ok: false, error };
  }
}
