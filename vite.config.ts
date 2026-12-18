import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * Normalize the base path. The deploy workflow sets VITE_BASE from
 * actions/configure-pages' `base_path` output:
 *   "/" + custom domain / user site     -> "/"
 *   "/<repo>" (project site on github.io) -> "/<repo>/"
 */
function normalizeBase(raw: string | undefined): string {
  const value = (raw ?? '/').trim();
  if (!value || value === '/') return '/';
  return `/${value.replace(/^\/+|\/+$/g, '')}/`;
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: normalizeBase(process.env.VITE_BASE),
});
