import {
  AGE_RANGES,
  APPEARANCE,
  BACKSTORY,
  FEMALE_NAMES,
  MALE_NAMES,
  QUIRKS,
  RACES,
  RACIAL_TRAITS,
  SURNAME_FORMS,
  rolesForLocation,
} from '../data/npc.js';
import { getLocation } from '../data/locations.js';
import { getTone } from '../data/tones.js';
import { TYPE_LABELS } from '../data/meta.js';
import { byGender, capitalize, nounRu, raceLabel, roleLabel } from '../lib/text.js';
import { int, pick } from '../lib/rng.js';

const lowerFirst = (text) => {
  const value = text ?? '';
  return value ? value.charAt(0).toLowerCase() + value.slice(1) : value;
};

const stripPeriod = (text) => String(text ?? '').replace(/[.!?…]+$/, '');

function genderize(text, gender) {
  if (gender !== 'female') return text;
  const replaceWord = (source, from, to) =>
    source.replace(new RegExp(`(?<!\\p{L})${from}(?!\\p{L})`, 'giu'), to);
  return [
    ['он', 'она'],
    ['его', 'её'],
    ['ему', 'ей'],
    ['него', 'неё'],
    ['ним', 'ней'],
    ['один', 'одна'],
    ['видел', 'видела'],
    ['нанял', 'наняла'],
    ['вернулся', 'вернулась'],
    ['прищурен', 'прищурена'],
  ].reduce((value, [from, to]) => replaceWord(value, from, to), String(text ?? ''));
}

function pickName(rng, gender, race) {
  const pool = gender === 'female' ? FEMALE_NAMES : MALE_NAMES;
  const racial = pool.filter((entry) => entry.race === race);
  const entry = racial.length > 0 && rng() < 0.8 ? pick(rng, racial) : pick(rng, pool);
  return entry.name;
}

function pickSurname(rng, gender) {
  const form = pick(rng, SURNAME_FORMS);
  return byGender(gender, form.m, form.f);
}

function pickRole(rng, location) {
  const { local, common } = rolesForLocation(location);
  if (local.length > 0 && rng() < 0.6) return pick(rng, local);
  return pick(rng, common);
}

function mechanicsFor({ level, ruleset, role, race }) {
  const cr = Math.min(10, Math.max(0, Math.floor(level / 2)));
  const hp = 4 + cr * 9;
  const dice = Math.max(1, Math.round(hp / 5));
  const ac = 10 + Math.min(4, Math.ceil(cr / 2));
  const initiative = Math.floor(cr / 3);
  const proficiency = 2 + Math.floor((level - 1) / 4);
  const trait = RACIAL_TRAITS[race];

  const lines = [
    `CR ${cr}; HP ${hp} (${dice}d8), AC ${ac}, инициатива +${initiative}.`,
    `Бонус мастерства +${proficiency}; навыки: ${role.skills}.`,
    `Оружие: ${role.weapon}.`,
    `Раса: ${race} — ${trait.name}. ${trait.text}`,
  ];

  if (ruleset === '5.5') {
    return {
      label: 'Механика (5.5, 2024)',
      lines: [
        `CR ${cr}; HP ${hp} (${dice}d8), AC ${ac}.`,
        `Инициатива +${initiative}; бонус мастерства +${proficiency}; навыки: ${role.skills}.`,
        `Оружие: ${role.weapon}. В 2024 у НИП нет отдельных спасбросков — используйте проверки.`,
        `Раса: ${race} — ${trait.name}. ${trait.text}`,
      ],
    };
  }

  return {
    label: 'Механика (5e)',
    lines: [
      ...lines,
      `При необходимости — проверка d20 + ${proficiency} по профильному навыку.`,
    ],
  };
}

export function generateNpc(
  {
    location = 'дорога',
    raceMode = 'any',
    race = null,
    tone = 'gloomy',
    level = 5,
    ruleset = '5e',
  } = {},
  rng
) {
  const place = getLocation(location);
  const selectedRace =
    raceMode === 'fixed' && RACES.includes(race) ? race : pick(rng, RACES);
  const gender = rng() < 0.5 ? 'male' : 'female';
  const ageRange = AGE_RANGES[selectedRace] ?? AGE_RANGES.человек;
  const age = int(rng, ageRange[0], ageRange[1]);
  const role = pickRole(rng, location);
  const toneData = getTone(tone);
  const roleName = roleLabel(role, gender);
  const raceName = raceLabel(selectedRace, gender);
  const name = `${pickName(rng, gender, selectedRace)} ${pickSurname(rng, gender)}`;

  const buildForm = pick(rng, APPEARANCE.build);
  const build = byGender(gender, buildForm.m, buildForm.f);
  const feature = genderize(pick(rng, APPEARANCE.feature), gender);
  const clothes = pick(rng, APPEARANCE.clothes);
  const toneDetail = pick(rng, toneData.appearance);
  const appearance = `${capitalize(build)}, ${feature}. Одежда — ${clothes}. ${capitalize(toneDetail)}.`;

  const origin = stripPeriod(genderize(pick(rng, BACKSTORY.origin), gender));
  const past = lowerFirst(stripPeriod(genderize(pick(rng, BACKSTORY.past), gender)));
  const present = stripPeriod(genderize(pick(rng, BACKSTORY.present), gender));
  const toneBackstory = lowerFirst(stripPeriod(genderize(pick(rng, toneData.backstory), gender)));
  const backstory = `${origin}; ${past}. ${present}; ${toneBackstory}.`;

  const quirk = pick(rng, QUIRKS);
  const mechanics = mechanicsFor({ level, ruleset, role, race: selectedRace });
  const genderLabel = byGender(gender, 'мужчина', 'женщина');
  const ageLabel = `${age} ${nounRu(age, ['год', 'года', 'лет'])}`;

  return {
    type: 'npc',
    typeLabel: TYPE_LABELS.npc,
    ruleset,
    title: name,
    subtitle: `${raceName}, ${roleName} · уровень ${level} · ${place.label}`,
    badges: [raceName, genderLabel, ageLabel, ruleset],
    sections: [
      { label: 'Внешность', text: appearance },
      { label: 'Особенность', text: quirk },
      { label: 'Краткая предыстория', text: backstory },
    ],
    mechanics,
  };
}
