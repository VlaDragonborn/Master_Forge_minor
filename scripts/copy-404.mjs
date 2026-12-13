import fs from 'node:fs';
import path from 'node:path';

// GitHub Pages не умеет SPA-фолбэк: прямой заход на /collection/ даст 404.
// Копия index.html в 404.html решает это без сервера.
const dist = path.resolve('dist');
const index = path.join(dist, 'index.html');
const fallback = path.join(dist, '404.html');

if (!fs.existsSync(index)) {
  console.error('[postbuild] dist/index.html не найден — сначала vite build');
  process.exit(1);
}

fs.copyFileSync(index, fallback);
console.log('[postbuild] dist/404.html создан (SPA-фолбэк для GitHub Pages)');
