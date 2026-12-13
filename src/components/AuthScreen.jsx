import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Anchor,
  Button,
  Loader,
  Paper,
  PasswordInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconAlertCircle, IconInfoCircle } from '@tabler/icons-react';
import BrandMark from './BrandMark.jsx';
import { useAuth } from '../auth/AuthProvider.jsx';
import {
  USERNAME_HINT,
  PASSWORD_HINT,
  HINT_HINT,
  HINT_MIN,
  HINT_MAX,
  DISPLAY_NAME_MAX,
  validateDisplayName,
  validatePassword,
  validateUsername,
} from '../lib/authValidation.js';
import classes from './AuthScreen.module.css';

const EMPTY_FORM = {
  username: '',
  password: '',
  confirm: '',
  hint: '',
  displayName: '',
};

function focusOrder(mode) {
  if (mode === 'register') {
    return ['username', 'password', 'confirm', 'hint', 'displayName'];
  }
  return ['username', 'password'];
}

function AuthFrame({ children }) {
  return (
    <div className={classes.screen}>
      <Paper className={classes.panel} withBorder>
        <Stack gap="lg">
          <div className={classes.brand}>
            <BrandMark size={56} />
            <Title order={1} className={classes.title}>
              Кузница Мастера
            </Title>
            <Text className={classes.sub}>вход мастера</Text>
          </div>
          {children}
        </Stack>
      </Paper>
    </div>
  );
}

export default function AuthScreen() {
  const {
    status,
    notice,
    error: authError,
    check,
    login,
    register,
    recoveryHint,
    clearNotice,
  } = useAuth();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [hint, setHint] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const refs = {
    username: useRef(null),
    password: useRef(null),
    confirm: useRef(null),
    hint: useRef(null),
    displayName: useRef(null),
  };

  useEffect(() => {
    if (status !== 'ready') return;
    const first = focusOrder(mode)[0];
    refs[first]?.current?.focus();
  }, [status, mode]);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError('');
    if (key === 'username' && mode === 'recover') setHint(null);
  }

  function focusFirstInvalid(errors) {
    const first = focusOrder(mode).find((key) => errors[key]);
    if (!first) return;
    window.requestAnimationFrame(() => refs[first]?.current?.focus());
  }

  function goMode(next) {
    setMode(next);
    setFieldErrors({});
    setFormError('');
    setHint(null);
    setSubmitting(false);
    clearNotice();
    setForm((current) => ({
      ...current,
      password: '',
      confirm: '',
      hint: '',
      displayName: '',
    }));
  }

  function errorMessage(err) {
    if (err?.status === 401) return 'Неверный логин или пароль';
    if (err?.status === 409) return 'Логин уже занят';
    if (err?.status === 404) return 'Пользователь не найден';
    if (err?.status === 403) return err.message;
    return err?.message || 'Не удалось выполнить запрос';
  }

  async function handleLogin(event) {
    event.preventDefault();
    const errors = {};
    const username = validateUsername(form.username);
    if (username.error) errors.username = username.error;
    const password = validatePassword(form.password);
    if (password.error) errors.password = password.error;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusFirstInvalid(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFormError('');
    clearNotice();
    try {
      await login(username.value, form.password);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    const errors = {};
    const username = validateUsername(form.username);
    if (username.error) errors.username = username.error;
    const password = validatePassword(form.password);
    if (password.error) errors.password = password.error;
    if (!errors.password && form.password !== form.confirm) {
      errors.confirm = 'Пароли не совпадают';
    }
    const hintValue = form.hint.trim();
    if (hintValue && (hintValue.length < HINT_MIN || hintValue.length > HINT_MAX)) {
      errors.hint = HINT_HINT;
    }
    const displayName = validateDisplayName(form.displayName);
    if (displayName.error) errors.displayName = displayName.error;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusFirstInvalid(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFormError('');
    clearNotice();
    try {
      await register({
        username: username.value,
        password: form.password,
        recoveryHint: hintValue || null,
        displayName: displayName.value,
      });
    } catch (err) {
      if (err?.status === 409) {
        setFieldErrors({ username: 'Логин уже занят' });
        window.requestAnimationFrame(() => refs.username.current?.focus());
      } else {
        setFormError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleHint(event) {
    event.preventDefault();
    const errors = {};
    const username = validateUsername(form.username);
    if (username.error) errors.username = username.error;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusFirstInvalid(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFormError('');
    try {
      const value = await recoveryHint(username.value);
      setHint(value || '');
    } catch (err) {
      if (err?.status === 404) {
        setFieldErrors({ username: 'Пользователь не найден' });
        window.requestAnimationFrame(() => refs.username.current?.focus());
      } else {
        setFormError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (status === 'checking') {
    return (
      <AuthFrame>
        <Stack align="center" gap="sm">
          <Loader color="brass" size="md" />
          <Text size="sm" c="dimmed">
            Проверяем сессию…
          </Text>
        </Stack>
      </AuthFrame>
    );
  }

  if (status === 'error') {
    return (
      <AuthFrame>
        <Alert
          color="red"
          variant="light"
          icon={<IconAlertCircle size={18} />}
          title="Не удалось подключиться к Supabase"
        >
          {authError || 'Проверьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в .env.local.'}
        </Alert>
        <Button fullWidth onClick={check}>
          Повторить
        </Button>
      </AuthFrame>
    );
  }

  const isRegister = mode === 'register';
  const isRecover = mode === 'recover';

  return (
    <div className={classes.screen}>
      <Paper className={classes.panel} withBorder>
        <Stack gap="lg">
          <div className={classes.brand}>
            <BrandMark size={56} />
            <Title order={1} className={classes.title}>
              Кузница Мастера
            </Title>
            <Text className={classes.sub}>
              {isRecover ? 'восстановление доступа' : 'вход мастера'}
            </Text>
          </div>

          {notice && (
            <Alert
              color="brass"
              variant="light"
              icon={<IconInfoCircle size={18} />}
            >
              {notice}
            </Alert>
          )}

          {isRecover && (
            <Title order={2} className={classes.heading}>
              Восстановление пароля
            </Title>
          )}

          {formError && (
            <Alert
              color="red"
              variant="light"
              icon={<IconAlertCircle size={18} />}
            >
              {formError}
            </Alert>
          )}

          {!isRecover && (
            <SegmentedControl
              fullWidth
              value={mode}
              onChange={goMode}
              data={[
                { label: 'Вход', value: 'login' },
                { label: 'Регистрация', value: 'register' },
              ]}
              aria-label="Вход или регистрация"
            />
          )}

          {isRecover && (
            <form onSubmit={handleHint} noValidate>
              <Stack gap="md">
                <Text className={classes.helper}>
                  Введите логин — покажем вашу подсказку.
                </Text>
                <TextInput
                  ref={refs.username}
                  label="Логин"
                  value={form.username}
                  onChange={(event) => setField('username', event.currentTarget.value)}
                  error={fieldErrors.username}
                  autoComplete="username"
                  disabled={submitting}
                />
                <Button type="submit" fullWidth loading={submitting}>
                  Показать подсказку
                </Button>

                {hint !== null && (
                  <>
                    <Alert
                      color="brass"
                      variant="light"
                      icon={<IconInfoCircle size={18} />}
                      title="Подсказка"
                    >
                      {hint || 'Подсказка не задана.'}
                    </Alert>
                    <Text className={classes.helper}>
                      Сброс пароля выполняет владелец проекта Supabase. Кодовой
                      фразы и самостоятельного сброса больше нет.
                    </Text>
                  </>
                )}

                <Anchor
                  component="button"
                  type="button"
                  className={classes.link}
                  onClick={() => goMode('login')}
                >
                  Назад ко входу
                </Anchor>
              </Stack>
            </form>
          )}

          {!isRecover && !isRegister && (
            <form onSubmit={handleLogin} noValidate>
              <Stack gap="md">
                <TextInput
                  ref={refs.username}
                  label="Логин"
                  value={form.username}
                  onChange={(event) => setField('username', event.currentTarget.value)}
                  error={fieldErrors.username}
                  autoComplete="username"
                  disabled={submitting}
                />
                <PasswordInput
                  ref={refs.password}
                  label="Пароль"
                  value={form.password}
                  onChange={(event) => setField('password', event.currentTarget.value)}
                  error={fieldErrors.password}
                  autoComplete="current-password"
                  disabled={submitting}
                />
                <Button type="submit" fullWidth loading={submitting}>
                  Войти
                </Button>
                <Anchor
                  component="button"
                  type="button"
                  className={classes.link}
                  onClick={() => goMode('recover')}
                >
                  Забыли пароль?
                </Anchor>
              </Stack>
            </form>
          )}

          {isRegister && (
            <form onSubmit={handleRegister} noValidate>
              <Stack gap="md">
                <TextInput
                  ref={refs.username}
                  label="Логин"
                  value={form.username}
                  onChange={(event) => setField('username', event.currentTarget.value)}
                  error={fieldErrors.username}
                  description={USERNAME_HINT}
                  autoComplete="username"
                  disabled={submitting}
                />
                <PasswordInput
                  ref={refs.password}
                  label="Пароль"
                  value={form.password}
                  onChange={(event) => setField('password', event.currentTarget.value)}
                  error={fieldErrors.password}
                  description={PASSWORD_HINT}
                  autoComplete="new-password"
                  disabled={submitting}
                />
                <PasswordInput
                  ref={refs.confirm}
                  label="Повтори пароль"
                  value={form.confirm}
                  onChange={(event) => setField('confirm', event.currentTarget.value)}
                  error={fieldErrors.confirm}
                  autoComplete="new-password"
                  disabled={submitting}
                />
                <TextInput
                  ref={refs.hint}
                  label="Подсказка"
                  value={form.hint}
                  onChange={(event) => setField('hint', event.currentTarget.value)}
                  error={fieldErrors.hint}
                  description={`Необязательно, ${HINT_MIN}–${HINT_MAX} символов`}
                  autoComplete="off"
                  disabled={submitting}
                />
                <TextInput
                  ref={refs.displayName}
                  label="Имя для отображения"
                  value={form.displayName}
                  onChange={(event) => setField('displayName', event.currentTarget.value)}
                  error={fieldErrors.displayName}
                  description={`Необязательно, до ${DISPLAY_NAME_MAX} символов`}
                  autoComplete="nickname"
                  disabled={submitting}
                />
                <Button type="submit" fullWidth loading={submitting}>
                  Создать аккаунт
                </Button>
                <Text className={classes.helper}>
                  Email и телефон не нужны. Подсказка необязательна; сброс пароля
                  выполняет владелец проекта Supabase.
                </Text>
              </Stack>
            </form>
          )}
        </Stack>
      </Paper>
    </div>
  );
}
