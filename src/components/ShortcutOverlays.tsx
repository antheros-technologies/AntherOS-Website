import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import HudButton from './ui/HudButton';
import HudPanel from './ui/HudPanel';
import { CloseIcon, CommandIcon, SearchIcon } from './ui/icons';
import {
  GO_SEQUENCES,
  NUMBER_JUMPS,
  SHORTCUT_DESTINATIONS,
  isEditableTarget,
  scrollToSection,
} from '../lib/shortcuts';

/**
 * ⌘K command palette + `?` shortcuts help.
 *
 * - ⌘K / Ctrl+K opens the palette; type to filter, ↑/↓ to move, Enter to go.
 * - `?` (Shift+/) opens the help overlay listing every shortcut.
 * - Esc closes either overlay; focus is trapped inside while open and
 *   restored to the invoking element on close.
 */

type Overlay = 'palette' | 'help' | null;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="hud-kbd">{children}</kbd>;
}

export default function ShortcutOverlays() {
  const navigate = useNavigate();
  const location = useLocation();
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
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

  const open = useCallback((kind: Exclude<Overlay, null>) => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    setOverlay(kind);
    setQuery('');
    setActiveIndex(0);
  }, []);

  const goTo = useCallback(
    (to: string) => {
      close();
      if (to.startsWith('http')) {
        window.open(to, '_blank', 'noopener,noreferrer');
        return;
      }
      const [path, hash] = to.split('#');
      const targetPath = path || location.pathname;
      if (hash && targetPath === location.pathname) {
        scrollToSection(hash);
        return;
      }
      navigate(to);
    },
    [close, location.pathname, navigate],
  );

  const results = SHORTCUT_DESTINATIONS.filter((dest) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${dest.label} ${dest.hint} ${dest.keywords}`.toLowerCase().includes(q);
  });

  // Keep the highlighted palette row in view.
  useEffect(() => {
    if (overlay !== 'palette') return;
    dialogRef.current
      ?.querySelector(`[data-palette-item="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, overlay]);

  // Open overlays from anywhere via a window event (navbar/footer triggers).
  useEffect(() => {
    const openPalette = () => open('palette');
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

    const onKeyDown = (event: KeyboardEvent) => {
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
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey) return;

      // ⌘K / Ctrl+K toggles the palette from anywhere (even in inputs).
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (overlay === 'palette') close();
        else open('palette');
        return;
      }

      if (overlay) return; // palette/help handle their own keys below
      if (isEditableTarget(event.target)) return;

      // `?` opens help.
      if (event.key === '?') {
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
      const dest = results[Math.min(activeIndex, results.length - 1)];
      if (dest) goTo(dest.to);
    }
  };

  if (!overlay) return null;

  const dialogLabel =
    overlay === 'palette' ? 'Command palette — search pages and sections' : undefined;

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
            <div className="flex flex-col max-h-[min(70dvh,32rem)]">
              <div className="flex items-center gap-2 border-b border-neutral-800/80 px-4 py-3">
                <CommandIcon className="h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="palette-listbox"
                  aria-activedescendant={
                    results.length > 0 ? `palette-option-${activeIndex}` : undefined
                  }
                  aria-label="Search destinations"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={onPaletteKeyDown}
                  placeholder="Jump to a page or section…"
                  autoComplete="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-slate-500 outline-none"
                />
                <Kbd>esc</Kbd>
              </div>
              <div
                id="palette-listbox"
                role="listbox"
                aria-label="Destinations"
                className="hud-modal__scroll overflow-y-auto p-2"
              >
                {results.length > 0 ? (
                  results.map((dest, i) => (
                    <button
                      key={dest.to}
                      id={`palette-option-${i}`}
                      type="button"
                      role="option"
                      aria-selected={i === activeIndex}
                      data-palette-item={i}
                      onMouseEnter={() => setActiveIndex(i)}
                      onClick={() => goTo(dest.to)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        i === activeIndex
                          ? 'bg-cyan-400/10 text-white'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{dest.label}</span>
                        <span className="block truncate text-xs text-slate-500">{dest.hint}</span>
                      </span>
                      <span className="mono-text shrink-0 text-[10px] uppercase tracking-[0.12em] text-slate-600">
                        {dest.to.startsWith('http') ? '↗' : dest.to}
                      </span>
                    </button>
                  ))
                ) : (
                  <p role="status" className="px-3 py-8 text-center text-sm text-slate-500">
                    No destinations match “{query}”.
                  </p>
                )}
              </div>
              <p className="border-t border-neutral-800/80 px-4 py-2.5 mono-text text-[10px] uppercase tracking-[0.14em] text-slate-600">
                <Kbd>↑</Kbd> <Kbd>↓</Kbd> navigate · <Kbd>↵</Kbd> open · <Kbd>esc</Kbd> close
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
                      <span>Command palette</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <Kbd>⌘</Kbd><Kbd>K</Kbd>
                        <span className="text-slate-600">or</span>
                        <Kbd>ctrl</Kbd><Kbd>K</Kbd>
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
                          ['l', 'lab'],
                          ['c', 'contributors'],
                          ['r', 'releases'],
                          ['d', 'donate'],
                          ['a', 'about'],
                          ['e', 'preview'],
                        ].map(([key, label]) => (
                          <span key={key} className="inline-flex items-center gap-1.5">
                            <Kbd>g</Kbd>
                            <Kbd>{key}</Kbd>
                            <span className="text-xs text-slate-500">{label}</span>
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
                      <span>Open destination</span>
                      <Kbd>↵</Kbd>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2">
                        <SearchIcon className="h-4 w-4 text-cyan-400/80" aria-hidden="true" />
                        Filter as you type
                      </span>
                      <span className="text-xs text-slate-500">name · hint · keyword</span>
                    </li>
                  </ul>
                  <p className="mt-4 text-xs text-slate-500 leading-relaxed">
                    Shortcuts pause while you’re typing in a form field, and never fire
                    with Alt held — so they won’t fight with your browser or extensions.
                  </p>
                </section>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-800/80 px-5 py-3 sm:px-6">
                <span className="mono-text text-[10px] uppercase tracking-[0.14em] text-slate-600">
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
