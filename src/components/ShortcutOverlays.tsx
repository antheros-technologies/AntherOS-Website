import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import HudButton from './ui/HudButton';
import HudPanel from './ui/HudPanel';
import { CloseIcon, SearchIcon } from './ui/icons';
import { copyToClipboard, shareOrCopy } from '../lib/browser-actions';
import { assetUrl } from '../lib/assets';
import {
  ACCENTS,
  ACCENT_META,
  nextAccent as nextAccentOf,
  useAccent,
} from '../lib/accent';
import { decodedContactEmail } from '../lib/firebase';
import {
  isStandaloneDisplay,
  promptInstall,
  useCanInstall,
} from '../lib/pwa';
import { RELEASES_SNAPSHOT, formatBytes } from '../lib/releases';
import {
  searchGroupLabel,
  searchSite,
  type SearchEntryType,
} from '../lib/search';
import {
  GO_SEQUENCES,
  NUMBER_JUMPS,
  SHORTCUT_DESTINATIONS,
  isEditableTarget,
  readRecentRoutes,
  rememberRoute,
  scrollToSection,
} from '../lib/shortcuts';
import { dispatchToast } from '../lib/toast';

/**
 * Quick-jump palette (Ctrl+K) + `?` shortcuts help.
 *
 * - Ctrl+K opens the palette; type to filter pages and actions, ↑/↓ to move,
 *   Enter to run. Type `>` for command mode (`> copy-sha`, `> toggle-cursor`).
 * - `?` (Shift+/) opens the help overlay listing every shortcut.
 * - Esc closes either overlay; focus is trapped inside while open and
 *   restored to the invoking element on close.
 */

type Overlay = 'palette' | 'help' | null;

type PaletteGroup =
  | 'Recent'
  | 'Pages'
  | 'Actions'
  | 'Commands'
  | 'Search'
  | 'Docs'
  | 'Contribute'
  | 'Releases'
  | 'Lab'
  | 'Wallpapers';

interface PaletteItem {
  id: string;
  group: PaletteGroup;
  label: string;
  hint: string;
  badge: string;
  search: string;
  kind: 'page' | 'action';
  to?: string;
  run?: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="hud-kbd">{children}</kbd>;
}

function recentLabel(pathname: string): string {
  const known = SHORTCUT_DESTINATIONS.find(
    (dest) => dest.to === pathname && !dest.to.includes('#'),
  );
  if (known) return known.label;
  const releaseMatch = pathname.match(/^\/releases\/([^/]+)$/);
  if (releaseMatch) {
    let id = releaseMatch[1];
    try {
      id = decodeURIComponent(id);
    } catch {
      /* keep raw */
    }
    const release = RELEASES_SNAPSHOT.releases.find(
      (item) =>
        item.slug.toLowerCase() === id.toLowerCase() ||
        item.tag.toLowerCase() === id.toLowerCase(),
    );
    return release ? release.title : `Release ${id}`;
  }
  return pathname;
}

export default function ShortcutOverlays() {
  const navigate = useNavigate();
  const location = useLocation();
  const canInstall = useCanInstall();
  const { accent, setAccent } = useAccent();
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentRoutes, setRecentRoutes] = useState<string[]>(() => readRecentRoutes());
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const gPendingRef = useRef(false);
  const gTimerRef = useRef(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const close = useCallback(() => {
    setOverlay(null);
    setQuery('');
    restoreFocusRef.current?.focus?.();
    restoreFocusRef.current = null;
  }, []);

  const open = useCallback((kind: Exclude<Overlay, null>, initialQuery = '') => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    setOverlay(kind);
    setQuery(initialQuery);
    setActiveIndex(0);
  }, []);

  const goTo = useCallback(
    (to: string) => {
      close();
      if (to.startsWith('http')) {
        window.open(to, '_blank', 'noopener,noreferrer');
        return;
      }
      const [pathAndQuery, hash] = to.split('#');
      const [path, queryString] = (pathAndQuery || '').split('?');
      const targetPath = path || location.pathname;
      const searchSuffix = queryString ? `?${queryString}` : '';
      if (
        hash &&
        targetPath === location.pathname &&
        searchSuffix === location.search
      ) {
        scrollToSection(hash);
        return;
      }
      // Record before navigating so rapid palette hops never miss a route
      // while React effects are still flushing the previous location.
      if (targetPath.startsWith('/')) {
        setRecentRoutes(rememberRoute(targetPath));
      }
      navigate(to);
    },
    [close, location.pathname, location.search, navigate],
  );

  // Remember visited pages so the palette can surface recent destinations.
  useEffect(() => {
    setRecentRoutes(rememberRoute(location.pathname));
  }, [location.pathname]);

  const pageItems: PaletteItem[] = SHORTCUT_DESTINATIONS.map((dest) => ({
    id: `page:${dest.to}`,
    group: 'Pages',
    label: dest.label,
    hint: dest.hint,
    badge: dest.to.startsWith('http') ? '↗' : dest.to,
    search: `${dest.label} ${dest.hint} ${dest.keywords} ${dest.to}`.toLowerCase(),
    kind: 'page',
    to: dest.to,
  }));

  const latestRelease = RELEASES_SNAPSHOT.releases[0];
  const latestAsset = latestRelease?.assets[0];

  const actions: Array<
    Omit<PaletteItem, 'group' | 'kind' | 'run'> & {
      command: string;
      run: () => void;
      hint: string;
    }
  > = [
    latestAsset?.sha256
      ? {
          id: 'action:copy-sha',
          command: 'copy-sha',
          label: 'Copy SHA-256 checksum',
          hint: `Copy ${latestAsset.name} SHA-256 from release ${latestRelease.tag}`,
          badge: 'action',
          search: `copy sha256 checksum hash integrity ${latestRelease.tag} ${latestAsset.name}`,
          run: () => {
            void copyToClipboard(latestAsset.sha256 as string).then((ok) =>
              dispatchToast(ok ? 'SHA-256 checksum copied' : 'Could not copy checksum'),
            );
          },
        }
      : null,
    {
      id: 'action:copy-email',
      command: 'copy-email',
      label: 'Copy contact email',
      hint: 'Copy the AntherOS contact address to your clipboard',
      badge: 'action',
      search: 'copy contact email mail address support',
      run: () => {
        void copyToClipboard(decodedContactEmail()).then((ok) =>
          dispatchToast(ok ? 'Contact email copied' : 'Could not copy email'),
        );
      },
    },
    {
      id: 'action:toggle-cursor',
      command: 'toggle-cursor',
      label: 'Toggle reticle cursor',
      hint: 'Enable or disable the custom reticle pointer',
      badge: 'action',
      search: 'toggle reticle cursor pointer mouse hide show',
      run: () => window.dispatchEvent(new Event('anther:toggle-cursor')),
    },
    latestAsset
      ? {
          id: 'action:download',
          command: 'download',
          label: `Download ${latestAsset.name}`,
          hint: `${latestRelease.title} · ${formatBytes(latestAsset.size)}`,
          badge: 'action',
          search: `download release asset wallpaper zip ${latestRelease.title} ${latestAsset.name}`,
          run: () => {
            window.open(latestAsset.downloadUrl, '_blank', 'noopener,noreferrer');
            dispatchToast(`Opening ${latestAsset.name} on GitHub`);
          },
        }
      : null,
    {
      id: 'action:search-github',
      command: 'search-github',
      label: 'Search AntherOS on GitHub',
      hint: 'Open GitHub repository search for the AntherOS organisation',
      badge: 'action',
      search: 'search github repositories org antheros code',
      run: () => {
        window.open(
          'https://github.com/search?q=org%3Aantheros-technologies&type=repositories',
          '_blank',
          'noopener,noreferrer',
        );
      },
    },
    {
      id: 'action:share',
      command: 'share',
      label: 'Share this page',
      hint: 'Use the system share sheet or copy the page link',
      badge: 'action',
      search: 'share page link copy url',
      run: () => {
        void shareOrCopy({ title: document.title, url: window.location.href }).then(
          (outcome) => {
            if (outcome === 'shared') dispatchToast('Shared');
            else if (outcome === 'copied') dispatchToast('Page link copied');
            else if (outcome === 'failed') dispatchToast('Could not share this page');
          },
        );
      },
    },
    {
      id: 'action:copy-url',
      command: 'copy-url',
      label: 'Copy this page URL',
      hint: 'Copy the current address to your clipboard',
      badge: 'action',
      search: 'copy page url link address current',
      run: () => {
        void copyToClipboard(window.location.href).then((ok) =>
          dispatchToast(ok ? 'Page URL copied' : 'Could not copy URL'),
        );
      },
    },
    {
      id: 'action:rss',
      command: 'rss',
      label: 'Open release feed',
      hint: 'Atom feed for new AntherOS releases',
      badge: 'action',
      search: 'rss atom feed releases subscribe xml',
      run: () => {
        window.open(assetUrl('releases.xml'), '_blank', 'noopener,noreferrer');
      },
    },
    ...ACCENTS.map((option) => {
      const meta = ACCENT_META[option];
      return {
        id: `action:theme-${option}`,
        command: `theme-${option}`,
        label: `Accent theme: ${meta.label}`,
        hint:
          accent === option
            ? `Current accent (${meta.label})`
            : `Switch the HUD accent to ${meta.label} and save it`,
        badge: 'theme',
        search: `theme accent color ${option} ${meta.label} appearance switch`,
        run: () => {
          setAccent(option);
          dispatchToast(`Accent theme: ${meta.label}`);
        },
      };
    }),
    {
      id: 'action:theme-next',
      command: 'theme-next',
      label: 'Cycle accent theme',
      hint: `Switch to ${ACCENT_META[nextAccentOf(accent)].label}`,
      badge: 'theme',
      search: 'theme accent cycle next rotate color appearance',
      run: () => {
        const next = nextAccentOf(accent);
        setAccent(next);
        dispatchToast(`Accent theme: ${ACCENT_META[next].label}`);
      },
    },
    {
      id: 'action:install',
      command: 'install-app',
      label: canInstall ? 'Install AntherOS app' : 'Install AntherOS app (PWA)',
      hint: canInstall
        ? 'Open the browser install prompt for this site'
        : isStandaloneDisplay()
          ? 'This site is already running as an installed app'
          : 'Installable from your browser menu (address bar → Install app)',
      badge: 'action',
      search: 'install app pwa offline add desktop home screen',
      run: () => {
        if (canInstall) {
          void promptInstall().then((outcome) => {
            if (outcome === 'accepted') dispatchToast('AntherOS app installed');
            else if (outcome === 'dismissed') dispatchToast('Install prompt dismissed');
            else dispatchToast('Install prompt is unavailable');
          });
        } else if (isStandaloneDisplay()) {
          dispatchToast('AntherOS is already installed');
        } else {
          dispatchToast('Open your browser menu → Install app');
        }
      },
    },
  ].filter(Boolean) as Array<
    Omit<PaletteItem, 'group' | 'kind' | 'run'> & {
      command: string;
      run: () => void;
      hint: string;
    }
  >;

  const actionItems: PaletteItem[] = actions.map((action) => ({
    id: action.id,
    group: 'Actions',
    label: action.label,
    hint: action.hint,
    badge: action.badge,
    search: `${action.search} ${action.command} ${action.label}`.toLowerCase(),
    kind: 'action',
    run: action.run,
  }));

  const trimmedQuery = query.trim();
  const isCommandMode = trimmedQuery.startsWith('>');
  const searchTerm = (isCommandMode ? trimmedQuery.slice(1) : trimmedQuery)
    .trim()
    .toLowerCase();

  let results: PaletteItem[];
  if (isCommandMode) {
    results = actions
      .filter((action) =>
        `${action.command} ${action.label} ${action.search}`
          .toLowerCase()
          .includes(searchTerm),
      )
      .map((action) => ({
        id: `command:${action.command}`,
        group: 'Commands',
        label: `> ${action.command}`,
        hint: action.label,
        badge: action.command,
        search: `${action.command} ${action.search} ${action.label}`.toLowerCase(),
        kind: 'action',
        run: action.run,
      }));
  } else if (!searchTerm) {
    const recentItems: PaletteItem[] = recentRoutes
      .filter((route) => route !== location.pathname)
      .slice(0, 4)
      .map((route) => ({
        id: `recent:${route}`,
        group: 'Recent',
        label: recentLabel(route),
        hint: 'Recently visited',
        badge: 'recent',
        search: route.toLowerCase(),
        kind: 'page',
        to: route,
      }));
    // Drop duplicate pages that already appear in the recent group.
    const recentPaths = new Set(recentItems.map((item) => item.to));
    results = [
      ...recentItems,
      ...pageItems.filter((item) => !recentPaths.has(item.to)),
      ...actionItems,
    ];
  } else {
    const siteMatches = searchSite(searchTerm, 18);
    const searchOrder: Array<SearchEntryType> = [
      'docs',
      'contribute',
      'release',
      'lab',
      'wallpaper',
    ];
    const searchItems: PaletteItem[] = searchOrder.flatMap((type) =>
      siteMatches
        .filter((entry) => entry.type === type)
        .map((entry) => ({
          id: `search:${entry.id}`,
          group: searchGroupLabel(entry.type) as PaletteGroup,
          label: entry.label,
          hint: entry.hint,
          badge: searchGroupLabel(entry.type),
          search: entry.keywords,
          kind: 'page' as const,
          to: entry.url,
        })),
    );
    results = [
      ...pageItems.filter((item) => item.search.includes(searchTerm)),
      ...actionItems.filter((item) => item.search.includes(searchTerm)),
      ...searchItems,
    ];
  }

  const safeActive = results.length
    ? Math.min(activeIndex, results.length - 1)
    : 0;

  // Keep the highlighted palette row in view.
  useEffect(() => {
    if (overlay !== 'palette') return;
    dialogRef.current
      ?.querySelector(`[data-palette-item="${safeActive}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [safeActive, overlay]);

  // Open overlays from anywhere via a window event (navbar/footer triggers).
  useEffect(() => {
    const openPalette = (event: Event) => {
      const detail = (event as CustomEvent<{ query?: unknown }>).detail;
      const initial = typeof detail?.query === 'string' ? detail.query : '';
      open('palette', initial);
    };
    const openHelp = () => open('help');
    window.addEventListener('anther:open-palette', openPalette);
    window.addEventListener('anther:open-help', openHelp);
    return () => {
      window.removeEventListener('anther:open-palette', openPalette);
      window.removeEventListener('anther:open-help', openHelp);
    };
  }, [open]);

  // Focus management: move focus into the overlay on open; trap Tab inside;
  // lock background scrolling while the overlay is up.
  useEffect(() => {
    if (!overlay) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const initial =
      overlay === 'palette'
        ? inputRef.current
        : dialog?.querySelector<HTMLElement>(FOCUSABLE);
    initial?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusables = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      (previouslyFocused ?? restoreFocusRef.current)?.focus?.();
    };
  }, [overlay, close]);

  // Global shortcut listener.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.altKey) return;

      // Ctrl+K toggles the palette from anywhere (even in inputs).
      if (event.ctrlKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (overlay === 'palette') close();
        else open('palette');
        return;
      }

      if (overlay) return; // palette/help handle their own keys below
      if (isEditableTarget(event.target)) return;

      // `?` opens help (also accept Shift+/ where a synthetic event reports `/`).
      if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
        event.preventDefault();
        open('help');
        return;
      }

      // `g` sequences (press g, then a letter, within ~800ms).
      if (event.key.toLowerCase() === 'g' && !event.metaKey && !event.ctrlKey) {
        gPendingRef.current = true;
        window.clearTimeout(gTimerRef.current);
        gTimerRef.current = window.setTimeout(() => {
          gPendingRef.current = false;
        }, 800);
        return;
      }
      if (gPendingRef.current) {
        gPendingRef.current = false;
        window.clearTimeout(gTimerRef.current);
        const dest = GO_SEQUENCES[event.key.toLowerCase()];
        if (dest) {
          event.preventDefault();
          goTo(dest);
          return;
        }
      }

      // Number jumps 1–9.
      if (!event.metaKey && !event.ctrlKey && NUMBER_JUMPS[event.key]) {
        event.preventDefault();
        goTo(NUMBER_JUMPS[event.key]);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(gTimerRef.current);
    };
  }, [overlay, open, close, goTo]);

  const selectItem = (item: PaletteItem) => {
    if (item.kind === 'page' && item.to) {
      goTo(item.to);
      return;
    }
    close();
    item.run?.();
  };

  // Palette keyboard navigation (input is focused while open).
  const onPaletteKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) =>
        results.length ? (i - 1 + results.length) % results.length : 0,
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = results[safeActive];
      if (item) selectItem(item);
    }
  };

  if (!overlay) return null;

  const dialogLabel =
    overlay === 'palette' ? 'Quick jump — search the site, pages and actions' : undefined;

  return createPortal(
    <div className="hud-modal" data-tone="cyan">
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        className="hud-modal__backdrop cursor-default"
        onClick={close}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={dialogLabel}
        aria-labelledby={dialogLabel ? undefined : 'shortcut-help-title'}
        className="hud-modal__dialog w-full max-w-xl"
      >
        <HudPanel tone="cyan" className="w-full shadow-2xl" innerClassName="overflow-hidden">
          {overlay === 'palette' ? (
            <div className="flex flex-col max-h-[min(72dvh,34rem)]">
              <div className="flex items-center gap-2 border-b border-neutral-800/80 px-4 py-3">
                <SearchIcon className="h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="palette-listbox"
                  aria-activedescendant={
                    results.length > 0 ? `palette-option-${safeActive}` : undefined
                  }
                  aria-label="Search the site, pages and actions"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={onPaletteKeyDown}
                  placeholder="Search docs, releases, Lab, wallpapers — or > commands…"
                  autoComplete="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-slate-400 outline-none"
                />
                <Kbd>esc</Kbd>
              </div>
              <div
                id="palette-listbox"
                role="listbox"
                aria-label="Destinations and actions"
                className="hud-modal__scroll overflow-y-auto p-2"
              >
                {results.length > 0 ? (
                  results.map((item, i) => {
                    const showGroup = i === 0 || results[i - 1].group !== item.group;
                    return (
                      <div key={item.id}>
                        {showGroup && (
                          <p
                            role="presentation"
                            className="mono-text px-3 pb-1 pt-2.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400"
                          >
                            {item.group}
                          </p>
                        )}
                        <button
                          id={`palette-option-${i}`}
                          type="button"
                          role="option"
                          aria-selected={i === safeActive}
                          aria-label={`${item.label} — ${item.hint}`}
                          data-palette-item={i}
                          onMouseEnter={() => setActiveIndex(i)}
                          onClick={() => selectItem(item)}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                            i === safeActive
                              ? 'bg-cyan-400/10 text-white'
                              : 'text-slate-300 hover:bg-white/5'
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              {item.label}
                            </span>
                            <span className="block truncate text-xs text-slate-400">
                              {item.hint}
                            </span>
                          </span>
                          <span className="mono-text shrink-0 text-[10px] uppercase tracking-[0.12em] text-slate-400">
                            {item.badge}
                          </span>
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <p role="status" className="px-3 py-8 text-center text-sm text-slate-400">
                    {isCommandMode
                      ? `No command matches “${trimmedQuery}”. Try “> copy-sha”.`
                      : `No results match “${trimmedQuery}”. Try a page name, docs topic or command.`}
                  </p>
                )}
              </div>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-neutral-800/80 px-4 py-2.5 mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400">
                <span>
                  <Kbd>↑</Kbd> <Kbd>↓</Kbd> navigate
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <Kbd>↵</Kbd> open
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  type <Kbd>&gt;</Kbd> commands
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <Kbd>esc</Kbd> close
                </span>
              </p>
            </div>
          ) : (
            <div className="flex flex-col max-h-[min(80dvh,36rem)]">
              <div className="hud-modal__hero shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="mono-text text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan-300">
                      [?] · Operator shortcuts
                    </p>
                    <h2 id="shortcut-help-title" className="mt-1.5 text-xl font-extrabold text-white">
                      Keyboard controls
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Drive the whole site without touching the mouse.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close shortcuts help"
                    onClick={close}
                    className="hud-icon-btn hud-icon-btn--sm shrink-0"
                  >
                    <CloseIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="hud-modal__scroll min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
                <section aria-labelledby="shortcuts-nav">
                  <h3 id="shortcuts-nav" className="mono-text text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300 mb-3">
                    Navigation
                  </h3>
                  <ul className="space-y-3 text-sm text-slate-300">
                    <li className="flex items-center justify-between gap-3">
                      <span>Quick jump</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <Kbd>Ctrl</Kbd><Kbd>K</Kbd>
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span>Number jumps (Home → Contact)</span>
                      <span className="flex shrink-0 items-center gap-1">
                        <Kbd>1</Kbd><Kbd>–</Kbd><Kbd>9</Kbd>
                      </span>
                    </li>
                    <li className="space-y-2">
                      <span className="block">Go-to sequences</span>
                      <span className="flex flex-wrap gap-x-4 gap-y-2">
                        {[
                          ['h', 'home'],
                          ['i', 'install guide'],
                          ['l', 'lab'],
                          ['w', 'wallpapers'],
                          ['c', 'contributors'],
                          ['r', 'releases'],
                          ['d', 'donate'],
                          ['a', 'about'],
                          ['e', 'preview'],
                        ].map(([key, label]) => (
                          <span key={key} className="inline-flex items-center gap-1.5">
                            <Kbd>g</Kbd>
                            <Kbd>{key}</Kbd>
                            <span className="text-xs text-slate-400">{label}</span>
                          </span>
                        ))}
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span>This help</span>
                      <Kbd>?</Kbd>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span>Close overlay</span>
                      <Kbd>esc</Kbd>
                    </li>
                  </ul>
                </section>
                <section aria-labelledby="shortcuts-palette">
                  <h3 id="shortcuts-palette" className="mono-text text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300 mb-3">
                    Inside the palette
                  </h3>
                  <ul className="space-y-3 text-sm text-slate-300">
                    <li className="flex items-center justify-between gap-3">
                      <span>Move selection</span>
                      <span className="flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd></span>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span>Open destination or run action</span>
                      <Kbd>↵</Kbd>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span>Command mode</span>
                      <span className="flex items-center gap-1"><Kbd>&gt;</Kbd><span className="text-xs text-slate-400">e.g. copy-sha</span></span>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2">
                        <SearchIcon className="h-4 w-4 text-cyan-400/80" aria-hidden="true" />
                        Search docs, releases, Lab, wallpapers
                      </span>
                      <span className="text-xs text-slate-400">grouped results</span>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span>Filter pages and actions</span>
                      <span className="text-xs text-slate-400">name · hint · keyword</span>
                    </li>
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {['copy-sha', 'copy-email', 'toggle-cursor', 'download', 'search-github', 'install-app', 'share', 'theme-amber'].map(
                      (command) => (
                        <span key={command} className="hud-chip" data-tone="cyan">
                          &gt; {command}
                        </span>
                      ),
                    )}
                  </div>
                  <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                    Shortcuts pause while you’re typing in a form field, and never fire
                    with Alt held — so they won’t fight with your browser or extensions.
                  </p>
                </section>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-800/80 px-5 py-3 sm:px-6">
                <span className="mono-text text-[10px] uppercase tracking-[0.12em] text-slate-400">
                  Press <Kbd>?</Kbd> anytime
                </span>
                <HudButton type="button" variant="primary" size="sm" onClick={close}>
                  Got it
                </HudButton>
              </div>
            </div>
          )}
        </HudPanel>
      </div>
    </div>,
    document.body,
  );
}
