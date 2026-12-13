# Окружения: локальный запуск и GitHub Pages

Код один. Отличаются только `base` и то, откуда берутся `VITE_SUPABASE_*`.
**Отдельной локальной базы нет:** и `npm run dev`, и опубликованный сайт
работают с одним и тем же проектом Supabase.

| | Локально | Прод |
|---|---|---|
| Адрес | `http://127.0.0.1:5173` (`dev`), `:4173` (`preview`) | `https://vladragonborn.github.io/Master_Forge_minor/` |
| `base` | `/` | `/Master_Forge_minor/` через `VITE_BASE` |
| Supabase | боевой проект, ключи из `.env.local` | боевой проект, ключи из Variables Actions |
| Данные | **те же**, что в проде | боевые демо-данные |
| Сборка | без минификации, sourcemap | минификация, без sourcemap |
| Публикация | — | GitHub Actions при push |

## Команды

```bash
npm ci

cp .env.example .env.local   # VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY
npm run dev                  # http://127.0.0.1:5173

npm run build:local          # base '/', sourcemap
npm run preview              # http://127.0.0.1:4173

VITE_BASE=/Master_Forge_minor/ npm run build   # то же, что делает workflow
```

`npm run build` без `VITE_BASE` соберёт приложение с `base: '/'` — удобно для
локального `preview`, но на GitHub Pages такие ассеты не найдутся.

## Что это значит на практике

- **Локальный запуск пишет в боевые данные.** Созданная в `npm run dev` карточка
  появится на публичном сайте. Это осознанный выбор ради простоты: одна база,
  никакой синхронизации.
- **Эксперименты — на демо-аккаунтах.** Для рискованных проверок используй
  `demo-guest` или создай отдельный тестовый аккаунт и потом удали его.
- **Отдельный dev-проект Supabase не нужен**, но если захочется изолировать
  эксперименты — подними второй бесплатный проект, впиши его URL и ключ в
  `.env.local`, примени `supabase/schema.sql` и `policies.sql`. Код при этом не
  меняется: разница только в значениях.
- **`.env.local` не коммитится.** В репозитории только `.env.example`.
- **В Actions** переменные `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` берутся
  из Settings → Secrets and variables → Actions → Variables. Оба значения
  публичны, секретов в сборке нет.

## Чего здесь больше нет

- Локального Supabase через Docker и `supabase start`.
- `supabase/config.jsonc` и CLI-обвязки: без локального стека они не нужны.
- Второго набора SQL: схема и политики применяются в SQL Editor к тому проекту,
  который указан в `.env.local`.

## Проверка, что окружения не перепутаны

```bash
grep VITE_SUPABASE_URL .env.local
```

Если там прод, а ты собирался экспериментировать — остановись: `service_role`
из `.env` действует на тот же проект.
