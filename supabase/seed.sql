-- Кузница Мастера: демо-аккаунты для SQL Editor.
-- Пароли опубликованы в README намеренно, это вымышленные демо-данные.
--
-- Что делает файл:
--   1. создаёт auth.users и auth.identities для A и B, если их ещё нет;
--   2. триггер handle_new_user создаёт profiles;
--   3. profiles обновляются до нужных логина/имени/подсказки.
--
-- Карточки добавляет `npm run seed` (scripts/seed.mjs): они генерируются
-- тем же кодом, что и в приложении, чтобы не дублировать JSON в SQL.
--
-- Порядок: schema.sql -> policies.sql -> seed.sql -> npm run seed.

do $$
declare
  a_id uuid;
  b_id uuid;
  a_email text := 'demo-master@dmforge.local';
  b_email text := 'demo-guest@dmforge.local';
begin
  -- Аккаунт A: 4 карточки добавляет scripts/seed.mjs.
  select id into a_id from auth.users where lower(email) = a_email limit 1;

  if a_id is null then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      a_email,
      extensions.crypt('demo-9feMnDrzDC0q', extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'username', 'demo-master',
        'display_name', 'Демо мастер',
        'recovery_hint', 'demo-podskazka'
      ),
      now(),
      now(),
      '',
      '',
      '',
      ''
    )
    returning id into a_id;
  end if;

  -- Аккаунт B: пустая коллекция, нужен для проверки изоляции.
  select id into b_id from auth.users where lower(email) = b_email limit 1;

  if b_id is null then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      b_email,
      extensions.crypt('guest-sO7tRzJ4EEj9', extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'username', 'demo-guest',
        'display_name', 'Демо гость',
        'recovery_hint', 'guest-podskazka'
      ),
      now(),
      now(),
      '',
      '',
      '',
      ''
    )
    returning id into b_id;
  end if;

  -- Email-identity нужна GoTrue для входа по паролю.
  insert into auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  )
  values (
    a_id,
    a_id,
    jsonb_build_object(
      'sub', a_id::text,
      'email', a_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    a_id::text,
    now(),
    now(),
    now()
  )
  on conflict do nothing;

  insert into auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  )
  values (
    b_id,
    b_id,
    jsonb_build_object(
      'sub', b_id::text,
      'email', b_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    b_id::text,
    now(),
    now(),
    now()
  )
  on conflict do nothing;

  -- Триггер уже создал профили; доводим значения до канонических.
  insert into public.profiles (id, username, display_name, recovery_hint)
  values (a_id, 'demo-master', 'Демо мастер', 'demo-podskazka')
  on conflict (id) do update
    set username = excluded.username,
        display_name = excluded.display_name,
        recovery_hint = excluded.recovery_hint;

  insert into public.profiles (id, username, display_name, recovery_hint)
  values (b_id, 'demo-guest', 'Демо гость', 'guest-podskazka')
  on conflict (id) do update
    set username = excluded.username,
        display_name = excluded.display_name,
        recovery_hint = excluded.recovery_hint;
end;
$$;
