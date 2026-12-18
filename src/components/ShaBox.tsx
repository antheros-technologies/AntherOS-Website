import { useEffect, useRef, useState } from 'react';
import HudButton from './ui/HudButton';
import HudPanel from './ui/HudPanel';
import { CheckIcon, ChevronDownIcon, CopyIcon } from './ui/icons';

/** ISO SHA256 integrity box with copy-to-clipboard (home download + releases). */
export default function ShaBox({
  label,
  hash,
  collapsible = false,
}: {
  label: string;
  hash: string;
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(!collapsible);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy hash:', err);
    }
  };

  const box = (
    <HudPanel
      tone="emerald"
      className="sha-display-box w-full text-left"
      innerClassName="p-3"
    >
      <div className="flex justify-between items-center mb-1.5 gap-2">
        <span className="text-[10px] font-bold tracking-wider uppercase text-slate-500 font-mono">
          {label}
        </span>
        <span
          role="status"
          aria-live="polite"
          className={`text-[10px] text-emerald-400 font-semibold uppercase tracking-wider font-mono transition-opacity duration-200 ${
            copied ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {copied ? 'Copied!' : ''}
        </span>
      </div>
      <div className="hud-code">
        <code className="text-xs font-mono text-emerald-400 break-all select-all">{hash}</code>
        <button
          type="button"
          onClick={copy}
          className={`hud-icon-btn hud-icon-btn--sm ${copied ? 'hud-icon-btn--success' : ''}`}
          title="Copy to clipboard"
          aria-label="Copy SHA256 hash"
        >
          {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
        </button>
      </div>
    </HudPanel>
  );

  if (!collapsible) return box;

  return (
    <div className="flex flex-col items-center w-full">
      <HudButton
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="normal-case tracking-normal"
      >
        <span className="inline-flex items-center gap-2">
          Verify SHA256 Integrity Verification Key
          <ChevronDownIcon
            className={`hud-btn__icon transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </HudButton>
      {open && <div className="mt-3 w-full max-w-md">{box}</div>}
    </div>
  );
}
