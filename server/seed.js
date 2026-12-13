import {
  countItems,
  createItem,
  createUserWithSession,
  findUserForAuth,
  resetUserPassword,
} from './db.js';
import { generateSession, hashPassword } from './auth.js';
import { buildDemoCards } from './demo-data.js';
import { shouldResetDemoPassword } from './config.js';

// Демо-аккаунты создаются только при SEED_DEMO=true.
// Значения берутся из окружения: в коде паролей и кодовых фраз нет.
function readAccount(env, prefix, label) {
  const username = (env[`${prefix}USERNAME`] || '').trim();
  const password = env[`${prefix}PASSWORD`] || '';
  const recoveryPhrase = env[`${prefix}RECOVERY_PHRASE`] || '';
  const recoveryHint = env[`${prefix}RECOVERY_HINT`] || '';
  const displayName = (env[`${prefix}DISPLAY_NAME`] || '').trim() || null;

  if (!username || !password || !recoveryPhrase || !recoveryHint) {
    throw new Error(
      `SEED_DEMO=true, но не заданы ${prefix}USERNAME/PASSWORD/RECOVERY_PHRASE/RECOVERY_HINT (${label})`,
    );
  }
  return { username, password, recoveryPhrase, recoveryHint, displayName };
}

async function ensureAccount(account, { resetPassword }) {
  const existing = findUserForAuth(account.username);

  if (!existing) {
    const [passwordHash, recoveryPhraseHash] = await Promise.all([
      hashPassword(account.password),
      hashPassword(account.recoveryPhrase),
    ]);
    const user = createUserWithSession({
      username: account.username,
      passwordHash,
      recoveryPhraseHash,
      recoveryHint: account.recoveryHint,
      displayName: account.displayName,
      session: generateSession(),
    });
    console.log(`[seed] создан демо-аккаунт ${account.username}`);
    return { id: user.id, created: true };
  }

  if (resetPassword) {
    // Восстанавливает доступ по README, если кто-то сменил пароль демо-аккаунта.
    const passwordHash = await hashPassword(account.password);
    resetUserPassword(existing.id, passwordHash);
    console.log(`[seed] пароль ${account.username} сброшен по SEED_RESET_DEMO_PASSWORD`);
  }

  return { id: existing.id, created: false };
}

export async function seedDemoData(env = process.env) {
  const accountA = readAccount(env, 'DEMO_', 'аккаунт A');
  const accountB = readAccount(env, 'SECOND_DEMO_', 'аккаунт B');
  const resetPassword = shouldResetDemoPassword(env);

  const a = await ensureAccount(accountA, { resetPassword });

  // Карточки добавляем только в пустую коллекцию: seed идемпотентен,
  // удалённые вручную карточки не возвращаются при каждом рестарте.
  if (countItems(a.id) === 0) {
    for (const card of buildDemoCards()) {
      createItem(a.id, {
        type: card.type,
        ruleset: card.ruleset,
        title: card.title,
        subtitle: card.subtitle ?? '',
        content: card,
      });
    }
    console.log(`[seed] аккаунту ${accountA.username} добавлено 4 карточки`);
  }

  await ensureAccount(accountB, { resetPassword });
  console.log(`[seed] готово: ${accountA.username} и ${accountB.username}`);
}
