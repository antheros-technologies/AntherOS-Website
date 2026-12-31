import { useEffect, useMemo, useState } from 'react';
import snapshotData from '../data/releases.json';
import historyData from '../data/release-history.json';

export interface ReleaseAsset {
  name: string;
  size: number;
  downloadCount: number;
  contentType: string;
  downloadUrl: string;
  sha256?: string;
}

export interface CoreRelease {
  tag: string;
  slug: string;
  name: string;
  title: string;
  publishedAt: string;
  htmlUrl: string;
  notes: string;
  isPrerelease: boolean;
  assets: ReleaseAsset[];
}

export interface ReleasesSnapshot {
  snapshotAt: string;
  repo: string;
  releases: CoreRelease[];
}

export interface ReleaseHistoryObservation {
  observedAt: string;
  totalDownloads: number;
  releases: Array<{
    tag: string;
    downloads: number;
    assets: Record<string, number>;
  }>;
}

export interface ReleaseHistoryData {
  note: string;
  observations: ReleaseHistoryObservation[];
}

export const RELEASES_SNAPSHOT = snapshotData as ReleasesSnapshot;
export const RELEASE_HISTORY = historyData as ReleaseHistoryData;

const REPO = 'antheros-technologies/AntherOS-Core';
const API_URL = `https://api.github.com/repos/${REPO}/releases?per_page=20`;
const CACHE_KEY = 'antherCoreReleases:v1';
const CACHE_TTL_MS = 30 * 60 * 1000;

interface RawReleaseAsset {
  name: string;
  size: number;
  download_count: number;
  content_type?: string;
  browser_download_url: string;
}

interface RawRelease {
  tag_name: string;
  name?: string | null;
  published_at?: string | null;
  created_at: string;
  html_url: string;
  body?: string | null;
  prerelease?: boolean;
  draft?: boolean;
  assets?: RawReleaseAsset[];
}

function normalizeRelease(raw: RawRelease): CoreRelease {
  const previous = findRelease(raw.tag_name);
  const previousAssets = new Map(
    (previous?.assets ?? []).map((asset) => [asset.name, asset]),
  );
  const assets = (raw.assets ?? []).map((asset) => {
    const old = previousAssets.get(asset.name);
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
  const body = (raw.body ?? '').trim();
  return {
    tag: raw.tag_name,
    slug: previous?.slug || raw.tag_name,
    name: raw.name || `Release ${raw.tag_name}`,
    title: previous?.title || raw.name || `AntherOS Release ${raw.tag_name}`,
    publishedAt: raw.published_at || raw.created_at,
    htmlUrl: raw.html_url,
    notes: body || previous?.notes || '',
    isPrerelease: Boolean(raw.prerelease),
    assets,
  };
}

/** Find a release by slug or tag (case-insensitive). */
export function findRelease(id: string | undefined | null): CoreRelease | undefined {
  if (!id) return undefined;
  const needle = id.toLowerCase();
  return RELEASES_SNAPSHOT.releases.find(
    (release) =>
      release.slug.toLowerCase() === needle || release.tag.toLowerCase() === needle,
  );
}

export function totalDownloads(releases: CoreRelease[]): number {
  return releases.reduce(
    (sum, release) =>
      sum + release.assets.reduce((assetSum, asset) => assetSum + asset.downloadCount, 0),
    0,
  );
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatReleaseDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

interface CachedReleases {
  fetchedAt: string;
  releases: CoreRelease[];
}

function readCachedReleases(): CachedReleases | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedReleases;
    if (!parsed || !Array.isArray(parsed.releases)) return null;
    const age = Date.now() - new Date(parsed.fetchedAt).getTime();
    if (!(age >= 0 && age < CACHE_TTL_MS)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function cacheReleases(releases: CoreRelease[]): void {
  try {
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ fetchedAt: new Date().toISOString(), releases }),
    );
  } catch {
    /* storage unavailable — live data still renders for this visit */
  }
}

export async function fetchCoreReleases(signal?: AbortSignal): Promise<CoreRelease[]> {
  const res = await fetch(API_URL, {
    signal,
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const raw = (await res.json()) as RawRelease[];
  return raw
    .filter((release) => !release.draft)
    .map(normalizeRelease);
}

/**
 * Returns the release channel snapshot instantly, then refreshes it live
 * from the GitHub API (cached per browser session for 30 minutes). A failed
 * refresh silently keeps the build-time snapshot on screen.
 */
export function useCoreReleases() {
  const cached = useMemo(() => readCachedReleases(), []);
  const [releases, setReleases] = useState<CoreRelease[]>(
    () => cached?.releases ?? RELEASES_SNAPSHOT.releases,
  );
  const [live, setLive] = useState(() => cached !== null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (cached) return undefined;
    const controller = new AbortController();
    fetchCoreReleases(controller.signal)
      .then((fresh) => {
        if (controller.signal.aborted) return;
        setReleases(fresh);
        setLive(true);
        setFailed(false);
        cacheReleases(fresh);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [cached]);

  const latest = releases[0] ?? null;
  return {
    releases,
    latest,
    live,
    failed,
    snapshotAt: RELEASES_SNAPSHOT.snapshotAt,
    downloads: totalDownloads(releases),
  };
}
