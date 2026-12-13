import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
    testTimeout: 20000,
    hookTimeout: 20000,
    // better-sqlite3 и модульный singleton БД: каждому файлу — свой процесс.
    pool: 'forks',
    fileParallelism: false,
  },
});
