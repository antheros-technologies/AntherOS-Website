import { CloseIcon } from './ui/icons';
import { applySwUpdate, dismissSwUpdate, useSwUpdateReady } from '../lib/sw-update';

/** Persistent, one-click refresh notice when a new service worker is waiting. */
export default function SwUpdateToast() {
  const ready = useSwUpdateReady();
  if (!ready) return null;

  return (
    <div
      role="region"
      aria-label="Application update"
      data-sw-update-toast
      className="fixed bottom-[calc(7.75rem+env(safe-area-inset-bottom))] left-1/2 z-[105] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 lg:bottom-20"
    >
      <div className="flex items-center gap-3 rounded-xl border border-cyan-400/40 bg-[#050a14]/95 px-4 py-3 shadow-2xl backdrop-blur">
        <span className="hud-status-dot hud-status-dot--pulse shrink-0" data-tone="cyan" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-xs text-slate-200 leading-relaxed" aria-live="polite">
          <span className="block font-bold text-white">New version ready</span>
          Refresh to load the latest AntherOS shell.
        </p>
        <button
          type="button"
          onClick={applySwUpdate}
          className="shrink-0 rounded-md border border-cyan-400/50 bg-cyan-400/15 px-3 py-1.5 mono-text text-[10px] font-bold uppercase tracking-[0.12em] text-cyan-200 transition-colors hover:bg-cyan-400/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          Refresh now
        </button>
        <button
          type="button"
          aria-label="Dismiss update notice"
          onClick={dismissSwUpdate}
          className="hud-icon-btn hud-icon-btn--sm shrink-0"
        >
          <CloseIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
