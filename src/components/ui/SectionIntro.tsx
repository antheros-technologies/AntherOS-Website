import type { ReactNode } from 'react';
import SectionPermalink from '../SectionPermalink';

interface SectionIntroProps {
  index: string;
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: 'center' | 'left';
  className?: string;
  permalinkId?: string;
  permalinkLabel?: string;
}

/** Numbered HUD section header: [01] ── CORE DIRECTIVE ── */
export default function SectionIntro({
  index,
  eyebrow,
  title,
  subtitle,
  align = 'center',
  className = '',
  permalinkId,
  permalinkLabel,
}: SectionIntroProps) {
  const centered = align === 'center';
  return (
    <div className={`${centered ? 'text-center mx-auto' : 'text-left'} ${className}`.trim()}>
      <div
        className={`flex items-center gap-3 mono-text text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-300 ${
          centered ? 'justify-center' : ''
        }`}
      >
        <span className="text-cyan-300/80">[{index}]</span>
        <span
          aria-hidden="true"
          className="h-px w-5 bg-gradient-to-r from-transparent to-cyan-400/60"
        />
        <span>{eyebrow}</span>
        <span
          aria-hidden="true"
          className="h-px w-5 bg-gradient-to-l from-transparent to-cyan-400/60"
        />
      </div>
      <h2 className="mt-3 text-2xl sm:text-4xl font-extrabold text-white tracking-tight text-balance">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-sm sm:text-base text-slate-400 leading-relaxed">
          {subtitle}
        </p>
      )}
      {permalinkId && (
        <div className={`mt-3 flex ${centered ? 'justify-center' : ''}`}>
          <SectionPermalink
            id={permalinkId}
            label={permalinkLabel ?? eyebrow}
          />
        </div>
      )}
    </div>
  );
}
