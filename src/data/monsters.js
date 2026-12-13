// Пул противников по локациям. 91 позиция вместо 59 (+54 %), CR 0–24.
// Роли нужны для смешанных групп: лидер, тяжёлый, быстрый, заклинатель, соло.
import { LOCATION_NAMES } from './locations.js';

const monster = (name, cr, xp, role = 'minion') => ({
  name,
  cr,
  crLabel: String(cr).replace('.', ',').replace('0,125', '1/8').replace('0,25', '1/4').replace('0,5', '1/2'),
  xp,
  role,
});

export const MONSTERS = {
  'дорога': [
    monster('Бандит', 0.125, 25, 'minion'),
    monster('Гоблин', 0.25, 50, 'skirmisher'),
    monster('Волк', 0.25, 50, 'skirmisher'),
    monster('Орк', 0.5, 100, 'brute'),
    monster('Разбойник', 0.5, 100, 'skirmisher'),
    monster('Варг', 1, 200, 'brute'),
    monster('Грифон', 2, 450, 'brute'),
    monster('Огр', 2, 450, 'brute'),
    monster('Ветеран', 3, 700, 'leader'),
    monster('Тролль', 5, 1800, 'brute'),
    monster('Молодой дракон', 7, 2900, 'solo'),
    monster('Взрослый дракон', 14, 11500, 'solo'),
    monster('Древний дракон', 20, 25000, 'solo'),
  ],
  'лес': [
    monster('Волчонок', 0.125, 25, 'skirmisher'),
    monster('Гоблин', 0.25, 50, 'skirmisher'),
    monster('Волк', 0.25, 50, 'skirmisher'),
    monster('Миконид', 0.5, 100, 'caster'),
    monster('Дриада', 1, 200, 'caster'),
    monster('Паук', 1, 200, 'skirmisher'),
    monster('Медведь', 1, 200, 'brute'),
    monster('Совомедведь', 3, 700, 'brute'),
    monster('Эттин', 4, 1100, 'brute'),
    monster('Тролль', 5, 1800, 'brute'),
    monster('Молодой зелёный дракон', 8, 3900, 'solo'),
    monster('Древень', 9, 5000, 'leader'),
    monster('Взрослый зелёный дракон', 15, 13000, 'solo'),
    monster('Древний зелёный дракон', 22, 41000, 'solo'),
  ],
  'деревня': [
    monster('Бандит', 0.125, 25, 'minion'),
    monster('Гоблин', 0.25, 50, 'skirmisher'),
    monster('Волк', 0.25, 50, 'skirmisher'),
    monster('Зомби', 0.25, 50, 'minion'),
    monster('Стражник', 0.125, 25, 'minion'),
    monster('Культист', 0.125, 25, 'caster'),
    monster('Главарь банды', 2, 450, 'leader'),
    monster('Огр', 2, 450, 'brute'),
    monster('Убийца', 3, 700, 'skirmisher'),
    monster('Ревенант', 5, 1800, 'brute'),
    monster('Ночная карга', 5, 1800, 'caster'),
    monster('Молодой дракон', 7, 2900, 'solo'),
    monster('Архимаг', 12, 8400, 'caster'),
    monster('Вампир', 13, 10000, 'solo'),
    monster('Взрослый дракон', 14, 11500, 'solo'),
    monster('Старший вампир', 15, 13000, 'solo'),
  ],
  'город': [
    monster('Бандит', 0.125, 25, 'minion'),
    monster('Культист', 0.125, 25, 'caster'),
    monster('Стражник', 0.125, 25, 'minion'),
    monster('Гоблин', 0.25, 50, 'skirmisher'),
    monster('Шпион', 1, 200, 'skirmisher'),
    monster('Огр', 2, 450, 'brute'),
    monster('Убийца', 3, 700, 'skirmisher'),
    monster('Доппельгангер', 3, 700, 'skirmisher'),
    monster('Рыцарь', 3, 700, 'leader'),
    monster('Гладиатор', 5, 1800, 'brute'),
    monster('Маг', 6, 2300, 'caster'),
    monster('Архимаг', 12, 8400, 'caster'),
    monster('Вампир', 13, 10000, 'solo'),
    monster('Старший вампир', 15, 13000, 'solo'),
  ],
  'пещера': [
    monster('Летучая мышь', 0, 10, 'minion'),
    monster('Гигантская крыса', 0.125, 25, 'minion'),
    monster('Кобольд', 0.125, 25, 'minion'),
    monster('Гоблин', 0.25, 50, 'skirmisher'),
    monster('Ржавый монстр', 0.5, 100, 'brute'),
    monster('Паук', 1, 200, 'skirmisher'),
    monster('Медведь', 1, 200, 'brute'),
    monster('Мимик', 2, 450, 'skirmisher'),
    monster('Огр', 2, 450, 'brute'),
    monster('Каменный великан', 7, 2900, 'brute'),
    monster('Молодой дракон', 7, 2900, 'solo'),
    monster('Взрослый дракон', 14, 11500, 'solo'),
    monster('Древний дракон', 22, 41000, 'solo'),
  ],
  'подземелье': [
    monster('Гигантская крыса', 0.125, 25, 'minion'),
    monster('Скелет', 0.25, 50, 'minion'),
    monster('Зомби', 0.25, 50, 'minion'),
    monster('Тень', 0.5, 100, 'skirmisher'),
    monster('Гуль', 1, 200, 'brute'),
    monster('Призрак', 1, 200, 'caster'),
    monster('Мумия', 3, 700, 'brute'),
    monster('Чёрный пудинг', 7, 2900, 'brute'),
    monster('Вампир', 13, 10000, 'solo'),
    monster('Рыцарь смерти', 17, 18000, 'leader'),
    monster('Костяной дракон', 17, 18000, 'solo'),
    monster('Лич', 21, 33000, 'caster'),
    monster('Древний дракон', 22, 41000, 'solo'),
    monster('Древний красный дракон', 24, 62000, 'solo'),
  ],
  'болото': [
    monster('Змея', 0.125, 25, 'minion'),
    monster('Гигантская жаба', 0.25, 50, 'skirmisher'),
    monster('Ящер', 0.5, 100, 'brute'),
    monster('Огр', 2, 450, 'brute'),
    monster('Василиск', 3, 700, 'brute'),
    monster('Зелёная карга', 3, 700, 'caster'),
    monster('Тролль', 5, 1800, 'brute'),
    monster('Болотный дух', 5, 1800, 'caster'),
    monster('Молодой чёрный дракон', 7, 2900, 'solo'),
    monster('Гидра', 8, 3900, 'solo'),
    monster('Взрослый чёрный дракон', 14, 11500, 'solo'),
    monster('Древний чёрный дракон', 21, 33000, 'solo'),
    monster('Древний дракон', 22, 41000, 'solo'),
  ],
};

export const LOCATIONS = LOCATION_NAMES;

export const TACTICS = {
  'дорога': [
    'Первый ряд перекрывает путь, остальные заходят с флангов из-за деревьев.',
    'Они не убивают, а грабят: целятся по ногам и требуют бросить оружие.',
    'Один отвлекает разговором, пока остальные подбираются ближе.',
  ],
  'лес': [
    'Заманивают в чащу, где преимущество в укрытиях на их стороне.',
    'Бьют из засады и отходят, изматывая преследование.',
    'Пытаются разделить группу, шумя с двух сторон.',
  ],
  'деревня': [
    'Дерутся среди домов, используя проулки и крыши.',
    'Берут заложника и требуют уйти.',
    'Нападают ночью, рассчитывая на спящих.',
  ],
  'город': [
    'Работают в толпе, избегая открытого боя.',
    'Загоняют в тупик, где не поможет численность.',
    'Отступают при первой возможности, но возвращаются с подкреплением.',
  ],
  'пещера': [
    'Гасят свет и полагаются на тёмное зрение.',
    'Атакуют из боковых проходов, не давая построиться.',
    'Пытаются обвалить свод над головами.',
  ],
  'подземелье': [
    'Держат узкий коридор, где вперёд может встать только один.',
    'Не торопятся: время работает на них.',
    'Используют ловушки и поднимают тревогу при отступлении.',
  ],
  'болото': [
    'Затягивают в трясину, где тяжёлая броня становится ловушкой.',
    'Атакуют из воды, оставляя только головы над поверхностью.',
    'Используют туман, чтобы исчезать и появляться в другом месте.',
  ],
};

export function getMonsterPool(location) {
  return MONSTERS[location] ?? MONSTERS['дорога'];
}

export function getTactics(location) {
  return TACTICS[location] ?? TACTICS['дорога'];
}

export function monsterCountByLocation() {
  return Object.fromEntries(Object.entries(MONSTERS).map(([key, list]) => [key, list.length]));
}
