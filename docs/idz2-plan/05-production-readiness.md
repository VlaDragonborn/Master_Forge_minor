# Этап 5. Прод-готовность и демо-данные

> **Исторический документ (до 13.12.2026).** Описывает версию Express + SQLite + Render и не является инструкцией по текущему коду. Актуальная архитектура — [README.md](../../README.md), [PRD.md](../../PRD.md) §16 и [13-supabase-pages-migration.md](13-supabase-pages-migration.md).

**Статус:** ✅ выполнен 13.12.2026 на версии Express + SQLite; после переезда заменён [этапом 13](13-supabase-pages-migration.md).  
**Время:** 4–5 часов  
**Зависит от:** этапа 4; решений по регистрации и демо-аккаунтам; выбран **вариант B**: Render Free + SQLite + снапшоты в Supabase Storage.  
**Результат этапа:** сервер можно запустить на Render, закрыть регистрацию, получить демо-вход и сохранить данные после рестарта/деплоя.

## Цель

Убрать блокеры публикации, которые сейчас есть в коде, добавить управляемый демо-режим и внешнее сохранение SQLite. Это единственный этап, который меняет поведение сервера; без явного согласования не начинается.

**Решение:** данные не остаются только на эфемерном диске Render. SQLite-файл после изменений уходит в приватный bucket Supabase Storage, а при старте скачивается обратно. Стек и тесты не переписываются.

## Что меняется

| Область | Сейчас | Предлагается | Зачем |
|---|---|---|---|
| Сеть | `app.listen(PORT, '127.0.0.1')` | `HOST` (по умолчанию `127.0.0.1`), на Render `0.0.0.0` | Render не достучится до localhost |
| Прокси | нет `trust proxy` | `app.set('trust proxy', 1)` в продакшене | иначе rate limit считает всех по IP прокси |
| Регистрация | `registrationOpen: true` захардкожен | `REGISTRATION_OPEN`; `/api/auth/status` отдаёт реальный флаг; регистрация при закрытом флаге → 403 | закрыть спам и случайные аккаунты |
| First-run | при пустой `users` любой может создать первый аккаунт | fail-fast: если регистрация закрыта, а пользователей нет и seed не сработал — сервер не стартует | первый посетитель не должен стать владельцем |
| Демо | нет | `server/seed.js` + `server/demo-data.js`: A с 4 карточками, B пустой; идемпотентно, только по env | проверяющий входит по README |
| Сохранность | SQLite только на эфемерном диске Render | `server/persistence/*`: скачать последний снапшот при старте, загружать после изменений, flush на `SIGTERM` | карточки и сессии переживают рестарт/деплой |
| Health | `{ ok, service, time }` | добавить `commit` из `RENDER_GIT_COMMIT` и `persistence: ok/degraded` | CI ждёт свой деплой; видно, сохранено ли |
| Заголовки | нет | `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, HSTS на HTTPS | базовый аудит |
| Остановка | нет | `SIGTERM`: закрыть HTTP и SQLite | корректный рестарт Render |
| Env | сервер не читает `.env` | `npm start`/`dev:api` через `node --env-file-if-exists=.env` | `.env.example` становится рабочим |
| UI закрытой регистрации | вкладка «Регистрация» видна всегда | скрыть вкладку, показать нейтральный текст | не вести пользователя в 403 |

CSP предлагается не добавлять в спешке: Mantine использует inline-стили, легко сломать экран. Если останется время — отдельным шагом с проверкой. Это фиксируется как остаточный риск в аудите.

## Внешнее сохранение SQLite

Выбран вариант B: не переезд на Postgres, а снапшоты файла SQLite в приватный Supabase Storage. Это сохраняет текущий слой БД и тесты.

Предлагаемая схема:

```text
Render Free (Express + better-sqlite3)
   │ старт: скачать latest.db
   │ изменения: db.backup() → upload
   ▼
Supabase Storage, приватный bucket
```

- `server/persistence/snapshot-store.js` — интерфейс `download()/upload()/health()`.
- `supabase-storage.js` — реализация через Supabase Storage REST API (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`).
- `local-file.js` — реализация для локальной разработки и тестов; Supabase не нужен.
- `none.js` — режим «только локальный диск» для обычного `npm run dev`.
- При старте: если `PERSISTENCE=supabase`, скачать `dmforge/latest.db`; проверить `PRAGMA integrity_check`; положить в `DM_FORGE_DB`; только потом открывать БД и запускать миграции.
- Если снапшота нет — стартовать с пустой БД, выполнить миграции и seed, затем сразу загрузить первый снапшот.
- Если Supabase настроен, но снапшот не скачивается — **не стартовать с пустой БД** (кроме явного `ALLOW_EMPTY_DB=true` для локальной отладки), чтобы не сделать вид, что данные пропали.
- После мутаций (`register`, `recover`, создание/изменение/копирование/удаление карточки, настройки) — `db.backup()` во временный файл и upload с `x-upsert: true`.
- Для критичных операций снапшот ждётся до ответа; для настроек допустим debounce 0,5–1 с.
- На `SIGTERM` — финальный flush, затем закрытие HTTP и SQLite.
- В bucket хранить `latest.db` и 3–5 версий с датой; старые удалять. 1 ГБ free-хранилища хватит с большим запасом.
- Bucket приватный; `service_role` используется только на сервере, не попадает в клиент, Git и логи.

Ограничения:

- Supabase Free усыпляет проект после 7 дней без активности. На peer review 13–18 декабря активности хватит; после проект можно разбудить вручную.
- Это снапшоты, а не непрерывная репликация: при жёстком убийстве процесса окно потери — последняя незагруженная запись. Для критичных записей окно закрывается ожиданием upload.
- Render Free всё равно засыпает; данные на месте, но первый запрос — холодный старт.

## Демо-данные

Предложение:

- **Аккаунт A** — 4 карточки (NPC, событие, лут, бой), чтобы проверяющий сразу видел коллекцию.
- **Аккаунт B** — пустая коллекция, чтобы проверить изоляцию: B не видит карточки A.
- Логины/пароли — только из env: `DEMO_USERNAME`, `DEMO_PASSWORD`, `DEMO_DISPLAY_NAME`, `DEMO_RECOVERY_PHRASE`, `DEMO_RECOVERY_HINT`; для B — `SECOND_DEMO_*` или `SMOKE_TEST_*`.
- Seed идемпотентен: если пользователь уже есть, повторно не создаёт; если карточки удалены — можно восстановить по фиксированным id при следующем старте.
- Пароль демо-аккаунта может быть сброшен seed-ом при старте, чтобы после чужого «Забыли пароль?» README-доступ снова работал. Это решение нужно подтвердить: оно инвалидирует сессии демо-пользователя при рестарте.
- В README попадают только демо-логин/пароль; значения не дублируются в коде и в чате.

## Переменные окружения

| Переменная | Назначение | Пример без секрета |
|---|---|---|
| `PORT` | порт | `3001` |
| `HOST` | адрес прослушивания | `127.0.0.1` локально, `0.0.0.0` на Render |
| `NODE_ENV` | режим | `production` на Render |
| `COOKIE_SECURE` | Secure-cookie | `true` на HTTPS |
| `APP_ORIGIN` | разрешённый Origin | `https://<service>.onrender.com` |
| `DM_FORGE_DB` | путь к SQLite | `data/dmforge.db` |
| `DM_FORGE_BACKUP_DIR` | каталог backup | `backups/` |
| `REGISTRATION_OPEN` | открыта ли регистрация | `false` на проде |
| `SEED_DEMO` | создавать демо-данные | `true` на проде |
| `PERSISTENCE` | режим сохранения | `none` локально, `supabase` на проде |
| `SUPABASE_URL` | URL проекта | `https://<project>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | серверный ключ Storage | секрет, только Render |
| `SUPABASE_BUCKET` | приватный bucket | `dmforge-backups` |
| `SUPABASE_DB_OBJECT` | путь снапшота | `dmforge/latest.db` |
| `ALLOW_EMPTY_DB` | разрешить пустой старт | `false` на проде |
| `DEMO_*` | демо-аккаунт A | значения задаёт пользователь |
| `SECOND_DEMO_*` / `SMOKE_TEST_*` | аккаунт B / smoke | значения задаёт пользователь |
| `VITE_API_TARGET` | dev-прокси Vite | `http://127.0.0.1:3001` |

`.env.example` содержит только имена и комментарии; без реальных паролей.

## Шаги

1. Согласовать таблицу изменений, регистрацию/демо и выбранный вариант B.
2. Добавить `server/persistence/*` и режимы `none`/`local`/`supabase`; покрыть local-адаптер тестами.
3. Внести изменения в `server/index.js`: `HOST`, `trust proxy`, `REGISTRATION_OPEN`, health `commit`/`persistence`, заголовки, graceful shutdown.
4. Встроить скачивание снапшота до открытия SQLite и upload после мутаций; добавить flush на `SIGTERM`.
5. Добавить `server/seed.js` и `server/demo-data.js`; вызвать seed при старте, до `listen`; при ошибке — не стартовать.
6. Добавить `registrationOpen` в `AuthProvider`; обновить `AuthScreen` (вкладка/текст) в токенах DESIGN.
7. Обновить `package.json` scripts (`start`, `dev:api` с `--env-file-if-exists`).
8. Добавить `.env.example`.
9. Локально прогнать прод-режим с `PERSISTENCE=local` и проверить рестарт.
10. Остановиться, показать diff и результат.

## Файлы

- изменяются: [server/index.js](../../server/index.js), [server/auth.js](../../server/auth.js), [server/db.js](../../server/db.js), [src/auth/AuthProvider.jsx](../../src/auth/AuthProvider.jsx), [src/components/AuthScreen.jsx](../../src/components/AuthScreen.jsx), [package.json](../../package.json);
- появляются: `server/persistence/snapshot-store.js`, `server/persistence/supabase-storage.js`, `server/persistence/local-file.js`, `server/persistence/none.js`, `server/seed.js`, `server/demo-data.js`, `.env.example`;
- при согласии на `helmet` — зависимость и настройка.

## Что делает пользователь

- решает: закрывать ли регистрацию;
- согласует два демо-аккаунта и поведение сброса пароля seed-ом;
- создаёт бесплатный Supabase-проект и приватный bucket;
- позже сам вносит значения `DEMO_*` и `SUPABASE_*` в Render (не в чат);
- подтверждает правки поведения и установку зависимостей.

## Критерии приёмки

- [ ] Локальный запуск: `NODE_ENV=production COOKIE_SECURE=false HOST=127.0.0.1 REGISTRATION_OPEN=false SEED_DEMO=true PERSISTENCE=local npm start` работает на временной БД.
- [ ] `/api/health` отдаёт `ok: true`, `commit` и `persistence`.
- [ ] Вход A и B работает; A видит 4 карточки, B — 0.
- [ ] `POST /api/auth/register` при закрытой регистрации → 403; в UI вкладки регистрации нет.
- [ ] Сохранить карточку → остановить процесс → запустить снова с тем же local-хранилищем: карточка на месте.
- [ ] `SIGTERM` делает финальный снапшот и завершает процесс без ошибок SQLite.
- [ ] `www`/`http`→`https` и cookie проверяются на Render (этап 6).

## Артефакт проверки

```text
Локальный прод-запуск:
health:
A/B вход:
403 на регистрацию:
Сохранение → рестарт → карточка:
Что осталось (CSP, сброс пароля seed-ом):
```

## Риски и запасные варианты

| Риск | Мера |
|---|---|
| Seed не сработал и регистрация закрыта → lockout | Fail-fast при старте; health/smoke; временно открыть регистрацию |
| Снапшот не скачался, а БД пустая | Не стартовать; `ALLOW_EMPTY_DB` только локально; health `persistence: error` |
| Потеря последней записи при жёстком kill | Ждать upload для критичных операций; flush на `SIGTERM`; версии снапшотов |
| `service_role` утёк | Только сервер, приватный bucket, не логировать; при утечке ротировать ключ |
| Supabase Free уснул через 7 дней | Разбудить проект; на peer review активности хватает |
| `trust proxy` настроен слишком широко | Ровно `1` для одного прокси Render, не `true` |
| UI закрытой регистрации расходится с DESIGN | Использовать существующие токены, обновить раздел Auth screen |
| CSP ломает Mantine | Не добавлять в этом этапе; зафиксировать в аудите |

## Источники

- [ARCHITECTURE.md](../../ARCHITECTURE.md) §3, §12, §13.2.
- [PRD.md](../../PRD.md) §16.7, §16.8.
- [DESIGN.md](../../DESIGN.md) §«Auth screen», Do/Don't.
- [Памятка-5.md](../../.course-refs/Памятка-5.md) §7.