export const USERNAME_MIN = 3;
export const USERNAME_MAX = 32;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const PHRASE_MIN = 8;
export const PHRASE_MAX = 128;
export const HINT_MIN = 3;
export const HINT_MAX = 120;
export const DISPLAY_NAME_MAX = 80;

export const USERNAME_HINT = '3–32 символа: латиница, цифры, _ и -';
export const PASSWORD_HINT = '8–128 символов';
export const PHRASE_HINT = '8–128 символов, учитывается регистр';
export const HINT_HINT = '3–120 символов';

const USERNAME_RE = /^[a-z0-9_-]+$/;

export function normalizeUsername(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function validateUsername(raw) {
  const value = normalizeUsername(raw);
  if (typeof raw !== 'string') {
    return { value, error: 'Логин должен быть строкой' };
  }
  if (value.length < USERNAME_MIN || value.length > USERNAME_MAX) {
    return { value, error: USERNAME_HINT };
  }
  if (!USERNAME_RE.test(value)) {
    return { value, error: USERNAME_HINT };
  }
  return { value, error: null };
}

export function validatePassword(raw) {
  if (typeof raw !== 'string') return { error: 'Пароль должен быть строкой' };
  if (raw.length < PASSWORD_MIN || raw.length > PASSWORD_MAX) {
    return { error: PASSWORD_HINT };
  }
  return { error: null };
}

export function validateRecoveryPhrase(raw) {
  if (typeof raw !== 'string') return { error: 'Кодовая фраза должна быть строкой' };
  if (raw.length < PHRASE_MIN || raw.length > PHRASE_MAX) {
    return { error: PHRASE_HINT };
  }
  return { error: null };
}

export function validateHint(raw, phrase) {
  if (typeof raw !== 'string') return { value: '', error: 'Подсказка должна быть строкой' };
  const value = raw.trim();
  if (value.length < HINT_MIN || value.length > HINT_MAX) {
    return { value, error: HINT_HINT };
  }
  if (
    typeof phrase === 'string' &&
    phrase.length > 0 &&
    value.toLowerCase().includes(phrase.toLowerCase())
  ) {
    return { value, error: 'Подсказка не должна содержать кодовую фразу' };
  }
  return { value, error: null };
}

export function validateDisplayName(raw) {
  if (raw == null) return { value: null, error: null };
  if (typeof raw !== 'string') {
    return { value: null, error: 'Имя должно быть строкой' };
  }
  const value = raw.trim();
  if (value.length === 0) return { value: null, error: null };
  if (value.length > DISPLAY_NAME_MAX) {
    return { value: null, error: `Имя не длиннее ${DISPLAY_NAME_MAX} символов` };
  }
  return { value, error: null };
}
