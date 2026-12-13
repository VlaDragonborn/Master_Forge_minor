import { getMeta, RULESET_VALUES, TYPE_LABELS } from './data/meta.js';
import {
  requireSupabase,
  supabaseConfigError,
  toAuthEmail,
} from './lib/supabase.js';

const ITEM_COLUMNS = 'id,type,ruleset,title,subtitle,content,created_at';
const PROFILE_COLUMNS = 'id,username,display_name,created_at';
const ITEM_TYPES = Object.keys(TYPE_LABELS);

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

function failure(message, status) {
  const error = new Error(message);
  if (status) error.status = status;
  return error;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function looksUnauthorized(error) {
  if (!error) return false;
  if (error.status === 401) return true;
  if (error.code === 'PGRST301') return true;
  return /jwt|token.*expired|invalid.*token|session.*missing/i.test(error.message || '');
}

function translateError(error, fallback) {
  if (!error) return failure(fallback);
  if (looksUnauthorized(error)) {
    unauthorizedHandler?.();
    return failure('Сессия истекла. Войдите снова.', 401);
  }

  const message = error.message || '';
  if (error.code === 'PGRST116' || /0 rows|JSON object requested/i.test(message)) {
    return failure('Карточка не найдена', 404);
  }
  if (error.code === '23505' || /duplicate key|already registered/i.test(message)) {
    return failure('Логин уже занят', 409);
  }
  if (error.code === '42501' || /row-level security|permission denied/i.test(message)) {
    return failure('Нет доступа', 403);
  }
  if (['23514', '23502', '22P02'].includes(error.code)) {
    return failure('Проверьте поля карточки', 400);
  }
  return failure(message || fallback, error.status);
}

function translateAuthError(error) {
  const message = error?.message || '';
  if (/invalid login credentials/i.test(message)) {
    return failure('Неверный логин или пароль', 401);
  }
  if (/email not confirmed/i.test(message)) {
    return failure('Email не подтверждён. Подтвердите адрес или обратитесь к владельцу проекта.', 403);
  }
  if (/user already registered|already been registered/i.test(message)) {
    return failure('Логин уже занят', 409);
  }
  if (/database error saving new user/i.test(message)) {
    return failure('Логин уже занят', 409);
  }
  if (/password should be at least|password.*least/i.test(message)) {
    return failure('Пароль слишком короткий', 400);
  }
  if (/signup.*disabled|registration.*disabled/i.test(message)) {
    return failure('Регистрация закрыта', 403);
  }
  return failure(message || 'Не удалось выполнить вход', error?.status);
}

function client() {
  if (supabaseConfigError) throw failure(supabaseConfigError);
  return requireSupabase();
}

async function requireUser() {
  const { data, error } = await client().auth.getUser();
  if (error || !data?.user) {
    unauthorizedHandler?.();
    throw failure('Сессия истекла. Войдите снова.', 401);
  }
  return data.user;
}

async function profileFor(user) {
  const { data, error } = await client()
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') {
    throw translateError(error, 'Не удалось загрузить профиль');
  }

  return {
    id: user.id,
    username:
      data?.username ||
      user.user_metadata?.username ||
      (user.email || '').split('@')[0],
    displayName: data?.display_name ?? user.user_metadata?.display_name ?? null,
    createdAt: data?.created_at ?? user.created_at,
  };
}

function rowToItem(row) {
  return {
    id: row.id,
    type: row.type,
    ruleset: row.ruleset,
    title: row.title,
    subtitle: row.subtitle ?? '',
    content: row.content ?? {},
    createdAt: row.created_at,
  };
}

function validateItem(body) {
  if (!isPlainObject(body)) throw failure('Тело запроса должно быть объектом', 400);
  if (!ITEM_TYPES.includes(body.type)) {
    throw failure(`Неизвестный тип: ${body.type}`, 400);
  }
  if (!RULESET_VALUES.includes(body.ruleset)) {
    throw failure(`Неизвестная редакция: ${body.ruleset}`, 400);
  }
  if (typeof body.title !== 'string') throw failure('Нужен заголовок', 400);

  const title = body.title.trim();
  if (title.length < 1 || title.length > 200) {
    throw failure('Заголовок должен быть от 1 до 200 символов', 400);
  }
  if (body.subtitle != null && typeof body.subtitle !== 'string') {
    throw failure('Некорректный подзаголовок', 400);
  }
  if (!isPlainObject(body.content)) {
    throw failure('Некорректное содержимое карточки', 400);
  }
  if (
    body.content.note != null &&
    (typeof body.content.note !== 'string' || body.content.note.length > 2000)
  ) {
    throw failure('Заметка должна быть строкой до 2000 символов', 400);
  }

  return {
    type: body.type,
    ruleset: body.ruleset,
    title,
    subtitle: (body.subtitle ?? '').trim(),
    content: body.content,
  };
}

export const api = {
  health: async () => ({ ok: true, service: 'dm-forge', mode: 'supabase' }),

  authStatus: async () => {
    const { data } = await client().auth.getSession();
    return {
      needsSetup: false,
      registrationOpen: true,
      authenticated: Boolean(data?.session),
    };
  },

  authMe: async () => {
    const user = await requireUser();
    return { user: await profileFor(user) };
  },

  register: async (payload) => {
    const username = String(payload?.username || '').trim().toLowerCase();
    const { data, error } = await client().auth.signUp({
      email: toAuthEmail(username),
      password: payload?.password || '',
      options: {
        data: {
          username,
          display_name: payload?.displayName || null,
          recovery_hint: payload?.recoveryHint || null,
        },
      },
    });

    if (error) throw translateAuthError(error);
    if (data.user?.identities?.length === 0) throw failure('Логин уже занят', 409);
    if (!data.session) {
      throw failure(
        'Аккаунт создан, но сессия не открылась. Проверьте настройку Confirm email в Supabase.',
        403
      );
    }

    return { user: await profileFor(data.user) };
  },

  login: async (payload) => {
    const username = String(payload?.username || '').trim().toLowerCase();
    const { data, error } = await client().auth.signInWithPassword({
      email: toAuthEmail(username),
      password: payload?.password || '',
    });
    if (error) throw translateAuthError(error);
    return { user: await profileFor(data.user) };
  },

  logout: async () => {
    const { error } = await client().auth.signOut();
    if (error) throw translateError(error, 'Не удалось выйти');
    return null;
  },

  recoveryHint: async (username) => {
    const value = String(username || '').trim().toLowerCase();
    const { data, error } = await client().rpc('get_recovery_hint', {
      p_username: value,
    });
    if (error) throw translateError(error, 'Не удалось получить подсказку');
    if (!data) throw failure('Пользователь не найден', 404);
    return { hint: data };
  },

  recover: async () => {
    throw failure('Сброс пароля выполняет владелец проекта Supabase', 501);
  },

  listItems: async ({ type, q, limit, offset, sort } = {}) => {
    const pageSize = Math.min(500, Math.max(1, Number(limit) || 100));
    const pageOffset = Math.max(0, Number(offset) || 0);
    const needle = String(q || '').trim();

    if (needle.length > 200) throw failure('Слишком длинный поисковый запрос', 400);
    if (type && type !== 'all' && !ITEM_TYPES.includes(type)) {
      throw failure('Неизвестный тип', 400);
    }

    let query = client()
      .from('items')
      .select(ITEM_COLUMNS, { count: 'exact' });

    if (type && type !== 'all') query = query.eq('type', type);
    if (needle) {
      const pattern = `%${needle.replace(/[\\%_]/g, '\\$&')}%`;
      query = query.ilike('title', pattern);
    }

    if (sort === 'created_asc') {
      query = query.order('created_at', { ascending: true });
    } else if (sort === 'title') {
      query = query
        .order('title', { ascending: true })
        .order('created_at', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error, count } = await query.range(
      pageOffset,
      pageOffset + pageSize - 1
    );
    if (error) throw translateError(error, 'Не удалось загрузить коллекцию');

    return {
      items: (data || []).map(rowToItem),
      total: count ?? 0,
      limit: pageSize,
      offset: pageOffset,
    };
  },

  getItem: async (id) => {
    const { data, error } = await client()
      .from('items')
      .select(ITEM_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) throw translateError(error, 'Карточка не найдена');
    if (!data) throw failure('Карточка не найдена', 404);
    return { item: rowToItem(data) };
  },

  createItem: async (payload) => {
    const user = await requireUser();
    const item = validateItem(payload);
    const { data, error } = await client()
      .from('items')
      .insert({ ...item, user_id: user.id })
      .select(ITEM_COLUMNS)
      .single();

    if (error) throw translateError(error, 'Не удалось сохранить карточку');
    return { item: rowToItem(data) };
  },

  updateItem: async (id, payload = {}) => {
    const hasTitle = Object.prototype.hasOwnProperty.call(payload, 'title');
    const hasNote = Object.prototype.hasOwnProperty.call(payload, 'note');
    if (!hasTitle && !hasNote) {
      throw failure('Нужно передать title или note', 400);
    }

    const { item: current } = await api.getItem(id);
    const content = { ...(current.content || {}) };
    const next = {};

    if (hasTitle) {
      if (typeof payload.title !== 'string') {
        throw failure('Название должно быть строкой', 400);
      }
      const title = payload.title.trim();
      if (title.length < 1 || title.length > 200) {
        throw failure('Название должно быть от 1 до 200 символов', 400);
      }
      next.title = title;
      content.title = title;
    }

    if (hasNote) {
      if (typeof payload.note !== 'string') {
        throw failure('Заметка должна быть строкой', 400);
      }
      if (payload.note.length > 2000) {
        throw failure('Заметка длиннее 2000 символов', 400);
      }
      content.note = payload.note;
    }

    const { data, error } = await client()
      .from('items')
      .update({ ...next, content })
      .eq('id', id)
      .select(ITEM_COLUMNS)
      .maybeSingle();

    if (error) throw translateError(error, 'Не удалось сохранить изменения');
    if (!data) throw failure('Карточка не найдена', 404);
    return { item: rowToItem(data) };
  },

  copyItem: async (id) => {
    const user = await requireUser();
    const { item } = await api.getItem(id);
    const suffix = ' (копия)';
    const maxBase = 200 - suffix.length;
    const title = `${item.title.slice(0, maxBase)}${suffix}`;
    const content = JSON.parse(JSON.stringify(item.content || {}));
    content.title = title;

    const { data, error } = await client()
      .from('items')
      .insert({
        user_id: user.id,
        type: item.type,
        ruleset: item.ruleset,
        title,
        subtitle: item.subtitle,
        content,
      })
      .select(ITEM_COLUMNS)
      .single();

    if (error) throw translateError(error, 'Не удалось создать копию');
    return { item: rowToItem(data) };
  },

  deleteItem: async (id) => {
    const { data, error } = await client()
      .from('items')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) throw translateError(error, 'Не удалось удалить карточку');
    if (!data?.length) throw failure('Карточка не найдена', 404);
    return null;
  },

  getMeta: async () => getMeta(),

  getExport: async () => {
    const user = await requireUser();
    const [itemsResult, settingsResult] = await Promise.all([
      client()
        .from('items')
        .select(ITEM_COLUMNS)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      client().from('user_settings').select('key,value').eq('user_id', user.id),
    ]);

    if (itemsResult.error) {
      throw translateError(itemsResult.error, 'Не удалось собрать экспорт');
    }
    if (settingsResult.error) {
      throw translateError(settingsResult.error, 'Не удалось собрать экспорт');
    }

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: Object.fromEntries(
        (settingsResult.data || []).map((row) => [row.key, row.value])
      ),
      items: (itemsResult.data || []).map(rowToItem),
    };
  },

  getSettings: async () => {
    const user = await requireUser();
    const { data, error } = await client()
      .from('user_settings')
      .select('key,value')
      .eq('user_id', user.id);

    if (error) throw translateError(error, 'Не удалось загрузить настройки');
    return {
      settings: Object.fromEntries((data || []).map((row) => [row.key, row.value])),
    };
  },

  putSettings: async (settings) => {
    if (!isPlainObject(settings)) throw failure('Ожидается объект настроек', 400);
    const user = await requireUser();
    const rows = Object.entries(settings).map(([key, value]) => ({
      user_id: user.id,
      key,
      value,
    }));

    if (rows.length > 0) {
      const { error } = await client()
        .from('user_settings')
        .upsert(rows, { onConflict: 'user_id,key' });
      if (error) throw translateError(error, 'Не удалось сохранить настройки');
    }

    return api.getSettings();
  },
};
