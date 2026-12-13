import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

const EMPTY_QUERY = { type: 'all', q: '' };
const PAGE_SIZE = 100;

export function useSavedItems() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const [allTotal, setAllTotal] = useState(0);
  const [query, setQueryState] = useState(EMPTY_QUERY);
  const queryRef = useRef(EMPTY_QUERY);
  const requestRef = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    if (!silent) setStatus('loading');
    const current = queryRef.current;
    try {
      const data = await api.listItems({
        type: current.type,
        q: current.q,
        limit: PAGE_SIZE,
        offset: 0,
        sort: 'created_desc',
      });
      if (requestRef.current !== requestId) return;
      setItems(data.items);
      setTotal(data.total);
      setStatus('ready');
      setError('');
      if ((!current.type || current.type === 'all') && !current.q) {
        setAllTotal(data.total);
      }
    } catch (err) {
      if (requestRef.current !== requestId) return;
      setStatus('error');
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = useCallback(async () => {
    await load();
  }, [load]);

  const setQuery = useCallback(
    (next) => {
      const normalized = {
        type: next.type ?? 'all',
        q: (next.q ?? '').trim(),
      };
      queryRef.current = normalized;
      setQueryState(normalized);
      load();
    },
    [load]
  );

  const save = useCallback(
    async (result) => {
      const payload = {
        type: result.type,
        ruleset: result.ruleset,
        title: result.title,
        subtitle: result.subtitle,
        content: result,
      };
      const data = await api.createItem(payload);
      setAllTotal((value) => value + 1);
      await load({ silent: true });
      return data.item;
    },
    [load]
  );

  const remove = useCallback(
    async (id) => {
      await api.deleteItem(id);
      setAllTotal((value) => Math.max(0, value - 1));
      await load({ silent: true });
    },
    [load]
  );

  const update = useCallback(async (id, patch) => {
    const data = await api.updateItem(id, patch);
    setItems((prev) => prev.map((item) => (item.id === id ? data.item : item)));
    return data.item;
  }, []);

  const duplicate = useCallback(
    async (id) => {
      const data = await api.copyItem(id);
      setAllTotal((value) => value + 1);
      await load({ silent: true });
      return data.item;
    },
    [load]
  );

  return {
    items,
    status,
    error,
    total,
    allTotal,
    query,
    pageSize: PAGE_SIZE,
    save,
    remove,
    update,
    duplicate,
    refresh,
    setQuery,
  };
}
