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
const BREADCRUMB_ROUTES = [
  '/docs',
  '/releases',
  '/lab',
  '/wallpapers',
  '/contribute',
  '/contributors',
  '/donate',
  '/contact',
];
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
check(
  rootHtml.includes('"@type": "SoftwareApplication"') &&
    rootHtml.includes('"@type": "Organization"') &&
    rootHtml.includes('"@type": "WebSite"'),
  'Root shell is missing Organization/SoftwareApplication/WebSite JSON-LD',
);
check(
  rootHtml.includes("localStorage.getItem('antherAccent')"),
  'Root shell is missing the accent bootstrap script',
);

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
    check(
      html.includes('data-jsonld="faq"') && html.includes('"@type":"FAQPage"'),
      '/docs: FAQPage JSON-LD missing from static shell',
    );
    for (const id of ['step-clone', 'step-flatpaks', 'step-chmod', 'step-build']) {
      check(
        read('src/pages/Docs.tsx').includes(`id="${id}"`),
        `/docs: anchor #${id} referenced by HowTo JSON-LD is missing in Docs.tsx`,
      );
    }
  }
  if (BREADCRUMB_ROUTES.includes(route)) {
    check(
      html.includes('data-jsonld="breadcrumbs"') && html.includes('"@type":"BreadcrumbList"'),
      `${route}: BreadcrumbList JSON-LD missing from static shell`,
    );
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
        html.includes('data-jsonld="breadcrumbs"') && html.includes('"@type":"BreadcrumbList"'),
        `/releases/${slug}: BreadcrumbList JSON-LD missing`,
      );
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

for (const swFile of ['public/sw.js', 'dist/sw.js']) {
  if (!existsSync(swFile)) continue;
  const swSrc = read(swFile);
  check(
    swSrc.includes("addEventListener('message'") &&
      swSrc.includes("event.data.type === 'SKIP_WAITING'"),
    `${swFile}: missing SKIP_WAITING message handler`,
  );
  const installStart = swSrc.indexOf("addEventListener('install'");
  const nextHandlers = [
    swSrc.indexOf("addEventListener('message'"),
    swSrc.indexOf("addEventListener('activate'"),
    swSrc.indexOf("addEventListener('fetch'"),
  ].filter((index) => index > installStart);
  const installEnd = nextHandlers.length ? Math.min(...nextHandlers) : swSrc.length;
  if (installStart >= 0) {
    const installBlock = swSrc
      .slice(installStart, installEnd)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '');
    check(
      !installBlock.includes('skipWaiting'),
      `${swFile}: install must not call skipWaiting() automatically`,
    );
  }
}

// ---------------------------------------------------------------------------
// 6b. Search index, release history, wallpapers & docs content
// ---------------------------------------------------------------------------
const searchIndexPath = 'src/data/search-index.json';
check(existsSync(searchIndexPath), 'src/data/search-index.json is missing');
if (existsSync(searchIndexPath)) {
  let index = null;
  try {
    index = JSON.parse(read(searchIndexPath));
  } catch {
    check(false, 'src/data/search-index.json is not valid JSON');
  }
  if (index) {
    const entries = Array.isArray(index.entries) ? index.entries : [];
    check(entries.length > 0, 'search-index.json has no entries');
    const ids = new Set();
    const types = new Set();
    for (const entry of entries) {
      check(
        entry &&
          typeof entry.id === 'string' &&
          typeof entry.label === 'string' &&
          typeof entry.hint === 'string' &&
          typeof entry.url === 'string' &&
          entry.url.startsWith('/') &&
          typeof entry.keywords === 'string',
        `search-index.json: malformed entry ${JSON.stringify(entry?.id)}`,
      );
      if (entry?.id) {
        check(!ids.has(entry.id), `search-index.json: duplicate id ${entry.id}`);
        ids.add(entry.id);
      }
      if (entry?.type) types.add(entry.type);
    }
    for (const type of ['docs', 'contribute', 'release', 'lab', 'wallpaper']) {
      check(types.has(type), `search-index.json is missing ${type} entries`);
    }
    const contributeSource = read('src/pages/Contribute.tsx');
    for (const entry of entries.filter((item) => item?.type === 'contribute')) {
      check(
        entry.url.startsWith('/contribute#'),
        `search-index.json: contribute entry ${entry.id} must target /contribute#…`,
      );
      const anchor = entry.url.split('#')[1];
      check(
        Boolean(anchor) && contributeSource.includes(`id="${anchor}"`),
        `search-index.json: contribute entry ${entry.id} references missing anchor #${anchor}`,
      );
    }
  }
}
check(
  existsSync('scripts/build-search-index.mjs'),
  'scripts/build-search-index.mjs is missing',
);
const pkg = JSON.parse(read('package.json'));
check(
  typeof pkg.scripts?.build === 'string' &&
    pkg.scripts.build.includes('build-search-index.mjs'),
  'package.json build script does not generate the search index',
);

const historyPath = 'src/data/release-history.json';
check(existsSync(historyPath), 'src/data/release-history.json is missing');
if (existsSync(historyPath)) {
  const history = JSON.parse(read(historyPath));
  const obs = Array.isArray(history.observations) ? history.observations : [];
  check(obs.length >= 1, 'release-history.json has no observations');
  check(
    typeof history.note === 'string' && history.note.length > 0,
    'release-history.json is missing its provenance note',
  );
  let previousTime = -Infinity;
  for (const item of obs) {
    const time = new Date(item.observedAt).getTime();
    check(Number.isFinite(time), `release-history.json: invalid observedAt ${item.observedAt}`);
    check(time >= previousTime, 'release-history.json: observations are not chronological');
    previousTime = time;
    const releasesList = Array.isArray(item.releases) ? item.releases : [];
    let sum = 0;
    for (const rel of releasesList) {
      const assetSum = Object.values(rel.assets ?? {}).reduce(
        (total, value) => total + Number(value || 0),
        0,
      );
      check(
        assetSum === rel.downloads,
        `release-history.json: ${rel.tag} asset counts do not sum to downloads`,
      );
      sum += Number(rel.downloads || 0);
    }
    check(
      sum === item.totalDownloads,
      'release-history.json: totalDownloads does not match release breakdown',
    );
    check(
      Number.isInteger(item.totalDownloads) && item.totalDownloads >= 0,
      'release-history.json: totalDownloads must be a non-negative integer',
    );
  }
  const latestSnapshotTotal = releases.reduce(
    (total, release) =>
      total + release.assets.reduce((sum, asset) => sum + asset.downloadCount, 0),
    0,
  );
  check(
    obs[obs.length - 1]?.totalDownloads === latestSnapshotTotal,
    'release-history.json: latest observation does not match releases.json totals',
  );
}

const wallpaperManifestPath = 'src/data/wallpapers.json';
check(existsSync(wallpaperManifestPath), 'src/data/wallpapers.json is missing');
if (existsSync(wallpaperManifestPath)) {
  const manifest = JSON.parse(read(wallpaperManifestPath));
  const list = Array.isArray(manifest.wallpapers) ? manifest.wallpapers : [];
  check(list.length >= 1, 'wallpapers.json has no wallpapers');
  check(
    typeof manifest.note === 'string' && manifest.note.length > 0,
    'wallpapers.json is missing its provenance note',
  );
  check(
    typeof manifest.submission?.repoUrl === 'string' &&
      typeof manifest.submission?.manifestPath === 'string',
    'wallpapers.json is missing submission metadata',
  );
  const seenIds = new Set();
  for (const item of list) {
    check(typeof item.id === 'string' && item.id.length > 0, 'wallpaper missing id');
    check(!seenIds.has(item.id), `wallpaper duplicate id ${item.id}`);
    seenIds.add(item.id);
    for (const field of ['title', 'author', 'kind', 'resolution', 'alt']) {
      check(
        typeof item[field] === 'string' && item[field].length > 0,
        `wallpaper ${item.id}: missing ${field}`,
      );
    }
    check(
      typeof item.width === 'number' && typeof item.height === 'number',
      `wallpaper ${item.id}: invalid dimensions`,
    );
    check(
      Array.isArray(item.tags) && item.tags.length > 0,
      `wallpaper ${item.id}: missing tags`,
    );
    if (item.kind === 'generated') {
      check(
        /generated/i.test(item.author),
        `wallpaper ${item.id}: generated artwork must be labelled generated`,
      );
    }
    const sources = item.sources ?? {};
    for (const width of ['640', '1280', '1920']) {
      const source = sources[width];
      check(
        typeof source === 'string' && source.endsWith('.webp'),
        `wallpaper ${item.id}: missing ${width}width WebP source`,
      );
      if (typeof source === 'string') {
        const rel = source.replace(/^\/+/, '');
        for (const root of ['public', 'dist']) {
          const filePath = join(root, rel);
          check(
            existsSync(filePath),
            `wallpaper ${item.id}: missing ${filePath}`,
          );
          if (existsSync(filePath)) {
            const size = statSync(filePath).size;
            check(
              size > 1000 && size < 600 * 1024,
              `wallpaper ${item.id}: ${filePath} has unexpected size ${size}`,
            );
          }
        }
      }
    }
  }
}

const docsContent = JSON.parse(read('src/data/docs-content.json'));
check(
  Array.isArray(docsContent.pipeline) && docsContent.pipeline.length === 6,
  'docs-content.json: expected 6 pipeline stages',
);
for (const stage of docsContent.pipeline ?? []) {
  check(
    typeof stage.id === 'string' &&
      typeof stage.index === 'string' &&
      typeof stage.title === 'string' &&
      typeof stage.body === 'string' &&
      typeof stage.estimateMinutes === 'number' &&
      stage.estimateMinutes > 0 &&
      typeof stage.estimateLabel === 'string' &&
      stage.estimateLabel.length > 0,
    `docs-content.json: pipeline stage ${stage.id} is incomplete`,
  );
}
check(
  Array.isArray(docsContent.troubleshooting) && docsContent.troubleshooting.length >= 3,
  'docs-content.json: expected troubleshooting entries',
);
check(
  Array.isArray(docsContent.faq) && docsContent.faq.length >= 5,
  'docs-content.json: expected FAQ entries',
);
for (const item of docsContent.faq ?? []) {
  check(
    typeof item.q === 'string' && item.q.length > 0 && typeof item.a === 'string' && item.a.length > 0,
    'docs-content.json: FAQ entry missing question or answer',
  );
}
check(
  read('src/data/build-commands.ts').includes('sudo ./build.sh') &&
    read('src/data/build-commands.ts').includes('chmod +x build.sh'),
  'build-commands.ts is missing expected source-build commands',
);

// ---------------------------------------------------------------------------
// 6c. Feature source guardrails
// ---------------------------------------------------------------------------
const featureChecks = [
  ['src/pages/Docs.tsx', ['BuildTracker', 'TroubleshootWizard', 'faqJsonLd', 'Copy all build commands', 'Print guide', 'DocsToc', 'SectionPermalink']],
  ['src/pages/Releases.tsx', ['ReleaseHistory', 'Breadcrumbs', 'Mk1WhyDialog', 'very close to releasing', 'line-through', 'Why?', 'aria-haspopup="dialog"', 'Taken Down']],
  ['src/components/Mk1WhyDialog.tsx', ['role="dialog"', 'aria-modal="true"', 'MK1_WHY_MESSAGE', 'Because of some security reasons, MK1 is taken down by the owner, it is not stable, further releases wont be taken down, MK1 needed to be taken down. Enjoy MK2']],
  ['src/pages/ReleaseDetail.tsx', ['ChecksumVerifier', 'Breadcrumbs']],
  ['src/pages/Wallpapers.tsx', ['Breadcrumbs', 'wallpaperManifest', 'not a community submission', 'WallpaperLightbox', 'data-wallpaper-preview', '/contribute#wallpapers', 'Submission guide']],
  ['src/components/WallpaperLightbox.tsx', ['role="dialog"', 'aria-modal="true"', "event.key === 'ArrowLeft'", "event.key === 'ArrowRight'", 'data-lightbox-copy-url', 'Escape']],
  ['src/components/DocsToc.tsx', ['data-docs-toc', 'aria-current', "addEventListener('scroll'"]],
  ['src/components/SectionPermalink.tsx', ['data-copy-section-link', 'url.hash = id']],
  ['src/components/NetworkStatus.tsx', ['data-network-banner="offline"', 'You are offline', "addEventListener('offline'", "addEventListener('online'"]],
  ['src/App.tsx', ['NetworkStatus', '/contribute']],
  ['src/pages/Contribute.tsx', ['WALLPAPER_ENTRY_EXAMPLE', 'public/wallpapers/', 'src/data/wallpapers.json', 'npm run check:static', 'no upload backend', 'Pull request checklist', 'permalinkId']],
  ['src/components/ui/SectionIntro.tsx', ['SectionPermalink', 'permalinkId']],
  ['src/components/ShortcutOverlays.tsx', ['searchSite', 'action:theme-', "'contribute'"]],
  ['src/pages/NotFound.tsx', ["case 'open'", "case 'neofetch'", "case 'theme'", "case 'search-site'", 'data-terminal-history-menu', "case 'man'", "case 'shortcuts'", "'/contribute'"]],
  ['src/pages/Lab.tsx', ['useBookmarks', 'data-compare-table', 'data-bookmarks-section', 'data-org-totals', 'data-copy-compare-link', 'compareA', 'compareB']],
  ['src/components/RepoDetailDrawer.tsx', ['useBookmarks', 'data-repo-clone', 'git clone', 'data-clone-copy']],
  ['src/main.tsx', ['initSwUpdate(']],
  ['src/components/SwUpdateToast.tsx', ['Refresh now', 'applySwUpdate']],
  ['src/components/layout/Footer.tsx', ['ThemeSwitcher', '/wallpapers', '/contribute']],
  ['src/components/layout/Navbar.tsx', ['/contribute']],
  ['src/lib/accent.ts', ['useSyncExternalStore', 'antherAccent']],
  ['src/lib/search.ts', ['searchSite', "contribute: 'Contribute'"]],
  ['src/lib/structured-data.ts', ['BreadcrumbList', 'FAQPage']],
  ['src/index.css', ['html[data-accent="amber"]', 'html[data-accent="violet"]', '@media print', 'hud-progress__fill']],
];
for (const [file, needles] of featureChecks) {
  check(existsSync(file), `Missing feature file: ${file}`);
  if (!existsSync(file)) continue;
  const content = read(file);
  for (const needle of needles) {
    check(content.includes(needle), `${file}: expected to include ${needle}`);
  }
}
for (const file of ['src/lib/bookmarks.ts', 'src/lib/sw-update.ts', 'src/components/ThemeSwitcher.tsx']) {
  check(existsSync(file), `Missing feature file: ${file}`);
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
  'src/pages/Wallpapers.tsx',
  'src/pages/Contribute.tsx',
  'src/pages/ThankYou.tsx',
  'src/components/ShortcutOverlays.tsx',
  'src/components/BuildTracker.tsx',
  'src/components/ChecksumVerifier.tsx',
  'src/components/DocsToc.tsx',
  'src/components/Mk1WhyDialog.tsx',
  'src/components/NetworkStatus.tsx',
  'src/components/ReleaseHistory.tsx',
  'src/components/SectionPermalink.tsx',
  'src/components/SwUpdateToast.tsx',
  'src/components/ThemeSwitcher.tsx',
  'src/components/TroubleshootWizard.tsx',
  'src/components/WallpaperLightbox.tsx',
  'src/lib/bookmarks.ts',
  'src/lib/accent.ts',
  'src/lib/search.ts',
  'src/lib/sw-update.ts',
  'src/lib/structured-data.ts',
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
  'src/pages/Wallpapers.tsx',
  'src/pages/Contribute.tsx',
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
