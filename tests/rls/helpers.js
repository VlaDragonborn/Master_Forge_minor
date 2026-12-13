import fs from 'node:fs';

// RLS-тесты запускаются только против локального Supabase.
// .env.test не коммитится; в CI без него набор просто пропускается.
if (fs.existsSync('.env.test')) process.loadEnvFile('.env.test');

const url = (process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const anonKey = process.env.VITE_SUPABASE_ANON_KEY || '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const isLocal = /^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(url);

export const rlsConfig =
  isLocal && anonKey && serviceKey
    ? { url, anonKey, serviceKey }
    : null;

export function makeClient(key, { auth = false } = {}) {
  // Динамический импорт не нужен: пакет уже в зависимостях.
  return import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(rlsConfig.url, key, {
      auth: {
        persistSession: auth,
        autoRefreshToken: auth,
        detectSessionInUrl: false,
      },
    })
  );
}

export function uniqueAccount(label) {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(-12);
  const username = `rls${label}${stamp}`.toLowerCase();
  return {
    username,
    email: `${username}@dmforge.local`,
    password: `Test-${stamp}-Aa1`,
  };
}
