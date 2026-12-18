import { useEffect } from 'react';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import ShaBox from '../components/ShaBox';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import { ISO_SHA256 } from '../lib/firebase';

export default function Releases() {
  useEffect(() => {
    document.title = 'Release Archive | AntherOS';
  }, []);

  return (
    <div className="flex flex-col min-h-[70vh]">
      <div className="cyber-grid" />
      <div className="grid-fade" />
      <div className="fixed top-0 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-cyan-500/5 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-indigo-500/5 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <header className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-10 sm:pb-12 w-full">
        <HudButton to="/" variant="ghost" size="sm" arrow="left" className="mb-6">
          Return to Core Node
        </HudButton>
        <div>
          <HudBadge
            tone="cyan"
            ping
            className="mb-5 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs"
          >
            System Architecture Vault
          </HudBadge>
        </div>
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.15] mb-4">
          Release <span className="brand-gradient-text">History.</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-400 max-w-2xl font-normal leading-relaxed">
          Access previous iteration branches, LTS kernels, and legacy architectural builds of AntherOS. Flash using standard block writing utilities.
        </p>
      </header>

      <main className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24 relative z-10 space-y-6">
        {/* ANTHEROS MK2 (Currently Building Status) */}
        <AnimatedContent distance={28} blur={6} duration={0.9} ease="power3.out" threshold={0.12} once>
          <HudPanel tone="amber" innerClassName="p-6 sm:p-8 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"
            />
            {/* Light sweep suggesting the image is still being compiled */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/90 to-transparent animate-scan"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent animate-scan"
              style={{ animationDelay: '1.6s', animationDuration: '6.5s' }}
            />
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
              <div className="space-y-4 flex-grow">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-2xl font-bold text-white tracking-tight">AntherOS MK2</h2>
                  <HudBadge tone="amber" ping>
                    In Building • Coming Soon
                  </HudBadge>
                </div>
                <div
                  className="hud-progress max-w-xs"
                  data-tone="amber"
                  role="progressbar"
                  aria-label="AntherOS MK2 build progress"
                  aria-valuetext="In building"
                >
                  <span className="hud-progress__bar" />
                </div>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                  The upcoming performance iteration. Currently compiling and undergoing final stability stress-tests. Going out soon with advanced scheduling models and driver packages.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="hud-chip" data-tone="amber">
                    Status: Compiling Image
                  </span>
                  <span className="hud-chip" data-tone="amber">
                    Target: Release Imminent
                  </span>
                </div>
              </div>
              <div className="shrink-0 w-full md:w-auto">
                <HudButton
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled
                  className="w-full md:w-auto"
                >
                  Building Pipeline...
                </HudButton>
              </div>
            </div>
          </HudPanel>
        </AnimatedContent>

        {/* ANTHEROS MK1 (With Integrity Hash Section) */}
        <AnimatedContent distance={28} blur={6} duration={0.9} ease="power3.out" threshold={0.12} delay={0.08} once>
          <HudPanel tone="slate" innerClassName="p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="space-y-4 flex-grow">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-xl font-bold text-white tracking-tight">AntherOS MK1</h2>
                  <HudBadge tone="emerald" dot>
                    Initial Node | Stable
                  </HudBadge>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                  The original bare-metal proof of concept based heavily on the Pop!_OS core. Features the first stable environment.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="hud-chip" data-tone="cyan">
                    Kernel: 7.0.11-76070011-generic
                  </span>
                  <span className="hud-chip" data-tone="cyan">
                    Size: ~8.2 GB
                  </span>
                </div>
                <div className="max-w-xl mt-4">
                  <ShaBox label="MK1 ISO SHA256 Integrity Key" hash={ISO_SHA256} />
                </div>
              </div>
              <div className="shrink-0 w-full md:w-auto">
                {/* Replace '#' with your actual MK1 ISO link */}
                <HudButton
                  href="#"
                  variant="primary"
                  size="md"
                  arrow="right"
                  className="w-full md:w-auto"
                >
                  Download MK1.iso
                </HudButton>
              </div>
            </div>
          </HudPanel>
        </AnimatedContent>
      </main>
    </div>
  );
}
