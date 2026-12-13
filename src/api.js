let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

async function request(path, options = {}) {
  const { headers, ...rest } = options;
  let response;
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      ...rest,
      headers: { 'Content-Type': 'application/json', ...(headers || {}) },
    });
  } catch {
    throw new Error('Сервер недоступен');
  }

  if (!response.ok) {
    let message = `Ошибка ${response.status}`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      // тело не JSON — оставляем код ответа
    }
    const error = new Error(message);
    error.status = response.status;
    if (response.status === 401 && !path.startsWith('/api/auth/')) {
      unauthorizedHandler?.();
    }
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

function withQuery(path, params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export const api = {
  health: () => request('/api/health'),

  authStatus: () => request('/api/auth/status'),
  authMe: () => request('/api/auth/me'),
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  recoveryHint: (username) =>
    request('/api/auth/recovery-hint', {
      method: 'POST',
      body: JSON.stringify({ username }),
    }),
  recover: (payload) =>
    request('/api/auth/recover', { method: 'POST', body: JSON.stringify(payload) }),

  listItems: ({ type, q, limit, offset, sort } = {}) =>
    request(
      withQuery('/api/items', {
        type: type && type !== 'all' ? type : undefined,
        q,
        limit,
        offset,
        sort,
      })
    ),

  getItem: (id) => request(`/api/items/${encodeURIComponent(id)}`),

  createItem: (payload) =>
    request('/api/items', { method: 'POST', body: JSON.stringify(payload) }),

  updateItem: (id, payload) =>
    request(`/api/items/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  copyItem: (id) =>
    request(`/api/items/${encodeURIComponent(id)}/copy`, { method: 'POST' }),

  deleteItem: (id) =>
    request(`/api/items/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getMeta: () => request('/api/meta'),
  getExport: () => request('/api/export'),

  getSettings: () => request('/api/settings'),
  putSettings: (settings) =>
    request('/api/settings', { method: 'PUT', body: JSON.stringify(settings) }),
};
