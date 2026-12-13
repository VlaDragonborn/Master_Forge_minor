# Этап 6. Первый деплой на Render (исторический, заменён)

> **Заменён в ходе разработки 13.12.2026.** Render недоступен из РФ, поэтому
> публикация переведена на **GitHub Pages + Supabase**: статика на Pages,
> Auth/Postgres/RLS в Supabase. Актуальный план — [13-supabase-pages-migration.md](13-supabase-pages-migration.md),
> актуальная ссылка — https://vladragonborn.github.io/Master_Forge_minor/.
> Ниже сохранён исходный план Render как исторический; шаги 1–9 этого файла
> не выполнять.

**Статус:** ⊘ заменён [этапом 13](13-supabase-pages-migration.md); публикация перенесена на GitHub Pages + Supabase.  
**Время:** 2–3 часа + ожидание сборки  
**Зависит от:** этапа 5; публичного GitHub-репозитория; аккаунтов Render и Supabase.  
**Результат этапа:** приложение открывается по HTTPS, `/api/health` отвечает, демо-вход работает, данные переживают рестарт.

## Цель

Получить первый публичный адрес без карты и платного диска. Источник сохранности — Supabase Storage, а не диск Render. Это bootstrap-деплой; автоматизация публикации появится на этапе 7.

## Настройки Render

| Параметр | Значение |
|---|---|
| Тип | Web Service |
| Репозиторий | публичный GitHub-репозиторий проекта |
| Ветка | `main` (после merge) или `idz2` для первого пробного деплоя |
| Runtime | Node 24 (или 22, если сборка `better-sqlite3` не идёт) |
| Build command | `npm ci --include=dev && npm run build` |
| Start command | `npm start` |
| Health check | `/api/health` |
| Регион | Frankfurt (ближе к проверяющим из РФ/Европы) |
| Auto-Deploy | выключить после настройки deploy hook |
| Instance | Free |

`--include=dev` важен: если Render выставит `NODE_ENV=production`, без dev-зависимостей не соберётся Vite.

## Переменные на Render

| Переменная | Значение |
|---|---|
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `COOKIE_SECURE` | `true` |
| `APP_ORIGIN` | `https://<service>.onrender.com` |
| `REGISTRATION_OPEN` | `false` |
| `SEED_DEMO` | `true` |
| `PERSISTENCE` | `supabase` |
| `SUPABASE_URL` | URL проекта Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | серверный ключ (секрет) |
| `SUPABASE_BUCKET` | `dmforge-backups` |
| `SUPABASE_DB_OBJECT` | `dmforge/latest.db` |
| `ALLOW_EMPTY_DB` | `false` |
| `DEMO_USERNAME` / `DEMO_PASSWORD` / `DEMO_DISPLAY_NAME` | задаёт пользователь |
| `DEMO_RECOVERY_PHRASE` / `DEMO_RECOVERY_HINT` | задаёт пользователь |
| `SECOND_DEMO_*` или `SMOKE_TEST_*` | второй аккаунт для проверки изоляции/smoke |
| `DM_FORGE_DB` | не обязательно; по умолчанию `data/dmforge.db` |

Значения секретов в этот файл и в чат не записываются.

## Шаги

1. Пользователь создаёт бесплатный Supabase-проект, приватный bucket `dmforge-backups` и берёт `SUPABASE_URL`/`service_role` key.
2. Пользователь создаёт Render Web Service из GitHub.
3. Проверить, что build находит `package.json` и ставит `better-sqlite3`; при ошибке — лог первого красного шага.
4. Внести env, сохранить.
5. Запустить деплой вручную.
6. Открыть `/api/health`; проверить `ok`, `commit`, `persistence`.
7. Открыть `/` в приватном окне; войти A; проверить, что видны 4 карточки.
8. Войти B; проверить пустую коллекцию.
9. Сохранить новую карточку; перезапустить сервис в Render; после старта проверить, что карточка на месте.
10. Выключить Auto-Deploy; создать Deploy Hook и передать URL пользователю/в GitHub Secrets (этап 7).
11. Проверить холодный старт: подождать засыпания или перезапустить сервис, замерить время первого ответа.
12. Записать URL и ограничения в README (этап 11).

## Файлы

- код не меняется, если этап 5 прошёл;
- опционально: `render.yaml` для воспроизводимости; без секретов, с `sync: false`;
- README/документация обновляются на этапе 11.

## Что делает пользователь

- создаёт аккаунт/сервис;
- вносит env и секреты;
- подтверждает регион и URL;
- сообщает публичный адрес для проверки;
- не присылает пароли в чат.

## Критерии приёмки

- [ ] `https://<service>.onrender.com` открывается без предупреждений сертификата.
- [ ] `/api/health` → 200 JSON с `ok: true`, `persistence: ok`.
- [ ] `commit` в health совпадает с коммитом, который деплоили.
- [ ] Вход A работает; A видит 4 демо-карточки.
- [ ] Вход B работает; B не видит карточки A.
- [ ] Регистрация при закрытом флаге → 403, вкладки в UI нет.
- [ ] Сохранённая вручную карточка survives рестарт Render и повторный деплой.
- [ ] После рестарта сервиса демо-вход работает; данные не откатились к seed.
- [ ] В Supabase bucket появился `dmforge/latest.db`; bucket приватный.
- [ ] Холодный старт укладывается в разумное время; в README будет предупреждение.

## Артефакт проверки

```text
URL:
Health:
Commit:
Persistence:
Время холодного старта:
A/B вход:
Сохранение → рестарт → карточка:
Лог сборки (ссылка/скриншот):
```

## Риски и запасные варианты

| Риск | Мера | Запасной вариант |
|---|---|---|
| `better-sqlite3` не собирается | Проверить Node 24/22, build tools в логе | Dockerfile на Render; Fly с Docker |
| Free-сервис засыпает, первый ответ долгий | Предупреждение в README; keep-alive на peer review | Fly без засыпания |
| Supabase недоступен при старте | Fail-fast, не стартовать с пустой БД | Разбудить проект; временно `ALLOW_EMPTY_DB=true` только локально |
| Снапшот не загрузился | Health `persistence: degraded`; лог без секретов | Повторить запись; проверить ключ/bucket |
| `service_role` попал в клиент | Только серверный env, не `VITE_*`; проверить `dist` | Ротировать ключ |
| Render требует карту для аккаунта | Проверить в кабинете | Fly (если карта есть) или VPS |
| Неверный `APP_ORIGIN` → 403 на POST | Сверить origin без слэша | Выставить точный HTTPS-origin |
| `Secure` cookie на HTTP не отправляется | На Render только HTTPS; локально `COOKIE_SECURE=false` | Проверить `NODE_ENV` |

## Источники

- [IDZ2-goal.md](../../.course-refs/IDZ2-goal.md) — Render Free как основной вариант.
- [Памятка-5.md](../../.course-refs/Памятка-5.md) §1, §3.
- [Занятие 5, слайды 15–18](../../.course-refs/2026-11-26-lesson-05-storyboard.final.pdf#page=15).
- [Render Free](https://render.com/docs/free), [Fly.io pricing](https://fly.io/pricing.md), [Fly Volumes](https://fly.io/docs/volumes/overview/).
