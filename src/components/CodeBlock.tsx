import { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '../lib/browser-actions';
import { dispatchToast } from '../lib/toast';
import { CheckIcon, CopyIcon } from './ui/icons';

/** Terminal-style command block with a one-click copy control. */
export default function CodeBlock({
  code,
  label,
  language = 'bash',
}: {
  code: string;
  label?: string;
  language?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    const ok = await copyToClipboard(code);
    if (ok) {
      setCopied(true);
      dispatchToast('Copied to clipboard');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } else {
      dispatchToast('Could not copy — select the text manually');
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-800 bg-[#02050b]">
      <div className="flex items-center justify-between gap-3 border-b border-neutral-800/80 bg-neutral-950/80 px-3 py-2">
        <span className="mono-text flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-slate-400">
          <span className="text-cyan-400" aria-hidden="true">
            $
          </span>
          {label ?? language}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 px-2 py-1 mono-text text-[10px] uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          aria-label={`Copy ${label ?? 'command'} to clipboard`}
        >
          {copied ? (
            <CheckIcon className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          ) : (
            <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre
        tabIndex={0}
        aria-label={`${label ?? language} command`}
        className="overflow-x-auto p-3.5 text-xs leading-relaxed text-emerald-200/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300"
      >
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}
