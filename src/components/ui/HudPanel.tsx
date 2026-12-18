import type { HTMLAttributes } from 'react';
import type { HudTone } from './HudBadge';

interface HudPanelProps extends HTMLAttributes<HTMLDivElement> {
  tone?: HudTone;
  innerClassName?: string;
}

/** Cut-corner glass-dark panel with a gradient border frame. */
export default function HudPanel({
  tone = 'cyan',
  className = '',
  innerClassName = '',
  children,
  ...rest
}: HudPanelProps) {
  return (
    <div className={`hud-panel ${className}`.trim()} data-tone={tone} {...rest}>
      <div className={`hud-panel__inner ${innerClassName}`.trim()}>
        {children}
      </div>
    </div>
  );
}
