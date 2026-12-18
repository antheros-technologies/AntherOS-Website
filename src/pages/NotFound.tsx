import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import GlitchText from '../components/GlitchText/GlitchText';
import Meteors from '../components/premium/Meteors';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import { AlertTriangleIcon } from '../components/ui/icons';

const QUICK_ROUTES = [
  { label: 'Releases', to: '/releases' },
  { label: 'Contributors', to: '/contributors' },
  { label: 'Donate', to: '/donate' },
  { label: 'Contact', to: '/contact' },
] as const;

export default function NotFound() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    document.title = '404 | Signal Lost - AntherOS';
  }, []);

  const missingRoute = `${pathname}${search}` || '/';

  return (
    <div className="relative flex flex-col flex-grow overflow-hidden">
      <div className="error-grid" aria-hidden="true" />
      <Meteors number={9} className="error-meteors" />
      <div className="fixed top-1/4 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-cyan-500/5 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-1/4 right-1/4 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-indigo-500/5 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <main className="relative z-10 flex-grow flex flex-col items-center justify-center text-center px-4 sm:px-6 pt-12 sm:pt-16 pb-12 sm:pb-16">
        <AnimatedContent
          distance={24}
          blur={6}
          duration={0.9}
          ease="power3.out"
          threshold={0.12}
          once
        >
          <div className="flex justify-center mb-4 sm:mb-5">
            <HudBadge
              tone="red"
              ping
              className="px-3.5 py-1.5 text-[10px] sm:text-xs tracking-[0.14em]"
            >
              <AlertTriangleIcon className="h-3.5 w-3.5" />
              CRITICAL_ERR // ROUTE_NOT_FOUND
            </HudBadge>
          </div>

          <div className="error-code-stage">
            <div className="error-reticle" aria-hidden="true" />
            <span className="error-code-ghost" aria-hidden="true">
              404
            </span>
            <div
              role="heading"
              aria-level={1}
              aria-label="404 — Page Not Found"
              className="error-code"
            >
              <GlitchText
                mode="slices"
                trigger="hover"
                enableShadows
                shadowColors={['#22d3ee', '#f43f5e']}
                speed={0.55}
                intensity={0.55}
                offset={10}
                color="#f8fafc"
                fontSize="clamp(5.25rem, 20vw, 10rem)"
                fontWeight={900}
              >
                404
              </GlitchText>
            </div>
          </div>

          <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight mb-3 text-balance">
            Target Node Missing From Pipeline
          </h2>
          <p className="text-sm sm:text-base text-slate-400 max-w-lg mx-auto mb-8 leading-relaxed">
            The page environment layout you are trying to sync with does not
            exist or has been shifted to a clean partition logic block.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-sm sm:max-w-none mx-auto">
            <HudButton
              to="/"
              variant="primary"
              size="lg"
              arrow="right"
              className="w-full sm:w-auto"
            >
              Return to Core Node
            </HudButton>
            <HudButton
              to="/releases"
              variant="secondary"
              size="lg"
              arrow="none"
              className="w-full sm:w-auto"
            >
              Open Release Archive
            </HudButton>
          </div>
        </AnimatedContent>

        <AnimatedContent
          distance={24}
          blur={6}
          duration={0.9}
          ease="power3.out"
          threshold={0.12}
          delay={0.1}
          once
          className="w-full max-w-xl mt-8 sm:mt-10"
        >
          <HudPanel
            tone="red"
            className="w-full text-left shadow-2xl"
            innerClassName="overflow-hidden"
          >
            <div className="hud-terminal__bar">
              <span className="hud-terminal__dot bg-red-500/80" />
              <span className="hud-terminal__dot bg-amber-400/70" />
              <span className="hud-terminal__dot bg-cyan-400/70" />
              <span className="ml-2 truncate">antheros://diagnostics</span>
              <span className="ml-auto hidden sm:inline text-red-300/80">
                TRACE_FAILED
              </span>
            </div>
            <div className="hud-terminal__body">
              <p>
                <span className="text-cyan-400">$</span> resolve-route --path{' '}
                <span className="text-white break-all">
                  &quot;{missingRoute}&quot;
                </span>
              </p>
              <p className="text-red-300/90">
                <span className="text-red-400">✕</span> ERR_ROUTE_UNRESOLVED ::
                no matching node in routing table
              </p>
              <p>
                <span className="text-slate-500">→</span> registry.lookup()
                returned no bound address
              </p>
              <p>
                <span className="text-slate-500">→</span> fallback route{' '}
                <span className="text-cyan-300">core-node</span> is online
                <span className="hud-cursor" aria-hidden="true" />
              </p>
            </div>
          </HudPanel>
        </AnimatedContent>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] font-mono uppercase tracking-[0.14em] text-slate-500">
          <span className="text-slate-600">Explore:</span>
          {QUICK_ROUTES.map(({ label, to }) => (
            <Link key={to} to={to} className="error-quick-link">
              {label}
            </Link>
          ))}
        </div>
      </main>

      <div className="relative z-10 px-4 sm:px-6 pb-6 max-w-7xl w-full mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-center text-[10px] sm:text-[11px] mono-text text-neutral-600 tracking-wider uppercase">
        <div className="inline-flex items-center gap-2">
          <span className="hud-status-dot" data-tone="emerald" aria-hidden="true" />
          System State: Operational
        </div>
        <div>Diagnostic Code: 0x00000194</div>
      </div>
    </div>
  );
}
