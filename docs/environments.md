# Два окружения: локально и на GitHub Pages

Один и тот же код собирается дважды. Отличаются только переменные и `base`
для пути на Pages. В коде нет ни одной проверки «мы в локальном режиме» —
поэтому локальная отладка и прод ведут себя одинаково, кроме адреса Supabase.

| | Локально | Прод |
|---|---|---|
| Адрес | `http://127.0.0.1:5173` (dev), `:4173` (preview) | `https://vladragonborn.github.io/Master_Forge_minor/` |
| `base` | `/` | `/<repo>/` (`VITE_BASE`) |
| Supabase | локальный CLI: `http://127.0.0.1:54321` | облачный проект |
| Данные | локальная база в Docker, можно ломать | боевые демо-данные |
| Сборка | без минификации, sourcemap | минификация, без sourcemap |
| Запуск | `npm run dev` | GitHub Actions при push |

## Команды

```bash
npm ci

# локально: Supabase в Docker
supabase start                     # печатает API URL и anon key
cp .env.example .env.local         # вставить URL и anon key от supabase start
npm run dev                        # http://127.0.0.1:5173

# локальная проверка собранной версии
npm run build:local                # base '/', sourcemap
npm run preview                    # http://127.0.0.1:4173

# прод-сборка
VITE_BASE=/<repo>/ npm run build   # то же, что делает workflow
```

`npm run build` без `VITE_BASE` соберёт приложение с `base: '/'` — это удобно
для локального `preview`, но на GitHub Pages ассеты не найдутся.

## Как окружения не пересекаются

- **Локальный Supabase** — отдельная база в Docker. Схема применяется из
  `supabase/schema.sql`, демо-данные — `supabase/seed.sql` или `npm run seed`.
  Команда `supabase db reset` возвращает чистое состояние, не трогая прод.
- **Прод** — облачный проект. В него пишет только приложение с адреса Pages и
  скрипты, запущенные руками с ключом `service_role`.
- `.env.local` в `.gitignore`. В репозитории лежит только `.env.example`.
- В Actions переменные `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` берутся
  из Settings → Secrets and variables → Actions → Variables. Оба значения
  публичны, секретов в сборке нет.

## Что должно совпадать

Чтобы локальная проверка что-то значила, совпадать обязано всё, кроме
переменных:

- одна и та же ветка кода и одинаковые `npm ci`;
- те же SQL-файлы схемы и политик;
- тот же набор тестов (`npm test`);
- одинаковый `base`-независимый код: никаких абсолютных путей вида `/assets/…`.

## Если Docker нет

Подними второй бесплатный проект Supabase — «dev». В `.env.local` укажи его
URL и anon key, в нём же примени `schema.sql` и `seed.sql`. Правило то же:
локальные эксперименты не должны попадать в боевой проект.

## Проверка, что окружения не перепутаны

Перед запуском скриптов, которые меняют данные:

```bash
grep VITE_SUPABASE_URL .env.local
```

Если в выводе боевой проект, а ты собирался экспериментировать — остановись.
`service_role` из `.env.local` действует на тот проект, который там указан.
