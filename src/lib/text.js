// Русская типографика и морфология для генераторов.
// Функции чистые: никакого DOM, чтобы их можно было использовать и на сервере.

const NBSP = '\u00A0';

export function pluralizeRu(count, one, few, many) {
  const n = Math.abs(Number(count));
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function nounRu(count, forms) {
  return pluralizeRu(count, forms[0], forms[1], forms[2]);
}

export function byGender(gender, male, female) {
  return gender === 'female' ? female : male;
}

export function agree(gender, masculine, feminine) {
  return byGender(gender, masculine, feminine);
}

export function capitalize(text) {
  const value = String(text ?? '');
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function withPeriod(text) {
  const value = String(text ?? '').trim();
  if (!value) return value;
  return /[.!?…]$/.test(value) ? value : `${value}.`;
}

export function joinRu(items) {
  const list = items.filter(Boolean);
  if (list.length === 0) return '';
  if (list.length === 1) return list[0];
  return `${list.slice(0, -1).join(', ')} и ${list[list.length - 1]}`;
}

export function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value ?? '');
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(number);
}

export function formatGp(value) {
  return `${formatNumber(value)}${NBSP}gp`;
}

export function formatSp(value) {
  return `${formatNumber(value)}${NBSP}sp`;
}

export function formatGpRange(min, max) {
  return `${formatNumber(min)}–${formatNumber(max)}${NBSP}gp`;
}

export function formatDateRu(iso, now = new Date()) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const sameYear = date.getFullYear() === now.getFullYear();
  const datePart = date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const timePart = date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
}

export function countLabel(count, forms = ['карточка', 'карточки', 'карточек']) {
  return `${count} ${nounRu(count, forms)}`;
}

// Склонение названий рас в зависимости от пола. Для названий, которые
// не меняются (человек, полурослик), обе формы совпадают.
const RACE_GENDER_FORMS = {
  человек: ['человек', 'человек'],
  эльф: ['эльф', 'эльфийка'],
  полуэльф: ['полуэльф', 'полуэльфийка'],
  дварф: ['дварф', 'дварфийка'],
  полурослик: ['полурослик', 'полурослица'],
  гном: ['гном', 'гномка'],
  полуорк: ['полуорк', 'полуорчиха'],
  тифлинг: ['тифлинг', 'тифлингша'],
};

export function raceLabel(race, gender = 'male') {
  const forms = RACE_GENDER_FORMS[race] ?? [race, race];
  return byGender(gender, forms[0], forms[1]);
}

export function roleLabel(role, gender = 'male') {
  if (!role) return '';
  if (typeof role === 'string') return role;
  return byGender(gender, role.nameM ?? role.name, role.nameF ?? role.name);
}

// Для прилагательных, которые хранятся парой { m, f }.
export function adjective(gender, forms) {
  if (!forms) return '';
  if (typeof forms === 'string') return forms;
  return byGender(gender, forms.m ?? forms.f, forms.f ?? forms.m);
}
