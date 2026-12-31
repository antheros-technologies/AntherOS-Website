import { useState } from 'react';
import CodeBlock from './CodeBlock';
import { AlertTriangleIcon, CheckIcon } from './ui/icons';

export interface TroubleshootItem {
  id: string;
  problem: string;
  fix: string;
  command?: string;
}

/** Guided troubleshooting decision tree for the Install Guide. */
export default function TroubleshootWizard({ items }: { items: TroubleshootItem[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <div
      className="hud-frame rounded-xl border border-neutral-900 bg-neutral-950/60 p-4 sm:p-5"
      data-troubleshoot-wizard
    >
      <div className="flex items-start gap-3">
        <span className="hud-icon-tile shrink-0" data-tone="amber">
          <AlertTriangleIcon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-base font-bold text-white">Symptom decision tree</h3>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed">
            Pick the message or symptom you see. The guide narrows it to the matching fix and
            command.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose a build symptom">
        {items.map((item) => {
          const active = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(active ? null : item.id)}
              className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                active
                  ? 'border-amber-400/60 bg-amber-500/10 text-amber-100'
                  : 'border-neutral-800 bg-neutral-950/70 text-slate-300 hover:border-cyan-400/40 hover:text-white'
              }`}
            >
              {item.problem}
            </button>
          );
        })}
      </div>

      <div className="mt-4" aria-live="polite">
        {selected ? (
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
            <p className="flex items-start gap-2 text-sm font-bold text-white">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              {selected.problem}
            </p>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{selected.fix}</p>
            {selected.command && (
              <div className="mt-3">
                <CodeBlock label="suggested fix" code={selected.command} />
              </div>
            )}
          </div>
        ) : (
          <p className="rounded-xl border border-neutral-900 bg-neutral-950/40 px-3 py-2.5 text-xs text-slate-400">
            Select a symptom above to see the matching fix.
          </p>
        )}
      </div>
    </div>
  );
}
