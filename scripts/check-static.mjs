// Post-build static verification (run after `npm run build`).
// Checks route shells, metadata, sitemap, Atom feed, PWA assets, release
// data integrity and banned placeholder/legacy strings in source.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SITE_ORIGIN = 'https://antheros.org';
const failures = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) failures.push(message);
}

function read(path) {
  return readFileSync(path, 'utf8');
}

const routes = JSON.parse(read('src/data/route-meta.json'));
const releasesData = JSON.parse(read('src/data/releases.json'));
const releases = releasesData.releases ?? [];

// ---------------------------------------------------------------------------
// 1. We expect dist/ to exist
// ---------------------------------------------------------------------------
check(existsSync('dist/index.html'), 'dist/index.html is missing — run npm run build first');
if (!existsSync('dist/index.html')) {
  console.error(failures.join('\n'));
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 2. Root shell metadata
// ---------------------------------------------------------------------------
const rootHtml = read('dist/index.html');
const rootMeta = routes['/'];
check(rootHtml.includes(`<title>${rootMeta.title}</title>`), 'Root <title> does not match route-meta.json');
check(
  rootHtml.includes('rel="canonical" href="https://antheros.org/"'),
  'Root canonical link is missing or wrong',
);
check(rootHtml.includes('rel="manifest"'), 'Root shell is missing the PWA manifest link');
check(rootHtml.includes('rel="alternate" type="application/atom+xml"'), 'Root shell is missing the Atom feed link');
check(rootHtml.includes('favicon-32.png'), 'Root shell is missing favicon-32');
check(rootHtml.includes('apple-touch-icon.png'), 'Root shell is missing apple-touch-icon');

// ---------------------------------------------------------------------------
// 3. Route shells
// ---------------------------------------------------------------------------
for (const [route, meta] of Object.entries(routes)) {
  if (route === '/') continue;
  const clean = route.replace(/^\/+|\/+$/g, '');
  const shellPath = join('dist', clean, 'index.html');
  check(existsSync(shellPath), `Static shell missing for ${route} (${shellPath})`);
  if (!existsSync(shellPath)) continue;
  const html = read(shellPath);
  check(html.includes(`<title>${meta.title}</title>`), `${route}: title mismatch`);
  check(html.includes(`content="${meta.description}"`), `${route}: description mismatch`);
  if (meta.noindex) {
    check(html.includes('content="noindex, follow"'), `${route}: expected noindex robots meta`);
  } else {
    check(html.includes('content="index, follow"'), `${route}: expected indexable robots meta`);
  }
  check(
    html.includes(`rel="canonical" href="${SITE_ORIGIN}/${clean}/"`),
    `${route}: canonical URL mismatch`,
  );
  if (route === '/docs') {
    check(html.includes('data-jsonld="docs"'), '/docs: HowTo JSON-LD missing');
    for (const id of ['step-clone', 'step-flatpaks', 'step-chmod', 'step-build']) {
      check(
        read('src/pages/Docs.tsx').includes(`id="${id}"`),
        `/docs: anchor #${id} referenced by HowTo JSON-LD is missing in Docs.tsx`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Release shells, data integrity and Atom feed
// ---------------------------------------------------------------------------
check(releases.length > 0, 'releases.json contains no releases');
for (const release of releases) {
  for (const slug of new Set([release.slug, release.tag].filter(Boolean))) {
    const shellPath = join('dist', 'releases', slug, 'index.html');
    check(existsSync(shellPath), `Release shell missing for /releases/${slug}`);
    if (existsSync(shellPath)) {
      const html = read(shellPath);
      check(
        html.includes(`<title>${release.title} | AntherOS Releases</title>`),
        `/releases/${slug}: title mismatch`,
      );
      check(html.includes('data-jsonld="release"'), `/releases/${slug}: release JSON-LD missing`);
      check(
        html.includes(`rel="canonical" href="${SITE_ORIGIN}/releases/${slug}/"`),
        `/releases/${slug}: canonical mismatch`,
      );
    }
  }
  for (const asset of release.assets ?? []) {
    check(typeof asset.size === 'number' && asset.size > 0, `${release.tag}: asset ${asset.name} size invalid`);
    check(
      typeof asset.downloadUrl === 'string' && asset.downloadUrl.startsWith('https://github.com/'),
      `${release.tag}: asset ${asset.name} download URL is not a github.com release URL`,
    );
    check(
      typeof asset.sha256 === 'string' && /^[a-f0-9]{64}$/.test(asset.sha256),
      `${release.tag}: asset ${asset.name} is missing a valid SHA-256 hash`,
    );
  }
}

check(existsSync('dist/releases.xml'), 'dist/releases.xml is missing');
if (existsSync('dist/releases.xml')) {
  const feed = read('dist/releases.xml');
  check(feed.includes('<feed xmlns="http://www.w3.org/2005/Atom">'), 'Atom feed root element invalid');
  for (const release of releases) {
    check(
      feed.includes(`${SITE_ORIGIN}/releases/${release.slug}/`),
      `Atom feed missing release ${release.slug}`,
    );
  }
  check(feed.includes('rel="self"'), 'Atom feed self link missing');
}

// ---------------------------------------------------------------------------
// 5. Sitemap + 404
// ---------------------------------------------------------------------------
check(existsSync('dist/sitemap.xml'), 'dist/sitemap.xml is missing');
if (existsSync('dist/sitemap.xml')) {
  const sitemap = read('dist/sitemap.xml');
  for (const [route, meta] of Object.entries(routes)) {
    const clean = route === '/' ? '' : `${route.replace(/^\/+|\/+$/g, '')}/`;
    const loc = `<loc>${SITE_ORIGIN}/${clean}</loc>`;
    if (meta.noindex) {
      check(!sitemap.includes(loc), `Sitemap should exclude noindex route ${route}`);
    } else {
      check(sitemap.includes(loc), `Sitemap is missing ${route}`);
    }
  }
  for (const release of releases) {
    if (release.isPrerelease) continue;
    check(
      sitemap.includes(`<loc>${SITE_ORIGIN}/releases/${release.slug}/</loc>`),
      `Sitemap missing release /releases/${release.slug}/`,
    );
  }
}

check(existsSync('dist/404.html'), 'dist/404.html is missing');
if (existsSync('dist/404.html')) {
  const html = read('dist/404.html');
  check(html.includes('content="noindex, follow"'), '404.html expected noindex robots meta');
  check(!html.includes('rel="canonical"'), '404.html should not declare a canonical URL');
  check(html.includes('404 | Signal Lost'), '404.html title missing');
}

// ---------------------------------------------------------------------------
// 6. PWA assets + icon files
// ---------------------------------------------------------------------------
const manifestPath = 'public/manifest.webmanifest';
const manifest = JSON.parse(read(manifestPath));
check(manifest.display === 'standalone', 'Manifest display should be standalone');
check(manifest.start_url === './', 'Manifest start_url should be relative (./)');
const manifestIcons = manifest.icons ?? [];
for (const size of ['192x192', '512x512']) {
  check(
    manifestIcons.some((icon) => icon.sizes === size && icon.type === 'image/png'),
    `Manifest missing ${size} PNG icon`,
  );
}
for (const icon of manifestIcons) {
  check(existsSync(join('public', icon.src)), `Manifest icon ${icon.src} missing in public/`);
  check(existsSync(join('dist', icon.src)), `Manifest icon ${icon.src} missing in dist/`);
}
check(
  manifestIcons.some((icon) => icon.purpose === 'maskable'),
  'Manifest missing maskable icon',
);
for (const file of [
  'sw.js',
  'favicon.ico',
  'favicon-32.png',
  'favicon-48.png',
  'apple-touch-icon.png',
  'robots.txt',
  'mockup-640.webp',
  'mockup-960.webp',
  'mockup-1280.webp',
  'mockup-1920.webp',
  'logo-128.webp',
  'logo-256.webp',
]) {
  check(existsSync(join('dist', file)), `Public asset missing from dist/: ${file}`);
}
for (const deleted of [
  'dist/mockup.png',
  'dist/sitemap.xml.old',
  'dist/firebase-messaging-sw.js',
  'dist/mockup-1920.png',
  'dist/logo.png',
]) {
  // mockup.png was the unoptimized 3.5 MB image that variants replaced.
  // logo.png is intentionally gone from public/ (512px source replaced by webp + png icons).
  if (deleted.endsWith('mockup.png') || deleted.endsWith('mockup-1920.png')) {
    check(!existsSync(deleted), `Unoptimized legacy image should be removed: ${deleted}`);
  }
}
check(
  !existsSync('public/firebase-messaging-sw.js'),
  'Removed Firebase messaging service worker is back in public/',
);
check(!existsSync('public/mockup.png'), 'Unoptimized public/mockup.png should stay removed');
check(
  existsSync('dist/mockup-1280.webp') && statSync('dist/mockup-1280.webp').size < 500 * 1024,
  'mockup-1280.webp should exist and be under 500 KB',
);
check(existsSync('dist/sw.js'), 'dist/sw.js is missing');
if (existsSync('dist/sw.js')) {
  const sw = read('dist/sw.js');
  const match = sw.match(/const BUILD_ASSETS = (\[[^\]]*\]);/);
  check(Boolean(match), 'dist/sw.js BUILD_ASSETS placeholder was not replaced — run postbuild');
  if (match) {
    let injected = [];
    try {
      injected = JSON.parse(match[1]);
    } catch {
      /* handled by check below */
    }
    check(
      Array.isArray(injected) && injected.some((file) => file.endsWith('.js')),
      'dist/sw.js does not precache any hashed JS chunks',
    );
    check(
      Array.isArray(injected) &&
        injected.every((file) => existsSync(join('dist', file))),
      'dist/sw.js references a precache asset that is missing from dist/',
    );
  }
}

// ---------------------------------------------------------------------------
// 7. Source guardrails against placeholder services and dead links
// ---------------------------------------------------------------------------
const sourceFiles = [
  'src/pages/Home.tsx',
  'src/pages/Releases.tsx',
  'src/pages/ReleaseDetail.tsx',
  'src/pages/Docs.tsx',
  'src/pages/NotFound.tsx',
  'src/pages/Login.tsx',
  'src/pages/Account.tsx',
  'src/pages/Lab.tsx',
  'src/pages/ThankYou.tsx',
  'src/components/ShortcutOverlays.tsx',
  'src/components/layout/Navbar.tsx',
  'src/components/layout/Footer.tsx',
  'src/components/RepoDetailDrawer.tsx',
  'src/lib/firebase.ts',
  'src/lib/seo.ts',
  'src/lib/releases.ts',
  'index.html',
];
const joinedSource = sourceFiles.map((file) => `\n/* ${file} */\n${read(file)}`).join('\n');
for (const banned of [
  'dub.sh/download-latest-iso',
  'api.counterapi.dev',
  'getMessagingApp',
  'NotificationBanner',
  'firebase-messaging-sw',
  'mockup.png',
  'VAPID',
  '/api/save-subscription-token',
]) {
  check(!joinedSource.includes(banned), `Banned placeholder reference still present: ${banned}`);
}
check(!existsSync('src/components/NotificationBanner.tsx'), 'NotificationBanner.tsx should be deleted');
check(
  !/href="#"/.test(joinedSource),
  'A component still contains a dead href="#" placeholder link',
);

// ---------------------------------------------------------------------------
// 8. Accessibility guardrails in source
// ---------------------------------------------------------------------------
for (const file of [
  'src/pages/Home.tsx',
  'src/pages/Docs.tsx',
  'src/pages/Releases.tsx',
  'src/pages/ReleaseDetail.tsx',
  'src/pages/Lab.tsx',
  'src/pages/Contributors.tsx',
  'src/pages/Donate.tsx',
  'src/pages/Contact.tsx',
  'src/pages/Login.tsx',
  'src/pages/Account.tsx',
  'src/pages/ThankYou.tsx',
  'src/pages/NotFound.tsx',
]) {
  const src = read(file);
  check(src.includes('id="main-content"'), `${file}: missing id="main-content"`);
  check(src.includes('tabIndex={-1}'), `${file}: main content is not programmatically focusable`);
}
check(existsSync('playwright.config.ts'), 'playwright.config.ts is missing');
check(existsSync('tests/e2e'), 'tests/e2e directory is missing');
check(existsSync('.github/workflows/ci.yml'), 'CI workflow .github/workflows/ci.yml is missing');
check(existsSync('lighthouserc.json'), 'lighthouserc.json is missing');

if (failures.length > 0) {
  console.error(`Static checks failed (${failures.length} of ${checks}):`);
  for (const failure of failures) console.error(`  ✗ ${failure}`);
  process.exit(1);
}
console.log(`✓ ${checks} static checks passed (routes, releases, feed, sitemap, PWA, source guardrails).`);
