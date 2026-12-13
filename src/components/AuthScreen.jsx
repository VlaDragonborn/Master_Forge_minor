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
import {
  IconAlertCircle,
  IconCircleCheck,
  IconInfoCircle,
} from '@tabler/icons-react';
import BrandMark from './BrandMark.jsx';
import { useAuth } from '../auth/AuthProvider.jsx';
import {
  USERNAME_HINT,
  PASSWORD_HINT,
  PHRASE_HINT,
  HINT_HINT,
  DISPLAY_NAME_MAX,
  validateDisplayName,
  validateHint,
  validatePassword,
  validateRecoveryPhrase,
  validateUsername,
} from '../lib/authValidation.js';
import classes from './AuthScreen.module.css';

const EMPTY_FORM = {
  username: '',
  password: '',
  confirm: '',
  phrase: '',
  hint: '',
  displayName: '',
};

function focusOrder(mode, recoverStep) {
  if (mode === 'recover') {
    return recoverStep === 'phrase'
      ? ['phrase', 'password', 'confirm']
      : ['username'];
  }
  if (mode === 'register') {
    return ['username', 'password', 'confirm', 'phrase', 'hint', 'displayName'];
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
    needsSetup,
    notice,
    error: authError,
    check,
    login,
    register,
    recoveryHint,
    recover,
    clearNotice,
  } = useAuth();

  const [mode, setMode] = useState(needsSetup ? 'register' : 'login');
  const [recoverStep, setRecoverStep] = useState('username');
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [hint, setHint] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const refs = {
    username: useRef(null),
    password: useRef(null),
    confirm: useRef(null),
    phrase: useRef(null),
    hint: useRef(null),
    displayName: useRef(null),
  };

  useEffect(() => {
    setMode(needsSetup ? 'register' : 'login');
  }, [needsSetup]);

  useEffect(() => {
    if (status !== 'ready') return;
    const first = focusOrder(mode, recoverStep)[0];
    refs[first]?.current?.focus();
  }, [status, mode, recoverStep]);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError('');
  }

  function focusFirstInvalid(errors) {
    const first = focusOrder(mode, recoverStep).find((key) => errors[key]);
    if (!first) return;
    window.requestAnimationFrame(() => refs[first]?.current?.focus());
  }

  function goMode(next) {
    setMode(next);
    setRecoverStep('username');
    setFieldErrors({});
    setFormError('');
    setSuccess('');
    setHint('');
    setSubmitting(false);
    clearNotice();
    setForm((current) => ({
      ...current,
      password: '',
      confirm: '',
      phrase: '',
      hint: '',
      displayName: '',
    }));
  }

  function errorMessage(err) {
    if (err?.status === 401) return 'Неверный логин или пароль';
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
    setSuccess('');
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
    const phrase = validateRecoveryPhrase(form.phrase);
    if (phrase.error) errors.phrase = phrase.error;
    const hintValue = validateHint(form.hint, form.phrase);
    if (hintValue.error) errors.hint = hintValue.error;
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
    setSuccess('');
    clearNotice();
    try {
      await register({
        username: username.value,
        password: form.password,
        recoveryPhrase: form.phrase,
        recoveryHint: hintValue.value,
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
    setSuccess('');
    try {
      const nextHint = await recoveryHint(username.value);
      setHint(nextHint);
      setRecoverStep('phrase');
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

  async function handleRecover(event) {
    event.preventDefault();
    const errors = {};
    const phrase = validateRecoveryPhrase(form.phrase);
    if (phrase.error) errors.phrase = phrase.error;
    const password = validatePassword(form.password);
    if (password.error) errors.password = password.error;
    if (!errors.password && form.password !== form.confirm) {
      errors.confirm = 'Пароли не совпадают';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusFirstInvalid(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFormError('');
    setSuccess('');
    try {
      await recover({
        username: form.username.trim().toLowerCase(),
        recoveryPhrase: form.phrase,
        newPassword: form.password,
      });
      clearNotice();
      setSuccess('Пароль изменён. Войдите с новым паролем.');
      setMode('login');
      setRecoverStep('username');
      setHint('');
      setFieldErrors({});
      setFormError('');
      setForm((current) => ({
        ...current,
        password: '',
        confirm: '',
        phrase: '',
      }));
    } catch (err) {
      if (err?.status === 401) {
        setFieldErrors({ phrase: 'Неверная кодовая фраза' });
        window.requestAnimationFrame(() => refs.phrase.current?.focus());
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
          title="Не удалось связаться с сервером"
        >
          {authError || 'Сервер недоступен. Проверьте, что API запущен.'}
        </Alert>
        <Button fullWidth onClick={check}>
          Повторить
        </Button>
      </AuthFrame>
    );
  }

  const isRegister = mode === 'register' || needsSetup;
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
              {needsSetup ? 'первый запуск' : isRecover ? 'восстановление доступа' : 'вход мастера'}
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

          {success && (
            <Alert
              color="forest"
              variant="light"
              icon={<IconCircleCheck size={18} />}
            >
              {success}
            </Alert>
          )}

          {needsSetup && (
            <Stack gap="xs">
              <Title order={2} className={classes.heading}>
                Создайте аккаунт мастера
              </Title>
              <Text className={classes.helper}>
                Этот аккаунт получит сохранённые карточки.
              </Text>
            </Stack>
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

          {!isRecover && !needsSetup && (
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

          {isRecover && recoverStep === 'username' && (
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

          {isRecover && recoverStep === 'phrase' && (
            <form onSubmit={handleRecover} noValidate>
              <Stack gap="md">
                <Alert
                  color="brass"
                  variant="light"
                  icon={<IconInfoCircle size={18} />}
                  title="Подсказка"
                >
                  {hint}
                </Alert>
                <PasswordInput
                  ref={refs.phrase}
                  label="Кодовая фраза"
                  value={form.phrase}
                  onChange={(event) => setField('phrase', event.currentTarget.value)}
                  error={fieldErrors.phrase}
                  description={PHRASE_HINT}
                  autoComplete="off"
                  disabled={submitting}
                />
                <PasswordInput
                  ref={refs.password}
                  label="Новый пароль"
                  value={form.password}
                  onChange={(event) => setField('password', event.currentTarget.value)}
                  error={fieldErrors.password}
                  description={PASSWORD_HINT}
                  autoComplete="new-password"
                  disabled={submitting}
                />
                <PasswordInput
                  ref={refs.confirm}
                  label="Повтори новый пароль"
                  value={form.confirm}
                  onChange={(event) => setField('confirm', event.currentTarget.value)}
                  error={fieldErrors.confirm}
                  autoComplete="new-password"
                  disabled={submitting}
                />
                <Button type="submit" fullWidth loading={submitting}>
                  Сменить пароль
                </Button>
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

          {!isRecover && isRegister && (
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
                <PasswordInput
                  ref={refs.phrase}
                  label="Кодовая фраза"
                  value={form.phrase}
                  onChange={(event) => setField('phrase', event.currentTarget.value)}
                  error={fieldErrors.phrase}
                  description={PHRASE_HINT}
                  autoComplete="off"
                  disabled={submitting}
                />
                <TextInput
                  ref={refs.hint}
                  label="Подсказка"
                  value={form.hint}
                  onChange={(event) => setField('hint', event.currentTarget.value)}
                  error={fieldErrors.hint}
                  description={HINT_HINT}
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
                  Email и телефон не нужны. Кодовая фраза понадобится, если вы
                  забудете пароль.
                </Text>
              </Stack>
            </form>
          )}
        </Stack>
      </Paper>
    </div>
  );
}
