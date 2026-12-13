import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Один и тот же код собирается для двух окружений:
//   локально — base '/', Supabase из .env.local
//   GitHub Pages — base '/<repo>/', Supabase из переменных Actions
// Разница только в VITE_BASE и VITE_SUPABASE_*, ветвлений в коде нет.
export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
  preview: {
    port: 4173,
    host: '127.0.0.1',
  },
  build: {
    // Карты кода нужны для отладки локальных сборок, но не в публикации.
    sourcemap: mode !== 'production',
  },
  define: {
    __BUILD_MODE__: JSON.stringify(mode),
  },
}));
