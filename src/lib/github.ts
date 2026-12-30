/**
 * Fetches the owner's public GitHub footprint (personal repos + organisations)
 * from the public REST API, with a build-time snapshot as an instant fallback.
 *
 * The page renders the snapshot immediately, then silently refreshes from
 * GitHub in the visitor's browser — so it always reflects the latest state
 * without needing a token or a server. Unauthenticated calls are limited to
 * 60/hour per IP; a failure simply keeps the snapshot on screen.
 */

export type OwnerKind = 'user' | 'org';

export interface GithubOwner {
  login: string;
  kind: OwnerKind;
  name: string;
  description: string;
  avatarUrl: string;
  htmlUrl: string;
  followers: number;
  publicRepos: number;
}

export interface GithubRepo {
  id: number;
  name: string;
  fullName: string;
  ownerLogin: string;
  description: string;
  htmlUrl: string;
  homepage: string;
  language: string | null;
  topics: string[];
  stars: number;
  forks: number;
  watchers: number;
  fork: boolean;
  archived: boolean;
  sizeKb: number;
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  license: string | null;
}

export interface GithubSnapshot {
  generatedAt: string;
  owners: GithubOwner[];
  repos: GithubRepo[];
}

interface RawOwner {
  login: string;
  type?: string;
  name?: string | null;
  description?: string | null;
  avatar_url?: string;
  html_url?: string;
  followers?: number;
  public_repos?: number;
}

interface RawRepo {
  id: number;
  name: string;
  full_name: string;
  owner?: { login?: string };
  description?: string | null;
  html_url: string;
  homepage?: string | null;
  language?: string | null;
  topics?: string[];
  stargazers_count?: number;
  forks_count?: number;
  watchers_count?: number;
  fork?: boolean;
  archived?: boolean;
  size?: number;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  license?: { spdx_id?: string; name?: string } | null;
}

/** Logins shown on the page, in display order. */
export const OWNER_LOGINS = [
  'anagh9090',
  'antheros-technologies',
  'deelum-lang',
] as const;

const API_BASE = 'https://api.github.com';
const CACHE_KEY = 'antherGithubSnapshot:v1';
const REFRESH_AFTER_MS = 30 * 60 * 1000;

function normalizeOwner(raw: RawOwner): GithubOwner {
  return {
    login: raw.login,
    kind: raw.type === 'Organization' ? 'org' : 'user',
    name: raw.name ?? raw.login,
    description: raw.description ?? '',
    avatarUrl: raw.avatar_url ?? '',
    htmlUrl: raw.html_url ?? `https://github.com/${raw.login}`,
    followers: raw.followers ?? 0,
    publicRepos: raw.public_repos ?? 0,
  };
}

function normalizeRepo(raw: RawRepo, fallbackOwner: string): GithubRepo {
  const slash = raw.full_name.indexOf('/');
  return {
    id: raw.id,
    name: raw.name,
    fullName: raw.full_name,
    ownerLogin: raw.owner?.login ?? (slash > 0 ? raw.full_name.slice(0, slash) : fallbackOwner),
    description: raw.description ?? '',
    htmlUrl: raw.html_url,
    homepage: raw.homepage ?? '',
    language: raw.language ?? null,
    topics: raw.topics ?? [],
    stars: raw.stargazers_count ?? 0,
    forks: raw.forks_count ?? 0,
    watchers: raw.watchers_count ?? 0,
    fork: Boolean(raw.fork),
    archived: Boolean(raw.archived),
    sizeKb: raw.size ?? 0,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    pushedAt: raw.pushed_at,
    license: normalizeLicense(raw.license),
  };
}

/** GitHub reports `NOASSERTION` for detected-but-unclear licenses; show
 *  nothing instead of that machine-readable placeholder. */
function normalizeLicense(license: RawRepo['license']): string | null {
  const value = license?.spdx_id ?? license?.name ?? null;
  if (!value || value.toUpperCase() === 'NOASSERTION') return null;
  return value;
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    signal,
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return (await res.json()) as T;
}

/**
 * Parses a GitHub REST `Link` header ("<url>; rel=\"next\", ...") and returns
 * the URL for the requested rel, or null when it is absent.
 */
export function parseLinkHeader(header: string | null, rel: string): string | null {
  if (!header) return null;
  for (const part of header.split(',')) {
    const match = part.match(/<([^>]+)>;\s*rel="([^"]+)"/);
    if (match && match[2] === rel) return match[1];
  }
  return null;
}

async function fetchOwnerRepos(
  login: string,
  signal: AbortSignal,
): Promise<GithubRepo[]> {
  const repos: GithubRepo[] = [];
  let url: string | null = `${API_BASE}/users/${encodeURIComponent(login)}/repos?per_page=100&type=owner&sort=pushed&direction=desc`;
  // Follow the API's own pagination links instead of guessing page numbers,
  // and stop after 3 pages (300 repos per owner is far beyond current needs).
  for (let page = 0; page < 3 && url; page += 1) {
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
    const batch = (await res.json()) as RawRepo[];
    repos.push(...batch.map((repo) => normalizeRepo(repo, login)));
    url = parseLinkHeader(res.headers.get('link'), 'next');
  }
  return repos;
}

export async function fetchGithubSnapshot(
  signal: AbortSignal,
): Promise<GithubSnapshot> {
  const owners: GithubOwner[] = [];
  const repos: GithubRepo[] = [];

  for (const login of OWNER_LOGINS) {
    const [owner, ownerRepos] = await Promise.all([
      fetchJson<RawOwner>(
        `${API_BASE}/users/${encodeURIComponent(login)}`,
        signal,
      ),
      fetchOwnerRepos(login, signal),
    ]);
    owners.push(normalizeOwner(owner));
    repos.push(...ownerRepos);
  }

  return { generatedAt: new Date().toISOString(), owners, repos };
}

/** Read a still-fresh snapshot cached by a previous visit, if one exists. */
export function readCachedSnapshot(): GithubSnapshot | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GithubSnapshot;
    if (!parsed || !Array.isArray(parsed.repos)) return null;
    const age = Date.now() - new Date(parsed.generatedAt).getTime();
    return age >= 0 && age < REFRESH_AFTER_MS ? parsed : null;
  } catch {
    return null;
  }
}

export function cacheSnapshot(snapshot: GithubSnapshot): void {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    /* storage unavailable — the page still works without the cache */
  }
}

const LANGUAGE_COLORS: Record<string, string> = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Kotlin: '#A97BFF',
  Java: '#b07219',
  Rust: '#dea584',
  Dart: '#00B4AB',
  Shell: '#89e051',
  HTML: '#e34c26',
  CSS: '#663399',
  C: '#555555',
  'C++': '#f34b7d',
  'C#': '#178600',
  Go: '#00ADD8',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Lua: '#000080',
  Vue: '#41b883',
  Svelte: '#ff3e00',
};

/** GitHub-style language dot color, with a neutral fallback. */
export function languageColor(language: string | null): string {
  if (!language) return '#64748b';
  return LANGUAGE_COLORS[language] ?? '#64748b';
}

/**
 * GitHub avatars default to huge originals (often 700 KB+). Request the size
 * we actually render so cards stay light and LCP-friendly.
 */
export function sizedAvatarUrl(url: string, size: number): string {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('s', String(size));
    return parsed.toString();
  } catch {
    return url;
  }
}

export interface RepoLanguageShare {
  name: string;
  bytes: number;
  percent: number;
  color: string;
}

/**
 * Fetches one repository's language byte breakdown on demand (used by the
 * Lab detail drawer). Only one request is made when a visitor opens a repo,
 * keeping the shared unauthenticated GitHub API budget healthy.
 */
export async function fetchRepoLanguages(
  fullName: string,
  signal?: AbortSignal,
): Promise<RepoLanguageShare[]> {
  const url = `${API_BASE}/repos/${fullName
    .split('/')
    .map(encodeURIComponent)
    .join('/')}/languages`;
  const data = await fetchJson<Record<string, number>>(url, signal);
  const entries = Object.entries(data).filter(([, bytes]) => bytes > 0);
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (total === 0) return [];
  return entries
    .map(([name, bytes]) => ({
      name,
      bytes,
      percent: (bytes / total) * 100,
      color: languageColor(name),
    }))
    .sort((a, b) => b.bytes - a.bytes);
}

/** Formats a byte count as a compact human-readable size. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
