import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

function isSecretKey(value) {
  if (!value) return false;
  if (value.startsWith('sb_secret_')) return true;
  if (value.startsWith('eyJ')) {
    try {
      const payload = JSON.parse(
        atob(value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
      );
      return payload.role === 'service_role';
    } catch {
      return false;
    }
  }
  return false;
}

export const supabaseConfigError = (() => {
  if (!url) return 'Не задан VITE_SUPABASE_URL. Добавьте его в .env.local.';
  if (!anonKey) return 'Не задан VITE_SUPABASE_ANON_KEY. Добавьте publishable key в .env.local.';
  if (!/^https?:\/\//.test(url)) return 'VITE_SUPABASE_URL должен начинаться с https://';
  if (isSecretKey(anonKey)) {
    return 'В VITE_SUPABASE_ANON_KEY указан secret key. Нужен публичный publishable/anon key.';
  }
  return '';
})();

export const supabase = supabaseConfigError
  ? null
  : createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'dmforge-auth',
      },
    });

export function requireSupabase() {
  if (!supabase) throw new Error(supabaseConfigError);
  return supabase;
}

// Supabase Auth работает с email, а пользователь вводит только логин.
export function toAuthEmail(username) {
  return `${username}@dmforge.local`;
}
