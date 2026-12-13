-- Кузница Мастера: RLS.
-- Применять после schema.sql. У роли anon нет ни одной политики:
-- без входа PostgREST вернёт 0 строк (или ошибку доступа), а не данные.

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.user_settings enable row level security;

-- profiles: читать и менять можно только свой профиль.
-- insert/delete не разрешены: строку создаёт security definer-триггер,
-- удаление идёт каскадом вместе с auth.users.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- items: владелец читает, создаёт, меняет и удаляет только свои строки.
-- with check не даёт переписать user_id на чужой.
drop policy if exists items_owner on public.items;
create policy items_owner
  on public.items
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- user_settings: то же по user_id; ключ входит в первичный ключ.
drop policy if exists user_settings_owner on public.user_settings;
create policy user_settings_owner
  on public.user_settings
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Defense in depth: запись для anon запрещена и на уровне table grants.
-- SELECT разрешаем: RLS всё равно вернёт 0 строк, а не ошибку прав —
-- так проверка «гость видит 0 карточек» остаётся однозначной.
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.profiles to anon;
grant select on table public.items to anon;
grant select on table public.user_settings to anon;
revoke insert, update, delete on table public.profiles from anon;
revoke insert, update, delete on table public.items from anon;
revoke insert, update, delete on table public.user_settings from anon;

grant usage on schema public to authenticated;
grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.items to authenticated;
grant select, insert, update, delete on table public.user_settings to authenticated;

-- service_role обходит RLS, но table grants ему всё равно нужны:
-- без них seed через PostgREST получит 403.
grant all on table public.profiles to service_role;
grant all on table public.items to service_role;
grant all on table public.user_settings to service_role;

-- Подсказка доступна без входа: иначе «Забыли пароль?» не работает.
-- Функция отдаёт только hint по точному логину, не строку profiles.
revoke all on function public.get_recovery_hint(text) from public;
grant execute on function public.get_recovery_hint(text) to anon, authenticated, service_role;
