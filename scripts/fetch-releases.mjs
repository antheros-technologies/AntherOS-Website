// Build-time snapshot of AntherOS-Core GitHub releases.
// Writes src/data/releases.json, which powers the Releases page, release
// detail pages, the Atom feed, static route shells and the sitemap.
//
// Failure-tolerant like fetch-github.mjs: if GitHub is unreachable or rate
// limited, the existing snapshot is left untouched. Download counts and
// metadata are refreshed without discarding SHA-256 hashes we computed for
// identical assets, or human-written notes when a release body is empty.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'data', 'releases.json');
const REPO = 'antheros-technologies/AntherOS-Core';
const API = `https://api.github.com/repos/${REPO}/releases?per_page=20`;
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'antheros-website-build',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function fetchReleases() {
  const res = await fetch(API, { headers });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`GitHub API ${res.status} ${res.statusText} ${detail.slice(0, 200)}`);
  }
  return res.json();
}

async function main() {
  const raw = await fetchReleases();
  const previous = existsSync(OUT)
    ? JSON.parse(readFileSync(OUT, 'utf8'))
    : { releases: [] };
  const prevByTag = new Map((previous.releases ?? []).map((r) => [r.tag, r]));

  const releases = raw
    .filter((release) => !release.draft)
    .map((release) => {
      const prev = prevByTag.get(release.tag_name);
      const prevAssets = new Map((prev?.assets ?? []).map((a) => [a.name, a]));
      const assets = (release.assets ?? []).map((asset) => {
        const old = prevAssets.get(asset.name);
        const sameFile =
          old &&
          old.size === asset.size &&
          old.downloadUrl === asset.browser_download_url;
        return {
          name: asset.name,
          size: asset.size,
          downloadCount: asset.download_count,
          contentType: asset.content_type || 'application/octet-stream',
          downloadUrl: asset.browser_download_url,
          ...(sameFile && old.sha256 ? { sha256: old.sha256 } : {}),
        };
      });

      const body = (release.body || '').trim();
      return {
        tag: release.tag_name,
        slug: prev?.slug || release.tag_name,
        name: release.name || `Release ${release.tag_name}`,
        title: prev?.title || release.name || `AntherOS Release ${release.tag_name}`,
        publishedAt: release.published_at || release.created_at,
        htmlUrl: release.html_url,
        notes: body || prev?.notes || '',
        isPrerelease: Boolean(release.prerelease),
        assets,
      };
    });

  const next = {
    snapshotAt: new Date().toISOString(),
    repo: REPO,
    releases,
  };
  writeFileSync(OUT, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`releases.json written: ${releases.length} release(s)`);
}

main().catch((error) => {
  console.warn(`[fetch-releases] skipped (${error.message}). Keeping the existing snapshot.`);
});
