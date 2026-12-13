import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api, setUnauthorizedHandler } from '../api.js';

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

  const check = useCallback(async () => {
    setState((current) => ({ ...current, status: 'checking', error: '' }));
    try {
      const { needsSetup } = await api.authStatus();
      if (needsSetup) {
        setState({
          status: 'ready',
          user: null,
          needsSetup: true,
          notice: '',
          error: '',
        });
        return;
      }

      try {
        const { user } = await api.authMe();
        setState({
          status: 'ready',
          user,
          needsSetup: false,
          notice: '',
          error: '',
        });
      } catch (err) {
        if (err.status === 401) {
          setState({
            status: 'ready',
            user: null,
            needsSetup: false,
            notice: '',
            error: '',
          });
          return;
        }
        throw err;
      }
    } catch (err) {
      setState({
        status: 'error',
        user: null,
        needsSetup: false,
        notice: '',
        error: err?.message || 'Сервер недоступен',
      });
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    return setUnauthorizedHandler(() => {
      setState((current) => ({
        ...current,
        user: null,
        notice: 'Сессия истекла. Войдите снова.',
      }));
    });
  }, []);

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

  const recover = useCallback(async (payload) => {
    await api.recover(payload);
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
      recover,
      clearNotice,
    }),
    [state, check, login, register, logout, recoveryHint, recover, clearNotice]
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
