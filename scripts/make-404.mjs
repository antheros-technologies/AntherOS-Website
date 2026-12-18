// GitHub Pages SPA fallback: unknown paths are served 404.html, so it must be
// a copy of the built index.html (React Router then renders the in-app 404).
import { copyFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
console.log('dist/404.html written from dist/index.html');
