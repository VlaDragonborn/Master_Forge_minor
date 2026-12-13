import fs from 'node:fs';
import { buildDemoCards } from './demo-cards.mjs';

// Загружаем оба файла: основной .env и локальный .env.local.
// .env.local читаем вторым, чтобы он мог переопределить значения для dev-проекта.
for (const file of ['.env', '.env.local']) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

const base = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(
  /\/+$/,
  ''
);
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!base) {
  console.error('[seed] не задан VITE_SUPABASE_URL или SUPABASE_URL');
  process.exit(1);
}
if (!serviceKey) {
  console.error('[seed] не задан SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

if (!/^https?:\/\//.test(base)) {
  console.error('[seed] URL Supabase должен начинаться с http:// или https://');
  process.exit(1);
}

const resetPassword = /^(1|true|yes)$/i.test(
  process.env.SEED_RESET_DEMO_PASSWORD || ''
);

function mailFor(username) {
  return `${username}@dmforge.local`;
}

async function call(path, { method = 'GET', body, headers = {} } = {}) {
  let response;
  try {
    response = await fetch(`${base}${path}`, {
      method,
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new Error(`Сеть недоступна: ${error.message}`);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const detail =
      data?.message ||
      data?.error_description ||
      data?.error ||
      (typeof data === 'string' ? data : '') ||
      `HTTP ${response.status}`;
    throw new Error(`${method} ${path}: ${String(detail).slice(0, 400)}`);
  }

  return data;
}

async function listUsers() {
  const data = await call('/auth/v1/admin/users?page=1&per_page=1000');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.users)) return data.users;
  return [];
}

function accountFromEnv(prefix, fallback) {
  const username = (process.env[`${prefix}USERNAME`] || fallback.username).trim();
  const password = process.env[`${prefix}PASSWORD`] || '';
  const displayName =
    (process.env[`${prefix}DISPLAY_NAME`] || fallback.displayName).trim() || null;
  const hint = (
    process.env[`${prefix}HINT`] ||
    process.env[`${prefix}RECOVERY_HINT`] ||
    fallback.hint ||
    ''
  ).trim();

  if (!password) {
    throw new Error(`не задан ${prefix}PASSWORD`);
  }
  return { username, password, displayName, hint: hint || null };
}

async function ensureUser(account, users) {
  const email = mailFor(account.username);
  const metadata = {
    username: account.username,
    display_name: account.displayName,
    recovery_hint: account.hint,
  };

  let user = users.find(
    (candidate) => String(candidate.email || '').toLowerCase() === email
  );

  if (!user) {
    const created = await call('/auth/v1/admin/users', {
      method: 'POST',
      body: {
        email,
        password: account.password,
        email_confirm: true,
        user_metadata: metadata,
      },
    });
    user = created?.user ?? created;
    console.log(`[seed] создан аккаунт ${account.username}`);
  } else if (resetPassword) {
    const updated = await call(`/auth/v1/admin/users/${user.id}`, {
      method: 'PUT',
      body: {
        password: account.password,
        email_confirm: true,
        user_metadata: metadata,
      },
    });
    user = updated?.user ?? updated;
    console.log(`[seed] пароль ${account.username} сброшен по SEED_RESET_DEMO_PASSWORD`);
  }

  if (!user?.id) throw new Error(`Admin API не вернул id для ${account.username}`);

  await call('/rest/v1/profiles?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: {
      id: user.id,
      username: account.username,
      display_name: account.displayName,
      recovery_hint: account.hint,
    },
  });

  return user.id;
}

async function ensureCards(userId, username) {
  const existing = await call(
    `/rest/v1/items?select=id&user_id=eq.${encodeURIComponent(userId)}&limit=1`
  );

  if (Array.isArray(existing) && existing.length > 0) {
    console.log(`[seed] у ${username} уже есть карточки — не трогаю`);
    return 0;
  }

  const cards = buildDemoCards().map((card) => ({
    user_id: userId,
    type: card.type,
    ruleset: card.ruleset,
    title: card.title,
    subtitle: card.subtitle ?? '',
    content: card,
  }));

  await call('/rest/v1/items', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: cards,
  });

  console.log(`[seed] ${username}: добавлено ${cards.length} карточки`);
  return cards.length;
}

async function main() {
  const accountA = accountFromEnv('DEMO_', {
    username: 'demo-master',
    displayName: 'Демо мастер',
    hint: 'demo-podskazka',
  });
  const accountB = accountFromEnv('SECOND_DEMO_', {
    username: 'demo-guest',
    displayName: 'Демо гость',
    hint: 'guest-podskazka',
  });

  const users = await listUsers();
  const aId = await ensureUser(accountA, users);
  const bId = await ensureUser(accountB, users);

  await ensureCards(aId, accountA.username);
  console.log(`[seed] готово: ${accountA.username} и ${accountB.username}`);
  console.log(`[seed] B (${accountB.username}) без карточек, id ${bId.slice(0, 8)}…`);
}

main().catch((error) => {
  console.error(`[seed] ошибка: ${error.message}`);
  process.exit(1);
});
