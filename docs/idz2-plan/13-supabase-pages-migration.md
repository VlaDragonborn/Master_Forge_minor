# Этап 13. Переезд на GitHub Pages + Supabase

**Статус:** ✅ M1–M7 выполнены 13.12.2026; публичная ссылка и smoke проверены
**Ветка:** `supabase-pages` (от `idz2`)
**Оценка:** 4–6 часов
**Решение принято:** 13.12.2026 — из-за блокировки Render в РФ.
**Слияние:** только после того, как публичная ссылка на GitHub Pages проходит основной сценарий.

## 1. Зачем

Render недоступен из России (блокировка диапазона `216.24.57.0/24` с 08.09.2026),
поэтому публичная ссылка не открывается у проверяющего. GitHub Pages и Supabase
из РФ открываются, оба имеют бесплатный уровень. Это **штатный путь Памятки-5**
(§1–3: Pages как хостинг, Supabase как бэкенд), в отличие от нашей текущей
архитектуры Express + SQLite.

**Цена решения:** заменяется серверная часть (1759 строк) и клиентский слой
аутентификации (888 строк); API-тесты (736 строк) переписываются. Функция
восстановления по кодовой фразе не переносится в Supabase Auth — см. §6.

## 2. Откат

Ветка `idz2` (коммит `74645a9`) остаётся рабочей и неизменной. Пока переезд не
завершён, она остаётся единственной опубликованной версией.

| Ситуация | Действие |
|---|---|
| Переезд не уложился в 4 часа | `git switch idz2` → деплой на Amvera/VPS как планировалось |
| Pages работает, но RLS дырявая | не сливать в `idz2`; вернуться к `M4` |
| Нужно срочно показать работу | `git switch idz2`, `npm start` — текущая версия полная |
| Слияние сделано, но что-то сломалось | `git revert -m 1 <merge>` на `idz2` |

**Правило стоп-крана:** если к моменту «M4» (RLS + вход) не проходит проверка
двумя аккаунтами — переезд останавливается, `idz2` деплоится на доступный хостинг.

## 3. Что остаётся, что уходит, что переписывается

| Часть | Судьба |
|---|---|
| `src/generators/*`, `src/data/*` | **без изменений** (генерация идёт в браузере) |
| `src/lib/cardExport.js`, `src/lib/authValidation.js` | **без изменений** |
| Компоненты Mantine, тема, `ResultContent`, `CollectionCard` | **без изменений**, кроме `AuthScreen` |
| `server/*` (1759 строк) | **удаляется**: Express, SQLite, сессии, scrypt, миграции, снапшоты, seed |
| `src/api.js` (105) | **заменяется** на `src/lib/supabase.js` |
| `src/auth/AuthProvider.jsx` (161) | **переписывается** на Supabase Auth |
| `src/components/AuthScreen.jsx` (622) | **правится**: убирается блок кодовой фразы |
| `tests/api/*` (736) | **удаляются**, вместо них RLS-тесты |
| `tests/unit/*` (335) | **остаются** |

## 4. Целевая архитектура

```text
GitHub Pages (статика из dist/)
   │ supabase-js, publishable key, JWT пользователя
   ▼
Supabase
   ├── Auth (email + пароль)
   ├── Postgres: profiles, items, user_settings
   └── RLS: строка видна только владельцу
```

Сервера нет. Значит исчезают: `rate limit`, `Origin`-guard, cookie-сессии,
серверная валидация, `GET /api/export` как маршрут (заменяется клиентским
сбором JSON), снапшоты SQLite.

## 5. Схема БД и RLS

```sql
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  display_name text,
  recovery_hint text,
  created_at timestamptz default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type text not null check (type in ('npc','event','loot','encounter')),
  ruleset text not null check (ruleset in ('5e','5.5')),
  title text not null check (char_length(title) between 1 and 200),
  subtitle text,
  content jsonb not null,
  created_at timestamptz default now()
);

create table public.user_settings (
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  value jsonb not null,
  primary key (user_id, key)
);
```

Политики (для каждой таблицы, `using` и `with check`):

```sql
alter table public.items enable row level security;
create policy items_owner on public.items
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
```

`user_settings` — то же по `user_id`. `profiles` — `id = auth.uid()` для select/update,
создание только триггером. **`anon` не получает ни одной политики**, поэтому без входа
не видно ничего.

Триггер профиля:

```sql
create function public.handle_new_user() returns trigger
language plpgsql security definer as $$
begin
  insert into public.profiles (id, username, display_name)
  values (new.id, new.raw_user_meta_data->>'username', new.raw_user_meta_data->>'display_name');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

## 6. Аутентификация

| Сейчас | В Supabase |
|---|---|
| Логин `master` + scrypt-хеш в SQLite | Supabase Auth по email. Логин превращается в `<username>@dmforge.local` |
| Сессия — cookie `sid` в БД | JWT в localStorage, обновляется `supabase-js` |
| Кодовая фраза + подсказка | **не переносится**: в Supabase Auth нет кодовой фразы. Остаётся подсказка в `profiles`, сброс — письмом (нужен SMTP) или вручную |
| Rate limit в памяти | встроенные лимиты Supabase Auth |
| `needsSetup` по пустой таблице `users` | первый вход не блокируется; демо-аккаунты создаёт seed |

**Обязательные настройки проекта:** Authentication → Providers → Email —
включён, **Confirm email выключен** (иначе вход не заработает без SMTP);
Site URL и Redirect URLs — адрес GitHub Pages
(`https://<username>.github.io/<repo>/`).

**Следствие для документации:** из PRD §16 убирается восстановление по кодовой
фразе, из README — соответствующий пункт. Это осознанная потеря функции, её надо
явно записать в PRD, а не прятать.

## 7. Карта API → Supabase

| Наш метод | Замена |
|---|---|
| `authStatus` | `supabase.auth.getSession()` + чтение `profiles` |
| `authMe` | `supabase.auth.getUser()` + `profiles` |
| `register` | `supabase.auth.signUp` с `options.data = { username, display_name }` |
| `login` | `supabase.auth.signInWithPassword` (email = `<username>@dmforge.local`) |
| `logout` | `supabase.auth.signOut()` |
| `recoveryHint` | `select recovery_hint from profiles where username = ...` — **через RPC** с `security definer`, иначе подсказку не прочитать без входа |
| `recover` | `supabase.auth.resetPasswordForEmail` (нужен SMTP) либо функция вне ИДЗ2 |
| `listItems` | `from('items').select().eq('type').ilike('title').order().range()` |
| `getItem` | `.select().eq('id', id).single()` |
| `createItem` | `.insert({ ...payload, user_id: auth.uid() })` |
| `updateItem` | `.update({ title, note }).eq('id', id)` |
| `copyItem` | `select` + `insert` на клиенте (заголовок + «(копия)») |
| `deleteItem` | `.delete().eq('id', id)` |
| `getMeta` | без сети: `src/data/meta.js` уже в бандле |
| `getExport` | клиент собирает JSON: `items` + `user_settings` |
| `getSettings` / `putSettings` | `.select()` / `.upsert()` в `user_settings` |

Всё, что делает сервер, теперь либо RLS, либо клиент. Ошибка «404 на чужую
карточку» превращается в «0 строк по RLS» — сообщения в UI надо переписать.

## 8. Клиент

- `src/lib/supabase.js` — клиент из `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.
- `src/api.js` — сохраняет **тот же интерфейс** (`api.listItems(...)` и т.д.),
  чтобы `App.jsx`, `SavedList`, `ItemModal` и `useSavedItems` не менялись.
  Это главный приём: меняем реализацию, а не 15 компонентов.
- `AuthProvider` — `onAuthStateChange`, `user` из сессии, `username` из `profiles`.
- `AuthScreen` — убрать шаг «кодовая фраза», оставить подсказку и вход.

## 9. Сборка и публикация

| Что | Значение |
|---|---|
| `vite.config.js` | `base: '/Master_Forge_minor/'` |
| `dist/404.html` | копия `index.html` — SPA-фолбэк для прямых ссылок |
| Workflow | `.github/workflows/pages.yml`: `npm ci` → `npm test` → `npm run build` → `upload-pages-artifact` → `deploy-pages` |
| Env сборки | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — публичные, кладутся в бандл, это норма |
| Секреты | `service_role` в клиент **не попадает**; используется только seed-скриптом локально и в Actions для демо-данных |

Требование Памятки-5 §7: в публичной сборке допустимы только URL проекта и
publishable key. Пароли, `service_role`, SMTP-секреты — вне клиента.

## 10. Тесты

| Набор | Судьба |
|---|---|
| `tests/unit/*` (85 тестов минус API) | остаются, гоняются в CI |
| `tests/api/*` | удаляются вместе с сервером |
| Новое: `tests/rls/` | два пользователя: A создаёт карточку, B получает 0 строк; `anon` не видит ничего; `update` чужой строки не меняет данные |
| Новое: `tests/export-client.test.js` | клиентский экспорт собирает те же поля |
| Smoke (этап 9) | Playwright против `https://vladragonborn.github.io/Master_Forge_minor/` |

RLS-тесты требуют Supabase: либо `supabase start` (локальный Docker), либо
отдельный тестовый проект. Без этого проверка изоляции останется ручной — и это
надо честно записать в `docs/testing.md`, а не считать покрытой.

## 11. Этапы и чекпоинты

| # | Шаг | Критерий готовности | Коммит |
|---|---|---|---|
| M1 | Схема, RLS, триггер профиля в Supabase; seed демо-данных через service_role | SQL применён, в таблицах демо-аккаунты | `M1: схема и RLS` |
| M2 | `src/lib/supabase.js` + `api.js` на Supabase, интерфейс сохранён | `npm run build` без ошибок | `M2: клиент Supabase` |
| M3 | Вход/регистрация/выход через Supabase Auth | локально A входит, видит карточки | `M3: auth` |
| M4 | Изоляция: B не видит A; проверка `anon` | 0 строк у B, 0 у гостя | `M4: изоляция` |
| M5 | Vite `base`, `404.html`, workflow Pages | ссылка открывается, вход работает | `M5: публикация` |
| M6 | Документация: PRD/DESIGN/README, потеря кодовой фразы зафиксирована | нет упоминаний удалённого | `M6: документация` |

Слияние в `idz2` не выполнено: ссылка зелёная, решение о merge — за пользователем.

## 12. Риски

| Риск | Мера |
|---|---|
| Supabase Auth без SMTP не даёт войти | Confirm email выключить до первого теста |
| Логин не email | суффикс `@dmforge.local`, зафиксировать в PRD |
| RLS забыли включить на одной таблице | проверка `anon` и второго аккаунта, запрос `pg_tables.rowsecurity` |
| Кодовая фраза исчезла → расхождение с PRD | явная правка PRD, а не умолчание |
| Потеря API-тестов снижает покрытие | RLS-тесты или честная запись в протоколе |
| Не уложились в 4 часа | стоп-кран: `git switch idz2`, деплой на Amvera/VPS |
| GitHub Pages не открывается у проверяющего | проверить ссылку в приватном окне без VPN |

## 13. Чего в этом переезде не делаем

- Не переписываем генераторы и компоненты карточки.
- Не добавляем новые функции (светлая тема, экспорт коллекции).
- Не настраиваем SMTP и письма — восстановление пароля вне рамок ИДЗ2.
- Не переносим `rate limit` и `Origin`-guard: их роль берут Supabase Auth и CORS.
- Не трогаем `idz2` до полной готовности ветки.
