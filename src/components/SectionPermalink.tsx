import { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '../lib/browser-actions';
import { dispatchToast } from '../lib/toast';
import { CheckIcon, CopyIcon } from './ui/icons';

/** Copyable in-page permalink for a section heading. */
export default function SectionPermalink({
  id,
  label,
  className = '',
}: {
  id: string;
  label: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copyLink = async () => {
    const url = new URL(window.location.href);
    url.hash = id;
    const ok = await copyToClipboard(url.toString());
    if (!ok) {
      dispatchToast('Could not copy section link');
      return;
    }
    setCopied(true);
    dispatchToast(`Link to ${label} copied`);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <span
      className={`no-print inline-flex items-center gap-1.5 ${className}`.trim()}
      data-section-permalink={id}
    >
      <a
        href={`#${id}`}
        aria-label={`#${id} Jump to ${label}`}
        className="rounded px-1 py-0.5 mono-text text-[10px] uppercase tracking-[0.12em] text-cyan-300/80 underline-offset-4 transition-colors hover:text-cyan-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        #{id}
      </a>
      <button
        type="button"
        onClick={() => void copyLink()}
        data-copy-section-link={id}
        aria-label={`Copy link to ${label}`}
        title={`Copy link to ${label}`}
        className="hud-icon-btn hud-icon-btn--sm !h-6 !w-6"
      >
        {copied ? (
          <CheckIcon className="h-3 w-3 text-emerald-400" aria-hidden="true" />
        ) : (
          <CopyIcon className="h-3 w-3" aria-hidden="true" />
        )}
      </button>
    </span>
  );
}
