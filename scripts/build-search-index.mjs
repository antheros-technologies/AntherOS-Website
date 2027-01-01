// Builds the prebuilt site-wide search index used by the Ctrl+K palette.
// Sources are the same local data files that power the rendered pages:
//   - docs-content.json (sections, troubleshooting, FAQ)
//   - releases.json (real GitHub release snapshot)
//   - githubSnapshot.ts (Lab snapshot)
//   - wallpapers.json (PR-managed gallery manifest)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'data', 'search-index.json');

function readJson(relativePath, fallback) {
  const path = join(ROOT, relativePath);
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, 'utf8'));
}

function readGithubSnapshot() {
  const path = join(ROOT, 'src', 'data', 'githubSnapshot.ts');
  if (!existsSync(path)) return { owners: [], repos: [] };
  const source = readFileSync(path, 'utf8');
  const match = source.match(/export const GITHUB_SNAPSHOT: GithubSnapshot = (\{[\s\S]*?\});/);
  if (!match) return { owners: [], repos: [] };
  try {
    return JSON.parse(match[1]);
  } catch {
    return { owners: [], repos: [] };
  }
}

const docs = readJson('src/data/docs-content.json', {
  sections: [],
  troubleshooting: [],
  faq: [],
});
const releases = readJson('src/data/releases.json', { releases: [] });
const github = readGithubSnapshot();
const wallpapers = readJson('src/data/wallpapers.json', { wallpapers: [] });

const entries = [];

for (const section of docs.sections ?? []) {
  entries.push({
    id: `docs:${section.id}`,
    type: 'docs',
    label: section.title,
    hint: `Docs · ${section.eyebrow}`,
    url: `/docs#${section.id}`,
    keywords: [section.eyebrow, section.keywords].filter(Boolean).join(' '),
  });
}

for (const item of docs.troubleshooting ?? []) {
  entries.push({
    id: `docs:troubleshooting:${item.id}`,
    type: 'docs',
    label: item.problem,
    hint: 'Docs · Troubleshooting',
    url: '/docs#troubleshooting',
    keywords: `${item.fix} troubleshooting fix error ${item.command ?? ''}`,
  });
}

(docs.faq ?? []).forEach((item, index) => {
  entries.push({
    id: `docs:faq:${index}`,
    type: 'docs',
    label: item.q,
    hint: 'Docs · FAQ',
    url: '/docs#faq',
    keywords: `${item.a} faq question answer`,
  });
});

for (const release of releases.releases ?? []) {
  const assets = (release.assets ?? [])
    .map((asset) => `${asset.name} sha256 checksum download`)
    .join(' ');
  entries.push({
    id: `release:${release.slug}`,
    type: 'release',
    label: release.title,
    hint: `Release ${release.tag} · ${(release.assets ?? []).length} asset${
      (release.assets ?? []).length === 1 ? '' : 's'
    }`,
    url: `/releases/${release.slug}`,
    keywords: [release.tag, release.name, release.notes, assets].filter(Boolean).join(' '),
  });
}

for (const repo of github.repos ?? []) {
  entries.push({
    id: `lab:${repo.fullName}`,
    type: 'lab',
    label: repo.name,
    hint: `Lab · ${repo.ownerLogin}${repo.language ? ` · ${repo.language}` : ''}`,
    url: `/lab?repo=${encodeURIComponent(repo.fullName)}`,
    keywords: [
      repo.fullName,
      repo.ownerLogin,
      repo.description,
      repo.language,
      ...(repo.topics ?? []),
      repo.fork ? 'fork' : '',
      repo.archived ? 'archived' : '',
    ]
      .filter(Boolean)
      .join(' '),
  });
}

for (const wallpaper of wallpapers.wallpapers ?? []) {
  entries.push({
    id: `wallpaper:${wallpaper.id}`,
    type: 'wallpaper',
    label: wallpaper.title,
    hint: `Wallpapers · ${wallpaper.resolution}`,
    url: `/wallpapers#${wallpaper.id}`,
    keywords: [wallpaper.author, wallpaper.accent, ...(wallpaper.tags ?? []), wallpaper.alt]
      .filter(Boolean)
      .join(' '),
  });
}

const contributeSections = [
  {
    id: 'ways',
    label: 'Ways to help',
    hint: 'Contribute · Entry points',
    keywords:
      'contribute contribution help pull request pr issue github wallpaper docs website core local development',
  },
  {
    id: 'wallpapers',
    label: 'Add a community wallpaper',
    hint: 'Contribute · Gallery submissions',
    keywords:
      'wallpaper wallpapers community submit submission webp manifest src/data/wallpapers.json public/wallpapers pull request',
  },
  {
    id: 'local-dev',
    label: 'Run the site locally',
    hint: 'Contribute · Development',
    keywords:
      'local development npm install npm run dev preview vite static checks playwright tests',
  },
  {
    id: 'checklist',
    label: 'Pull request checklist',
    hint: 'Contribute · Before you open a PR',
    keywords:
      'pull request checklist pr review real data accessibility reduced motion linux tests lint',
  },
  {
    id: 'contact',
    label: 'Questions before opening a PR',
    hint: 'Contribute · Need a hand?',
    keywords:
      'questions issue contact contribute help support install guide',
  },
];

for (const section of contributeSections) {
  entries.push({
    id: `contribute:${section.id}`,
    type: 'contribute',
    label: section.label,
    hint: section.hint,
    url: `/contribute#${section.id}`,
    keywords: section.keywords,
  });
}

const payload = {
  generatedAt: new Date().toISOString(),
  entries,
};
writeFileSync(OUT, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`search-index.json written: ${entries.length} entries`);
