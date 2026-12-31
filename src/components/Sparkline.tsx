import { useId } from 'react';

/**
 * Compact dependency-free SVG sparkline. Handles single-point series
 * honestly (one dot rather than an invented line) and flat series.
 */
export default function Sparkline({
  values,
  label,
  className = '',
}: {
  values: number[];
  label: string;
  className?: string;
}) {
  const gradientId = useId();
  const W = 180;
  const H = 48;
  const padX = 7;
  const padY = 7;
  const safeValues = values.length ? values.map((v) => (Number.isFinite(v) ? v : 0)) : [0];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const span = max - min;

  const point = (value: number, index: number): [number, number] => {
    const x =
      safeValues.length === 1
        ? W / 2
        : padX + (index / (safeValues.length - 1)) * (W - padX * 2);
    const y =
      span === 0 ? H / 2 : padY + (1 - (value - min) / span) * (H - padY * 2);
    return [x, y];
  };

  const points = safeValues.map((value, index) => point(value, index));
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${padX},${H - padY} ${line} ${W - padX},${H - padY}`;
  const last = points[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={label}
      data-sparkline
      className={`h-12 w-full overflow-visible ${className}`.trim()}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line
        x1={padX}
        y1={H - padY}
        x2={W - padX}
        y2={H - padY}
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1"
      />
      {safeValues.length > 1 && (
        <>
          <polygon points={area} fill={`url(#${gradientId})`} />
          <polyline
            points={line}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </>
      )}
      {points.map(([x, y], index) =>
        index === points.length - 1 ? (
          <circle key={index} cx={x} cy={y} r="3.2" fill="currentColor" />
        ) : null,
      )}
      {safeValues.length === 1 && (
        <circle
          cx={last[0]}
          cy={last[1]}
          r="7"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}
