import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import HudBadge from './ui/HudBadge';
import HudButton from './ui/HudButton';
import HudPanel from './ui/HudPanel';
import {
  ArrowUpRightIcon,
  BookmarkFilledIcon,
  BookmarkIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  ForkIcon,
  GlobeIcon,
  TerminalIcon,
} from './ui/icons';
import { copyToClipboard, shareOrCopy } from '../lib/browser-actions';
import { useBookmarks } from '../lib/bookmarks';
import {
  fetchRepoLanguages,
  formatBytes,
  languageColor,
  type GithubRepo,
  type RepoLanguageShare,
} from '../lib/github';
import { dispatchToast } from '../lib/toast';

const FOCUSABLE =
  'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const fmtCount = (n: number) => n.toLocaleString();

const fmtSize = (kb: number) => {
  if (!kb) return '0 KB';
  if (kb < 1024) return `${kb} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
};

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

function repoShareUrl(fullName: string): string {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('repo', fullName);
    url.hash = '';
    return url.toString();
  } catch {
    return `${fullName}`;
  }
}

export default function RepoDetailDrawer({
  repo,
  onClose,
}: {
  repo: GithubRepo | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cloneTimer = useRef<number | undefined>(undefined);
  const [languages, setLanguages] = useState<RepoLanguageShare[] | null>(null);
  const [langState, setLangState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [copiedClone, setCopiedClone] = useState<'HTTPS' | 'SSH' | null>(null);
  const { isBookmarked, toggleBookmark } = useBookmarks();

  useEffect(() => () => window.clearTimeout(cloneTimer.current), []);

  // Fetch the language byte breakdown once per opened repository.
  useEffect(() => {
    if (!repo) {
      setLanguages(null);
      setLangState('idle');
      return undefined;
    }
    const controller = new AbortController();
    setLanguages(null);
    setLangState('loading');
    fetchRepoLanguages(repo.fullName, controller.signal)
      .then((shares) => {
        if (controller.signal.aborted) return;
        setLanguages(shares);
        setLangState('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setLangState('error');
      });
    return () => controller.abort();
  }, [repo]);

  // Focus trap, scroll lock, Esc-to-close and focus restoration.
  useEffect(() => {
    if (!repo) return undefined;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 40);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null,
      );
      if (!focusable.length) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialogRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialogRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [repo, onClose]);

  if (!repo) return null;

  const shareUrl = repoShareUrl(repo.fullName);
  const tone =
    repo.ownerLogin === 'antheros-technologies'
      ? 'cyan'
      : repo.ownerLogin === 'deelum-lang'
        ? 'purple'
        : 'teal';

  const httpsClone = `git clone ${repo.htmlUrl.replace(/\/+$/, '')}.git`;
  const sshClone = `git clone git@github.com:${repo.fullName}.git`;
  const cloneCommands: Array<{ label: 'HTTPS' | 'SSH'; command: string }> = [
    { label: 'HTTPS', command: httpsClone },
    { label: 'SSH', command: sshClone },
  ];

  const bookmarked = isBookmarked(repo.fullName);
  const handleBookmark = () => {
    const now = toggleBookmark(repo.fullName);
    dispatchToast(now ? `${repo.name} bookmarked` : `${repo.name} removed from bookmarks`);
  };

  const handleCopyClone = async (label: 'HTTPS' | 'SSH', command: string) => {
    const ok = await copyToClipboard(command);
    if (!ok) {
      dispatchToast('Could not copy clone command');
      return;
    }
    setCopiedClone(label);
    dispatchToast(`${label} clone command copied`);
    window.clearTimeout(cloneTimer.current);
    cloneTimer.current = window.setTimeout(() => setCopiedClone(null), 2000);
  };

  const fallbackLanguages: RepoLanguageShare[] | null = repo.language
    ? [
        {
          name: repo.language,
          bytes: 0,
          percent: 100,
          color: languageColor(repo.language),
        },
      ]
    : null;
  const shownLanguages = languages && languages.length > 0 ? languages : fallbackLanguages;

  const handleShare = async () => {
    const outcome = await shareOrCopy({
      title: `${repo.fullName} · The Lab`,
      text: repo.description || `Public repository from ${repo.ownerLogin}`,
      url: shareUrl,
    });
    if (outcome === 'shared') dispatchToast('Repository shared');
    else if (outcome === 'copied') dispatchToast('Repository link copied');
    else if (outcome === 'failed') dispatchToast('Could not share repository');
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(shareUrl);
    dispatchToast(ok ? 'Repository link copied' : 'Could not copy link');
  };

  return createPortal(
    <div className="hud-modal" data-tone={tone}>
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        className="hud-modal__backdrop cursor-default"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="repo-drawer-title"
        tabIndex={-1}
        className="hud-modal__dialog w-full max-w-2xl outline-none"
      >
        <HudPanel
          tone={tone}
          className="w-full shadow-2xl"
          innerClassName="flex max-h-[min(86dvh,46rem)] flex-col overflow-hidden"
        >
          <div className="hud-terminal__bar shrink-0">
            <TerminalIcon className="h-3.5 w-3.5 shrink-0 text-cyan-300/80" aria-hidden="true" />
            <span className="truncate">github://{repo.fullName}</span>
            <span className="ml-auto hidden sm:inline text-cyan-300/70">{repo.ownerLogin}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close repository details"
              className="hud-icon-btn hud-icon-btn--sm ml-2"
            >
              <CloseIcon className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="hud-modal__scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="hud-modal__hero">
              <p className="hud-label mb-1.5">
                <span className="hud-label__index">[repo]</span>
                {repo.ownerLogin}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="repo-drawer-title"
                  className="text-xl sm:text-2xl font-extrabold tracking-tight text-white break-words"
                >
                  {repo.name}
                </h2>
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
              </div>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {repo.description || 'No repository description provided yet.'}
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <section aria-labelledby="repo-stats-heading">
                <h3 id="repo-stats-heading" className="sr-only">
                  Repository statistics
                </h3>
                <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { label: 'Stars', value: fmtCount(repo.stars) },
                    { label: 'Forks', value: fmtCount(repo.forks) },
                    { label: 'Watchers', value: fmtCount(repo.watchers) },
                    { label: 'Size', value: fmtSize(repo.sizeKb) },
                  ].map((item) => (
                    <div key={item.label} className="hud-meta">
                      <dt className="hud-meta__label">{item.label}</dt>
                      <dd className="hud-meta__value">{item.value}</dd>
                    </div>
                  ))}
                </dl>
                <dl className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="hud-meta">
                    <dt className="hud-meta__label">Primary language</dt>
                    <dd className="hud-meta__value inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: languageColor(repo.language) }}
                      />
                      {repo.language ?? 'Not detected'}
                    </dd>
                  </div>
                  <div className="hud-meta">
                    <dt className="hud-meta__label">License</dt>
                    <dd className="hud-meta__value">{repo.license ?? 'Not specified'}</dd>
                  </div>
                  <div className="hud-meta">
                    <dt className="hud-meta__label">Last push</dt>
                    <dd className="hud-meta__value">{fmtDate(repo.pushedAt)}</dd>
                  </div>
                </dl>
              </section>

              <section aria-labelledby="repo-languages-heading">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3
                    id="repo-languages-heading"
                    className="text-sm font-bold text-white"
                  >
                    Language breakdown
                  </h3>
                  <span className="mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400">
                    {langState === 'loading'
                      ? 'Fetching live…'
                      : langState === 'error'
                        ? 'GitHub Languages API unavailable'
                        : 'Live from GitHub'}
                  </span>
                </div>
                {shownLanguages ? (
                  <>
                    <div
                      className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-900"
                      aria-hidden="true"
                    >
                      {shownLanguages.map((lang) => (
                        <span
                          key={lang.name}
                          style={{
                            width: `${Math.max(lang.percent, 0.5)}%`,
                            backgroundColor: lang.color,
                          }}
                        />
                      ))}
                    </div>
                    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-300">
                      {shownLanguages.map((lang) => (
                        <li key={lang.name} className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: lang.color }}
                          />
                          <span className="font-semibold text-white">{lang.name}</span>
                          <span className="text-slate-400">
                            {lang.percent.toFixed(1)}%
                            {lang.bytes > 0 ? ` · ${formatBytes(lang.bytes)}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                    {langState === 'loading'
                      ? 'Loading language byte counts from GitHub…'
                      : 'GitHub reports no primary language for this repository.'}
                  </p>
                )}
              </section>

              <section aria-labelledby="repo-clone-heading" data-repo-clone>
                <h3 id="repo-clone-heading" className="text-sm font-bold text-white mb-2">
                  Clone repository
                </h3>
                <p className="mb-2.5 text-xs text-slate-400 leading-relaxed">
                  Clone URLs derived from the repository&apos;s GitHub address.
                </p>
                <div className="space-y-2">
                  {cloneCommands.map(({ label, command }) => (
                    <div
                      key={label}
                      className="rounded-lg border border-neutral-900 bg-neutral-950/60 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400">
                          {label}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyClone(label, command)}
                          data-clone-copy={label}
                          aria-label={`Copy ${label} clone command`}
                          title={`Copy ${label} clone command`}
                          className="hud-icon-btn hud-icon-btn--sm !h-6 !w-6"
                        >
                          {copiedClone === label ? (
                            <CheckIcon className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <CopyIcon className="h-3 w-3" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      <code className="mt-1.5 block break-all font-mono text-xs text-cyan-200">
                        {command}
                      </code>
                    </div>
                  ))}
                </div>
              </section>

              {repo.topics.length > 0 && (
                <section aria-labelledby="repo-topics-heading">
                  <h3 id="repo-topics-heading" className="text-sm font-bold text-white mb-2">
                    Topics
                  </h3>
                  <ul className="flex flex-wrap gap-1.5" aria-label="Repository topics">
                    {repo.topics.map((topic) => (
                      <li key={topic} className="hud-chip" data-tone={tone}>
                        {topic}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="repo-dates-heading">
                <h3 id="repo-dates-heading" className="text-sm font-bold text-white mb-2">
                  Timeline
                </h3>
                <dl className="space-y-2 text-xs">
                  {[
                    ['Created', repo.createdAt],
                    ['Last updated', repo.updatedAt],
                    ['Last push', repo.pushedAt],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-900/70 pb-2 last:border-b-0 last:pb-0"
                    >
                      <dt className="mono-text uppercase tracking-[0.12em] text-slate-400">
                        {label}
                      </dt>
                      <dd className="text-slate-200">{fmtDate(value)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-neutral-800/80 bg-[#030710]/80 px-5 py-3.5 sm:px-6">
            <HudButton
              href={repo.htmlUrl}
              target="_blank"
              rel="noreferrer"
              variant="primary"
              size="sm"
              arrow="external"
            >
              Open on GitHub
            </HudButton>
            {repo.homepage && (
              <HudButton
                href={repo.homepage}
                target="_blank"
                rel="noreferrer"
                variant="secondary"
                size="sm"
                arrow="external"
              >
                <span className="inline-flex items-center gap-1.5">
                  <GlobeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  Live site
                </span>
              </HudButton>
            )}
            <button
              type="button"
              aria-pressed={bookmarked}
              aria-label={
                bookmarked
                  ? `Remove bookmark from ${repo.fullName}`
                  : `Bookmark ${repo.fullName}`
              }
              data-drawer-bookmark
              onClick={handleBookmark}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                bookmarked
                  ? 'border-cyan-400/60 bg-cyan-400/15 text-white'
                  : 'border-neutral-800 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200'
              }`}
            >
              {bookmarked ? (
                <BookmarkFilledIcon className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <BookmarkIcon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {bookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 px-3 py-2 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Share
            </button>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 px-3 py-2 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Copy link
            </button>
            <span className="ml-auto hidden items-center gap-1 mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400 sm:inline-flex">
              <ForkIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {fmtCount(repo.forks)} forks
            </span>
          </div>
        </HudPanel>
      </div>
    </div>,
    document.body,
  );
}
