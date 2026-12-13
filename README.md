# Кузница Мастера

Генератор заготовок для мастера D&D 5e: NPC, события, лут и бой.
Интерфейс полностью русский, тёмная тема, Mantine 9.8.1.

Приложение — **статический SPA на GitHub Pages**: генерация идёт в браузере,
вход и данные живут в **Supabase** (Auth + Postgres с RLS). Собственного
сервера нет: `server/` удалён вместе с SQLite, миграциями и снапшотами.

Текущая версия — **v4.3 (ИДЗ2)**. История ИДЗ1 (v4.1, Express + SQLite) лежит
в [`archive/`](archive/) и к текущей сборке не относится.

## Демо

Публичная версия: https://vladragonborn.github.io/Master_Forge_minor/

Зелёный запуск CI: [49106031415](https://github.com/VlaDragonborn/Master_Forge_minor/actions/runs/49106031415) — `build → deploy → smoke`, сборка `d8e4629`.

| Аккаунт | Логин | Пароль | Что видно |
|---|---|---|---|
| A | `demo-master` | `demo-9feMnDrzDC0q` | 4 карточки: NPC, событие, лут, бой |
| B | `demo-guest` | `guest-sO7tRzJ4EEj9` | пустая коллекция — для проверки изоляции |

Данные вымышленные. Вход — по логину и паролю; под капотом логин превращается
в `<username>@dmforge.local` для Supabase Auth. Регистрация на демо открыта:
можно создать свой аккаунт, данные изолированы RLS. **Восстановления по кодовой
фразе больше нет** — Supabase Auth её не поддерживает, см. «Ограничения».
Проверять сценарий лучше в приватном окне.

## Документация

- [PRD.md](PRD.md) — требования, границы и сценарии.
- [DESIGN.md](DESIGN.md) — визуальный язык, компоненты, состояния.
- [ARCHITECTURE.md](ARCHITECTURE.md) — клиент, Supabase, RLS и публикация.
- [docs/environments.md](docs/environments.md) — локальная и прод-сборка.
- [docs/testing.md](docs/testing.md) — реестр проверок и журнал прогонов.
- [docs/security-audit.md](docs/security-audit.md) — аудит и остаточные риски.
- [docs/idz2-plan/README.md](docs/idz2-plan/README.md) — исторический план ИДЗ2.
- [archive/](archive/) — снимок ИДЗ1: `CHECKLIST.md`, `PRD-v3.md`,
  `idz1/REFLECTION.md`, `idz1/SUBMISSION.md`, `design-preview.png`, `shots/`.

## Запуск локально

Нужен Node.js 22+.

```bash
npm ci
cp .env.example .env.local   # заполнить VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY
npm run dev               # http://127.0.0.1:5173
```

Отдельной локальной базы нет: и `npm run dev`, и опубликованный сайт работают с
одним проектом Supabase, поэтому карточка, созданная локально, появится на
публичной версии. Подробности — [docs/environments.md](docs/environments.md).

Переменные окружения читает Vite и вшивает в сборку:

| Переменная | Назначение |
|---|---|
| `VITE_SUPABASE_URL` | `https://<project>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | publishable/anon key — публичный, попадает в бандл |
| `SUPABASE_SERVICE_ROLE_KEY` | **только** для `npm run seed`, в клиент не попадает |

`service_role` не должен появляться в коде, в бандле и в логах: он обходит RLS.

## Сборка и публикация

```bash
npm run dev                                  # локально, base '/'
npm run build:local && npm run preview        # локальная сборка, :4173
VITE_BASE=/<repo>/ npm run build             # прод-сборка для Pages
npm test                                      # unit-тесты
npm run test:e2e                              # Playwright smoke по публичному URL
```

Код один и тот же: локально и на Pages отличаются только `VITE_BASE` и адрес
Supabase. Подробно — [docs/environments.md](docs/environments.md).

Публикация — GitHub Actions: `.github/workflows/pages.yml` собирает `dist/`,
прогоняет тесты, выкладывает артефакт через `actions/deploy-pages`, а затем
запускает Playwright smoke по опубликованному адресу. В Settings → Pages
источник должен быть **GitHub Actions**, а окружение `github-pages` — разрешать
ветку `main`: workflow слушает push в `main`.

Для SPA нужны две вещи, иначе прямые ссылки дают 404:

- `vite.config.js`: `base: '/<repo>/'`;
- `dist/404.html` — копия `index.html`.

## Тесты

```bash
npm test           # один прогон unit/RLS
npm run test:watch
npx playwright install chromium   # один раз, для локального smoke
npm run test:e2e   # Playwright smoke по публичному URL
```

Юнит-тесты генераторов, экспорта карточки и валидации работают без сети
(40 тестов). RLS-тесты Supabase (`tests/rls/`) требуют локального Supabase
через Docker (`.env.test`); без него 6 тестов пропускаются — сейчас они
пропускаются, а изоляция проверена вручную на боевом проекте. Smoke
(`tests/e2e/`) ходит по публичному адресу и требует `SMOKE_TEST_USERNAME` и
`SMOKE_TEST_PASSWORD`; в CI они берутся из Actions Secrets, а Chromium
ставится автоматически. Реестр проверок — в [docs/testing.md](docs/testing.md),
аудит — в [docs/security-audit.md](docs/security-audit.md).

## Данные и Supabase

| Таблица | Что хранит |
|---|---|
| `profiles` | логин, отображаемое имя, подсказка; строка создаётся триггером при регистрации |
| `items` | карточки с `user_id`, `type`, `ruleset`, `title`, `subtitle`, `content` (jsonb) |
| `user_settings` | настройки последней генерации, ключ `(user_id, key)` |

Изоляция — в базе, а не в коде приложения:

```sql
create policy items_owner on public.items
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
```

У `anon` нет ни одной политики, поэтому без входа не видно ни строки.

SQL схемы, политик и аккаунтов лежит в `supabase/` (`schema.sql`,
`policies.sql`, `seed.sql`) и применяется в SQL Editor. Отдельно `npm run seed`
создаёт 4 демо-карточки через Admin API — их содержимое генерируется тем же
кодом, что и в приложении.

## Скачивание карточки

В карточке результата и в модалке сохранённой карточки есть меню **«Скачать»**
с пунктами «Скачать .md» и «Скачать .txt».

- Выгружается одна карточка, а не коллекция (экспорт коллекции — PRD §14.2).
- Файл собирается в браузере.
- Chrome/Edge: если доступен `showSaveFilePicker`, открывается системный
  диалог выбора папки и имени. Firefox, Safari и мобильные — в «Загрузки».
- Имя файла: `kuznitsa-<тип>-<название>-<ГГГГ-ММ-ДД>.md|.txt`; недопустимые
  для Windows символы заменяются, пустое название — `kartochka`.
- Содержимое: заголовок, подзаголовок, бейджи, секции, таблица (если есть),
  механика, заметка; в конце — дата выгрузки, тип и редакция.

## Что реализовано

- Четыре генератора: NPC, событие, лут, бой.
- Параметры зависят от типа: локация, уровень, тон, редакция, сложность,
  число игроков и союзников.
- Коллекция: фильтры, поиск, счётчик, скелетоны, пустое состояние,
  редактирование названия и заметки, дублирование, удаление.
  Карточка открывается кликом по ней самой или кнопкой «Открыть».
- Модалка с полной карточкой: Esc, оверлей, фокус-ловушка, возврат фокуса,
  fullScreen на ширине меньше 560 px.
- Вход и регистрация, изоляция коллекций и настроек на уровне RLS.
- Только тёмная тема. Светлая «книжная» не входит в v4.3 — PRD §14.1.

## Ограничения

- **Нет восстановления по кодовой фразе.** В Supabase Auth её нет; подсказка
  хранится, сброс пароля — письмом или вручную в панели Supabase.
- **Нет собственного rate limit и `Origin`-guard** — их роль выполняют
  Supabase Auth и CORS.
- **Нет серверного экспорта** `GET /api/export`: JSON собирается на клиенте.
- **RLS обязательна**: любая новая таблица без политик окажется либо закрытой,
  либо, при отключённом RLS, открытой всем.
- **Нет CSP и части security-заголовков**: GitHub Pages не даёт задать их для
  статики; HSTS приходит от GitHub.
- **Подсказка при забытом пароле** отдаётся по логину через RPC; это раскрывает
  существование логина, но не пароль. Самостоятельного сброса нет.
- Первый показ после простоя может быть медленным: GitHub Pages и Supabase
  Free «просыпаются».

## Структура

```
index.html            HTML-оболочка SPA
public/               brand-mark.png, favicon и иконки
src/api.js            интерфейс клиента данных (реализация — Supabase)
src/lib/supabase.js   клиент supabase-js
src/auth/             AuthProvider: сессия Supabase, вход/выход
src/data/             локации, тоны, NPC, лут, события, монстры, сокровища
src/generators/       чистые функции (params, rng) => result
src/lib/              RNG, русский текст, уведомления, authValidation, cardExport
src/components/       Mantine-компоненты, AuthScreen, UserMenu, CSS-модули
src/theme.js          тема Mantine и cssVariablesResolver
supabase/             schema.sql, policies.sql, seed.sql
tests/unit/           генераторы, экспорт, валидация
tests/rls/            изоляция пользователей и запрет для anon
tests/e2e/            Playwright smoke по публичному URL
docs/                 environments.md, testing.md, security-audit.md, idz2-plan/
archive/              история ИДЗ1 v4.1: design-preview.png, shots/,
                      CHECKLIST.md, PRD-v3.md, idz1/
playwright.config.js  конфигурация smoke
```

## Проверки

- `npm run build` — без ошибок.
- `npm test` — 40 unit-тестов; 6 RLS-тестов пропускаются без локального
  Supabase (`.env.test`), изоляция проверена вручную на боевом проекте.
- `npm run test:e2e` — Playwright smoke по публичному URL; локально нужен
  `npx playwright install chromium`, в CI Chromium ставится автоматически.
- Публичная ссылка открывается в приватном окне без предупреждений.
- Ручной прогон в приватном окне — 13.12.2026: вход A/B, генерация, сохранение,
  F5, скачивание, 390 px — ок.
- Вход A → 4 карточки, вход B → 0 карточек, гость не видит ничего.
- Сохранение карточки переживает обновление страницы и перезаход.
- Скачивание `.md`/`.txt` покрыто unit-тестами, `.md` проверен вручную;
  эталон — карточка «Находка в ящике».
- Зелёный запуск CI для опубликованной сборки — [49106031415](https://github.com/VlaDragonborn/Master_Forge_minor/actions/runs/49106031415).

`archive/` — снимок ИДЗ1 v4.1 (Express + SQLite). Он не собирается и не влияет
на текущую версию: это история, дизайн-превью и скриншоты для сравнения.

## Комментарий к сдаче ИДЗ2

**Что изменилось после ИДЗ1.** Проект переведён с Express + SQLite на
статический SPA на GitHub Pages: вход, коллекция и настройки живут в Supabase
(Auth + Postgres), изоляция пользователей — политиками RLS. Собственный сервер,
SQLite и снапшоты удалены. Добавлено скачивание одной карточки в `.md`/`.txt`,
автотесты (40 unit-тестов и Playwright smoke), CI/CD (тесты → сборка → деплой →
smoke), аудит безопасности, README, `.env.example` и демо-аккаунты.

**Как проверено по публичной ссылке.** 13.12.2026 в приватном окне проверено
вручную: вход A (`demo-master`) — 4 карточки, генерация NPC → сохранение → F5,
карточка на месте, `.md` скачивается; вход B (`demo-guest`) — 0 карточек,
данных A не видно; `anon` получает 0 строк. Ширина 390 px — без горизонтального
скролла. CI:
https://github.com/VlaDragonborn/Master_Forge_minor/actions/runs/49106031415
(все три задачи зелёные).

**Ограничения.** RLS-автотесты требуют локального Supabase через Docker и в CI
пропускаются — изоляция проверена вручную на боевом проекте. Нет CSP и части
security-заголовков (ограничение GitHub Pages), нет самостоятельного сброса
пароля, компонентных тестов нет. Регистрация на демо открыта.

**Сверх основного.** Скачивание карточки `.md`/`.txt` (в Chromium — системный
выбор пути), Playwright smoke по опубликованному URL в CI, отчёт аудита,
схема Supabase с RLS и демо-сид.

Проверить дополнительно: меню «Скачать» в модалке карточки; smoke — по ссылке
CI выше; аудит — [docs/security-audit.md](docs/security-audit.md).
