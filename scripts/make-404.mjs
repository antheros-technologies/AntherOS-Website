// Post-build static artifacts:
//  1. Copies the built shell into a folder per route (dist/lab/index.html, …)
//     with that route's title/description/canonical/OG/Twitter meta baked in,
//     so crawlers and social scrapers that don't run JS still get the right
//     preview. The SPA bootstraps normally and src/lib/seo.ts keeps meta in
//     sync during client-side navigation.
//  2. Generates the same static shells for every published release page.
//  3. Writes dist/404.html (GitHub Pages SPA fallback) with 404 meta + noindex.
//  4. Writes dist/sitemap.xml (indexable routes + release pages) and the
//     dist/releases.xml Atom feed.
//  5. Injects JSON-LD for docs (HowTo + FAQPage), release detail pages and
//     BreadcrumbList trails for content routes.
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
} from 'node:fs';
import { dirname, join } from 'node:path';

const SITE_ORIGIN = 'https://antheros.org';
const shell = readFileSync('dist/index.html', 'utf8');
const routes = JSON.parse(readFileSync('src/data/route-meta.json', 'utf8'));
const releasesPath = 'src/data/releases.json';
const releasesData = existsSync(releasesPath)
  ? JSON.parse(readFileSync(releasesPath, 'utf8'))
  : { snapshotAt: new Date().toISOString(), repo: '', releases: [] };
const releases = releasesData.releases ?? [];
const docsContent = existsSync('src/data/docs-content.json')
  ? JSON.parse(readFileSync('src/data/docs-content.json', 'utf8'))
  : { faq: [] };

const ROUTE_BREADCRUMBS = {
  '/docs': 'Install Guide',
  '/releases': 'Releases',
  '/lab': 'The Lab',
  '/wallpapers': 'Wallpapers',
  '/contribute': 'Contribute',
  '/contributors': 'Contributors',
  '/donate': 'Donate',
  '/contact': 'Contact',
};

function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}

function faqJsonLd(faq) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

const escapeHtml = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

const escapeXml = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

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

function injectJsonLd(html, id, data) {
  const safe = JSON.stringify(data).replaceAll('<', '\\u003c');
  const tag = `<script type="application/ld+json" data-jsonld="${id}">${safe}</script>`;
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function slugsForRelease(release) {
  return [...new Set([release.slug, release.tag].filter(Boolean))];
}

function releaseMeta(release) {
  const assetLabel = `${release.assets.length} asset${release.assets.length === 1 ? '' : 's'}`;
  return {
    title: `${release.title} | AntherOS Releases`,
    description: `Download ${release.name} from the AntherOS GitHub release channel — ${assetLabel}, file sizes and SHA-256 checksums.`,
  };
}

function releaseJsonLd(release) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: release.title,
    version: release.tag,
    datePublished: release.publishedAt,
    url: `${SITE_ORIGIN}/releases/${release.slug}/`,
    description: release.notes || releaseMeta(release).description,
    author: {
      '@type': 'Organization',
      name: 'AntherOS Technologies',
      url: `${SITE_ORIGIN}/`,
    },
  };
}

const DOCS_HOWTO = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'Install AntherOS from source',
  description:
    'Transform a clean Pop!_OS installation into AntherOS using the official AntherOS-Core build script.',
  totalTime: 'PT20M',
  supply: [
    { '@type': 'HowToSupply', name: 'Pop!_OS 22.04 LTS or newer with COSMIC' },
    { '@type': 'HowToSupply', name: 'AntherOS-Core repository' },
  ],
  tool: [
    { '@type': 'HowToTool', name: 'Terminal with sudo' },
    { '@type': 'HowToTool', name: 'apt and flatpak with network access' },
  ],
  step: [
    {
      '@type': 'HowToStep',
      name: 'Clone the repository',
      text: 'Clone AntherOS-Core from GitHub and move into the source directory.',
      url: `${SITE_ORIGIN}/docs/#step-clone`,
    },
    {
      '@type': 'HowToStep',
      name: 'Export your Flatpak manifest (optional)',
      text: 'Optionally list installed Flatpak apps into flatpaks.txt for custom builds.',
      url: `${SITE_ORIGIN}/docs/#step-flatpaks`,
    },
    {
      '@type': 'HowToStep',
      name: 'Make the build script executable',
      text: 'Run chmod +x build.sh inside the source directory.',
      url: `${SITE_ORIGIN}/docs/#step-chmod`,
    },
    {
      '@type': 'HowToStep',
      name: 'Run the transformation',
      text: 'Execute sudo ./build.sh and reboot when the pipeline completes.',
      url: `${SITE_ORIGIN}/docs/#step-build`,
    },
  ],
};

// ---------------------------------------------------------------------------
// 1. Fixed route shells
// ---------------------------------------------------------------------------
let written = 0;
for (const [route, meta] of Object.entries(routes)) {
  if (route === '/') continue;
  const clean = route.replace(/^\/+|\/+$/g, '');
  const url = `${SITE_ORIGIN}/${clean}/`;
  let html = applyMeta(shell, meta, url, { noindex: Boolean(meta.noindex) });
  if (route === '/docs') {
    html = injectJsonLd(html, 'docs', DOCS_HOWTO);
    const faq = docsContent.faq ?? [];
    if (faq.length > 0) html = injectJsonLd(html, 'faq', faqJsonLd(faq));
  }
  if (ROUTE_BREADCRUMBS[route] && !meta.noindex) {
    html = injectJsonLd(
      html,
      'breadcrumbs',
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: ROUTE_BREADCRUMBS[route], path: `${route.replace(/\/+$/, '')}/` },
      ]),
    );
  }
  const outPath = join('dist', clean, 'index.html');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, html);
  written += 1;
}

// ---------------------------------------------------------------------------
// 2. Release detail shells (one per slug/tag, deduped)
// ---------------------------------------------------------------------------
const generatedReleasePaths = new Set();
for (const release of releases) {
  const meta = releaseMeta(release);
  for (const slug of slugsForRelease(release)) {
    const routePath = `/releases/${slug}`;
    if (generatedReleasePaths.has(routePath) || routes[routePath]) continue;
    generatedReleasePaths.add(routePath);
    const url = `${SITE_ORIGIN}${routePath}/`;
    let html = applyMeta(shell, meta, url, { noindex: Boolean(release.isPrerelease) });
    html = injectJsonLd(html, 'release', releaseJsonLd(release));
    html = injectJsonLd(
      html,
      'breadcrumbs',
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Releases', path: '/releases/' },
        { name: release.title, path: `/releases/${slug}/` },
      ]),
    );
    const outPath = join('dist', 'releases', slug, 'index.html');
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, html);
    written += 1;
  }
}

// ---------------------------------------------------------------------------
// 3. 404 fallback
// ---------------------------------------------------------------------------
const notFound = applyMeta(
  shell,
  { title: '404 | Signal Lost — AntherOS', description: 'This route does not exist on antheros.org.' },
  `${SITE_ORIGIN}/`,
  { noindex: true, dropCanonical: true },
);
writeFileSync('dist/404.html', notFound);

// ---------------------------------------------------------------------------
// 4. Sitemap
// ---------------------------------------------------------------------------
const PRIORITIES = {
  '/': '1.0',
  '/docs': '0.8',
  '/releases': '0.8',
  '/lab': '0.8',
  '/wallpapers': '0.6',
  '/contribute': '0.6',
  '/contributors': '0.7',
  '/donate': '0.6',
  '/contact': '0.5',
};
const FREQUENCIES = {
  '/': 'weekly',
  '/docs': 'monthly',
  '/releases': 'weekly',
  '/lab': 'weekly',
  '/wallpapers': 'monthly',
  '/contribute': 'monthly',
  '/contributors': 'monthly',
  '/donate': 'monthly',
  '/contact': 'yearly',
};
const sitemapUrls = [];
for (const [route, meta] of Object.entries(routes)) {
  if (meta.noindex) continue;
  const clean = route === '/' ? '' : `${route.replace(/^\/+|\/+$/g, '')}/`;
  sitemapUrls.push({
    loc: `${SITE_ORIGIN}/${clean}`,
    changefreq: FREQUENCIES[route] ?? 'monthly',
    priority: PRIORITIES[route] ?? '0.5',
  });
}
for (const release of releases) {
  if (release.isPrerelease) continue;
  sitemapUrls.push({
    loc: `${SITE_ORIGIN}/releases/${release.slug}/`,
    changefreq: 'monthly',
    priority: '0.6',
    lastmod: release.publishedAt.slice(0, 10),
  });
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (entry) =>
      `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n${
        entry.lastmod ? `    <lastmod>${entry.lastmod}</lastmod>\n` : ''
      }    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`,
  )
  .join('\n')}
</urlset>
`;
writeFileSync('dist/sitemap.xml', sitemap);

// ---------------------------------------------------------------------------
// 5. Atom feed for releases
// ---------------------------------------------------------------------------
const sortedReleases = [...releases].sort((a, b) =>
  b.publishedAt.localeCompare(a.publishedAt),
);
const feedUpdated =
  sortedReleases[0]?.publishedAt ?? releasesData.snapshotAt ?? new Date().toISOString();
const feedEntries = sortedReleases
  .map((release) => {
    const url = `${SITE_ORIGIN}/releases/${release.slug}/`;
    const enclosures = release.assets
      .map(
        (asset) =>
          `    <link rel="enclosure" href="${escapeXml(asset.downloadUrl)}" length="${asset.size}" type="${escapeXml(
            asset.contentType || 'application/octet-stream',
          )}" />`,
      )
      .join('\n');
    return `  <entry>
    <id>${escapeXml(url)}</id>
    <title>${escapeXml(release.title)}</title>
    <link rel="alternate" type="text/html" href="${escapeXml(url)}" />
${enclosures}
    <published>${escapeXml(release.publishedAt)}</published>
    <updated>${escapeXml(release.publishedAt)}</updated>
    <summary type="text">${escapeXml(
      release.notes || `Release assets for ${release.name}.`,
    )}</summary>
  </entry>`;
  })
  .join('\n');
const feed = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>AntherOS Releases</title>
  <subtitle>New builds, wallpapers and release assets from the AntherOS project.</subtitle>
  <link href="${SITE_ORIGIN}/releases.xml" rel="self" type="application/atom+xml" />
  <link href="${SITE_ORIGIN}/releases/" rel="alternate" type="text/html" />
  <id>${SITE_ORIGIN}/releases.xml</id>
  <updated>${escapeXml(feedUpdated)}</updated>
  <author>
    <name>AntherOS Technologies</name>
    <uri>${SITE_ORIGIN}/</uri>
  </author>
${feedEntries}
</feed>
`;
writeFileSync('dist/releases.xml', feed);

// ---------------------------------------------------------------------------
// 6. Inject hashed build assets into the service worker precache list
// ---------------------------------------------------------------------------
const assetsDir = 'dist/assets';
const buildAssets = existsSync(assetsDir)
  ? readdirSync(assetsDir)
      .filter((file) => /\.(?:js|css|woff2?|png|jpe?g|webp|avif|svg|ico)$/.test(file))
      .sort()
      .map((file) => `assets/${file}`)
  : [];
const swPath = 'dist/sw.js';
if (existsSync(swPath)) {
  const swSource = readFileSync(swPath, 'utf8');
  const marker = 'const BUILD_ASSETS = [];';
  if (!swSource.includes(marker)) {
    throw new Error('dist/sw.js is missing the BUILD_ASSETS placeholder');
  }
  writeFileSync(
    swPath,
    swSource.replace(marker, `const BUILD_ASSETS = ${JSON.stringify(buildAssets)};`),
  );
}

console.log(
  `dist/404.html written; ${written} static route HTML files generated; sitemap.xml and releases.xml written; JSON-LD (HowTo, FAQPage, BreadcrumbList, release) injected; ${buildAssets.length} assets injected into sw.js`,
);
