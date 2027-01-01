import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import RepoDetailDrawer from '../components/RepoDetailDrawer';
import SpotlightCard from '../components/SpotlightCard/SpotlightCard';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import {
  BookmarkFilledIcon,
  BookmarkIcon,
  ChevronDownIcon,
  CopyIcon,
  ForkIcon,
  GithubIcon,
  LayersIcon,
  RefreshIcon,
  SearchIcon,
  StarIcon,
  UsersIcon,
} from '../components/ui/icons';
import { copyToClipboard } from '../lib/browser-actions';
import { useBookmarks } from '../lib/bookmarks';
import { SPOTLIGHT_STYLE } from '../data/contributors';
import { GITHUB_SNAPSHOT } from '../data/githubSnapshot';
import { dispatchToast } from '../lib/toast';
import {
  cacheSnapshot,
  fetchGithubSnapshot,
  languageColor,
  readCachedSnapshot,
  sizedAvatarUrl,
  type GithubOwner,
  type GithubRepo,
  type GithubSnapshot,
} from '../lib/github';

type SortKey = 'recent' | 'stars' | 'name' | 'size';
type OwnerFilter = 'all' | string;

const toneForOwner = (login: string) => {
  if (login === 'antheros-technologies') return 'cyan' as const;
  if (login === 'deelum-lang') return 'purple' as const;
  return 'teal' as const;
};

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const timeAgo = (iso: string) => {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const diff = Date.now() - then;
  const day = 86_400_000;
  if (diff < day) return 'today';
  if (diff < day * 2) return 'yesterday';
  if (diff < day * 30) return `${Math.floor(diff / day)}d ago`;
  if (diff < day * 365) return `${Math.floor(diff / (day * 30))}mo ago`;
  return `${Math.floor(diff / (day * 365))}y ago`;
};

const fmtSize = (kb: number) => {
  if (!kb) return '0 KB';
  if (kb < 1024) return `${kb} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
};

const fmtCount = (n: number) => n.toLocaleString();

function OwnerCard({ owner, repos }: { owner: GithubOwner; repos: GithubRepo[] }) {
  const tone = toneForOwner(owner.login);
  const langs = new Set(repos.map((r) => r.language).filter(Boolean)).size;
  return (
    <HudPanel tone={tone} innerClassName="p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex items-start gap-4">
        <a
          href={owner.htmlUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`${owner.name} on GitHub (opens in a new tab)`}
          className="shrink-0 rounded-full ring-1 ring-white/10 ring-offset-0 transition hover:ring-cyan-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <img
            src={sizedAvatarUrl(owner.avatarUrl, 112)}
            alt=""
            width={56}
            height={56}
            loading="lazy"
            decoding="async"
            className="h-14 w-14 rounded-full object-cover bg-neutral-900"
          />
        </a>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <HudBadge tone={tone} dot={false}>
              {owner.kind === 'org' ? 'Organization' : 'Developer'}
            </HudBadge>
            <span className="mono-text text-[10px] uppercase tracking-[0.16em] text-slate-400">
              @{owner.login}
            </span>
          </div>
          <h3 className="mt-1.5 text-lg font-bold text-white leading-tight">{owner.name}</h3>
          {owner.description && (
            <p className="mt-1 text-sm text-slate-400 leading-relaxed line-clamp-3">
              {owner.description}
            </p>
          )}
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="hud-chip flex flex-col justify-center py-2" data-tone={tone}>
          <dt className="order-2 mono-text text-[9px] uppercase tracking-[0.14em] text-slate-400">
            Repos
          </dt>
          <dd className="order-1 text-base font-bold text-white">{repos.length}</dd>
        </div>
        <div className="hud-chip flex flex-col justify-center py-2" data-tone={tone}>
          <dt className="order-2 mono-text text-[9px] uppercase tracking-[0.14em] text-slate-400">
            Followers
          </dt>
          <dd className="order-1 text-base font-bold text-white">{fmtCount(owner.followers)}</dd>
        </div>
        <div className="hud-chip flex flex-col justify-center py-2" data-tone={tone}>
          <dt className="order-2 mono-text text-[9px] uppercase tracking-[0.14em] text-slate-400">
            Languages
          </dt>
          <dd className="order-1 text-base font-bold text-white">{langs}</dd>
        </div>
      </dl>
      <HudButton
        href={owner.htmlUrl}
        variant="secondary"
        size="sm"
        arrow="external"
        className="mt-auto w-full"
      >
        View on GitHub
      </HudButton>
    </HudPanel>
  );
}

function RepoCard({
  repo,
  onOpen,
  bookmarked,
  onToggleBookmark,
  compareRole,
  onToggleCompare,
}: {
  repo: GithubRepo;
  onOpen: (repo: GithubRepo) => void;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  compareRole: 'none' | 'a' | 'b';
  onToggleCompare: () => void;
}) {
  const tone = toneForOwner(repo.ownerLogin);
  return (
    <SpotlightCard
      {...SPOTLIGHT_STYLE}
      spotlightColor="34, 211, 238"
      className="h-full p-5 sm:p-6 flex flex-col gap-3"
      role="article"
      aria-label={`${repo.fullName}${repo.fork ? ', fork' : ''}`}
      data-repo-card
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="mono-text text-[10px] uppercase tracking-[0.16em] text-slate-400 truncate">
            {repo.ownerLogin}
            <span className="text-cyan-500/70"> / </span>
          </p>
          <h3 className="text-lg font-bold text-white leading-tight break-words">
            <button
              type="button"
              onClick={() => onOpen(repo)}
              className="text-left transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:text-cyan-300 focus-visible:underline decoration-cyan-400/60 underline-offset-4"
              aria-label={`Open details for ${repo.fullName}`}
            >
              {repo.name}
            </button>
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {repo.fork && (
            <HudBadge tone="amber" dot={false}>
              Fork
            </HudBadge>
          )}
          {repo.archived && (
            <HudBadge tone="red" dot={false}>
              Archived
            </HudBadge>
          )}
          <button
            type="button"
            aria-pressed={bookmarked}
            aria-label={
              bookmarked
                ? `Remove bookmark from ${repo.fullName}`
                : `Bookmark ${repo.fullName}`
            }
            data-bookmark-toggle={repo.fullName}
            onClick={onToggleBookmark}
            className="hud-icon-btn hud-icon-btn--sm"
          >
            {bookmarked ? (
              <BookmarkFilledIcon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <BookmarkIcon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <p className="text-sm text-slate-400 leading-relaxed line-clamp-3 min-h-[3.75rem]">
        {repo.description || 'No description provided yet.'}
      </p>

      {repo.topics.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Topics">
          {repo.topics.slice(0, 5).map((topic) => (
            <li key={topic} className="hud-chip" data-tone={tone}>
              {topic}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-2 border-t border-neutral-900/70">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
          {repo.language && (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: languageColor(repo.language) }}
              />
              {repo.language}
            </span>
          )}
          <span className="inline-flex items-center gap-1" title="Stars">
            <StarIcon className="h-3.5 w-3.5 text-amber-300/90" aria-hidden="true" />
            {fmtCount(repo.stars)}
          </span>
          <span className="inline-flex items-center gap-1" title="Forks">
            <ForkIcon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {fmtCount(repo.forks)}
          </span>
          <span title="Repository size">{fmtSize(repo.sizeKb)}</span>
          <span className="mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400">
            {timeAgo(repo.pushedAt)}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <HudButton
            type="button"
            variant="secondary"
            size="sm"
            arrow="right"
            onClick={() => onOpen(repo)}
          >
            Details
          </HudButton>
          <button
            type="button"
            aria-pressed={compareRole !== 'none'}
            aria-label={`Compare ${repo.fullName}`}
            data-compare-toggle={repo.fullName}
            onClick={onToggleCompare}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
              compareRole !== 'none'
                ? 'border-cyan-400/60 bg-cyan-400/15 text-white'
                : 'border-neutral-800 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200'
            }`}
          >
            <LayersIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {compareRole === 'a' ? 'Compare A' : compareRole === 'b' ? 'Compare B' : 'Compare'}
          </button>
          <HudButton href={repo.htmlUrl} variant="ghost" size="sm" arrow="external">
            Repository
          </HudButton>
          {repo.homepage && (
            <HudButton href={repo.homepage} variant="ghost" size="sm" arrow="external">
              Live site
            </HudButton>
          )}
          {repo.license && (
            <span className="ml-auto mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400">
              {repo.license}
            </span>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}

function StatStrip({ snapshot }: { snapshot: GithubSnapshot }) {
  const repos = snapshot.repos;
  const originals = repos.filter((r) => !r.fork);
  const languages = new Set(originals.map((r) => r.language).filter(Boolean)).size;
  const stars = repos.reduce((sum, r) => sum + r.stars, 0);
  const forksTotal = repos.reduce((sum, r) => sum + r.forks, 0);
  const latest = [...repos].sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))[0];

  const stats = [
    { label: 'Original repos', value: String(originals.length) },
    { label: 'Languages', value: String(languages) },
    { label: 'Stars earned', value: fmtCount(stars) },
    { label: 'Forks received', value: fmtCount(forksTotal) },
    {
      label: 'Latest push',
      value: latest ? `${latest.name} · ${timeAgo(latest.pushedAt)}` : '—',
      small: true,
    },
  ];

  return (
    <HudPanel tone="cyan" className="mb-8" innerClassName="p-4 sm:p-5">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="GitHub totals">
        {stats.map((stat) => (
          <div key={stat.label} className="text-center px-2 py-1">
            <dt className="mono-text text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-slate-400">
              {stat.label}
            </dt>
            <dd
              className={`mt-1 font-extrabold text-cyan-300 ${
                stat.small ? 'text-sm sm:text-base leading-snug' : 'text-xl sm:text-2xl'
              }`}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </HudPanel>
  );
}

function pickFeatured(repos: GithubRepo[]): GithubRepo[] {
  const originals = repos.filter(
    (r) => !r.fork && !r.archived && r.name !== '.github',
  );
  const byRecent = (a: GithubRepo, b: GithubRepo) =>
    b.pushedAt.localeCompare(a.pushedAt);
  const featured = [...originals]
    .filter((r) => r.ownerLogin === 'antheros-technologies')
    .sort((a, b) => b.stars - a.stars || byRecent(a, b))
    .slice(0, 3);
  const seen = new Set(featured.map((r) => r.id));
  for (const repo of [...originals].sort(
    (a, b) => b.stars - a.stars || byRecent(a, b),
  )) {
    if (featured.length >= 3) break;
    if (seen.has(repo.id)) continue;
    featured.push(repo);
    seen.add(repo.id);
  }
  return featured;
}

function FeaturedProjects({
  repos,
  onOpen,
  isBookmarked,
  onToggleBookmark,
}: {
  repos: GithubRepo[];
  onOpen: (repo: GithubRepo) => void;
  isBookmarked: (fullName: string) => boolean;
  onToggleBookmark: (repo: GithubRepo) => void;
}) {
  if (!repos.length) return null;
  return (
    <section aria-labelledby="featured-heading" className="mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="featured-heading"
            className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white"
          >
            <StarIcon className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Pinned &amp; featured
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Core AntherOS repositories and stand-out projects from the lab.
          </p>
        </div>
        <span className="mono-text text-[10px] uppercase tracking-[0.16em] text-cyan-300/70">
          Maintainer picks
        </span>
      </div>
      <ul className="grid list-none grid-cols-1 gap-4 p-0 m-0 md:grid-cols-3">
        {repos.map((repo) => {
          const tone = toneForOwner(repo.ownerLogin);
          return (
            <li key={repo.id} className="h-full">
              <article
                className="hud-frame flex h-full flex-col gap-3 rounded-xl border border-neutral-900 bg-neutral-950/50 p-4 sm:p-5"
                data-featured-repo={repo.fullName}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400 truncate">
                      {repo.ownerLogin}
                    </p>
                    <h3 className="mt-0.5 truncate text-base font-bold text-white">
                      <button
                        type="button"
                        onClick={() => onOpen(repo)}
                        className="text-left transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:text-cyan-300 focus-visible:underline decoration-cyan-400/60 underline-offset-4"
                        aria-label={`Open details for ${repo.fullName}`}
                      >
                        {repo.name}
                      </button>
                    </h3>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={isBookmarked(repo.fullName)}
                      aria-label={
                        isBookmarked(repo.fullName)
                          ? `Remove bookmark from ${repo.fullName}`
                          : `Bookmark ${repo.fullName}`
                      }
                      data-featured-bookmark={repo.fullName}
                      onClick={() => onToggleBookmark(repo)}
                      className="hud-icon-btn hud-icon-btn--sm"
                    >
                      {isBookmarked(repo.fullName) ? (
                        <BookmarkFilledIcon className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <BookmarkIcon className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                    <HudBadge tone={tone} dot={false}>
                      Featured
                    </HudBadge>
                  </div>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed line-clamp-2 min-h-[2.6rem]">
                  {repo.description || 'No description provided yet.'}
                </p>
                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  {repo.language && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: languageColor(repo.language) }}
                      />
                      {repo.language}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1" title="Stars">
                    <StarIcon className="h-3.5 w-3.5 text-amber-300/90" aria-hidden="true" />
                    {fmtCount(repo.stars)}
                  </span>
                  <span className="mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400">
                    {timeAgo(repo.pushedAt)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <HudButton
                    type="button"
                    variant="primary"
                    size="sm"
                    arrow="right"
                    onClick={() => onOpen(repo)}
                  >
                    Inspect
                  </HudButton>
                  <HudButton
                    href={repo.htmlUrl}
                    variant="ghost"
                    size="sm"
                    arrow="external"
                  >
                    GitHub
                  </HudButton>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OrgTotals({
  owners,
  repos,
}: {
  owners: GithubOwner[];
  repos: GithubRepo[];
}) {
  const rows = owners.map((owner) => {
    const owned = repos.filter((repo) => repo.ownerLogin === owner.login);
    return {
      owner,
      total: owned.length,
      originals: owned.filter((repo) => !repo.fork).length,
      languages: new Set(owned.map((repo) => repo.language).filter(Boolean)).size,
      stars: owned.reduce((sum, repo) => sum + repo.stars, 0),
      forks: owned.reduce((sum, repo) => sum + repo.forks, 0),
      sizeKb: owned.reduce((sum, repo) => sum + repo.sizeKb, 0),
    };
  });

  return (
    <section aria-labelledby="org-totals-heading" className="mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="org-totals-heading"
            className="text-xl font-extrabold tracking-tight text-white"
          >
            Account &amp; organisation totals
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Aggregated across every repository GitHub returns for each account.
          </p>
        </div>
        <span className="mono-text text-[10px] uppercase tracking-[0.16em] text-cyan-300/70">
          Live snapshot
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {rows.map((row) => (
          <article
            key={row.owner.login}
            data-org-totals={row.owner.login}
            className="hud-frame rounded-xl border border-neutral-900 bg-neutral-950/50 p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">@{row.owner.login}</h3>
              <HudBadge tone={toneForOwner(row.owner.login)} dot={false}>
                {row.owner.kind === 'org' ? 'Org' : 'Developer'}
              </HudBadge>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                { label: 'Repos', value: String(row.total), attr: 'repos' },
                { label: 'Originals', value: String(row.originals), attr: 'originals' },
                { label: 'Languages', value: String(row.languages), attr: 'languages' },
                { label: 'Stars', value: fmtCount(row.stars), attr: 'stars' },
                { label: 'Forks', value: fmtCount(row.forks), attr: 'forks' },
                { label: 'Size', value: fmtSize(row.sizeKb), attr: 'size' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-neutral-900/70 bg-neutral-950/40 px-2 py-2"
                >
                  <dt className="mono-text text-[9px] uppercase tracking-[0.14em] text-slate-400">
                    {item.label}
                  </dt>
                  <dd
                    data-org-total={item.attr}
                    className="mt-0.5 text-sm font-bold text-white"
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}

const COMPARE_ROWS: Array<{ label: string; value: (repo: GithubRepo) => string }> = [
  { label: 'Owner', value: (repo) => repo.ownerLogin },
  {
    label: 'Type',
    value: (repo) => (repo.archived ? 'Archived' : repo.fork ? 'Fork' : 'Original'),
  },
  { label: 'Primary language', value: (repo) => repo.language ?? 'Not detected' },
  { label: 'Stars', value: (repo) => fmtCount(repo.stars) },
  { label: 'Forks', value: (repo) => fmtCount(repo.forks) },
  { label: 'Watchers', value: (repo) => fmtCount(repo.watchers) },
  { label: 'Size', value: (repo) => fmtSize(repo.sizeKb) },
  { label: 'License', value: (repo) => repo.license ?? 'Not specified' },
  { label: 'Last push', value: (repo) => fmtDate(repo.pushedAt) },
  { label: 'Created', value: (repo) => fmtDate(repo.createdAt) },
  {
    label: 'Topics',
    value: (repo) => (repo.topics.length ? repo.topics.slice(0, 4).join(', ') : '—'),
  },
  { label: 'Homepage', value: (repo) => repo.homepage || '—' },
];

function ComparePanel({
  repos,
  compareA,
  compareB,
  onChangeA,
  onChangeB,
  onClear,
  onCopyLink,
}: {
  repos: GithubRepo[];
  compareA: string;
  compareB: string;
  onChangeA: (value: string) => void;
  onChangeB: (value: string) => void;
  onClear: () => void;
  onCopyLink: () => void;
}) {
  const sorted = useMemo(
    () => [...repos].sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [repos],
  );
  const repoA = repos.find((repo) => repo.fullName === compareA) ?? null;
  const repoB = repos.find((repo) => repo.fullName === compareB) ?? null;

  return (
    <section
      id="compare"
      aria-labelledby="compare-heading"
      data-compare-panel
      className="hud-frame mb-8 rounded-xl border border-neutral-900 bg-neutral-950/60 p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="compare-heading"
            className="text-lg font-extrabold tracking-tight text-white"
          >
            Compare repositories
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Pick two repositories for a side-by-side metric table, or use the Compare button
            on any repo card. The selection is stored in the URL so it can be shared.
          </p>
        </div>
        {(compareA || compareB) && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCopyLink}
              data-copy-compare-link
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 px-2.5 py-1.5 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <CopyIcon className="h-3 w-3" aria-hidden="true" />
              Copy comparison link
            </button>
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg border border-neutral-800 px-2.5 py-1.5 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Clear comparison
            </button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="compare-repo-a"
            className="mono-text mb-1.5 block text-[10px] uppercase tracking-[0.18em] text-slate-400"
          >
            Repository A
          </label>
          <div className="relative">
            <select
              id="compare-repo-a"
              value={compareA}
              onChange={(event) => onChangeA(event.target.value)}
              className={selectClass}
            >
              <option value="">Select repository…</option>
              {sorted.map((repo) => (
                <option key={repo.id} value={repo.fullName}>
                  {repo.fullName}
                </option>
              ))}
            </select>
            <ChevronDownIcon
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="compare-repo-b"
            className="mono-text mb-1.5 block text-[10px] uppercase tracking-[0.18em] text-slate-400"
          >
            Repository B
          </label>
          <div className="relative">
            <select
              id="compare-repo-b"
              value={compareB}
              onChange={(event) => onChangeB(event.target.value)}
              className={selectClass}
            >
              <option value="">Select repository…</option>
              {sorted.map((repo) => (
                <option key={repo.id} value={repo.fullName}>
                  {repo.fullName}
                </option>
              ))}
            </select>
            <ChevronDownIcon
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
      {repoA && repoB ? (
        <div className="mt-5 overflow-x-auto">
          <table
            data-compare-table
            className="w-full min-w-[32rem] border-collapse text-left text-xs"
          >
            <caption className="sr-only">
              Side-by-side comparison of {repoA.fullName} and {repoB.fullName}
            </caption>
            <thead>
              <tr className="border-b border-neutral-800">
                <th
                  scope="col"
                  className="py-2 pr-3 mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400"
                >
                  Metric
                </th>
                <th scope="col" className="py-2 pr-3 text-sm font-bold text-white">
                  {repoA.fullName}
                </th>
                <th scope="col" className="py-2 text-sm font-bold text-white">
                  {repoB.fullName}
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.label} className="border-b border-neutral-900/70 last:border-b-0">
                  <th scope="row" className="py-2 pr-3 font-medium text-slate-400">
                    {row.label}
                  </th>
                  <td className="break-words py-2 pr-3 text-slate-200">{row.value(repoA)}</td>
                  <td className="break-words py-2 text-slate-200">{row.value(repoB)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 rounded-lg border border-neutral-900 bg-neutral-950/40 px-3 py-2.5 text-xs text-slate-400">
          Select two repositories to compare size, stars, forks, language, license and dates
          side by side.
        </p>
      )}
    </section>
  );
}

function LanguageMix({ repos }: { repos: GithubRepo[] }) {
  const stats = useMemo(() => {
    const originals = repos.filter((r) => !r.fork && r.language);
    const counts = new Map<string, number>();
    for (const repo of originals) {
      const language = repo.language as string;
      counts.set(language, (counts.get(language) ?? 0) + 1);
    }
    const total = originals.length;
    const sorted = [...counts.entries()]
      .map(([name, count]) => ({
        name,
        count,
        percent: total ? (count / total) * 100 : 0,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const items = sorted.slice(0, 6);
    const rest = sorted.slice(6).reduce((sum, item) => sum + item.count, 0);
    if (rest > 0) {
      items.push({
        name: 'Other',
        count: rest,
        percent: total ? (rest / total) * 100 : 0,
      });
    }
    return { items, total };
  }, [repos]);

  return (
    <HudPanel tone="purple" innerClassName="p-5 sm:p-6 h-full">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-white">Language mix</h2>
        <span className="mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400">
          {stats.total} original repos
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-400">
        By primary language across original repositories.
      </p>
      {stats.items.length > 0 ? (
        <>
          <div
            className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-900"
            aria-hidden="true"
          >
            {stats.items.map((item) => (
              <span
                key={item.name}
                style={{
                  width: `${Math.max(item.percent, 0.5)}%`,
                  backgroundColor: languageColor(item.name === 'Other' ? null : item.name),
                }}
              />
            ))}
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            {stats.items.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-900/70 bg-neutral-950/40 px-2.5 py-1.5"
              >
                <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-200">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: languageColor(item.name === 'Other' ? null : item.name),
                    }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="mono-text shrink-0 text-[10px] text-slate-400">
                  {item.count} · {Math.round(item.percent)}%
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-4 text-sm text-slate-400">No language data available.</p>
      )}
    </HudPanel>
  );
}

function ActivityGraph({ repos }: { repos: GithubRepo[] }) {
  const activity = useMemo(() => {
    const now = new Date();
    const months: {
      key: string;
      label: string;
      fullLabel: string;
      count: number;
    }[] = [];
    const index = new Map<string, number>();
    for (let i = 11; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      index.set(key, months.length);
      months.push({
        key,
        label: date.toLocaleDateString(undefined, { month: 'short' }),
        fullLabel: date.toLocaleDateString(undefined, {
          month: 'long',
          year: 'numeric',
        }),
        count: 0,
      });
    }
    for (const repo of repos) {
      if (repo.fork) continue;
      const pushed = new Date(repo.pushedAt);
      if (Number.isNaN(pushed.getTime())) continue;
      const idx = index.get(`${pushed.getFullYear()}-${pushed.getMonth()}`);
      if (idx !== undefined) months[idx].count += 1;
    }
    const total = months.reduce((sum, month) => sum + month.count, 0);
    const max = Math.max(1, ...months.map((month) => month.count));
    const peak = months.reduce(
      (best, month) => (month.count > best.count ? month : best),
      months[0],
    );
    return { months, total, max, peak };
  }, [repos]);

  const summary = `${activity.total} original repositories were last pushed in the past 12 months. Peak ${activity.peak.fullLabel} with ${activity.peak.count}.`;

  return (
    <HudPanel tone="cyan" innerClassName="p-5 sm:p-6 h-full">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-white">Activity graph</h2>
        <span className="mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400">
          Last 12 months
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-400">
        Original repos grouped by their most recent push.{' '}
        {activity.total} push{activity.total === 1 ? '' : 'es'} in range.
      </p>
      <div className="mt-5" role="img" aria-label={summary}>
        <div className="flex h-24 items-end gap-1.5">
          {activity.months.map((month) => {
            const height =
              month.count > 0
                ? Math.max(14, Math.round((month.count / activity.max) * 100))
                : 4;
            return (
              <div
                key={month.key}
                className="flex h-full flex-1 flex-col justify-end"
                title={`${month.fullLabel}: ${month.count} repo${month.count === 1 ? '' : 's'}`}
              >
                <span
                  data-activity-bar={month.count}
                  className={`w-full rounded-t-sm ${
                    month.count > 0 ? 'bg-cyan-400/80' : 'bg-neutral-800'
                  }`}
                  style={{ height: `${height}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-1.5" aria-hidden="true">
          {activity.months.map((month, i) => (
            <span
              key={month.key}
              className="flex-1 text-center mono-text text-[9px] uppercase text-slate-400"
            >
              {i % 2 === 0 ? month.label : '\u00A0'}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-4 text-[11px] text-slate-400 leading-relaxed">
        GitHub's public API exposes only the last push per repository, so each repo
        contributes once to the month it was most recently updated.
      </p>
    </HudPanel>
  );
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'recent', label: 'Recently updated' },
  { value: 'stars', label: 'Most stars' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'size', label: 'Largest size' },
];

const selectClass =
  'w-full appearance-none rounded-lg border border-neutral-800 bg-neutral-950/70 px-3 py-2.5 pr-9 text-sm text-slate-200 outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/40';

export default function Lab() {
  // Start from a still-fresh cached snapshot if this browser visited recently,
  // otherwise the build-time snapshot. The live fetch below replaces either.
  const [snapshot, setSnapshot] = useState<GithubSnapshot>(
    () => readCachedSnapshot() ?? GITHUB_SNAPSHOT,
  );
  const [live, setLive] = useState(() => readCachedSnapshot() !== null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [ownerFilter, setOwnerFilter] = useState<OwnerFilter>('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const [showForks, setShowForks] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const repoParam = searchParams.get('repo');
  const { bookmarks, isBookmarked, toggleBookmark } = useBookmarks();
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const bookmarkSet = useMemo(
    () => new Set(bookmarks.map((name) => name.toLowerCase())),
    [bookmarks],
  );
  const knownRepoNames = useMemo(
    () => new Set(snapshot.repos.map((repo) => repo.fullName)),
    [snapshot.repos],
  );
  const compareParamA = searchParams.get('compareA') ?? '';
  const compareParamB = searchParams.get('compareB') ?? '';
  const compareA = knownRepoNames.has(compareParamA) ? compareParamA : '';
  const compareB = knownRepoNames.has(compareParamB) ? compareParamB : '';

  const setCompare = useCallback(
    (nextA: string, nextB: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextA) next.set('compareA', nextA);
          else next.delete('compareA');
          if (nextB) next.set('compareB', nextB);
          else next.delete('compareB');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const openRepo = useCallback(
    (repo: GithubRepo) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('repo', repo.fullName);
        return next;
      });
    },
    [setSearchParams],
  );

  const closeRepo = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('repo');
      return next;
    });
  }, [setSearchParams]);

  const selectedRepo = useMemo(() => {
    if (!repoParam) return null;
    const needle = repoParam.toLowerCase();
    return (
      snapshot.repos.find((repo) => repo.fullName.toLowerCase() === needle) ??
      null
    );
  }, [repoParam, snapshot.repos]);

  const featuredRepos = useMemo(
    () => pickFeatured(snapshot.repos),
    [snapshot.repos],
  );

  const hasActiveFilters =
    query.trim() !== '' ||
    ownerFilter !== 'all' ||
    languageFilter !== 'all' ||
    onlyBookmarked;
  const clearFilters = () => {
    setQuery('');
    setOwnerFilter('all');
    setLanguageFilter('all');
    setOnlyBookmarked(false);
  };

  const toggleBookmarkWithToast = (repo: GithubRepo) => {
    const now = toggleBookmark(repo.fullName);
    dispatchToast(now ? `${repo.name} bookmarked` : `${repo.name} removed from bookmarks`);
  };

  const toggleCompare = (repo: GithubRepo) => {
    const name = repo.fullName;
    if (compareA === name) {
      setCompare('', compareB);
      return;
    }
    if (compareB === name) {
      setCompare(compareA, '');
      return;
    }
    if (!compareA) {
      setCompare(name, compareB);
      dispatchToast(`${name} selected for comparison (1 of 2)`);
      return;
    }
    if (!compareB) {
      setCompare(compareA, name);
      dispatchToast(`${name} selected for comparison (2 of 2)`);
      return;
    }
    dispatchToast('Comparison is full — clear one of the two repositories first');
  };

  const copyCompareLink = async () => {
    const ok = await copyToClipboard(window.location.href);
    dispatchToast(ok ? 'Comparison link copied' : 'Could not copy comparison link');
  };

  const compareRole = (repo: GithubRepo): 'none' | 'a' | 'b' => {
    if (compareA === repo.fullName) return 'a';
    if (compareB === repo.fullName) return 'b';
    return 'none';
  };

  const bookmarkedRepos = useMemo(
    () => snapshot.repos.filter((repo) => bookmarkSet.has(repo.fullName.toLowerCase())),
    [snapshot.repos, bookmarkSet],
  );

  // Render the snapshot instantly, then refresh live from GitHub.
  useEffect(() => {
    const controller = new AbortController();
    fetchGithubSnapshot(controller.signal)
      .then((fresh) => {
        if (controller.signal.aborted) return;
        setSnapshot(fresh);
        setLive(true);
        setFailed(false);
        cacheSnapshot(fresh);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const repo of snapshot.repos) {
      if (repo.language) set.add(repo.language);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [snapshot]);

  const visibleRepos = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = snapshot.repos.filter((repo) => {
      if (!showForks && repo.fork) return false;
      if (onlyBookmarked && !bookmarkSet.has(repo.fullName.toLowerCase())) return false;
      if (ownerFilter !== 'all' && repo.ownerLogin !== ownerFilter) return false;
      if (languageFilter !== 'all' && repo.language !== languageFilter) return false;
      if (!q) return true;
      const haystack = [
        repo.fullName,
        repo.description,
        repo.language ?? '',
        repo.topics.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const byRecent = (a: GithubRepo, b: GithubRepo) => b.pushedAt.localeCompare(a.pushedAt);
    switch (sort) {
      case 'stars':
        return [...filtered].sort((a, b) => b.stars - a.stars || byRecent(a, b));
      case 'name':
        return [...filtered].sort((a, b) =>
          a.fullName.toLowerCase().localeCompare(b.fullName.toLowerCase()),
        );
      case 'size':
        return [...filtered].sort((a, b) => b.sizeKb - a.sizeKb || byRecent(a, b));
      default:
        return [...filtered].sort(byRecent);
    }
  }, [snapshot, query, ownerFilter, languageFilter, sort, showForks, onlyBookmarked, bookmarkSet]);

  const forkCount = snapshot.repos.filter((r) => r.fork).length;
  const generated = new Date(snapshot.generatedAt);

  return (
    <>
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <header className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-8 sm:pb-10 text-center">
        <div className="flex justify-center">
          <Breadcrumbs
            items={[
              { name: 'Home', path: '/' },
              { name: 'The Lab', path: '/lab/' },
            ]}
          />
        </div>
        <HudButton to="/" variant="ghost" size="sm" arrow="left" className="mb-5">
          Return to Main Operations Terminal
        </HudButton>
        <div className="flex justify-center mb-4">
          <HudBadge tone="cyan" ping>
            <GithubIcon className="h-3.5 w-3.5" aria-hidden="true" /> Live GitHub Index
          </HudBadge>
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-4 text-balance">
          The Lab — everything{' '}
          <span className="brand-gradient-text">Anagh has built</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Every public project from my GitHub accounts and organisations,
          pulled live from GitHub. Push something new and it shows up here —
          no manual updates, ever.
        </p>
        <p className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 mono-text text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-cyan-300/70">
          <span
            className="hud-status-dot hud-status-dot--pulse"
            data-tone={failed ? 'red' : 'cyan'}
            aria-hidden="true"
          />
          {failed
            ? 'Live refresh unavailable — showing last known snapshot'
            : live
              ? 'Live data from github.com'
              : 'Snapshot below · refreshing live data…'}
          <span className="text-slate-400" aria-hidden="true">·</span>
          <span className="text-slate-400 normal-case tracking-normal">
            Snapshot {fmtDate(snapshot.generatedAt)}
          </span>
        </p>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24"
      >
        <StatStrip snapshot={snapshot} />

        <OrgTotals owners={snapshot.owners} repos={snapshot.repos} />

        <section aria-labelledby="insights-heading" className="mb-10">
          <h2 id="insights-heading" className="sr-only">
            Repository insights
          </h2>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ActivityGraph repos={snapshot.repos} />
            <LanguageMix repos={snapshot.repos} />
          </div>
        </section>

        <FeaturedProjects
          repos={featuredRepos}
          onOpen={openRepo}
          isBookmarked={isBookmarked}
          onToggleBookmark={toggleBookmarkWithToast}
        />

        {bookmarkedRepos.length > 0 && (
          <section aria-labelledby="bookmarks-heading" className="mb-10" data-bookmarks-section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="bookmarks-heading"
                  className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white"
                >
                  <BookmarkFilledIcon className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  Your pinned repositories
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Bookmarks saved in this browser only ({bookmarkedRepos.length}).
                </p>
              </div>
            </div>
            <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
              {bookmarkedRepos.map((repo) => {
                const tone = toneForOwner(repo.ownerLogin);
                return (
                  <li key={repo.id} data-bookmark-repo={repo.fullName}>
                    <article className="hud-frame flex h-full flex-col gap-2 rounded-xl border border-neutral-900 bg-neutral-950/50 p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400">
                            {repo.ownerLogin}
                          </p>
                          <h3 className="mt-0.5 truncate text-base font-bold text-white">
                            <button
                              type="button"
                              onClick={() => openRepo(repo)}
                              className="text-left transition-colors hover:text-cyan-300 focus-visible:text-cyan-300 focus-visible:outline-none focus-visible:underline decoration-cyan-400/60 underline-offset-4"
                              aria-label={`Open details for ${repo.fullName}`}
                            >
                              {repo.name}
                            </button>
                          </h3>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <HudBadge tone={tone} dot={false}>
                            Pinned
                          </HudBadge>
                          <button
                            type="button"
                            aria-label={`Remove bookmark from ${repo.fullName}`}
                            onClick={() => toggleBookmarkWithToast(repo)}
                            className="hud-icon-btn hud-icon-btn--sm"
                          >
                            <BookmarkFilledIcon className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                        {repo.description || 'No description provided yet.'}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-slate-400">
                        {repo.language && (
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: languageColor(repo.language) }}
                            />
                            {repo.language}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1" title="Stars">
                          <StarIcon className="h-3.5 w-3.5 text-amber-300/90" aria-hidden="true" />
                          {fmtCount(repo.stars)}
                        </span>
                        <span className="mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400">
                          {timeAgo(repo.pushedAt)}
                        </span>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section aria-labelledby="owners-heading" className="mb-10">
          <h2 id="owners-heading" className="sr-only">
            GitHub accounts and organisations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {snapshot.owners.map((owner) => (
              <OwnerCard
                key={owner.login}
                owner={owner}
                repos={snapshot.repos.filter((r) => r.ownerLogin === owner.login)}
              />
            ))}
          </div>
        </section>

        <HudPanel tone="cyan" innerClassName="p-4 sm:p-5 mb-8">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
            <div>
              <label htmlFor="repo-search" className="mono-text block text-[10px] uppercase tracking-[0.18em] text-slate-400 mb-1.5">
                Search projects
              </label>
              <div className="relative">
                <SearchIcon
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="repo-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, description, topic…"
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-950/70 py-2.5 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-400 outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/40"
                />
              </div>
            </div>
            <div>
              <label htmlFor="owner-filter" className="mono-text block text-[10px] uppercase tracking-[0.18em] text-slate-400 mb-1.5">
                Owner
              </label>
              <div className="relative">
                <select
                  id="owner-filter"
                  value={ownerFilter}
                  onChange={(e) => setOwnerFilter(e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All owners</option>
                  {snapshot.owners.map((owner) => (
                    <option key={owner.login} value={owner.login}>
                      {owner.login}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              </div>
            </div>
            <div>
              <label htmlFor="language-filter" className="mono-text block text-[10px] uppercase tracking-[0.18em] text-slate-400 mb-1.5">
                Language
              </label>
              <div className="relative">
                <select
                  id="language-filter"
                  value={languageFilter}
                  onChange={(e) => setLanguageFilter(e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All languages</option>
                  {languages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              </div>
            </div>
            <div>
              <label htmlFor="repo-sort" className="mono-text block text-[10px] uppercase tracking-[0.18em] text-slate-400 mb-1.5">
                Sort by
              </label>
              <div className="relative">
                <select
                  id="repo-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className={selectClass}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={showForks}
              onClick={() => setShowForks((value) => !value)}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-950/70 px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <ForkIcon className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              Show forks ({forkCount})
              <span
                aria-hidden="true"
                className={`relative h-4 w-8 rounded-full transition-colors ${showForks ? 'bg-cyan-500' : 'bg-neutral-700'}`}
              >
                <span
                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${showForks ? 'left-[1.125rem]' : 'left-0.5'}`}
                />
              </span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={onlyBookmarked}
              aria-label={`Bookmarked only (${bookmarks.length})`}
              data-bookmarks-only
              onClick={() => setOnlyBookmarked((value) => !value)}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-950/70 px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <BookmarkIcon className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              Bookmarked only ({bookmarks.length})
              <span
                aria-hidden="true"
                className={`relative h-4 w-8 rounded-full transition-colors ${onlyBookmarked ? 'bg-cyan-500' : 'bg-neutral-700'}`}
              >
                <span
                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${onlyBookmarked ? 'left-[1.125rem]' : 'left-0.5'}`}
                />
              </span>
            </button>
            <p className="mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400" role="status">
              Showing {visibleRepos.length} of {snapshot.repos.length} repositories
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 px-2.5 py-1.5 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <RefreshIcon className="h-3.5 w-3.5" aria-hidden="true" /> Clear filters
              </button>
            )}
          </div>
        </HudPanel>

        <ComparePanel
          repos={snapshot.repos}
          compareA={compareA}
          compareB={compareB}
          onChangeA={(value) => setCompare(value, compareB)}
          onChangeB={(value) => setCompare(compareA, value)}
          onClear={() => setCompare('', '')}
          onCopyLink={() => void copyCompareLink()}
        />

        {visibleRepos.length > 0 ? (
          <ul className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2 xl:grid-cols-3 list-none p-0 m-0">
            {visibleRepos.map((repo, i) => (
              <li key={repo.id} className="h-full">
                <AnimatedContent
                  distance={24}
                  blur={6}
                  duration={0.7}
                  ease="power3.out"
                  threshold={0.06}
                  delay={Math.min(i * 0.04, 0.4)}
                  once
                  className="h-full"
                >
                  <RepoCard
                    repo={repo}
                    onOpen={openRepo}
                    bookmarked={bookmarkSet.has(repo.fullName.toLowerCase())}
                    onToggleBookmark={() => toggleBookmarkWithToast(repo)}
                    compareRole={compareRole(repo)}
                    onToggleCompare={() => toggleCompare(repo)}
                  />
                </AnimatedContent>
              </li>
            ))}
          </ul>
        ) : (
          <HudPanel tone="slate" innerClassName="p-8 sm:p-10 text-center">
            <p className="text-lg font-bold text-white">
              {onlyBookmarked && bookmarkedRepos.length === 0
                ? 'No bookmarked repositories yet'
                : 'No projects match those filters'}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              {onlyBookmarked && bookmarkedRepos.length === 0
                ? 'Use the bookmark icon on any repository card to pin it here for this browser.'
                : 'Try a different search term, or clear the owner and language filters above.'}
            </p>
          </HudPanel>
        )}

        <footer className="mt-12 text-center">
          <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 mono-text text-[10px] uppercase tracking-[0.16em] text-slate-400">
            <UsersIcon className="h-3.5 w-3.5 text-cyan-400/70" aria-hidden="true" />
            Data: api.github.com · refreshed automatically
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Last snapshot {generated.toLocaleString()} ·{' '}
            <a
              href="https://github.com/anagh9090"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300/80 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:text-cyan-200"
            >
              github.com/anagh9090
            </a>
            {' · '}
            <a
              href="https://github.com/deelum-lang"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300/80 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:text-cyan-200"
            >
              github.com/deelum-lang
            </a>
            {' · '}
            <a
              href="https://github.com/antheros-technologies"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300/80 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:text-cyan-200"
            >
              github.com/antheros-technologies
            </a>
          </p>
          <div className="mt-6 flex justify-center">
            <HudButton to="/contributors" variant="ghost" size="sm" arrow="right">
              Meet the team behind AntherOS
            </HudButton>
          </div>
        </footer>
      </main>

      <RepoDetailDrawer repo={selectedRepo} onClose={closeRepo} />
    </>
  );
}
