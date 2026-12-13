# Кузница Мастера

Генератор заготовок для мастера D&D 5e: NPC, события, лут и бой.
Интерфейс полностью русский, тёмная тема, Mantine 9.8.1.

Приложение — **статический SPA на GitHub Pages**: генерация идёт в браузере,
вход и данные живут в **Supabase** (Auth + Postgres с RLS). Собственного
сервера нет: `server/` удалён вместе с SQLite, миграциями и снапшотами.

## Демо

Публичная версия: https://vladragonborn.github.io/Master_Forge_minor/

Зелёный запуск smoke: https://github.com/VlaDragonborn/Master_Forge_minor/actions/runs/49100482403 (`build → deploy → smoke`).

| Аккаунт | Логин | Пароль | Что видно |
|---|---|---|---|
| A | `demo-master` | `demo-9feMnDrzDC0q` | 4 карточки: NPC, событие, лут, бой |
| B | `demo-guest` | `guest-sO7tRzJ4EEj9` | пустая коллекция — для проверки изоляции |

Данные вымышленные. Вход — по логину и паролю; под капотом логин превращается
в `<username>@dmforge.local` для Supabase Auth. **Восстановления по кодовой
фразе больше нет** — Supabase Auth её не поддерживает, см. «Ограничения».

## Запуск локально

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
источник должен быть **GitHub Actions**, а ветка `supabase-pages` — разрешена
в environment `github-pages`.

Для SPA нужны две вещи, иначе прямые ссылки дают 404:

- `vite.config.js`: `base: '/<repo>/'`;
- `dist/404.html` — копия `index.html`.

## Тесты

```bash
npm test           # один прогон unit/RLS
npm run test:watch
npm run test:e2e   # Playwright smoke по публичному URL
```

Юнит-тесты генераторов, экспорта карточки и валидации работают без сети.
RLS-тесты Supabase (`tests/rls/`) требуют локального Supabase через Docker
(`.env.test`); без него файл пропускается — сейчас он пропускается, а изоляция
проверена вручную на боевом проекте. Smoke (`tests/e2e/`)
ходит по публичному адресу и требует `SMOKE_TEST_USERNAME` и
`SMOKE_TEST_PASSWORD`; в CI они берутся из Actions Secrets. Реестр проверок —
в [docs/testing.md](docs/testing.md), аудит — в
[docs/security-audit.md](docs/security-audit.md).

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
- Только тёмная тема. Светлая «книжная» — после v4.2, PRD §14.1.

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
playwright.config.js  конфигурация smoke
```

## Проверки

- `npm run build` — без ошибок.
- `npm test` — юнит-тесты и RLS-тесты (если настроен тестовый проект).
- `npm run test:e2e` — smoke по публичному URL; в CI отдельная задача `smoke`.
- Публичная ссылка открывается в приватном окне без предупреждений.
- Вход A → 4 карточки, вход B → 0 карточек, гость не видит ничего.
- Сохранение карточки переживает обновление страницы и перезаход.
- Скачивание `.md`/`.txt` проверено вручную; эталон — карточка «Находка в ящике».
