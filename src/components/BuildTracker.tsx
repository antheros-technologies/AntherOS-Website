import { useEffect, useMemo, useState } from 'react';
import HudButton from './ui/HudButton';
import { CheckIcon } from './ui/icons';

export interface BuildStage {
  id: string;
  index: string;
  title: string;
  estimateMinutes: number;
  estimateLabel: string;
}

const STORAGE_KEY = 'antherBuildProgress:v1';

function readCompleted(validIds: Set<string>): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { completed?: unknown }).completed)
        ? (parsed as { completed: unknown[] }).completed
        : [];
    return list.filter((id): id is string => typeof id === 'string' && validIds.has(id));
  } catch {
    return [];
  }
}

/** Source-build checklist persisted locally with per-stage time estimates. */
export default function BuildTracker({ stages }: { stages: BuildStage[] }) {
  const validIds = useMemo(() => new Set(stages.map((stage) => stage.id)), [stages]);
  const [completed, setCompleted] = useState<string[]>(() => readCompleted(validIds));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch {
      /* storage unavailable — progress remains for this visit */
    }
  }, [completed]);

  const completedSet = new Set(completed);
  const done = stages.filter((stage) => completedSet.has(stage.id)).length;
  const percent = stages.length ? Math.round((done / stages.length) * 100) : 0;
  const remaining = stages
    .filter((stage) => !completedSet.has(stage.id))
    .reduce((sum, stage) => sum + stage.estimateMinutes, 0);

  const toggle = (id: string) => {
    setCompleted((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div
      id="build-progress-tracker"
      className="hud-frame rounded-xl border border-neutral-900 bg-neutral-950/60 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Source-build progress tracker</h3>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed">
            Tick each pipeline stage as it finishes. Progress is saved in this browser only.
            Time estimates are approximate and depend on network speed and hardware.
          </p>
        </div>
        {done > 0 && (
          <HudButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCompleted([])}
          >
            Reset progress
          </HudButton>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400">
        <span>
          {done} of {stages.length} stages complete · {percent}%
        </span>
        <span className="text-cyan-300/90">
          {done === stages.length && stages.length > 0
            ? 'All stages checked off'
            : `Estimated ~${remaining} min remaining`}
        </span>
      </div>
      <div
        className="hud-progress hud-progress--static mt-2"
        data-tone="cyan"
        role="progressbar"
        aria-label="Source build progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${done} of ${stages.length} stages complete`}
      >
        <span
          className="hud-progress__fill"
          style={{ width: `${percent}%` }}
          aria-hidden="true"
        />
      </div>

      <fieldset className="mt-4">
        <legend className="sr-only">Build stages</legend>
        <ul className="grid list-none grid-cols-1 gap-2 p-0 m-0 sm:grid-cols-2">
          {stages.map((stage) => {
            const checked = completedSet.has(stage.id);
            return (
              <li key={stage.id}>
                <label
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                    checked
                      ? 'border-cyan-400/40 bg-cyan-500/10 text-white'
                      : 'border-neutral-900 bg-neutral-950/50 text-slate-300 hover:border-neutral-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(stage.id)}
                    className="sr-only"
                    data-build-stage={stage.id}
                  />
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-cyan-300 bg-cyan-400 text-black'
                        : 'border-neutral-700 bg-neutral-950'
                    }`}
                  >
                    {checked && <CheckIcon className="h-3 w-3" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="mono-text mr-1.5 text-[10px] text-cyan-300/80">
                      [{stage.index}]
                    </span>
                    {stage.title}
                  </span>
                  <span className="mono-text shrink-0 text-[10px] text-slate-400">
                    {stage.estimateLabel}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
    </div>
  );
}
