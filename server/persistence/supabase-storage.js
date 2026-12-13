import fs from 'node:fs';

// Снапшоты в приватном bucket Supabase Storage через Storage REST API.
// Ключ service_role живёт только на сервере: в клиент, Git и логи не попадает.
export function createSupabaseStore({
  url,
  key,
  bucket,
  object = 'dmforge/latest.db',
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!url) throw new Error('supabase-хранилищу нужен SUPABASE_URL');
  if (!key) throw new Error('supabase-хранилищу нужен SUPABASE_SERVICE_ROLE_KEY');
  if (!bucket) throw new Error('supabase-хранилищу нужен SUPABASE_BUCKET');

  const base = String(url).replace(/\/+$/, '');
  const objectPath = String(object)
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
  const endpoint = `${base}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`;

  const authHeaders = {
    authorization: `Bearer ${key}`,
    apikey: key,
  };

  return {
    mode: 'supabase',
    endpoint,

    async downloadTo(targetPath) {
      let response;
      try {
        response = await fetchImpl(endpoint, { method: 'GET', headers: authHeaders });
      } catch (error) {
        return { ok: false, downloaded: false, reason: `сеть: ${error.message}` };
      }

      if (response.status === 404) return { ok: true, downloaded: false };

      if (!response.ok) {
        // Supabase отдаёт 400 с {"statusCode":"404","error":"not_found"},
        // когда объекта ещё нет — это не ошибка, а первый запуск.
        let body = '';
        try {
          body = await response.text();
        } catch {
          body = '';
        }
        if (response.status === 400 && /not_found|Object not found/i.test(body)) {
          return { ok: true, downloaded: false };
        }
        return { ok: false, downloaded: false, reason: `HTTP ${response.status}` };
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(targetPath, buffer);
      return { ok: true, downloaded: true };
    },

    async uploadFrom(sourcePath) {
      const data = fs.readFileSync(sourcePath);
      let response;
      try {
        response = await fetchImpl(endpoint, {
          method: 'POST',
          headers: {
            ...authHeaders,
            'content-type': 'application/octet-stream',
            'x-upsert': 'true',
            'cache-control': 'no-store',
          },
          body: data,
        });
      } catch (error) {
        return { ok: false, reason: `сеть: ${error.message}` };
      }
      return response.ok ? { ok: true } : { ok: false, reason: `HTTP ${response.status}` };
    },

    async health() {
      return 'ok';
    },
  };
}
