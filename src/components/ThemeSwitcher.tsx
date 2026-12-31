import { ACCENTS, ACCENT_META, useAccent } from '../lib/accent';
import { PaletteIcon } from './ui/icons';

/** Footer accent selector (cyan / amber / violet), persisted locally. */
export default function ThemeSwitcher() {
  const { accent, setAccent } = useAccent();
  return (
    <div role="group" aria-label="Accent theme" className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800/80 bg-neutral-950/60 p-1">
      <span className="inline-flex items-center gap-1.5 px-1.5 mono-text text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">
        <PaletteIcon className="h-3.5 w-3.5" aria-hidden="true" />
        Accent
      </span>
      {ACCENTS.map((option) => {
        const active = accent === option;
        const meta = ACCENT_META[option];
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            aria-label={`${meta.label} accent theme`}
            data-accent-option={option}
            onClick={() => setAccent(option)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 mono-text text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
              active
                ? 'bg-cyan-400/15 text-white'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: meta.color, boxShadow: active ? `0 0 8px ${meta.color}` : undefined }}
            />
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}
