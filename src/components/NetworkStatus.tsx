import { useEffect, useState } from 'react';
import { AlertTriangleIcon, RefreshIcon } from './ui/icons';
import { dispatchToast } from '../lib/toast';

/**
 * Slim offline banner backed by the browser online/offline events. Cached
 * routes remain usable through the service worker; this lets visitors know
 * live GitHub data may be stale until they reconnect.
 */
export default function NetworkStatus() {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );

  useEffect(() => {
    const handleOffline = () => setOnline(false);
    const handleOnline = () => {
      setOnline(true);
      dispatchToast('Back online — live data available again');
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-network-banner="offline"
      className="relative z-40 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-b border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-center text-xs text-amber-100 sm:text-sm"
    >
      <span className="inline-flex items-center gap-2 font-semibold">
        <AlertTriangleIcon className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        You are offline
      </span>
      <span className="text-amber-100/80">
        Cached pages stay available; live GitHub and release refreshes resume when you reconnect.
      </span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-1.5 rounded-md border border-amber-300/40 px-2 py-1 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-100 transition-colors hover:border-amber-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
      >
        <RefreshIcon className="h-3 w-3" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}
