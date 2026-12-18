import { useMemo } from 'react';

interface MeteorsProps {
  number?: number;
  className?: string;
}

/**
 * Free premium effect adapted from Aceternity UI's Meteors component
 * (aceternity.com — free to use). Pure CSS animation, no dependencies.
 */
export default function Meteors({ number = 9, className = '' }: MeteorsProps) {
  const meteors = useMemo(() => {
    // Deterministic pseudo-random layout keeps render pure and stable.
    const rand = (i: number, salt: number) => {
      const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return Array.from({ length: number }, (_, i) => ({
      id: i,
      left: `${Math.round(rand(i, 1) * 100)}%`,
      top: `${Math.round(rand(i, 2) * 46) - 16}%`,
      delay: `${(-rand(i, 3) * 10).toFixed(2)}s`,
      duration: `${(4.5 + rand(i, 4) * 5).toFixed(2)}s`,
    }));
  }, [number]);

  return (
    <div aria-hidden="true" className={`meteors ${className}`.trim()}>
      {meteors.map((meteor) => (
        <span
          key={meteor.id}
          className="meteor"
          style={{
            left: meteor.left,
            top: meteor.top,
            animationDelay: meteor.delay,
            animationDuration: meteor.duration,
          }}
        >
          <span className="meteor__tail" />
        </span>
      ))}
    </div>
  );
}
