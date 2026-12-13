# Этап 7. CI/CD: тесты, сборка, деплой

**Статус:** ✅ выполнен 13.12.2026 — `.github/workflows/pages.yml`: тесты, сборка, деплой, smoke.  
**Время:** 1,5 часа  
**Зависит от:** этапа 6.  
**Результат этапа:** pull request проверяется тестами и сборкой; push в `main` после проверок запускает деплой Render.

## Цель

Автоматизировать проверки и публикацию проверенной версии. Smoke добавится на этапе 9, после ручной проверки ([Памятка-5.md](../../.course-refs/Памятка-5.md) §3, §6).

## Workflow

Файл: `.github/workflows/ci.yml`.

| Job | Когда | Что делает |
|---|---|---|
| `check` | PR в `main`, push в `main`/`idz2`, `workflow_dispatch` | checkout, Node 24, `npm ci`, `npm test -- --run`, `npm run build` |
| `deploy` | только push в `main`, после `check` | `curl -fsS -X POST "$RENDER_DEPLOY_HOOK_URL"`; URL не печатать |
| `smoke` | добавится на этапе 9 | Playwright по публичному URL после деплоя |

Общие настройки:

- `permissions: contents: read`;
- `concurrency: ci-${{ github.ref }}`, `cancel-in-progress: true`;
- без `pull_request_target`;
- секреты не выводятся в лог; `curl` без `-v`;
- кэш npm через `actions/setup-node`;
- checkout по умолчанию, без `persist-credentials: true` в лишних шагах.

## Секреты и переменные GitHub

| Имя | Тип | Где используется |
|---|---|---|
| `RENDER_DEPLOY_HOOK_URL` | Secret | шаг деплоя |
| `SMOKE_BASE_URL` | Variable | этап 9, smoke |
| `SMOKE_TEST_USERNAME` | Secret | этап 9, smoke |
| `SMOKE_TEST_PASSWORD` | Secret | этап 9, smoke |

Для деплоя достаточно deploy hook; Render API key не нужен, если health отдаёт commit и smoke ждёт его.

Тесты и сборка в CI работают с `PERSISTENCE=none` или `local` и не требуют Supabase. Секреты Supabase живут только в Render; в GitHub Actions они не нужны, если smoke ходит по публичному URL.

## Шаги

1. Проверить, что `npm ci`, `npm test`, `npm run build` проходят локально на чистом клоне.
2. Добавить `.github/workflows/ci.yml` с `check` и `deploy`.
3. Пользователь добавляет `RENDER_DEPLOY_HOOK_URL` в Secrets.
4. Включить branch protection для `main`: require `check`, запретить direct push (по желанию).
5. Сделать PR из `idz2` в `main`; дождаться `check`.
6. Merge; дождаться `deploy`.
7. Сверить commit в `/api/health` с SHA merge-коммита.
8. Сохранить ссылку на запуск Actions.
9. Остановиться до ручной проверки (этап 8).

## Файлы

- появляется: `.github/workflows/ci.yml`;
- при необходимости: `scripts/wait-for-deploy.mjs` (может появиться на этапе 9);
- код приложения не меняется.

## Что делает пользователь

- добавляет секрет deploy hook;
- включает branch protection;
- делает PR/merge/push;
- присылает ссылку на запуск, если что-то падает;
- подтверждает, что Render Auto-Deploy выключен (иначе Render может опубликовать коммит до проверок).

## Критерии приёмки

- [ ] PR запускает `check`; красный тест блокирует merge (если branch protection включён).
- [ ] `check` зелёный: тесты и сборка.
- [ ] Merge в `main` запускает `deploy`.
- [ ] Render публикует коммит; health `commit` совпадает.
- [ ] В логах Actions нет значений секретов.
- [ ] Ссылка на успешный запуск сохранена для сдачи.
- [ ] Повторный push не создаёт гонку деплоев (`concurrency`).

## Артефакт проверки

```text
Ссылка на PR/check:
Ссылка на deploy run:
SHA merge-коммита:
commit из /api/health:
```

## Риски и запасные варианты

| Риск | Мера | Запасной вариант |
|---|---|---|
| Render Auto-Deploy публикует до проверок | Выключить; деплой только hook-ом | Render API/CLI после check |
| Deploy hook не срабатывает | Проверить секрет и лог curl | Ручной деплой + запись причины |
| `commit` в health пустой | Добавить `RENDER_GIT_COMMIT`; fallback — ждать 200 и фиксировать время | Poll Render API |
| Секрет попал в лог | Не использовать `-v`, не echo; перевыпустить hook | Ротация hook |
| Долгий `npm ci` на free | Кэш npm, минимальные зависимости | Убрать лишние dev-зависимости |

## Источники

- [Памятка-5.md](../../.course-refs/Памятка-5.md) §3.
- [Занятие 5, слайды 9–14](../../.course-refs/2026-11-26-lesson-05-storyboard.final.pdf#page=9).
- [IDZ2-goal.md](../../.course-refs/IDZ2-goal.md) — CI/CD и ссылка на запуск.
