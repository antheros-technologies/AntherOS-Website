// Post-build static HTML:
//  1. Copies the built shell into a folder per route (dist/lab/index.html, …)
//     with that route's title/description/canonical/OG/Twitter meta baked in,
//     so crawlers and social scrapers that don't run JS still get the right
//     preview. The SPA bootstraps normally and src/lib/seo.ts keeps meta in
//     sync during client-side navigation.
//  2. Writes dist/404.html (GitHub Pages SPA fallback) with 404 meta + noindex.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SITE_ORIGIN = 'https://antheros.org';
const shell = readFileSync('dist/index.html', 'utf8');
const routes = JSON.parse(readFileSync('src/data/route-meta.json', 'utf8'));

const escapeHtml = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function replaceOnce(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`Pattern not found in dist/index.html: ${pattern}`);
  return html.replace(pattern, replacement);
}

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function replaceTitle(html, title) {
  return replaceOnce(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
}

function replaceMeta(html, attr, key, value) {
  const pattern = new RegExp(`<meta ${attr}="${escapeRegExp(key)}" content="[^"]*"\\s*/?>`);
  return replaceOnce(
    html,
    pattern,
    `<meta ${attr}="${escapeRegExp(key)}" content="${escapeHtml(value)}" />`,
  );
}

function applyMeta(html, meta, url, { noindex = false, dropCanonical = false } = {}) {
  let out = replaceTitle(html, meta.title);
  out = replaceMeta(out, 'name', 'description', meta.description);
  out = replaceMeta(out, 'name', 'robots', noindex ? 'noindex, follow' : 'index, follow');
  out = replaceMeta(out, 'property', 'og:title', meta.title);
  out = replaceMeta(out, 'property', 'og:description', meta.description);
  out = replaceMeta(out, 'property', 'og:url', url);
  out = replaceMeta(out, 'name', 'twitter:title', meta.title);
  out = replaceMeta(out, 'name', 'twitter:description', meta.description);
  if (dropCanonical) {
    out = replaceOnce(out, /\n\s*<link rel="canonical" href="[^"]*"\s*\/>/, '');
  } else {
    out = replaceOnce(
      out,
      /<link rel="canonical" href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${escapeHtml(url)}" />`,
    );
  }
  return out;
}

let written = 0;
for (const [route, meta] of Object.entries(routes)) {
  if (route === '/') continue;
  const clean = route.replace(/^\/+|\/+$/g, '');
  const url = `${SITE_ORIGIN}/${clean}/`;
  const html = applyMeta(shell, meta, url, { noindex: Boolean(meta.noindex) });
  const outPath = join('dist', clean, 'index.html');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, html);
  written += 1;
}

const notFound = applyMeta(
  shell,
  { title: '404 | Signal Lost — AntherOS', description: 'This route does not exist on antheros.org.' },
  `${SITE_ORIGIN}/`,
  { noindex: true, dropCanonical: true },
);
writeFileSync('dist/404.html', notFound);

console.log(`dist/404.html written; ${written} static route HTML files generated`);
