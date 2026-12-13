---
version: alpha
name: Кузница Мастера — «Стол мастера»
description: >-
  Тёмный настольный интерфейс мастера D&D 5e с пергаментной карточкой
  результата и модалкой. Действующая дизайн-система v4.1 на Mantine 9.8.1;
  экран входа по логину — v4.1, реализован.
---

# Кузница Мастера

> Это действующая дизайн-система v4.1: токены реализованы в теме и CSS-модулях.
> Документ фиксирует правила; изменения интерфейса сначала согласуются здесь.
> Экран входа — v4.1, реализован; гостевой режим не предусмотрен.

## Overview

**Продукт.** «Кузница Мастера» — локальный генератор заготовок для мастера
D&D 5e: NPC, событие, лут, бой. Мастер открывает приложение перед сессией
или за столом, за 10–20 секунд получает сцену, сохраняет удачное в SQLite
и возвращается к коллекции. Интерфейс полностью русский, десктоп в
приоритете, но он должен уверенно работать от 390 px.

**Визуальная идея — «Стол мастера».** Экран делится на два материала:

1. **Тёмный стол** — почти чёрная кожа, латунные приборы, приглушённый
   свет. Это оболочка: шапка, панель параметров, навигация, фон.
2. **Пергамент** — тёплая бумага, тёмные чернила, тонкие линейки. Это
   только **карточка результата и модалка**. Коллекция остаётся тёмной:
   пергамент не должен становиться фоном или сеткой карточек.

Такое разделение даёт D&D-настроение без косплея: интерфейс остаётся
инструментом, а результат выглядит как раздатка, которую мастер положил
бы на стол. Тёмная тема — единственная в v4. Светлая «книжная» тема
отложена до будущих доработок и зафиксирована в PRD.md §14; в текущей
миграции её нет.

**Референсы и что именно берём.**

- Официальные страницы D&D 5e (приложенные сканы): пергамент, главный
  красный заголовок, тёмно-зелёная шапка статблока, красные подписи
  секций, тонкие линейки, малые капители, таблицы с чередованием фона.
  Берём **цвет, иерархию и материал**, но не сканы, не логотипы и не
  иллюстрации.
- RPCiege Web Design (Court Askew, Dribbble): тёмная кинематографичная
  фэнтези-подача, тёплый металл, крупная антиква, слоистые поверхности.
  Берём **настроение и контраст**, но не буквальную композицию лендинга.
- Mantine 9: компоненты, тема, доступность, адаптив. Внешний вид задаётся
  темой и CSS-модулями, а не глобальными переопределениями внутренностей
  Mantine.

**Что именно берём из книжных сканов.**

- Красный заголовок главы с тонкой линейкой → заголовок карточки и
  подпись секции, но без буквицы на каждом экране.
- Кремовая бумага и тёмные чернила → пергаментная карточка, а не
  «белая карточка с тенью».
- Тёмно-зелёная шапка статблока и красные подписи секций → таблица
  состава боя и `label-caps` секций.
- Таблицы с шапкой, тонкими горизонтальными линиями и лёгким
  чередованием строк → `EncounterTable` и таблицы в коллекции.
- Двухколоночная книжная страница → не копируем буквально; берём
  ограничение строки 68 ch и воздух полей.
- Орнаментальные уголки и линейки → один акцент на результат/модалку,
  не на каждый блок.

**Что не берём.** Сканы страниц, иллюстрации, логотипы, шрифтовые
файлы из книг, точную вёрстку разворотов и характерный trade dress.
Дизайн должен читаться как «в духе D&D», а не как «страница PHB».

**Характер.** Собранный, тёплый, тактильный, немного библиотечный. Не
«мрачный сайт видеоигры», не «SaaS-дашборд», не «косплей на книгу».
Мастер должен чувствовать: «это мой рабочий стол», а не «я открыл
маркетинговый лендинг».

**Принципы.**

1. **Содержание — артефакт.** Карточка результата — главный объект
   экрана. Хром (панель, шапка) подчинён ей по контрасту и плотности.
2. **Два материала, не смешивать.** Пергамент — только карточка
   результата и модалка; коллекция тёмная. Латунь — только для
   действия и фокуса. Красный — для заголовков секций и опасных
   действий, не для основной кнопки.
3. **Книжные приёмы, не копия книги.** Малые капители, линейки,
   засечный набор, поля. Никаких декоративных виньеток на каждом
   элементе: орнамент — один акцент на карточку.
4. **Одна главная кнопка на экран.** «Сгенерировать» в панели или
   «Сохранить» в карточке — латунная заливка. Остальное — контур, текст
   или опасный вариант.
5. **Читаемость важнее атмосферы.** Основной текст 16 px, строка до
   68 ch, контраст AA. Засечный шрифт — для чтения, не для мелких
   подписей и не для табличных цифр.
6. **Спокойное движение.** 150–200 ms, без параллакса и бесконечных
   анимаций. `prefers-reduced-motion` уважается.
7. **Один источник правды.** Цвета, радиусы, тени и шрифты живут в теме
   Mantine; `styles.css` — только глобальный фон, сброс и декоративные
   обёртки.

**Аудитория и контекст.**

- Мастер за ноутбуком вечером: тёмный экран, усталые глаза, нужна
  быстрая генерация и сохранение.
- Мастер за столом с телефоном 390 px: панель и карточка в одну колонку,
  после генерации карточка сама прокручивается в видимую область.
- Несколько карточек в коллекции: поиск, фильтр, открытие, заметка.

**Не цели v4.1.** Трекер боя, броски кубиков, лист персонажа, VTT, карты,
статблоки монстров, загрузка изображений, английский интерфейс, облако,
совместная работа. Вход по логину — v4.1 (PRD.md §16); дизайн-система
предусматривает для него экран в тех же токенах.

**Границы вдохновения.** D&D и логотип D&D — товарные знаки право-
обладателей. В проекте допустимо описательное «D&D 5e» и собственные
орнаменты; нельзя встраивать сканы страниц, официальные иллюстрации,
логотипы и характерный trade dress книги. Палитра и типографические
приёмы — общие места книжного дизайна, их можно использовать.

## Colors

Палитра построена на трёх материалах и одном служебном наборе:

- **Чернила и кожа (Ink).** Почти чёрный умбровый фон, слоистые
  поверхности, тёплый серо-коричневый текст. Не чистый чёрный и не
  холодный графит: в основе тёплый коричневый подтон.
- **Пергамент (Parchment).** Кремово-жёлтая бумага для карточки
  результата и модалки. Не белый: белый на тёмном столе выглядит как
  уведомление, а не как раздатка. Коллекция — тёмная, без пергамента.
- **Латунь (Brass).** Антикварное золото для главного действия, фокуса
  и активного состояния. Не жёлтый, не оранжевый, не градиент.
- **Смысловые цвета.** Тёмно-красный (oxblood) — заголовки секций,
  опасность, «смертельная» сложность. Лесной зелёный (forest) — успех,
  шапка таблицы боя. Тлеющий оранжевый (ember) — предупреждение и
  «тяжёлая» сложность.

**Пропорция.** Примерно 65 % тёмных поверхностей и панелей, 20 %
тёмных карточек коллекции, 15 % пергамента (результат и модалка).
Пергамент — не фон и не сетка: одна карточка на экран. Если он
занимает больше, интерфейс начинает выглядеть как книга, а не как
инструмент.

**Правила применения.**

- Латунь — только одна главная кнопка на экран, активный таб, фокус-
  кольцо, тонкая линейка. Не использовать латунь для основного текста
  на пергаменте: контраст падает до 2.5:1.
- Красный (oxblood) — подписи секций на пергаменте, удаление,
  «смертельная» сложность. Не делать красную главную кнопку: это
  считывается как ошибка.
- Зелёный (forest) — только успех, шапка таблицы состава боя и
  «лёгкая» сложность. Не делать зелёную кнопку сохранения: сохранение
  уже обозначено латунью.
- Оранжевый (ember) — предупреждение, «тяжёлая» сложность. Не
  использовать для hover.
- Ошибка — не только цвет: иконка, заголовок, текст. На тёмном фоне
  используется светлый оттенок `oxblood-3`; на пергаменте — тёмный
  `oxblood-7`.
- Сложность всегда подписана словом. Цвет — дополнение, не единственный
  носитель смысла.

**Контраст (проверено по WCAG).**

| Пара | Контраст | Вывод |
|---|---:|---|
| Основной текст на фоне | 14.9:1 | AAA |
| Приглушённый текст на панели | 7.3:1 | AAA |
| Тусклый текст на панели | 5.0:1 | AA |
| Латунь на фоне | 7.9:1 | AAA |
| Тёмные чернила на латуни | 7.6:1 | AAA |
| Чернила на пергаменте | 13.6:1 | AAA |
| Приглушённый текст на пергаменте | 6.2:1 | AA |
| Красный заголовок на пергаменте | 8.2:1 | AAA |
| Зелёная шапка таблицы: пергамент на зелёном | 7.9:1 | AAA |
| Светлая ошибка на панели | 6.1:1 | AA |
| Светлый успех на панели | 7.7:1 | AAA |

Не использовать `brass-6` как текст на пергаменте (2.5:1) и
`text-dim` для длинных абзацев на тёмном фоне (5.0:1 — только для
подписей и метаданных).

```yaml
colors:
  # Латунь: главное действие, фокус, активное состояние
  brass-0: "#FBF4DF"
  brass-1: "#F5E7BF"
  brass-2: "#ECD49A"
  brass-3: "#E2C076"
  brass-4: "#D6AD58"
  brass-5: "#C9A24B"
  brass-6: "#B58B3C"
  brass-7: "#96702E"
  brass-8: "#755522"
  brass-9: "#523A17"

  # Чернила и кожа: фон, панели, границы, текст
  ink-0: "#F0EBE2"
  ink-1: "#D8D0C2"
  ink-2: "#B3A692"
  ink-3: "#958874"
  ink-4: "#7A6C58"
  ink-5: "#5E5345"
  ink-6: "#3A3024"
  ink-7: "#262019"
  ink-8: "#1D1913"
  ink-9: "#14110D"

  # Пергамент: карточка результата и модалка; не коллекция
  parchment-0: "#FDF8EC"
  parchment-1: "#F8EFD9"
  parchment-2: "#F2E6CE"
  parchment-3: "#E9D8B9"
  parchment-4: "#DFC9A3"
  parchment-5: "#D3B98B"
  parchment-6: "#C2A573"
  parchment-7: "#A88A5A"
  parchment-8: "#8A6F45"
  parchment-9: "#6B5534"

  # Тёмно-красный: заголовки секций, опасность
  oxblood-0: "#F8E9E5"
  oxblood-1: "#EFCDC6"
  oxblood-2: "#E1ABA1"
  oxblood-3: "#D08679"
  oxblood-4: "#BC6154"
  oxblood-5: "#A33A32"
  oxblood-6: "#8E2F2B"
  oxblood-7: "#762620"
  oxblood-8: "#5C1D18"
  oxblood-9: "#40130F"

  # Лесной зелёный: успех, шапка таблицы боя
  forest-0: "#EDF3EA"
  forest-1: "#D7E4D2"
  forest-2: "#B9CEB2"
  forest-3: "#98B490"
  forest-4: "#7A9873"
  forest-5: "#5F7D59"
  forest-6: "#486543"
  forest-7: "#374F33"
  forest-8: "#283B26"
  forest-9: "#1A2818"

  # Тлеющий оранжевый: предупреждение, тяжёлая сложность
  ember-0: "#FBEFE3"
  ember-1: "#F5D9C2"
  ember-2: "#EAB894"
  ember-3: "#DE9868"
  ember-4: "#D1844E"
  ember-5: "#C97A3E"
  ember-6: "#B36430"
  ember-7: "#975028"
  ember-8: "#793E20"
  ember-9: "#5A2D18"

  # Смысловые псевдонимы: использовать в интерфейсе
  canvas: "#14110D"
  surface: "#1D1913"
  surface-raised: "#262019"
  surface-sunken: "#100D09"
  border: "#3A3024"
  border-strong: "#7A6C58"
  text: "#EDE4D3"
  text-muted: "#B3A692"
  text-dim: "#958874"
  primary: "#C9A24B"
  primary-hover: "#D6AD58"
  primary-active: "#B58B3C"
  on-primary: "#1A140C"
  secondary: "#8E2F2B"
  danger: "#A33A32"
  danger-text: "#D08679"
  success: "#5F7D59"
  success-text: "#98B490"
  warning: "#C97A3E"
  warning-text: "#DE9868"
  info: "#B3A692"
  parchment: "#F2E6CE"
  parchment-raised: "#F8EFD9"
  parchment-sunken: "#E9D8B9"
  parchment-ink: "#241C14"
  parchment-muted: "#5E5140"
  parchment-line: "#C2A573"
  parchment-line-strong: "#8A6F45"
  parchment-accent: "#762620"
  parchment-success: "#374F33"
  focus-dark: "#E2C076"
  focus-parchment: "#762620"
  overlay: "rgba(8, 6, 4, 0.78)"
  focus-halo: "rgba(226, 192, 118, 0.22)"

  # Акценты типов: тонкая полоса/иконка, не заливка всей карточки
  type-npc: "#C9A24B"
  type-event: "#A33A32"
  type-loot: "#5F7D59"
  type-encounter: "#C97A3E"

  # Сложность: цвет + текст, не только цвет
  difficulty-any: "#958874"
  difficulty-easy: "#5F7D59"
  difficulty-medium: "#C9A24B"
  difficulty-hard: "#C97A3E"
  difficulty-deadly: "#A33A32"
```

## Typography

**Три роли, три гарнитуры — утверждено.**

- **Дисплейная антиква — Cormorant Garamond.** Заголовки карточек,
  название бренда, крупные имена. Высокий контраст, книжный характер,
  кириллица. Не использовать ниже 20 px и не набирать ею абзацы.
- **Текстовая антиква — Lora.** Основной текст карточки, описания,
  списки, ячейки таблиц. Спокойная, хорошо читается на экране, есть
  кириллица и курсив. Основной кегль 16 px, строка 1.65.
- **UI-гротеск — Golos Text.** Подписи полей, кнопки, бейджи, метаданные,
  табличные шапки, цифры. Нейтральный, русскоязычный, не спорит с
  антиквой.

Почему три гарнитуры: антиква в мелких контролах и цифрах теряет
чёткость, а гротеск в длинном тексте ломает книжное настроение. Это
осознанная плата за характер; вариант с двумя гарнитурами отклонён.
Все три поддерживают кириллицу; подключать только нужные подмножества
(`cyrillic`, `latin`) через Fontsource, не через внешний Google Fonts
в рантайме.

**Шкала.**

- `display-xl` — 40/1.08, 600, Cormorant. Заголовок результата на
  десктопе; на 390 px — 32/1.1.
- `title-lg` — 30/1.15, 600, Cormorant. Заголовок модалки, крупный
  заголовок коллекции.
- `title-md` — 24/1.2, 600, Cormorant. Заголовок карточки коллекции.
- `title-sm` — 19/1.25, 600, Cormorant. Заголовок пустого состояния,
  второстепенный заголовок.
- `label-md` — 14/1.3, 600, Golos. Текст кнопок, табов, чипов.
- `label-caps` — 12/1.2, 600, Golos, uppercase, трекинг 0.10em.
  Заголовки секций карточки, группы полей.
- `label-sm` — 11/1.2, 600, Golos, uppercase, трекинг 0.10em.
  Бейджи, табличные шапки, мелкие метки.
- `body-lg` — 17/1.65, 400, Lora. Вводный абзац, текст пустого
  состояния.
- `body-md` — 16/1.65, 400, Lora. Основной текст карточки.
- `body-sm` — 14/1.55, 400, Lora. Второстепенный текст, подзаголовок.
- `ui-md` — 14/1.45, 400, Golos. Поля, опции, метаданные.
- `ui-sm` — 13/1.4, 400, Golos. Подсказки, даты, счётчики.
- `caption` — 12/1.4, 400, Golos. Футер, юридические подписи.
- `table-header` — 11/1.2, 600, Golos, uppercase, трекинг 0.09em.
- `table-cell` — 14/1.45, 400, Lora. Ячейки; цифры — табличные.

**Ритм и правила.**

- Не более двух насыщенностей на экране: 400 и 600. 700 — только для
  исключительного акцента, в интерфейсе не использовать.
- Заголовки — без отрицательного трекинга: кириллица в Cormorant
  требует воздуха. Допустим трекинг 0…0.01em.
- Верхний регистр — только для меток, бейджей и табличных шапок; не
  набирать абзацы капсом.
- Курсив Lora — для ремарок и «голоса» карточки, не для целых секций.
- Числа в таблицах и бейджах — `font-variant-numeric: tabular-nums`.
- Максимальная длина строки — 68 ch; в карточке текст не растягивается
  на всю ширину колонки, а ограничивается контейнером.
- Русская типографика: «ёлочки», длинное тире, неразрывные пробелы
  перед единицами (`120 gp`, `5e`, `5.5`), «D&D» с амперсандом.
- Заголовки не заканчиваются точкой; подписи полей — без двоеточия.

```yaml
typography:
  display-xl:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: 0.005em
    fontFeature: '"liga" 1, "kern" 1'

  title-lg:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: 0.005em

  title-md:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.005em

  title-sm:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: 19px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0.005em

  label-md:
    fontFamily: "Golos Text, Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.005em

  label-caps:
    fontFamily: "Golos Text, Inter, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.1em
    fontFeature: '"liga" 1, "kern" 1'

  label-sm:
    fontFamily: "Golos Text, Inter, system-ui, sans-serif"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.1em

  body-lg:
    fontFamily: "Lora, Georgia, serif"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: 0.002em

  body-md:
    fontFamily: "Lora, Georgia, serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: 0.002em

  body-sm:
    fontFamily: "Lora, Georgia, serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.55

  ui-md:
    fontFamily: "Golos Text, Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45

  ui-sm:
    fontFamily: "Golos Text, Inter, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4

  caption:
    fontFamily: "Golos Text, Inter, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0.01em

  table-header:
    fontFamily: "Golos Text, Inter, system-ui, sans-serif"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.09em

  table-cell:
    fontFamily: "Lora, Georgia, serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: '"tnum" 1, "lnum" 1'
```

## Layout

**Модель.** Центрированный контейнер до 1200 px, воздух по краям 24 px
на десктопе и 16 px на мобильном. Шапка 72 px, не «прилипает» к контенту
вплотную: между шапкой и сеткой 24 px.

**Генератор.** Две колонки: панель параметров 360 px и результат
`minmax(0, 1fr)`, зазор 24 px. Панель не растягивается по высоте карточки;
она начинается сверху. Карточка результата занимает доступную ширину, но
внутренний текстовый контейнер ограничен 68 ch; на очень широком экране
карточка не превращается в простыню.

**Коллекция.** Тулбар: фильтры слева, поиск справа (на мобильном — в
столбик). Сетка карточек `repeat(auto-fill, minmax(280px, 1fr))`, зазор
16 px. Карточки одной высоты в ряду, но не растягиваются искусственно:
контент определяет высоту.

**Адаптив.**

- `≥ 900 px` — две колонки, шапка в одну строку, панель 360 px.
- `< 900 px` — одна колонка; панель сверху, карточка снизу; после
  генерации карточка прокручивается в видимую область. Типы — 2×2,
  подсказки типов скрываются, чтобы не раздувать панель.
- `< 560 px` — поля на всю ширину, кнопки результата в столбик,
  таблица боя в горизонтальном скролле, модалка на весь экран, тост
  по центру снизу с отступами 12 px.
- Минимальная проверяемая ширина — 390 px. Никакого горизонтального
  скролла страницы; скроллится только таблица и, при необходимости,
  длинные строки в модалке.

**Экран входа (v4.1, реализовано).** Отдельный полноэкранный слой до
генератора: `canvas` + центрированная панель 400–440 px. На ширине
меньше 560 px панель занимает всю ширину минус 16 px, поля идут в
столбик, кнопка — на всю ширину. Шапка с табами и счётчиком в этом
состоянии не показывается: пользователь ещё не внутри приложения.

**Плотность — комфортная.** Высота контролов 38–40 px, чипы 32 px,
строка таблицы 40 px, панель 20–24 px padding, карточка 28 px (20 px на
мобильном), секции 20 px. Это не «компактная админка»: мастер читает
текст, а не просматривает таблицу из 200 строк. Компактный режим
возможен как отдельная настройка позже, но не в v4.

**Сетка и отступы.** База 4 px. Шкала: 4, 8, 12, 16, 24, 32, 48, 64.
Внутри группы 8–12 px, между группами 20–24 px, между крупными блоками
32–48 px. Не использовать произвольные 13/17/22 px.

**Мобильный сценарий.** Панель и карточка не помещаются на одном экране;
после «Сгенерировать» — плавный `scrollIntoView` к карточке при ширине
< 900 px, с `scroll-margin-top: 88px`, чтобы шапка не перекрывала
заголовок. При `prefers-reduced-motion` — без плавности.

```yaml
spacing:
  base: 4px
  2xs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  control-gap: 8px
  section-gap: 20px
  page-x: 24px
  page-x-mobile: 16px
  header-height: 72px
  sidebar: 360px
  content-max: 1200px
  modal-width: 720px
  collection-card-min: 280px
```

## Elevation & Depth

Глубина строится **слоями и границами**, а не тяжёлыми тенями. На тёмном
столе панель отличается от фона на 1–2 шага светлоты и тонкой латунной
или умбровой линией. Пергаментная карточка — единственный объект с
заметной «бумажной» тенью: она должна выглядеть положенной поверх стола.

**Тени.**

| Токен | Значение | Где |
|---|---|---|
| `shadow-xs` | `0 1px 2px rgba(0, 0, 0, 0.35)` | Чипы, бейджи, мелкие поднятые элементы |
| `shadow-sm` | `0 4px 12px rgba(0, 0, 0, 0.28)` | Карточки коллекции при hover |
| `shadow-md` | `0 12px 28px rgba(0, 0, 0, 0.35)` | Панель, поповеры, дропдауны |
| `shadow-lg` | `0 24px 60px rgba(0, 0, 0, 0.48)` | Модалка, тосты |
| `shadow-paper` | `inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 14px 34px rgba(0, 0, 0, 0.32)` | Пергаментная карточка |
| `shadow-glow` | `0 0 0 1px rgba(201, 162, 75, 0.28), 0 0 24px rgba(201, 162, 75, 0.10)` | Только активный тип/выбранный чип, очень сдержанно |
| `focus-ring` | `0 0 0 2px var(--dm-canvas), 0 0 0 4px var(--dm-focus)` | Клавиатурный фокус на тёмном |
| `focus-ring-paper` | `0 0 0 2px var(--dm-parchment), 0 0 0 4px var(--dm-focus-paper)` | Фокус на пергаменте |

**Правила.**

- Не вешать тень на инпуты и таблицы. Их иерархия — границы и фон.
- Не использовать светящиеся обводки вокруг всех карточек. Свечение —
  только активное состояние выбора.
- Шапка может быть полупрозрачной с blur 8 px, но без «стеклянного»
  блеска. Это единственное место с blur, кроме оверлея модалки.
- Оверлей модалки: `rgba(8, 6, 4, 0.78)` + blur 4 px; фон не должен
  просвечивать так, чтобы конкурировать с текстом.
- Уровни: шапка 100, дропдауны 200, модалка 300, тосты 400. Не бороться
  с z-index Mantine без необходимости.

## Shapes

**Язык формы — «обрез книги».** Прямые углы там, где текст и таблицы;
мягкие 6–10 px там, где контролы; полные пилюли только для чипов и
бейджей. Никаких 20–24 px «SaaS-карточек» и скошенных углов.

- **Радиусы.** `xs 2` — таблицы, линейки, внутренние блоки; `sm 4` —
  маленькие метки; `md 6` — кнопки, инпуты, сегменты; `lg 10` —
  панели, карточки, модалка; `xl 14` — только крупные декоративные
  обёртки, если понадобятся; `full` — чипы, бейджи, аватары.
- **Границы.** 1 px — обычная граница; 2 px — шапка таблицы и верхняя
  линейка секции; 1 px dashed — пустые состояния. Двойная линейка
  (1 px + 3 px зазор + 1 px) — только орнаментальный разделитель под
  заголовком карточки.
- **Орнамент.** Уголки-завитки на пергаментной карточке: 24×24 px,
  латунь 30 % opacity, только на результате и модалке. Коллекция —
  тёмные карточки без пергаментного орнамента. Никаких тяжёлых рамок
  и «кожи» с заклёпками.
- **Иконки.** Tabler, контурные, 1.75 px stroke, 18/20 px. Бренд-знак —
  единственная кастомная иконка, см. «Бренд-знак». Круглые подложки —
  только для пустых состояний и бренда; в кнопках — без подложки.

```yaml
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  md: 6px
  lg: 10px
  xl: 14px
  full: 9999px
```

## Components

Компоненты делятся на три слоя:

1. **Mantine-атомы** — кнопки, поля, чипы, бейджи, таблицы, модалка,
   скелетоны, уведомления. Стиль задаётся темой и `components` override,
   без глобальных правок внутренних классов.
2. **Композитные обёртки** — `TypePicker`, `ResultSheet`, `SectionBlock`,
   `EncounterTable`, `MechanicsPanel`, `CollectionCard`, `ItemModal`,
   `EmptyState`, `ApiErrorBanner`, `StaleNotice`. Собираются из Mantine-
   примитивов и CSS-модулей.
3. **Декоративные элементы** — бренд-знак, орнаментальная линейка,
   уголки пергамента, фоновая текстура. Не несут смысла, скрыты от
   скринридеров.

Ниже — нормативные токены компонентов. Они описывают базовое состояние;
hover/focus/disabled/error перечислены в прозе и дублируются в
`components`-вариантах там, где это важно.

```yaml
components:
  button-primary:
    backgroundColor: "#C9A24B"
    textColor: "#1A140C"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "#D6AD58"
  button-primary-active:
    backgroundColor: "#B58B3C"
  button-primary-disabled:
    backgroundColor: "#262019"
    textColor: "#958874"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "#EDE4D3"
    borderColor: "{colors.border-strong}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "9px 17px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-raised}"
    borderColor: "{colors.primary}"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger-text}"
    borderColor: "{colors.danger}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "9px 17px"
    height: "40px"
  button-danger-hover:
    backgroundColor: "#2B1A16"
    borderColor: "{colors.danger-text}"
  button-secondary-parchment:
    backgroundColor: "transparent"
    textColor: "{colors.parchment-ink}"
    borderColor: "{colors.parchment-line-strong}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "9px 17px"
    height: "40px"
  button-secondary-parchment-hover:
    backgroundColor: "{colors.parchment-sunken}"
    borderColor: "{colors.parchment-accent}"
  button-danger-parchment:
    backgroundColor: "transparent"
    textColor: "{colors.parchment-accent}"
    borderColor: "{colors.parchment-line-strong}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "9px 17px"
    height: "40px"
  button-danger-parchment-hover:
    backgroundColor: "{colors.parchment-sunken}"
    borderColor: "{colors.parchment-accent}"

  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    borderColor: "{colors.border-strong}"
    typography: "{typography.ui-md}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "38px"
  input-label:
    textColor: "{colors.text-muted}"
    typography: "{typography.label-sm}"
  input-description:
    textColor: "{colors.text-dim}"
    typography: "{typography.caption}"
  input-error:
    borderColor: "{colors.danger}"
    textColor: "{colors.danger-text}"
    typography: "{typography.caption}"
  input-parchment:
    backgroundColor: "{colors.parchment-raised}"
    textColor: "{colors.parchment-ink}"
    borderColor: "{colors.parchment-line-strong}"
    typography: "{typography.ui-md}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "38px"
  input-label-parchment:
    textColor: "{colors.parchment-muted}"
    typography: "{typography.label-sm}"
  input-error-parchment:
    borderColor: "{colors.parchment-accent}"
    textColor: "{colors.parchment-accent}"
    typography: "{typography.caption}"

  chip:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-muted}"
    borderColor: "{colors.border-strong}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
    height: "32px"
  chip-checked:
    backgroundColor: "#2A2318"
    textColor: "{colors.primary-hover}"
    borderColor: "{colors.primary}"

  badge:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    borderColor: "{colors.primary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
    height: "22px"
  badge-parchment:
    backgroundColor: "transparent"
    textColor: "{colors.parchment-accent}"
    borderColor: "{colors.parchment-line-strong}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
    height: "22px"
  badge-muted-parchment:
    backgroundColor: "transparent"
    textColor: "{colors.parchment-muted}"
    borderColor: "{colors.parchment-line}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
    height: "22px"

  card-dark:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "24px"
  card-parchment:
    backgroundColor: "{colors.parchment}"
    borderColor: "{colors.parchment-line}"
    textColor: "{colors.parchment-ink}"
    rounded: "{rounded.lg}"
    padding: "28px"

  table-header:
    backgroundColor: "{colors.parchment-success}"
    textColor: "{colors.parchment-raised}"
    typography: "{typography.table-header}"
    padding: "8px 10px"
  table-cell:
    textColor: "{colors.parchment-ink}"
    typography: "{typography.table-cell}"
    padding: "10px"
    borderColor: "{colors.parchment-line}"
  table-row-alt:
    backgroundColor: "{colors.parchment-raised}"

  modal:
    backgroundColor: "{colors.parchment}"
    borderColor: "{colors.parchment-line}"
    textColor: "{colors.parchment-ink}"
    rounded: "{rounded.lg}"
    padding: "28px"
    width: "720px"

  notification:
    backgroundColor: "{colors.surface-raised}"
    borderColor: "{colors.primary}"
    textColor: "{colors.text}"
    typography: "{typography.ui-md}"
    rounded: "{rounded.md}"
    padding: "12px 16px"

  empty-state:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.lg}"
    padding: "48px 24px"

  type-card:
    backgroundColor: "{colors.surface-raised}"
    borderColor: "{colors.border}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
  type-card-active:
    backgroundColor: "#2A2318"
    borderColor: "{colors.primary}"
    textColor: "{colors.primary-hover}"

  nav-tab:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: "8px 14px"
    height: "36px"
  nav-tab-active:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.primary-hover}"
    borderColor: "{colors.border}"

  skeleton:
    backgroundColor: "{colors.surface-raised}"
    rounded: "{rounded.sm}"

  tooltip:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
```

### Buttons

- **Primary** — латунная заливка, тёмные чернила, 600. Одна на экран:
  «Сгенерировать» в панели или «Сохранить» в карточке. На карточке
  результата primary — «Сохранить», потому что это финальное действие
  сценария; «Ещё вариант» и «Скопировать» — secondary.
- **Secondary** — прозрачный фон, граница `border-strong`, текст
  `text`. Hover: фон `surface-raised`, граница латунная. Это «Ещё
  вариант», «Скопировать», «Открыть», «Повторить».
- **Ghost / subtle** — только для второстепенных действий внутри
  плотных групп (например, «Сбросить» в пустом поиске). Не использовать
  для основных действий.
- **Danger** — контур `oxblood`, текст `danger-text`; hover — тёмно-
  красная подложка. Только удаление и подтверждение удаления.
- **Размеры.** `sm` 34 px, `md` 40 px, `lg` 44 px. В панели генерации —
  `lg` + `fullWidth`. В карточке — `md`. В модалке — `md`.
- **На пергаменте** secondary и danger используют отдельные варианты:
  тёмные чернила/oxblood вместо светлого текста, иначе кнопки исчезают
  на бумаге. Primary остаётся латунным с тёмным текстом (7.6:1).
- **Состояния.** Hover: primary светлеет на шаг; secondary получает
  границу. Active: на 1 px темнее, без сдвига макета. Focus: кольцо
  2 px + 2 px отступ, видно на тёмном и на пергаменте. Disabled:
  opacity 0.45, без hover, `cursor: not-allowed`; для сохранения —
  `loading` + текст «Сохраняю…», затем «Сохранено» с иконкой.
- **Текст.** Короткий, в предложении: «Сгенерировать», «Ещё вариант»,
  «Сохранить», «Сохраняю…», «Сохранено», «Скопировать», «Удалить».
  Без капса и без многоточия в обычном состоянии.
- **Иконки.** Слева от текста, 18 px: `IconSparkles` / `IconDice5` у
  генерации, `IconRefresh` у «Ещё вариант», `IconCopy`, `IconBookmark`,
  `IconTrash`. Иконка не заменяет текст, кроме `CloseButton` в модалке.

### Inputs, Select, NumberInput, Switch

- **Подпись** — над полем, `label-sm`, uppercase, `text-muted`.
  Обязательных полей нет; звёздочки не нужны.
- **Поле** — фон `surface-raised`, граница `border-strong` (3.4:1 к
  фону), радиус 6, высота 38. Текст `ui-md`.
- **Placeholder** — `text-dim`, не заменяет подпись. В селектах
  показывать выбранное значение, а не placeholder.
- **Focus** — граница латунная + кольцо `focus-halo` 2 px. Не убирать
  `outline` без замены. На пергаменте (модалка) — граница
  `parchment-line-strong`, кольцо `focus-parchment`.
- **Error** — граница `danger`, текст ошибки `danger-text`, иконка
  `IconAlertCircle` 14 px. Ошибка не только цветом. Сообщение — под
  полем, 12 px, без капса.
- **Disabled** — фон `surface-sunken`, текст `text-dim`, opacity 0.7.
- **Select** — `allowDeselect={false}`, `checkIconPosition="right"`,
  `maxDropdownHeight={280}`, портал в body. Дропдаун: фон
  `surface-raised`, граница `border-strong`, радиус 6, тень `md`.
  Опция hover — латунная подложка 8 %, выбранная — 12 % + галочка.
  Для сложности — цветная точка 8 px слева и текст; цвет не
  единственный носитель.
- **NumberInput** — использовать, если нужен шаг и быстрый ввод
  (игроки, союзники). Ограничения `min`/`max`; нельзя ввести 0 игроков.
  На мобильном — `inputMode="numeric"`.
- **Switch** — «Указать расу». Включён — `Collapse` раскрывает
  `Select` с 8 расами; выключен — подпись «Любая из 8 рас». Состояние
  переключателя не сбрасывает выбранную расу, но генератор её не
  использует.
- **Textarea** — заметка в модалке, `autosize`, minRows 3, maxRows 8,
  счётчик 0/2000. Ошибка — при превышении; кнопка сохранения
  блокируется.
- **Поля на пергаменте** (модалка) — вариант `input-parchment`: фон
  `parchment-raised`, чернила, граница `parchment-line-strong` (3.8:1).
  Подпись — `parchment-muted`, фокус — `parchment-accent`. Не оставлять
  в модалке тёмные поля: они выглядят как дыры в бумаге.

### Chips, SegmentedControl, Tabs

- **Chip.Group** — локации, фильтры коллекции, при необходимости
  сложность. Одиночный выбор. Чип: высота 32, радиус full, граница
  `border-strong`, текст `text-muted`, 13 px. Hover — граница латунная,
  текст `text`. Выбран — фон `#2A2318`, граница латунная, текст
  `primary-hover`, плюс галочка или жирность? Нет: достаточно границы
  и фона, но для доступности `aria-checked` уже есть у Mantine.
- **SegmentedControl** — редакция 5e/5.5, переключатель вида в шапке
  (если не Tabs). Высота 36, радиус full, фон `surface`/`surface-raised`,
  индикатор — латунная подложка 14 % + граница. Не использовать для
  5+ длинных значений.
- **Tabs** — навигация «Генератор / Коллекция». `variant="pills"`,
  `radius="xl"`, высота 36. Активный таб: фон `surface-raised`,
  текст `primary-hover`, тонкая граница. Счётчик коллекции — `Badge`
  в `rightSection`, не отдельная цифра в тексте.
- **Клавиатура.** Все три компонента доступны с Tab/стрелок. Фокус-
  кольцо видно; не отключать. Выбранное состояние не должно быть
  только цветом: граница + фон + `aria-*` от Mantine.

### Badges

- **Тип** — на тёмном фоне латунный контур и латунный текст; на
  пергаменте — oxblood-контур и oxblood-текст (`badge-parchment`),
  иначе латунь на бумаге даёт 2.5:1. Цвет типа дополнительно
  показывается точкой или левой полосой, но не текстом.
- **Редакция** — нейтральный контур `border-strong`, текст `text-muted`
  на тёмном; на пергаменте — `parchment-line` + `parchment-muted`.
  «5e» и «5.5» без пояснений в бейдже; расшифровка — в подзаголовке.
- **Сложность** — цветная точка + слово: «Любая», «Лёгкая», «Средняя»,
  «Тяжёлая», «Смертельная». Цвета: any — `text-dim`, easy — forest,
  medium — brass, hard — ember, deadly — oxblood. На пергаменте
  использовать тёмные оттенки (`forest-7`, `brass-7` нельзя для текста,
  поэтому текст остаётся `parchment-ink`, а цвет — только точка/рамка).
- **Максимум.** Не более 4 бейджей в строке; лишние — в `Tooltip` или
  в подзаголовок. Бейджи не переносятся на две строки в карточке
  коллекции: если не помещаются, скрывать редакцию.

### Cards и Panels

- **Тёмная панель** (`card-dark`) — фон `surface`, граница `border`,
  радиус 10, padding 20–24, тень `md`. Не делать панель «стеклянной».
  Внутри — секции с заголовком `label-caps` и зазором 20.
- **Пергаментная карточка** (`card-parchment`) — фон `parchment`,
  граница `parchment-line`, радиус 10, padding 28 (20 на мобильном),
  тень `paper`, тёмные чернила. Сверху — двойная линейка/орнамент;
  снизу — футер действий с тонкой линией. Уголки-завитки только здесь
  и в модалке.
- **Карточка коллекции** — тёмная (`card-dark`), не пергамент:
  фон `surface`, граница `border`, радиус 10, padding 16–18, слева —
  3 px полоса типа. Заголовок `title-md`, метаданные `ui-sm`, дата
  `caption`. Hover: подъём на 2 px, тень `sm`, граница `border-strong`.
  Не вращать и не «раскладывать» карточки веером.
- **Вложенные блоки** (механика, заметка) — `parchment-raised` или
  `parchment-sunken`, граница 1 px, радиус 6. Только внутри
  пергаментной карточки/модалки. Не вкладывать карточку в карточку
  с тенью.

### Tables

- **Основной вид** — таблица состава боя: шапка `forest-7` с
  пергаментным текстом, строки на пергаменте, горизонтальные линии
  `parchment-line`, без вертикальной сетки. Шапка — 2 px нижняя
  граница. Это прямой кивок статблоку, но без рамки всего блока.
- **Числа** — CR, количество, XP: правое выравнивание, табличные
  цифры. Названия врагов — слева, допускают перенос.
- **Чередование** — очень мягкое: чётные строки `parchment-raised`.
  Не зебра с сильным контрастом.
- **Мобильный** — `Table.ScrollContainer minWidth={420}`; скролл
  внутри карточки, не всей страницы. Первая колонка не липкая:
  таблица короткая (1–3 строки), липкость не нужна.
- **Доступность** — `caption` (визуально скрытый) «Состав
  столкновения»; шапка — `th scope="col"`. Не использовать таблицу
  для раскладки.
- **Пустая таблица** — не рендерить; если данных нет, показать
  строку «Состав уточняется» в `MechanicsPanel`, а не пустую шапку.

### Modal

- **Размер** — 720 px, `centered`, радиус 10, пергамент, тень `lg`.
  На < 560 px — `fullScreen`, чтобы не бороться с клавиатурой и
  длинным текстом. Оверлей — `rgba(8, 6, 4, 0.78)` + blur 4.
- **Шапка** — бейджи, заголовок `title-lg`, `CloseButton` справа.
  Заголовок не дублировать в теле. `CloseButton` стилизуется под
  пергамент: `parchment-muted`, hover `parchment-ink`; дефолтный
  светлый крестик на бумаге теряется.
- **Тело** — карточка результата, затем блок «Название и заметка»
  (в v4): `TextInput` названия (1–200), `Textarea` заметки (до 2000),
  счётчик, кнопка «Сохранить изменения». Блок отделён линейкой и
  подписью `label-caps`.
- **Футер** — «Скопировать», «Удалить» (danger), «Сохранить
  изменения» (primary). На мобильном — в столбик, primary сверху
  или снизу? Primary — последним в потоке, но визуально первым по
  важности; в sticky-футере — primary справа. Рядом с «Скопировать» —
  то же меню «Скачать» (`.md`/`.txt`): четвёртой кнопки в карточке
  коллекции не заводим, модалка покрывает сценарий.
- **Поведение** — Esc, клик по оверлею, `CloseButton`; фокус-
  ловушка и возврат фокуса на кнопку, открывшую модалку. Если
  название/заметка изменены и не сохранены — подтверждение при
  закрытии (маленькая модалка, не `window.confirm`).
- **Удаление** — отдельная модалка 420 px: заголовок «Удалить
  карточку?», текст с названием, «Отмена» / «Удалить». Не использовать
  браузерный `confirm`.

### Notifications и Alerts

- **Тосты** — `@mantine/notifications`, позиция bottom-right (на
  мобильном — bottom-center с отступами 12 px), autoClose 2600 ms,
  максимум 3. Тёмная поверхность, левая полоса 3 px: латунь для
  успеха, oxblood для ошибки. Иконка + текст. Не перекрывать кнопки
  и нижнюю панель; на мобильном — ниже безопасной зоны.
- **Успех** — «Сохранено в коллекцию», «Текст скопирован»,
  «Удалено». Не использовать для ошибок.
- **Ошибка** — «Не удалось скопировать», «Не удалось сохранить».
  Текст ошибки API — в теле, без стека и английских кодов.
- **API-баннер** — постоянный `Alert` вверху, не тост: «Коллекция и
  сохранение недоступны. Генерация работает.» + «Повторить». На тёмном
  фоне — `variant="outline" color="oxblood"` с поверхностью `surface`,
  а не светлая красная плашка. Один баннер на приложение; на экране
  коллекции не дублировать. Если коллекция не загружена, в её области —
  спокойный текст «Данные появятся после восстановления связи», без
  второго красного блока.
- **Роли** — `role="alert"` у ошибки, `aria-live="polite"` вокруг
  результата; тост не должен быть единственным носителем важной
  ошибки сохранения (ошибка также остаётся в карточке).

### Empty states

Три разных пустых состояния, не один универсальный:

1. **Генератор до первого результата.** Тёмная панель с пунктирной
   границей, латунная иконка `IconSparkles`/`IconDice5`, заголовок
   `title-sm` «Здесь появится результат», текст `body-sm`:
   «Выбери тип, настрой параметры и нажми «Сгенерировать».
   Понравившееся — сохрани в коллекцию.» CTA не нужен: кнопка
   «Сгенерировать» уже в панели.
2. **Пустая коллекция.** Тёмная панель с пунктиром, чтобы не
   добавлять пергамент: иконка `IconBooks`, заголовок «Пока ничего не
   сохранено», текст и primary-кнопка «Сгенерировать» (возврат к
   генератору). Тулбар скрыт.
3. **Поиск/фильтр без результатов.** Тёмная панель, иконка
   `IconSearchOff`, заголовок «Ничего не найдено», текст «Попробуй
   другой фильтр или запрос», secondary-кнопка «Сбросить фильтры».
   Не показывать «Пока ничего не сохранено», если коллекция не пуста.

Во всех случаях: иконка 24–28 px в латунном `ThemeIcon` (variant
light), заголовок антиквой, текст не длиннее 2 строк на мобильном.

### Navigation и шапка

- Шапка: слева бренд-знак 46×46 (латунная пластина с драконьим
  знаком), название `title-lg` и подпись `label-sm`
  «заготовки для мастера · D&D 5e». Справа — `Tabs` с «Генератор» и
  «Коллекция», счётчик — `Badge`.
- Фон шапки — `canvas` с прозрачностью 0.86 + blur 8; нижняя граница
  `border`. Sticky на десктопе; на мобильном — обычная, чтобы не
  занимать пол-экрана. При скролле не увеличивать тень.
- Мобильный: бренд в одну строку, табы — второй строкой на всю
  ширину, высота 36. Счётчик не выталкивает текст.
- **v4.1, реализовано:** справа после табов — меню пользователя
  (`Menu` + `Avatar` с инициалами или `ThemeIcon`). В меню:
  `displayName || username`, пункт «Выйти». На мобильном — только
  иконка/аватар 32×32, без текста; табы остаются второй строкой.
  Высота шапки не меняется.
- Футер: `caption`, `text-dim`, по центру, с верхней линейкой
  `border`. Текст: «Кузница Мастера · демо для D&D 5e и 5.5 ·
  данные хранятся на сервере».

### Auth screen (v4.1, реализовано)

Экран входа — это **тёмный стол, а не пергамент**. Пергамент остаётся
только у результата и модалки; форма входа не должна выглядеть как
ещё одна карточка результата.

- **Композиция.** Полноэкранный `canvas`; по центру `Paper` шириной
  400–440 px, padding 24–28, радиус `md`, граница `border`,
  тень `md`. Сверху — `BrandMark` 56 px, заголовок «Кузница Мастера»
  (Cormorant 28/600) и подпись `label-sm`: «вход мастера».
- **Первый запуск.** Отдельного экрана больше нет: Supabase Auth не знает,
  «первый» ли это пользователь. Всегда показывается пара «Вход / Регистрация».
- **Обычный вход.** Внутри панели — `SegmentedControl` на всю ширину:
  «Вход» / «Регистрация». Это не `Tabs` шапки и не второй уровень
  навигации.
- **Поля входа.** «Логин» (`TextInput`, `autoComplete="username"`),
  «Пароль» (`PasswordInput`, `autoComplete="current-password"`).
  Primary-кнопка «Войти» на всю ширину. Ниже — текстовая ссылка
  «Забыли пароль?».
- **Поля регистрации.** «Логин», «Пароль», «Повтори пароль», «Подсказка»
  (`TextInput`), «Имя для отображения» (необязательно).
  `autoComplete="new-password"`. Primary-кнопка «Создать аккаунт».
  Под полями — пояснение: «Email и телефон не нужны. Подсказку покажем,
  если забудете пароль».
- **Кодовой фразы нет.** В Supabase Auth её нет: шаг с фразой удалён из
  макета, замены ему в интерфейсе не придумываем.
- **Правила логина в интерфейсе.** Подпись-подсказка: «3–32 символа:
  латиница, цифры, _ и -». Поле не должно принимать пробелы; ввод
  приводится к нижнему регистру перед отправкой в Supabase, но в поле
  показывается то, что набрал пользователь. Ошибка «Логин уже занят» —
  под полем (уникальность держит `profiles.username`).
- **Подсказка вместо восстановления.** Один шаг внутри той же панели:
  «Логин» → primary «Показать подсказку» → плашка `Alert` с подсказкой и
  ссылкой «Назад ко входу». Смены пароля в приложении нет: Supabase Auth
  делает это письмом или владелец вручную в панели Supabase. Показ
  подсказки раскрывает существование логина; других сообщений о
  существовании аккаунта не добавлять. Ошибка входа — общая.
- **Сессия.** JWT хранит `supabase-js`; после F5 сессия восстанавливается
  через `getSession()`. Истёкшая сессия — мягкое сообщение и переход на
  вход, без баннера «Сервер недоступен».
- **Ошибки.** Форма — `Alert` `danger` над кнопкой; поля — граница
  `danger` и текст 12 px. Ошибка входа всегда «Неверный логин или
  пароль», без указания поля. Ошибка сети — отдельный текст, не
  смешивать с неверным паролем.
- **Состояния.** `idle` → `submitting` (кнопка `loading`, поля
  `disabled`) → `error` или успех. Успех — переход в генератор, без
  тоста «Вы вошли»: интерфейс уже сменился.
- **Клавиатура.** Enter отправляет форму; фокус ставится на первое
  невалидное поле; Esc не закрывает экран. У каждого поля — `<label>`,
  `aria-describedby` для ошибки.
- **Мобильный.** Панель на всю ширину минус 16 px, поля в столбик,
  кнопка на всю ширину; горизонтального скролла нет. На 390 px
  заголовок и бренд не обрезаются.
- **Чего не делать.** Не добавлять поля email, телефона, «Google»,
  «VK», «Telegram», чекбокс «Запомнить меня», капчу и ссылки на
  внешние сервисы. Не делать пергаментную панель. Не добавлять вторую
  primary-кнопку. Не показывать пароль по умолчанию.
- **Токены.** Использовать существующие `surface-raised`, `border`,
  `text`, `text-muted`, `brass`, `danger`, `focus-halo`; новых цветов
  не вводить.

### Бренд-знак

Главная иконка приложения — **драконий знак заказчика**: тёмный
силуэт дракона, свернувшегося вокруг собственного хвоста. Это не
официальный символ D&D и не стандартный меч; знак читается как клеймо
мастера или печать гильдии.

- **Форма.** Латунная пластина 46×46, радиус 10. Внутри — тёмная
  гравировка `#1A140C`: голова дракона, крыло и дуга хвоста,
  замыкающая композицию. Исходник — растровый PNG высокого разрешения,
  фон удалён, знак центрирован.
- **Читаемость.** На 46 px работают голова, крыло и дуга хвоста.
  На 20–32 px (фавикон) остаются голова и общая петля силуэта.
- **Материал.** Латунная пластина с мягким градиентом `brass-3 →
  brass-5 → brass-7`, внутренняя светлая грань, без «золотого блеска»
  и без анимации. Гравюра — плоская, один цвет.
- **Реализация.** `BrandMark.jsx` показывает `/brand-mark.png`
  (прозрачный фон) внутри латунной пластины. Фавикон —
  `/favicon-32.png` и `/icon-192.png`; исходная плитка —
  `/icon.png`. Все растровые версии собраны из одного исходника.
- **Словесный знак.** «Кузница Мастера» — Cormorant 28/600; подпись
  «заготовки для мастера · D&D 5e» — Golos 10.5/600, uppercase,
  трекинг 0.13em. Знак и слово не разделять на мобильном.
- **Состояния.** Знак статичен; hover допускает только лёгкое
  усиление внутренней грани, без вращения и свечения. В шапке он не
  является кнопкой; кликабельно только название/логотип, если
  понадобится возврат на «Генератор».

### TypePicker

- Четыре карточки 2×2, не `SegmentedControl`: нужны иконка, название
  и короткая подсказка. Семантика — `Radio.Group` + `Radio.Card`
  (Mantine), стилизованные как `type-card`; это даёт клавиатуру и
  `aria-checked` без самодельного role.
- Содержимое: иконка 20 px, название `label-md` 600, подсказка
  `ui-sm` `text-dim`. Подсказки: NPC — «неважный, но живой»,
  Событие — «случай в пути», Лут — «что в сундуке», Бой —
  «столкновение».
- Активная карточка: граница латунная, фон `#2A2318`, название
  `primary-hover`, слева — 2 px латунная полоса. Hover: граница
  `primary` 60 %, фон чуть светлее. Focus: кольцо.
- На < 560 px подсказки скрываются, остаются иконка + название;
  карточки 2×2, высота 56.

### ResultSheet

Структура сверху вниз:

1. **Бейджи:** тип, редакция, при наличии — сложность. Одна строка,
   перенос при нехватке места.
2. **Заголовок:** `display-xl` (32 на мобильном), Cormorant. Не
   обрезать; длинные имена переносятся.
3. **Подзаголовок:** `ui-md`, `text-muted`, параметры сцены
   («уровень 5 · мрачный тон · дорога»).
4. **Орнаментальная линейка:** 1 px + ромб + 1 px, латунь 40 %.
   Один раз под заголовком.
5. **Секции:** заголовок `label-caps` `parchment-accent` (oxblood),
   текст `body-md` `parchment-ink`, список — маркер-ромб латунный,
   отступ 18. Между секциями 18–20 px; разделители не нужны, воздух
   достаточен.
6. **Таблица боя** — сразу после секций, если есть.
7. **Блок механики** — `parchment-raised`, граница, радиус 6,
   заголовок `label-caps`, строки `ui-md`/`body-sm`; ключевые числа
   можно выделить `label-md`. Не превращать в «терминал».
8. **Футер действий:** верхняя линейка `parchment-line`, 18 px
   отступ, `Group`: «Ещё вариант», «Скопировать», «Скачать», «Сохранить».
   Primary — «Сохранить». На мобильном — primary на всю ширину,
   secondary — двумя колонками.

**Вариации по типу.** Контракт один, но акценты разные:

- **NPC.** Бейджи: раса, пол, возраст, редакция (не больше четырёх).
  Секции: внешность, особенность, краткая предыстория. Механика —
  отдельный блок с HP/AC/инициативой/навыками/оружием. Имя —
  `display-xl`; раса и роль — в подзаголовке, не в заголовке.
- **Лут.** Бейджи: источник, категория, уровень/ярус. Секция
  «Содержимое» — `List` с ценой каждого предмета; «Ценность» —
  итог в механике; «Деталь» — короткая сцена находки. Итог в gp
  выделяется `label-md`, но не превращается в крупную цифру
  дашборда.
- **Событие.** Бейдж типа: «Встреча», «Бой», «Находка», «Загадка»,
  «Ловушка». Для боя — `EncounterTable` для партии из 4; для ловушки
  — `MechanicsPanel` со Сл обнаружения, эффектом, уроном и способом
  обезвредить; для загадки — отдельные секции «Загадка», «Ответ»,
  «Подсказка» (ответ не прятать: карточка — для мастера).
- **Бой.** Бейджи: сложность, локация, редакция. `EncounterTable` с
  1–3 строками, затем `MechanicsPanel`: бюджет, фактический XP,
  множитель (5e), число монстров, запрошенное/фактическое,
  пометка «ориентировочно» для 2024. Вне шкалы — «Ниже лёгкой»
  и «Выше высокой». Награда — секция после механики. Сложность —
  фактическая; если она отличается от выбранной, это честно
  подписано, а не спрятано.

**Устаревание.** Если параметры изменились после генерации, над
заголовком появляется `StaleNotice`: латунная полоса/`Alert` с
текстом «Параметры изменились» и кнопкой «Сгенерировать заново».
Карточку не затемнять и не прятать: мастер должен видеть, что
именно устарело.

**Сохранение.** Кнопка `loading` + «Сохраняю…»; после успеха —
«Сохранено» с `IconCheck`, disabled. Ошибка — `Alert`/`Text` под
кнопками, кнопка снова активна. Двойной клик блокируется на уровне
состояния и `disabled`, не только визуально.

**Копирование.** Кнопка secondary; после успеха тост, кнопка не
меняет текст навсегда. Ошибка буфера — тост с ошибкой, интерфейс
не ломается.

**Скачивание.** Кнопка `variant="default"` с `IconDownload` 17–18 px и
`Menu` из двух пунктов: «Скачать .md», «Скачать .txt». Не primary и не
четыре отдельные кнопки. `aria-label="Скачать карточку"`, пункты —
текстовые `Menu.Item`, после выбора фокус возвращается на кнопку.
Тосты: успех «Скачано», ошибка «Не удалось скачать»; отмена системного
диалога тостом не считается.

### Collection

- **Тулбар.** Слева `Chip.Group` фильтров: Все, NPC, События, Лут,
  Бои. Справа `TextInput` поиска с `IconSearch` слева и кнопкой
  очистки справа; ширина 280 на десктопе, 100 % на мобильном.
  Счётчик «N карточек» — `ui-sm` `text-dim` слева от поиска или под
  фильтрами; не дублировать счётчик из шапки, если он там есть.
- **Сортировка** не входит в v4: API поддерживает `sort`, но UI-
  контрол не добавляем, чтобы не расширять состояние.
- **Карточки.** Тёмная поверхность `surface`, тип-акцент 3 px слева
  (тонкая полоса), бейджи на тёмном, заголовок `title-md`,
  подзаголовок `ui-sm`, дата `caption` `text-dim`, действия
  «Открыть» (secondary) и «Удалить» (danger, текст на десктопе,
  иконка + `aria-label` на мобильном). Hover — подъём 2 px, граница
  `border-strong`. Пергамента в коллекции нет. Клик по самой карточке
  тоже открывает модалку (`cursor: pointer`), но клик по «Открыть»,
  «Удалить», ссылкам и полям обрабатывают сами элементы. Если текст
  в карточке выделяли, модалка не открывается. Кнопка «Открыть»
  остаётся: это единственный путь с клавиатуры и надёжный путь на
  тач-устройствах.
- **Загрузка.** 3–6 `Skeleton`-карточек с высотой реальной карточки;
  не «Загружаю…» текстом. Скелетоны — `surface-raised`, без
  анимации при reduced motion.
- **Ошибка.** См. Notifications/Alerts: один глобальный баннер.
- **Дата.** `15.11, 14:25`, `<time dateTime>`, локаль `ru-RU`.
  Год не показывать, если текущий; для старых карточек — `15.11.2025`.
- **Лимит.** API отдаёт до 100 по умолчанию; если карточек больше,
  показать `caption` «Показаны первые 100». Пагинацию не добавлять
  в v4.

## Do's and Don'ts

**Do**

- Держать два материала: тёмный стол и пергамент. Пергамент — только
  результат и модалка; коллекция — тёмная. Латунь — только
  действие/фокус.
- Использовать одну primary-кнопку на экран и один акцент-орнамент на
  карточку результата.
- Оставлять основной текст 16 px / 1.65 и ограничивать строку 68 ch.
- Проверять 390, 768, 1024 и 1440 px; таблицу — в `ScrollContainer`;
  модалку — в `fullScreen` на телефоне.
- Сохранять русскую типографику: «ёлочки», длинное тире, неразрывные
  пробелы, `D&D`, `5e`, `5.5`, `120 gp`.
- Использовать Tabler-иконки 18/20 px, stroke 1.75; бренд-знак —
  единственная кастомная иконка; скрывать декоративные иконки от
  скринридера.
- Давать каждому интерактивному элементу видимый focus ring и
  текстовую альтернативу, если это иконка.
- Проверять контраст после любой замены оттенка; особенно латунь на
  пергаменте и `text-dim` на тёмном.
- Уважать `prefers-reduced-motion`; не анимировать бесконечно.
- Экран входа (v4.1) держать на тёмном столе: одна primary-кнопка,
  поля с подписями, ошибки текстом, без email/телефона и соцвходов.
- Сохранять контракт результата и API: дизайн не меняет данные,
  только их представление.

**Don't**

- Не копировать сканы, иллюстрации, логотипы и trade dress D&D.
  Вдохновение палитрой и книжной иерархией — да; вставка чужих
  страниц — нет. Официальный амперсанд/дракон D&D не использовать;
  бренд-знак — оригинальный драконий знак заказчика.
- Не делать всю страницу пергаментной и не переносить пергамент в
  коллекцию. Светлая «книжная» тема отложена до после v4 (PRD §14),
  не смешивать её с тёмной.
- Не использовать градиенты, неоновые свечения, стеклянные карточки,
  тяжёлые тени и «магические» частицы.
- Не ставить латунный текст на пергамент (2.5:1) и красный — на
  главную кнопку.
- Не использовать больше двух насыщенностей (400/600) и трёх
  гарнитур на экране.
- Не набирать абзацы капсом, не использовать Cormorant ниже 20 px,
  не растягивать строку на всю ширину 1440 px.
- Не полагаться только на цвет для сложности, ошибки или выбранного
  состояния.
- Не стилизовать внутренности Mantine глобальными селекторами и
  `!important`; использовать тему, `components`, CSS-модули.
- Не добавлять роутер и стор ради дизайна; формы и API-вызовы — только
  по PRD (вход по логину — §16).
- Не добавлять в экран входа email, телефон, Google/VK/Telegram,
  «Запомнить меня» и капчу; не делать его пергаментным.
- Не заменять `window.confirm` на ещё один `window.confirm`;
  подтверждение — Mantine `Modal`.
- Не делать тост единственным сообщением об ошибке сохранения.

## Design Alternatives

Ниже три направления, которые рассматривались. Выбрано **A**.
B — светлая тема — отложена до после v4 и внесена в PRD §14; C
отклонён. Возвращаться к B имеет смысл только отдельной задачей,
не в текущей миграции.

### A. «Стол мастера» — выбранный вариант

- **Идея.** Тёмная кожаная поверхность, на ней — пергаментные
  раздатки. Интерфейс — прибор мастера, результат — документ.
- **Палитра.** `canvas #14110D`, `surface #1D1913`, пергамент
  `#F2E6CE`, латунь `#C9A24B`, oxblood `#8E2F2B`, forest `#486543`.
- **Типографика.** Cormorant Garamond (заголовки), Lora (текст),
  Golos Text (UI). Контраст книжного и утилитарного.
- **Плотность.** Комфортная: 38–40 px контролы, 28 px карточка,
  20 px секции.
- **Панель параметров.** Тёмная `Paper` с тонкой границей, 2×2
  карточки типов, селекты, чипы локаций, латунная кнопка. Похожа на
  экран мастера, а не на форму CRM.
- **Карточка результата.** Пергаментная, с бейджами, антиквой,
  красными подписями секций, двойной линейкой и блоком механики.
- **Коллекция.** Тёмные карточки с 3 px полосой типа; пергамента нет.
- **Таблица боя.** Зелёная шапка, пергаментные строки, правые числа.
- **Пустые состояния.** Тёмная панель с пунктиром и латунной
  иконкой; пустая коллекция — тёмная «полка» с CTA.
- **Плюсы.** Сохраняет текущую тёмную инерцию, даёт сильный D&D-
  характер за счёт материала, хорошо читается вечером, миграция
  реалистична: тёмные контролы + пергамент только в результате и
  модалке.
- **Минусы.** Три гарнитуры; нужно аккуратно не перегрузить
  орнаментом; бренд-знак растровый, нужен исходник в высоком
  разрешении.
- **Риск.** Средний. Основная работа — дисциплина материалов и
  контраст.

### B. «Книжный» — светлый, отложен

- **Статус.** Не входит в v4. Внесён в PRD.md §14 как будущая
  доработка; в текущей миграции не реализуется.
- **Идея.** Весь экран — страница книги: пергаментный фон, тёмные
  чернила, красные заголовки, зелёные статблоки. Никакого тёмного
  стола.
- **Палитра.** `#F4E9D2` фон, `#2A2118` чернила, `#7C2D26` красный,
  `#2E4A38` зелёный, `#8A6A2F` латунь (только линейки/акценты).
- **Типографика.** Lora (текст), Cormorant (заголовки), возможно
  PT Serif для UI. Полностью засечный интерфейс.
- **Плотность.** Воздушная: 48 px поля, 32 px карточка, 24 px секции;
  больше «книжных» отступов.
- **Панель параметров.** Светлая, как оглавление/индекс: тонкие
  линейки, красные номера, чипы-закладки.
- **Карточка результата.** Кремовая страница с красным заголовком,
  буквицей, двумя колонками на широком экране.
- **Таблица боя.** Как в PHB: зелёная шапка, тонкие линии, засечные
  цифры.
- **Пустые состояния.** Чистая страница с буквицей и одной строкой.
- **Плюсы.** Максимально «D&D» и книжно; днём читается отлично;
  хорошо сочетается с официальными материалами.
- **Минусы.** Ярко для вечера; сложнее с ошибками/статусами; риск
  пастиша; текущие тёмные компоненты придётся перекрашивать
  целиком; на 390 px книга превращается в длинную простыню.
- **Риск.** Высокий по объёму и средний по UX. Поэтому — после v4.

### C. «Инструмент» — минималистичный, отклонён

- **Идея.** Спокойный графитовый интерфейс, один янтарный акцент,
  никакой книги. D&D — только в контенте и небольшом орнаменте.
- **Палитра.** `#17181A` фон, `#F2F0EA` текст, `#D9A441` акцент,
  `#C96A55` ошибка, `#6F8F72` успех.
- **Типографика.** Inter/Golos Text для всего; заголовки — тот же
  гротеск 600. Антиква только в названии бренда, опционально.
- **Плотность.** Компактная: 32–36 px контролы, 16 px карточка,
  12 px секции; больше данных на экране.
- **Панель параметров.** Инспектор: строки «label — control»,
  без карточек типов; сегментированный переключатель.
- **Карточка результата.** Нейтральная тёмная карточка с левой
  полосой типа, без пергамента; таблица — компактная зебра.
- **Таблица боя.** Нейтральная шапка, плотные строки, tabular nums.
- **Пустые состояния.** Иконка + одна строка + кнопка; без
  орнамента.
- **Плюсы.** Быстро, дёшево, меньше всего риска; хорошо для
  ежедневного инструмента; легко поддерживать.
- **Минусы.** Почти не меняет текущий дизайн; D&D-характер
  минимален; не отвечает на запрос «больше в духе D&D».
- **Риск.** Низкий по реализации, высокий по несоответствию цели.

### Сравнение

| Критерий | A. Стол мастера | B. Книжный | C. Инструмент |
|---|---|---|---|
| D&D-характер | Высокий | Максимальный | Низкий |
| Чтение вечером | Отлично | Средне | Отлично |
| Плотность | Комфортная | Воздушная | Компактная |
| Объём миграции | Средний | Высокий | Низкий |
| Риск пастиша | Средний | Высокий | Низкий |
| Связь с текущим UI | Сильная | Слабая | Очень сильная |
| Рекомендация | **Да, v4** | После v4 | Нет |

**Почему A.** Запрос — «немного более в духе D&D», а не «переделать
в книгу». A добавляет характер через материал и типографику, сохраняя
тёмный рабочий контекст и текущую структуру экранов. Это лучший
баланс между атмосферой, читаемостью и объёмом миграции.

## Mantine 9.8.1 Implementation

### Пакеты и версия

Целевой набор:

- `@mantine/core@9.8.1` — компоненты, тема, провайдер.
- `@mantine/hooks@9.8.1` — хуки, которые использует core (ставить
  явно, чтобы версии совпадали).
- `@mantine/notifications@9.8.1` — тосты и `Notifications`.
- `@tabler/icons-react` — иконки.
- `@fontsource/cormorant-garamond`, `@fontsource/lora`,
  `@fontsource/golos-text` — локальные шрифты (только `cyrillic` и
  `latin` подсеты, нужные веса).

`@mantine/form`, `@mantine/dates`, `@mantine/modals`, `@mantine/charts`
не нужны. Форма названия/заметки в модалке — локальное состояние;
подтверждение удаления — обычная `Modal`, а не отдельный пакет.

**Версия.** `@mantine/core@9.8.1` — актуальный стабильный релиз
(`latest` в npm на 15.11.2026). React 19.3.1 удовлетворяет требованию
Mantine 9 ≥ 19.2. Все `@mantine/*` фиксируются на 9.8.1; не смешивать
с 8.x и не брать alpha-версии. Пиновать точные версии на время
миграции.

### Дерево провайдеров

```
index.html
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#14110D">

src/main.jsx
  import '@mantine/core/styles.css'
  import '@mantine/notifications/styles.css'
  import '@fontsource/...' (нужные подсеты)
  import './styles.css'

  <React.StrictMode>
    <MantineProvider
      theme={theme}
      defaultColorScheme="dark"
      forceColorScheme="dark"
      cssVariablesResolver={cssVariablesResolver}
    >
      <Notifications
        position="bottom-right"
        autoClose={2600}
        limit={3}
        pauseResetOnHover="notification"
      />
      <App />
    </MantineProvider>
  </React.StrictMode>
```

Почему `forceColorScheme="dark"` в v4: тема тёмная по решению, а
светлая ОС не должна внезапно делать половину компонентов светлой.
Если появится переключатель темы, `forceColorScheme` убирается,
добавляется `ColorSchemeScript`/`useMantineColorScheme`, а
`cssVariablesResolver` получает рабочие `light`-значения. В v4
переключателя нет.

`Notifications` живёт внутри провайдера, но вне `App`, чтобы тосты
переживали смену экрана. `App` не оборачивается в ещё один провайдер.

### Тема

`src/theme.js` — один `createTheme` и один `cssVariablesResolver`.
Тема не создаётся внутри компонента и не мержится на каждом рендере.

**Ключевые поля.**

- `primaryColor: 'brass'`
- `primaryShade: { light: 7, dark: 5 }` — на тёмном используется
  `brass-5`, на светлом (если появится) — `brass-7`.
- `autoContrast: true`, `luminanceThreshold: 0.35` — заливка латунью
  получает тёмный текст, oxblood — светлый.
- `defaultRadius: 'md'` (6 px).
- `focusRing: 'auto'`, `cursorType: 'pointer'`,
  `respectReducedMotion: true`, `fontSmoothing: true`.
- `fontFamily` — Golos Text; `headings.fontFamily` — Cormorant
  Garamond; `headings.fontWeight: '600'`.
- `fontSizes`: `xs 0.75rem`, `sm 0.875rem`, `md 1rem`, `lg 1.125rem`,
  `xl 1.25rem`.
- `lineHeights`: xs 1.3, sm 1.4, md 1.6, lg 1.65, xl 1.5.
- `fontWeights`: regular 400, medium 600, bold 700.
- `spacing`: `2xs 4px`, `xs 8px`, `sm 12px`, `md 16px`, `lg 24px`,
  `xl 32px`. Дополнительные шаги (48/64) — через `theme.other` или
  CSS-переменные, если нужны вне компонентов.
- `shadows`: xs/sm/md/lg из раздела Elevation. `paper` и `glow` —
  через `theme.other.shadows` или CSS-переменные: Mantine генерирует
  CSS-переменные для стандартных ключей, кастомные лучше не
  протаскивать через `theme.shadows`.
- `breakpoints`: xs 36em, sm 48em, md 56.25em (900 px), lg 75em,
  xl 88em. `md` намеренно 900 px, чтобы совпадать с PRD §7.8.
- `other`: `parchment`, `typeAccent`, `difficulty`, `ornament` — для
  композитных компонентов, которым нужны не-цветовые токены.

**Палитры для Mantine.** Mantine ждёт массивы из 10 оттенков.
Значения совпадают с YAML выше; ниже — компактная запись для
`theme.colors`:

```text
brass:     #FBF4DF #F5E7BF #ECD49A #E2C076 #D6AD58 #C9A24B #B58B3C #96702E #755522 #523A17
ink:       #F0EBE2 #D8D0C2 #B3A692 #958874 #7A6C58 #5E5345 #3A3024 #262019 #1D1913 #14110D
parchment: #FDF8EC #F8EFD9 #F2E6CE #E9D8B9 #DFC9A3 #D3B98B #C2A573 #A88A5A #8A6F45 #6B5534
oxblood:   #F8E9E5 #EFCDC6 #E1ABA1 #D08679 #BC6154 #A33A32 #8E2F2B #762620 #5C1D18 #40130F
forest:    #EDF3EA #D7E4D2 #B9CEB2 #98B490 #7A9873 #5F7D59 #486543 #374F33 #283B26 #1A2818
ember:     #FBEFE3 #F5D9C2 #EAB894 #DE9868 #D1844E #C97A3E #B36430 #975028 #793E20 #5A2D18
```

`dark` заменяется на `ink` (0 — светлый текст, 9 — самый тёмный фон).
`gray` остаётся системным или также маппится на `ink`; в тёмной теме
он почти не используется. `primary` — `brass`, `secondary` —
`oxblood`, `success` — `forest`, `warning` — `ember`, `error` —
`oxblood` (светлые оттенки для текста на тёмном).

**CSS-переменные.** `cssVariablesResolver` возвращает:

- `variables` (общие): `--dm-canvas`, `--dm-surface`,
  `--dm-surface-raised`, `--dm-surface-sunken`, `--dm-border`,
  `--dm-border-strong`, `--dm-text`, `--dm-text-muted`,
  `--dm-text-dim`, `--dm-primary`, `--dm-primary-hover`,
  `--dm-parchment`, `--dm-parchment-raised`, `--dm-parchment-ink`,
  `--dm-parchment-muted`, `--dm-parchment-line`, `--dm-danger`,
  `--dm-danger-text`, `--dm-success`, `--dm-success-text`,
  `--dm-warning`, `--dm-focus`, `--dm-focus-paper`, `--dm-overlay`.
- `dark`: `--mantine-color-body: #14110D`,
  `--mantine-color-text: #EDE4D3`,
  `--mantine-color-dimmed: #B3A692`,
  `--mantine-color-default: #262019`,
  `--mantine-color-default-hover: #30281F`,
  `--mantine-color-default-border: #7A6C58`,
  `--mantine-color-anchor: #C9A24B`.
- `light`: пока не используется; если появится, значения — пергаментный
  фон, чернильный текст, oxblood-акцент. Не оставлять «дефолтный
  светлый Mantine»: он разрушит материал.

В `styles.css` использовать `var(--dm-*)` с fallback-hex на случай,
если провайдер ещё не смонтирован. Не хардкодить цвета в компонентах,
кроме декоративных полупрозрачных слоёв.

### Карта элементов → Mantine

| Сейчас | Mantine 9.8.1 | Обёртка / примечание |
|---|---|---|
| `.app`, `.main` | `Container`, `Box` | `.app-frame`, `.app-main`; ширина 1200, CSS-grid для генератора |
| Шапка, бренд, навигация | `Group`, `Title`, `Text`, `Tabs`, `Badge` | `AppHeader`; бренд — свой `BrandMark` |
| Переключатель «Генератор / Коллекция» | `Tabs` (pills) | `value`/`onChange`, счётчик в `rightSection` |
| Счётчик коллекции | `Badge` | В табе и/или в тулбаре, не дублировать |
| Экран входа (v4.1) | `Paper`, `SegmentedControl`, `TextInput`, `PasswordInput`, `Button`, `Alert` | `AuthScreen`; тёмная панель, не пергамент |
| Меню пользователя (v4.1) | `Menu`, `Avatar`/`ThemeIcon`, `Text` | `UserMenu`; `displayName \|\| username` + «Выйти» |
| Восстановление (v4.1) | `Text`, `Alert`, `TextInput`, `PasswordInput`, `Button` | Два шага внутри `AuthScreen`, без модалки |
| Баннер ошибки API | `Alert` | `ApiErrorBanner`; один на приложение, `variant="outline"` на тёмном |
| Панель параметров | `Paper`, `Stack`, `Divider` | `GeneratorPanel`; `card-dark` |
| Выбор типа | `Radio.Group` + `Radio.Card` | `TypePicker`; 2×2, иконка + подпись + подсказка |
| Уровень партии | `Select` | 1–20, `allowDeselect={false}` |
| Тон | `Select` | 5 значений; скрыт для боя |
| Редакция 5e/5.5 | `SegmentedControl` | `radius="xl"`, `size="sm"`; скрыт для события/лута |
| Локация | `Chip.Group` + `Chip` | 7 локаций; перенос строк |
| Игроки / союзники | `NumberInput` | min/max, `inputMode="numeric"`; альтернатива — `Select` |
| Количество монстров | `Select` | «Авто» + 1–12; только для боя; авто = по числу игроков |
| Раса NPC | `Switch` + `Collapse` + `Select` | «Указать расу»; при выключении — «Любая из 8 рас» |
| Источник лута | `Select` | 10 значений, без поиска |
| Категория лута | `Select` | 10 значений + «Без предпочтения» |
| Сложность боя | `Select` + `DifficultyBadge` | 5e — 4 значения, 5.5 — 3; цветная точка, текст рядом |
| «Сгенерировать» | `Button` | primary, `size="lg"`, `fullWidth`, `IconSparkles` |
| Сводка параметров | `Text` | `caption`, `text-dim` |
| Карточка результата | `Paper` + `Badge` + `Title` + `Text` + `List` + `Group` + `Divider` | `ResultSheet`; пергамент, орнамент, футер |
| Бейджи типа/редакции/сложности | `Badge` | `DifficultyBadge`; на пергаменте — `badge-parchment` |
| Секции карточки | `Stack`, `Title`, `Text`, `List` | `SectionBlock`; заголовок `label-caps` |
| Список предметов | `List` | Маркер-ромб, `body-md` |
| Таблица боя | `Table`, `Table.ScrollContainer` | `EncounterTable`; forest-шапка, правые числа |
| Блок механики | `Paper`, `Stack`, `Text` | `MechanicsPanel`; `parchment-raised` |
| «Ещё вариант / Скопировать / Сохранить» | `Group`, `Button` | `loading` у сохранения, `disabled` после успеха |
| Пустой результат | `Paper`, `ThemeIcon`, `Title`, `Text` | `EmptyState` |
| «Параметры изменились» | `Alert` / `Paper` | `StaleNotice`; латунная полоса + кнопка |
| Ошибка сохранения | `Text` / `Alert` | Под кнопками, не только тост |
| Тулбар коллекции | `Group`, `Chip.Group`, `TextInput` | `SavedList`; фильтры + поиск |
| Фильтры по типу | `Chip.Group` + `Chip` | Все / NPC / События / Лут / Бои |
| Поиск по названию | `TextInput` | `leftSection` `IconSearch`, `rightSection` очистка |
| Загрузка коллекции | `Skeleton` | 3–6 карточек, не текст «Загружаю…» |
| Пустая коллекция | `Paper`, `ThemeIcon`, `Title`, `Text`, `Button` | `EmptyState`; CTA «Сгенерировать» |
| Ничего не найдено | `Paper`, `ThemeIcon`, `Title`, `Text`, `Button` | `EmptyState`; CTA «Сбросить фильтры» |
| Карточка коллекции | `Card`, `Badge`, `Text`, `Group`, `Button` | `CollectionCard`; тёмная, тип-акцент, без пергамента |
| Бренд-знак | Растровый знак заказчика | `BrandMark`; драконий силуэт, не официальный символ D&D |
| Модалка | `Modal` | `ItemModal`; `centered`, `size="lg"`, `fullScreen` < 560 |
| Закрытие модалки | `CloseButton` | Стилизовать под пергамент, `aria-label="Закрыть"` |
| Название и заметка | `TextInput`, `Textarea`, `Text` | `ItemEditor`; 1–200 / 0–2000, счётчик |
| Удаление | `Modal`, `Button` | `ConfirmDeleteModal`; заменить `window.confirm` |
| Тосты | `@mantine/notifications`, `notifications.show` | Удалить `Toast.jsx`; success/error, 2600 ms |
| Ошибка API | `Alert` | Один `ApiErrorBanner`; без дубля в коллекции |
| Иконки | `@tabler/icons-react` | 18/20 px, stroke 1.75; без эмодзи |
| Загрузка шрифтов | Fontsource CSS | Cormorant 600, Lora 400/italic, Golos 400/600 |

### Components override

В `theme.components` задаются только дефолты и стили через `styles`,
без глобальных селекторов:

- `Button`: `radius: 'md'`, `fw: 600`, `size: 'md'`, плавный transition
  150 ms; primary — `color="brass"` + `variant="filled"`, secondary —
  `variant="default"`, danger — `variant="outline" color="oxblood"`.
- `Badge`: `radius: 'xl'`, `tt: 'uppercase'`, `fw: 600`, `size: 'sm'`,
  `variant: 'outline'`.
- `Card`, `Paper`: `radius: 'lg'`, `withBorder: true`, без тени по
  умолчанию; тень — на конкретном компоненте.
- `TextInput`, `Select`, `NumberInput`, `Textarea`: `radius: 'md'`,
  `size: 'md'`; стили `label`, `input`, `description`, `error` — из
  токенов. Не задавать высоту жёстко всем инпутам, если Mantine
  считает её из `size`; 38 px — ориентир.
- `SegmentedControl`: `radius: 'xl'`, `size: 'sm'`,
  `withItemsBorders: false`.
- `Chip`: `radius: 'xl'`, `variant: 'outline'`, `size: 'md'`.
- `Table`: `horizontalSpacing: 'md'`, `verticalSpacing: 'sm'`,
  `withRowBorders: true`; шапка и ячейки — через `styles`.
- `Tabs`: `variant: 'pills'`, `radius: 'xl'`; активный таб — через
  `styles`/`classNames`.
- `Modal`: `centered: true`, `radius: 'lg'`, `size: 'lg'`,
  `overlayProps: { backgroundOpacity: 0.78, blur: 4 }`,
  `transitionProps: { transition: 'fade', duration: 180 }`.
- `Notifications`: `radius: 'md'`, `autoClose: 2600`,
  `position: 'bottom-right'`, `limit: 3`.
- `Alert`: `radius: 'md'`; на тёмном — `variant="outline"`, на
  пергаменте допустим `variant="light"`. Не задавать светлый `light`
  глобально: в Mantine 9 он стал плотнее и на тёмной теме выглядит
  чужеродно.
- `Skeleton`: `radius: 'sm'`; анимация отключается при reduced motion.
- `Tooltip`: `withArrow: true`, `openDelay: 300`, `radius: 'sm'`.

Не переопределять `--mantine-*` глобально через `:root` в `styles.css`,
если это уже делает resolver. Один источник правды.

### Mantine 9 API-заметки

Проект переходит с чистого CSS, а не с Mantine 8, но большинство
примеров в интернете — v6/v7. Учитывать:

- `Text`/`Anchor`: проп `color` удалён, использовать `c`.
- `Grid`: `gutter` → `gap`; `overflow="hidden"` больше не нужен.
- `Collapse`: `in` → `expanded`.
- `Spoiler`: `initialState` → `defaultExpanded`.
- `TypographyStylesProvider` → `Typography`.
- `Notifications`: по умолчанию hover над любым уведомлением
  приостанавливает таймеры всех; для старого поведения —
  `pauseResetOnHover="notification"`.
- `SimpleGrid` умеет `minColWidth`; удобно для коллекции, но для
  предсказуемых 280 px можно оставить `cols`/CSS.
- `Select` поддерживает примитивные значения; для чисел (уровень,
  игроки) можно хранить числа, но проще строки + `Number(...)` на
  границе, как сейчас.
- `Modal` в 9 использует `expanded`/`keepMounted` в соседних
  компонентах; для модалки достаточно текущего API.
- `theme.fontWeights.medium` по умолчанию 600; мы явно фиксируем 600,
  чтобы не зависеть от дефолта.

### Что происходит со styles.css

Сейчас 778 строк, почти всё — стили элементов. После миграции:

- **Остаётся 150–220 строк глобального слоя:** сброс, `html/body`,
  `#root`, фон-стол, типографические дефолты, `::selection`,
  скроллбар, `prefers-reduced-motion`, классы раскладки
  `.app-frame`, `.app-main`, `.generator-layout`, декоративный
  `.desk-texture`, `.dm-rise`.
- **Удаляется:** `.header`, `.brand`, `.nav`, `.panel`, `.type`,
  `.field`, `.segmented`, `.chip`, `.btn`, `.card`, `.badge`,
  `.sections`, `.table`, `.mechanics`, `.empty`, `.collection`,
  `.saved`, `.banner`, `.overlay`, `.modal`, `.toast`, `.footer` и
  их модификаторы. Всё это заменяется Mantine-компонентами и
  CSS-модулями.
- **Переименовывается:** оставшиеся глобальные классы получают
  префикс `.dm-`, чтобы не пересекаться с Mantine и старыми
  селекторами. `.app` → `.app-frame`, `.main` → `.app-main`,
  `.layout` → `.generator-layout`.
- **Разносится по модулям:** `AppHeader.module.css`,
  `TypePicker.module.css`, `ResultSheet.module.css`,
  `SectionBlock.module.css`, `EncounterTable.module.css`,
  `MechanicsPanel.module.css`, `CollectionCard.module.css`,
  `ItemModal.module.css`, `EmptyState.module.css`,
  `ApiErrorBanner.module.css`. В модулях — только композитная
  геометрия, орнамент, псевдоэлементы; цвета — через переменные.
- **Порядок импорта:** Mantine core CSS → notifications CSS →
  Fontsource CSS → `styles.css`. Глобальный файл последний, чтобы
  сброс и фон применялись поверх, но без `!important`.
- **Запрещено:** стилизовать `.mantine-*` глобально, использовать
  `!important`, дублировать палитру в CSS и в теме, оставлять
  мёртвые селекторы «на всякий случай».

Фон стола в `styles.css`:

```
background:
  radial-gradient(900px 500px at 12% -10%, rgba(201, 162, 75, 0.10), transparent 60%),
  radial-gradient(700px 400px at 95% 0%, rgba(142, 47, 43, 0.08), transparent 55%),
  var(--dm-canvas, #14110D);
```

Дополнительно — очень слабая SVG-текстура (`feTurbulence`) на
псевдоэлементе `body::before`, opacity 0.035, `pointer-events: none`.
Если текстура заметна на скриншоте — уменьшить или убрать; она не
должна спорить с текстом.

### Файлы

Новые:

- `src/theme.js` — тема + resolver.
- `src/components/AppHeader.jsx` + `.module.css`.
- `src/components/TypePicker.jsx` + `.module.css`.
- `src/components/ResultSheet.jsx` + `.module.css`.
- `src/components/SectionBlock.jsx` + `.module.css`.
- `src/components/EncounterTable.jsx` + `.module.css`.
- `src/components/MechanicsPanel.jsx` + `.module.css`.
- `src/components/CollectionCard.jsx` + `.module.css`.
- `src/components/ItemModal.jsx` + `.module.css`.
- `src/components/ConfirmDeleteModal.jsx`.
- `src/components/EmptyState.jsx` + `.module.css`.
- `src/components/ApiErrorBanner.jsx` + `.module.css`.
- `src/components/StaleNotice.jsx` + `.module.css`.
- `src/components/BrandMark.jsx` — растровый драконий знак на латунной пластине.
- `src/components/DifficultyBadge.jsx`.

Для v4.1 (реализовано):

- `src/components/AuthScreen.jsx` + `.module.css` — вход, регистрация, восстановление, первый запуск.
- `src/components/UserMenu.jsx` + `.module.css` — меню пользователя в шапке.
- `src/auth/AuthProvider.jsx` — состояние сессии; подключается в `main.jsx`.

Меняются:

- `src/main.jsx` — провайдер, стили, шрифты.
- `src/App.jsx` — `Alert` вместо баннера, `Modal`/`ItemModal`,
  уведомления, состояние устаревания; генерация и API не меняются.
- `src/components/Header.jsx` — Mantine `Tabs`, `Badge`, `Group`.
- `src/components/GeneratorPanel.jsx` — Mantine-контролы, конфигурация
  по типу (v4), `Collapse` для расы.
- `src/components/ResultCard.jsx` — обёртка `ResultSheet`, состояния
  сохранения/ошибки.
- `src/components/CardBody.jsx` — `ResultContent` на Mantine.
- `src/components/SavedList.jsx` — тулбар, скелетоны, пустые
  состояния, карточки.
- `src/components/Modal.jsx` — Mantine `Modal` + `ItemModal`.
- `src/styles.css` — сокращение до глобального слоя.
- `index.html` — title, meta, theme-color, color-scheme.
- `package.json` — зависимости.

Удаляется:

- `src/components/Toast.jsx` — заменяется `notifications.show`.
- Старые CSS-классы и `@keyframes rise` (переезжает в модуль как
  `dm-rise`).

Не трогаем:

- `server/*`, `src/api.js`, `src/generators/*`, `src/data/*`,
  `src/lib/rng.js`, `src/hooks/useSavedItems.js` — на этапе дизайна
  и миграции UI. Для v4-функций (заметка, PUT) API расширяется
  отдельной задачей, не в этой миграции.

## Migration Plan

Раздел — история миграции v4 на Mantine, а не текущий план работ.
Порядок — от общего к частному. После каждого шага приложение
запускается, собирается и проверяется вручную; коммит на шаг. Бэкенд,
генераторы и контракт результата не меняются. Вход по логину в эту
миграцию не входил — это отдельная реализованная задача v4.1.

### Шаг 0. Зафиксировать базу

- Сделать скриншоты текущих экранов: генератор NPC/лут/бой, коллекция,
  модалка, пустая коллекция, ошибка API, 390 px.
- Записать текущие результаты генераторов для фиксированного seed
  (или 5 прогонов каждого типа), чтобы потом сравнить тексты.
- Проверить `npm run build`; зафиксировать, что сборка зелёная.
- Создать ветку/тег. Ничего не удалять до шага 8.

**Проверка:** базовые скриншоты и сборка есть; текущее поведение
понятно.

### Шаг 1. Провайдер, тема, шрифты

Файлы: `package.json`, `src/main.jsx`, `src/theme.js`, `index.html`,
`src/styles.css` (только фон/типографика).

- Установить пакеты, пиновать версии.
- Добавить `MantineProvider`, `Notifications`, Fontsource-импорты.
- Создать тему с палитрами, resolver, дефолтами.
- Пока не менять компоненты: приложение должно выглядеть почти как
  раньше, но получить фон/шрифты/тёмную тему Mantine.
- Проверить, что нет ошибок гидрации/консоли, шрифты грузятся, FOUT
  не критичен.

**Проверка:** `npm run dev`, `npm run build`; визуально фон и шрифты;
все экраны открываются; настройки восстанавливаются.

### Шаг 2. Оболочка и шапка

Файлы: `App.jsx`, `Header.jsx` → `AppHeader`, `styles.css`,
`ApiErrorBanner`.

- Заменить самодельную шапку на `Container` + `Group` + `Tabs` +
  `Badge`; бренд-знак — `BrandMark`.
- Заменить баннер ошибки на `Alert` (один на приложение).
- Футер — `Text`.
- Раскладку генератора оставить CSS-grid (`generator-layout`), не
  тащить `AppShell`, если он меняет ширину/скролл.

**Проверка:** переключение видов, счётчик, мобильная шапка, ошибка
API, возврат фокуса после закрытия модалки (позже).

### Шаг 3. Панель параметров

Файлы: `GeneratorPanel.jsx`, `TypePicker`, `DifficultyBadge`.

- Типы — `Radio.Group` + `Radio.Card` (кастомные стили).
- Уровень, тон, источник, категория — `Select`.
- Редакция — `SegmentedControl`.
- Локация — `Chip.Group`.
- Игроки/союзники — `NumberInput` (или `Select`, если нужен строго
  фиксированный набор; рекомендация — `NumberInput` с min/max).
- Сложность — `Select` с цветной точкой.
- Раса — `Switch` + `Collapse` + `Select`.
- Скрывать тон для боя и редакцию для события/лута по PRD v4;
  значения в состоянии сохранять.
- Кнопка «Сгенерировать» — `Button` primary fullWidth; сводка —
  `caption`.

**Проверка:** все типы, границы 1/20, 1/8 игроков, 0/6 союзников,
переключение 5e/5.5, восстановление настроек после F5, генерация не
изменилась (сравнить с шагом 0).

### Шаг 4. Карточка результата

Файлы: `ResultCard.jsx`, `CardBody.jsx` → `ResultContent`,
`ResultSheet`, `SectionBlock`, `EncounterTable`, `MechanicsPanel`,
`StaleNotice`, `EmptyState`.

- Перенести контракт `title/subtitle/badges/sections/table/mechanics`
  без изменений.
- Пергаментная карточка, бейджи, секции, таблица, механика, футер.
- Пустое состояние, состояние сохранения, ошибка сохранения.
- Устаревание: сравнение текущих параметров с параметрами генерации;
  плашка + «Сгенерировать заново». Смена типа очищает результат.
- Автоскролл < 900 px после генерации; `scroll-margin-top`.

**Проверка:** 4 типа, длинные тексты, таблица 1–3 строки, 390 px,
копирование, сохранение, повторный клик, ошибка API, «Ещё вариант»
не повторяет последние 5.

### Шаг 5. Коллекция

Файлы: `SavedList.jsx`, `CollectionCard`, `EmptyState`,
`ApiErrorBanner`.

- Тулбар: `Chip.Group` + `TextInput` с иконкой поиска.
- Скелетоны вместо текста «Загружаю…».
- Пустая коллекция и «Ничего не найдено» — разные состояния.
- Карточки: тип-акцент, бейджи, дата, открыть/удалить.
- Ошибка — только глобальный баннер; в коллекции без дубля.
- Счётчик в шапке обновляется после сохранения/удаления.

**Проверка:** фильтры, поиск, пустая БД, удаление, дата, 390 px,
лимит 100.

### Шаг 6. Модалка и редактирование

Файлы: `Modal.jsx` → `ItemModal`, `ConfirmDeleteModal`, `App.jsx`.

- Mantine `Modal`: Esc, оверлей, фокус-ловушка, возврат фокуса,
  `fullScreen` на < 560 px.
- Внутри: карточка, поля названия/заметки, счётчик, сохранение.
- Подтверждение удаления — отдельная `Modal`, не `window.confirm`.
- Несохранённые изменения — подтверждение закрытия.
- Обновление элемента в списке после сохранения (без полной
  перезагрузки, если API v4 готов; иначе — `refresh`).

**Проверка:** Esc/оверлей/крестик, Tab, возврат фокуса, мобильный
fullScreen, длинная заметка 2000, ошибка 400, удаление из модалки.

### Шаг 7. Уведомления

Файлы: `App.jsx`, `Toast.jsx` (удалить), `ResultCard`, `SavedList`.

- Заменить `Toast` на `notifications.show` с success/error.
- Настроить позицию, autoClose 2600, лимит 3, паузу при hover.
- Ошибка сохранения остаётся и в карточке, не только в тосте.
- Убедиться, что тост не перекрывает кнопки и нижнюю панель на 390 px.

**Проверка:** сохранение, копирование, удаление, ошибка буфера,
ошибка API; тост исчезает; несколько тостов не наслаиваются.

### Шаг 8. Чистка CSS и мёртвого кода

Файлы: `styles.css`, все `.module.css`, удаление старых селекторов.

- Удалить старые стили по списку из раздела «Что происходит со
  styles.css».
- Проверить, что не осталось глобальных `.btn`, `.card`, `.modal`,
  `.badge`, `.table`.
- Переименовать оставшиеся глобальные классы в `.dm-*`.
- Убрать неиспользуемые импорты, `Toast`, старый `Modal`.
- Проверить размер CSS и отсутствие дублей палитры.

**Проверка:** `grep` по старым селекторам; визуальная регрессия
скриншотов; `npm run build`.

### Шаг 9. Приёмка

- Пройти archive/CHECKLIST.md и проверки PRD v4 §10 (в части UI).
- 390 / 768 / 1024 / 1440 px.
- Клавиатура: Tab, Enter, Esc, стрелки в табах/чипах/селектах.
- Контраст: все пары из таблицы; ошибки/успех/сложность.
- `prefers-reduced-motion`.
- Ошибка API, пустая БД, перезапуск сервера, две вкладки.
- Сборка и прод-режим `node server/index.js`.
- Скриншоты новых экранов; обновить README и archive/CHECKLIST.md после
  реализации (не в этой сессии).

### Риски и меры

| Риск | Мера |
|---|---|
| Несовпадение версий `@mantine/*` или peer React | Все `@mantine/*` — 9.8.1, `npm ls`, smoke-тест провайдера до UI |
| Глобальные CSS-классы конфликтуют с Mantine | Префикс `.dm-`, CSS-модули, удаление старых селекторов |
| Тёмная палитра ломает контраст | Таблица контраста, проверка каждого состояния |
| Шрифты не грузятся / FOUT | Fontsource + `font-display: swap`, fallback Georgia/Golos, проверить офлайн |
| Модалка ломает фокус | Mantine `Modal`, проверить возврат фокуса и Esc |
| Таблица вылезает на 390 | `Table.ScrollContainer`, `minWidth`, проверка скриншотом |
| Устаревание результата не срабатывает | Хранить снимок параметров генерации, сравнивать все ключи |
| Двойное сохранение | `ref`-lock + `loading`/`disabled`, проверка двойным кликом |
| Дубли ошибок API | Один `ApiErrorBanner`; коллекция не рисует второй |
| Потеря настроек при миграции | Не менять `GET/PUT /api/settings`, мерж с дефолтами |
| Слишком много орнамента | Орнамент только на результате/модалке, не на коллекции |
| Светлая ОС меняет вид | `forceColorScheme="dark"` в v4 |

## Decisions

Ключевые вопросы v4 закрыты. Светлая тема и экспорт вынесены в PRD.md §14
как будущие доработки; в текущей миграции их нет. Вход по логину — v4.1,
PRD.md §16; реализован.

| Вопрос | Решение | Следствие |
|---|---|---|
| Версия Mantine | **9.8.1** — актуальный стабильный `latest`; все `@mantine/*` одной версии | React 19.3.1 подходит; alpha и 8.x не смешивать |
| Тема | **Только тёмная** в v4.1 | Светлая «книжная» — после v4.1, PRD §14 |
| Плотность | **Комфортная** | 38–40 px контролы, 28 px карточка, 20 px секции |
| Шрифты | **Три:** Cormorant Garamond, Lora, Golos Text | Вариант с двумя гарнитурами отклонён |
| Иконки | **Tabler** для UI + `BrandMark` | Главный знак — драконий силуэт заказчика, не официальный символ D&D |
| Пергамент | **Только результат и модалка** | Коллекция — тёмные карточки с тип-акцентом |
| Экспорт | **Отложен** | UI-кнопки в v4.1 нет; `GET /api/export` остаётся на будущее, PRD §14 |
| Цвета типов | **4 тонких акцента** (NPC/событие/лут/бой) | Полоса/точка, не заливка карточки |
| Sticky-шапка | **На десктопе**, обычная на мобильном | Не отнимает высоту на 390 px |
| Вход (v4.1) | **Логин + пароль**, без email/телефона и соцвходов | `AuthScreen` на тёмном столе; PRD §16; реализовано в v4.1 |
| Восстановление (v4.1) | **Логин → подсказка → кодовая фраза → новый пароль** | Два шага в панели, без email; ошибки общие |
| Меню пользователя (v4.1) | **`Menu` в шапке** | `displayName \|\| username` + «Выйти»; на мобильном только аватар |
| Официальные арты | **Не используем** | Только собственный знак заказчика и CSS-орнамент; сканы/логотипы нельзя |

**Бренд-знак утверждён:** растровый драконий силуэт заказчика,
`/brand-mark.png` для шапки и `/icon.png`, `/favicon-32.png`,
`/icon-192.png` для иконки приложения. Он не меняет тему и макет,
только `BrandMark` и favicon.

**Статус:** v4.1 реализована. Миграционный план ниже — история перехода
на Mantine, а не текущий план работ. Вход по логину (PRD.md §16)
реализован отдельной задачей v4.1.

## References

- [DESIGN.md format specification](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md) — структура и токены этого документа.
- [Mantine 9: 8.x → 9.x migration](https://mantine.dev/guides/8x-to-9x/) — React 19.2+, API-изменения.
- [Mantine 9 changelog](https://mantine.dev/changelog/9-0-0/) — новые компоненты и breaking changes.
- [Mantine theme object](https://mantine.dev/theming/theme-object/) — `createTheme`, `components`, `other`.
- [Mantine 9.8.1 на npm](https://www.npmjs.com/package/@mantine/core/v/9.8.1) — зафиксированная версия.
- [PRD.md](PRD.md) — §14: светлая тема и экспорт как будущие доработки.
- [RPCiege Web Design, Court Askew](https://dribbble.com/shots/23071827-RPCiege-Web-Design) — тёмная фэнтези-подача, металл, крупная антиква (вдохновение, не копирование).
- [@tabler/icons-react](https://www.npmjs.com/package/@tabler/icons-react) — контурные иконки.
- [Fontsource](https://fontsource.org/) — локальные подсеты Cormorant Garamond, Lora, Golos Text.
- Приложенные сканы страниц D&D 5e (личный референс пользователя): пергамент, oxblood-заголовки, forest-шапка статблока, таблицы. Иллюстрации и сканы в проект не встраиваются.
