import { readFileSync } from 'node:fs';

/**
 * Small JSON loaders for e2e assertions. Reading from disk avoids needing
 * JSON import attributes, which Playwright's TS loader does not emit.
 */
export interface RouteMetaEntry {
  title: string;
  description: string;
  noindex?: boolean;
}

export interface ReleaseAssetFixture {
  name: string;
  size: number;
  downloadCount: number;
  contentType: string;
  downloadUrl: string;
  sha256?: string;
}

export interface ReleaseFixture {
  tag: string;
  slug: string;
  name: string;
  title: string;
  publishedAt: string;
  htmlUrl: string;
  notes: string;
  isPrerelease: boolean;
  assets: ReleaseAssetFixture[];
}

export interface ReleasesFixture {
  snapshotAt: string;
  repo: string;
  releases: ReleaseFixture[];
}

function readJson<T>(relativePath: string): T {
  return JSON.parse(
    readFileSync(new URL(relativePath, import.meta.url), 'utf8'),
  ) as T;
}

export const routeMeta = readJson<Record<string, RouteMetaEntry>>(
  '../../src/data/route-meta.json',
);

export const releasesData = readJson<ReleasesFixture>(
  '../../src/data/releases.json',
);
