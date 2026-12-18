import type { ReactNode } from 'react';

export type HudTone =
  | 'cyan'
  | 'teal'
  | 'amber'
  | 'red'
  | 'purple'
  | 'blue'
  | 'emerald'
  | 'slate';

interface HudBadgeProps {
  tone?: HudTone;
  dot?: boolean;
  ping?: boolean;
  children: ReactNode;
  className?: string;
}

/** Cut-corner terminal-style label chip with an optional status dot. */
export default function HudBadge({
  tone = 'cyan',
  dot = true,
  ping = false,
  children,
  className = '',
}: HudBadgeProps) {
  return (
    <span
      className={`hud-badge ${className}`.trim()}
      data-tone={tone}
    >
      {dot && (
        <span
          className={`hud-badge__dot${ping ? ' hud-badge__dot--ping' : ''}`}
          aria-hidden="true"
        />
      )}
      <span className="hud-badge__text">{children}</span>
    </span>
  );
}
