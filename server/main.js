import fs from 'node:fs';
import { allowEmptyDb, dbPath, isSeedEnabled } from './config.js';
import { createSnapshotStore } from './persistence/snapshot-store.js';

// Точка входа для продакшена и локальной проверки прод-режима.
// Порядок важен: снапшот скачивается ДО импорта приложения, потому что
// server/db.js открывает SQLite на этапе загрузки модуля.
const store = createSnapshotStore();

async function restoreSnapshot() {
  const existedBefore = fs.existsSync(dbPath);
  const result = await store.downloadTo(dbPath);

  if (!result.ok) {
    if (!allowEmptyDb()) {
      console.error(`[start] снапшот не скачан: ${result.reason || 'неизвестная ошибка'}`);
      console.error(
        '[start] запуск остановлен, чтобы не начать работу с пустой БД. ' +
          'ALLOW_EMPTY_DB=true — только для локальной отладки.',
      );
      process.exit(1);
    }
    console.warn('[start] снапшот не скачан, продолжаю из-за ALLOW_EMPTY_DB=true');
    return;
  }

  if (result.downloaded) {
    console.log(`[start] снапшот восстановлен в ${dbPath}`);
  } else if (store.mode !== 'none' && !existedBefore) {
    console.log('[start] снапшота нет — первый запуск с пустой БД');
  }
}

await restoreSnapshot();

// Импорт открывает БД и прогоняет миграции.
const { flushSnapshot, start } = await import('./index.js');

if (isSeedEnabled()) {
  const { seedDemoData } = await import('./seed.js');
  try {
    await seedDemoData();
    // Первый снапшот после seed: иначе демо-данные живут только на диске.
    await flushSnapshot();
  } catch (error) {
    console.error('[seed]', error.message);
    process.exit(1);
  }
}

start();
