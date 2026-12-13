import { describe, expect, it } from 'vitest';
import {
  HINT_MAX,
  HINT_MIN,
  PASSWORD_MAX,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
  normalizeUsername,
  validateDisplayName,
  validateHint,
  validatePassword,
  validateRecoveryPhrase,
  validateUsername,
} from '../../src/lib/authValidation.js';

// Модуль общий для клиента и сервера, поэтому проверки здесь фиксируют
// именно контракт: если его поменять с одной стороны, тест упадёт.

describe('11. нормализация и границы логина', () => {
  it('обрезает пробелы и приводит к нижнему регистру', () => {
    expect(normalizeUsername('  Master ')).toBe('master');
    expect(normalizeUsername('DRUID-01')).toBe('druid-01');
    expect(normalizeUsername(null)).toBe('');
  });

  it(`принимает ${USERNAME_MIN} и ${USERNAME_MAX} символов, отвергает выход за границы`, () => {
    expect(validateUsername('a'.repeat(USERNAME_MIN)).error).toBeNull();
    expect(validateUsername('a'.repeat(USERNAME_MAX)).error).toBeNull();
    expect(validateUsername('a'.repeat(USERNAME_MIN - 1)).error).toBeTruthy();
    expect(validateUsername('a'.repeat(USERNAME_MAX + 1)).error).toBeTruthy();
  });

  it('разрешает только латиницу, цифры, _ и -', () => {
    expect(validateUsername('dm_2026-01').error).toBeNull();
    expect(validateUsername('мастер').error).toBeTruthy();
    expect(validateUsername('a b').error).toBeTruthy();
    expect(validateUsername('a.b').error).toBeTruthy();
    expect(validateUsername(42).error).toBeTruthy();
  });

  it('регистр и пробелы по краям не создают второй аккаунт', () => {
    expect(validateUsername(' MASTER ').value).toBe('master');
  });
});

describe('11. пароли и кодовая фраза', () => {
  it('пароль: границы 8–128, пробелы внутри допустимы', () => {
    expect(validatePassword('a'.repeat(PASSWORD_MIN)).error).toBeNull();
    expect(validatePassword('a'.repeat(PASSWORD_MAX)).error).toBeNull();
    expect(validatePassword('a'.repeat(PASSWORD_MIN - 1)).error).toBeTruthy();
    expect(validatePassword('a'.repeat(PASSWORD_MAX + 1)).error).toBeTruthy();
    expect(validatePassword('  pass word  ').error).toBeNull();
  });

  it('пароль не тримится: строка из пробелов проходит по длине', () => {
    expect(validatePassword('        ').error).toBeNull();
  });

  it('кодовая фраза: те же границы 8–128 и чувствительность к регистру', () => {
    expect(validateRecoveryPhrase('фраза-для-теста').error).toBeNull();
    expect(validateRecoveryPhrase('коротко').error).toBeTruthy();
    expect(validateRecoveryPhrase('Ф').error).toBeTruthy();
    expect(validateRecoveryPhrase(12345678).error).toBeTruthy();
  });
});

describe('11. подсказка и отображаемое имя', () => {
  it(`подсказка: ${HINT_MIN}–${HINT_MAX} символов после trim`, () => {
    expect(validateHint('abc', 'frazafraza').error).toBeNull();
    expect(validateHint('a'.repeat(HINT_MAX), 'frazafraza').error).toBeNull();
    expect(validateHint('ab', 'frazafraza').error).toBeTruthy();
    expect(validateHint('a'.repeat(HINT_MAX + 1), 'frazafraza').error).toBeTruthy();
    expect(validateHint('  abc  ', 'frazafraza').value).toBe('abc');
  });

  it('подсказка не должна содержать кодовую фразу — в любом регистре', () => {
    expect(validateHint('моя фраза тут', 'МОЯ ФРАЗА').error).toMatch(/кодовую фразу/);
    expect(validateHint('секретная подсказка', 'другая фраза').error).toBeNull();
  });

  it('отображаемое имя: пустое превращается в null, длинное отвергается', () => {
    expect(validateDisplayName(null).value).toBeNull();
    expect(validateDisplayName('   ').value).toBeNull();
    expect(validateDisplayName('  Супер мастер ').value).toBe('Супер мастер');
    expect(validateDisplayName('a'.repeat(80)).error).toBeNull();
    expect(validateDisplayName('a'.repeat(81)).error).toBeTruthy();
  });
});
