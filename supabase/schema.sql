-- Кузница Мастера: схема Supabase.
-- Применять в SQL Editor после создания проекта, до policies.sql.
-- Повторный запуск безопасен: таблицы/индексы создаются if not exists,
-- функция и триггер пересоздаются.

create extension if not exists pgcrypto with schema extensions;

-- Профиль 1:1 с auth.users. Логин хранится отдельно от email:
-- пользователь вводит demo-master, Supabase видит demo-master@dmforge.local.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text,
  recovery_hint text,
  created_at timestamptz not null default now(),
  constraint profiles_username_format
    check (username ~ '^[a-z0-9_-]{3,32}$'),
  constraint profiles_display_name_length
    check (display_name is null or char_length(display_name) between 1 and 80),
  constraint profiles_recovery_hint_length
    check (recovery_hint is null or char_length(recovery_hint) between 3 and 120)
);

-- Карточки. content — весь результат генератора, включая note и title.
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('npc', 'event', 'loot', 'encounter')),
  ruleset text not null check (ruleset in ('5e', '5.5')),
  title text not null check (char_length(title) between 1 and 200),
  subtitle text,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  created_at timestamptz not null default now()
);

-- Настройки последней генерации: одна строка на ключ, например 'params'.
create table if not exists public.user_settings (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  value jsonb not null,
  primary key (user_id, key)
);

create index if not exists idx_items_user_created
  on public.items (user_id, created_at desc);
create index if not exists idx_items_user_type_created
  on public.items (user_id, type, created_at desc);

-- Профиль создаётся триггером, а не клиентом: у authenticated нет insert-политики.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_username text;
  v_display_name text;
  v_recovery_hint text;
begin
  v_username := lower(trim(coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(new.email, '@', 1)
  )));

  if v_username !~ '^[a-z0-9_-]{3,32}$' then
    raise exception 'Некорректный логин в метаданных пользователя';
  end if;

  v_display_name := nullif(trim(coalesce(
    new.raw_user_meta_data ->> 'display_name',
    ''
  )), '');

  if v_display_name is not null and char_length(v_display_name) > 80 then
    raise exception 'Имя пользователя длиннее 80 символов';
  end if;

  v_recovery_hint := nullif(trim(coalesce(
    new.raw_user_meta_data ->> 'recovery_hint',
    ''
  )), '');

  if v_recovery_hint is not null
     and (char_length(v_recovery_hint) < 3 or char_length(v_recovery_hint) > 120) then
    raise exception 'Подсказка должна быть от 3 до 120 символов';
  end if;

  insert into public.profiles (id, username, display_name, recovery_hint)
  values (new.id, v_username, v_display_name, v_recovery_hint);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Подсказка при забытом пароле: только чтение одного поля по точному логину.
-- Security definer нужен, потому что у anon нет select-политики на profiles.
-- Пароль не сбрасывает: это делает владелец проекта в панели Supabase.
create or replace function public.get_recovery_hint(p_username text)
returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object('hint', recovery_hint)
  from public.profiles
  where username = lower(trim(p_username))
  limit 1;
$$;

comment on table public.profiles is 'Профиль мастера: логин, имя, подсказка';
comment on table public.items is 'Сохранённые карточки, владелец — user_id';
comment on table public.user_settings is 'Настройки последней генерации по ключам';
comment on function public.get_recovery_hint(text) is 'Подсказка по логину для экрана восстановления';

-- Чтобы PostgREST сразу увидел новую функцию без ожидания кэша.
notify pgrst, 'reload schema';
