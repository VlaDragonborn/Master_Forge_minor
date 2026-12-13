import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api, setUnauthorizedHandler } from '../api.js';
import { supabase, supabaseConfigError } from '../lib/supabase.js';

const AuthContext = createContext(null);

const INITIAL = {
  status: 'checking',
  user: null,
  needsSetup: false,
  notice: '',
  error: '',
};

export function AuthProvider({ children }) {
  const [state, setState] = useState(INITIAL);
  const mounted = useRef(true);

  const check = useCallback(async () => {
    if (!supabase) {
      setState({
        status: 'error',
        user: null,
        needsSetup: false,
        notice: '',
        error: supabaseConfigError,
      });
      return;
    }

    setState((current) => ({
      ...current,
      status: current.user ? 'ready' : 'checking',
      error: '',
    }));

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;

      if (!data.session) {
        setState({
          status: 'ready',
          user: null,
          needsSetup: false,
          notice: '',
          error: '',
        });
        return;
      }

      const { user } = await api.authMe();
      setState({
        status: 'ready',
        user,
        needsSetup: false,
        notice: '',
        error: '',
      });
    } catch (err) {
      if (err?.status === 401) {
        setState({
          status: 'ready',
          user: null,
          needsSetup: false,
          notice: '',
          error: '',
        });
        return;
      }
      setState({
        status: 'error',
        user: null,
        needsSetup: false,
        notice: '',
        error: err?.message || 'Не удалось подключиться к Supabase',
      });
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    check();
    return () => {
      mounted.current = false;
    };
  }, [check]);

  useEffect(() => {
    return setUnauthorizedHandler(() => {
      setState((current) => ({
        ...current,
        status: 'ready',
        user: null,
        notice: 'Сессия истекла. Войдите снова.',
        error: '',
      }));
    });
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted.current) return;

      if (event === 'SIGNED_OUT' || !session) {
        setState({
          status: 'ready',
          user: null,
          needsSetup: false,
          notice: '',
          error: '',
        });
        return;
      }

      // supabase-js не любит дополнительные запросы внутри callback:
      // профиль читаем следующим тиком, когда блокировка уже снята.
      window.setTimeout(() => {
        if (mounted.current) check();
      }, 0);
    });

    return () => subscription.unsubscribe();
  }, [check]);

  const login = useCallback(async (username, password) => {
    const { user } = await api.login({ username, password });
    setState({
      status: 'ready',
      user,
      needsSetup: false,
      notice: '',
      error: '',
    });
    return user;
  }, []);

  const register = useCallback(async (payload) => {
    const { user } = await api.register(payload);
    setState({
      status: 'ready',
      user,
      needsSetup: false,
      notice: '',
      error: '',
    });
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Локальное состояние очищаем в любом случае: пользователь нажал «Выйти».
    }
    setState({
      status: 'ready',
      user: null,
      needsSetup: false,
      notice: '',
      error: '',
    });
  }, []);

  const recoveryHint = useCallback(async (username) => {
    const data = await api.recoveryHint(username);
    return data.hint;
  }, []);

  const clearNotice = useCallback(() => {
    setState((current) => ({ ...current, notice: '' }));
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      check,
      login,
      register,
      logout,
      recoveryHint,
      clearNotice,
    }),
    [state, check, login, register, logout, recoveryHint, clearNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  return context;
}
