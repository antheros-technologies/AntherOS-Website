/**
 * Resolve a file from `public/` against Vite's configured base path.
 * Works at the domain root (`/`) and on GitHub Pages project sites (`/<repo>/`).
 */
export function assetUrl(file: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${file.replace(/^\/+/, '')}`;
}
