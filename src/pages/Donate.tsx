import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import GlareHover from '../components/GlareHover/GlareHover';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';

export default function Donate() {
  return (
    <div className="flex flex-col justify-between">
      <div className="fixed top-0 left-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-16 sm:pb-24 text-center w-full"
      >
        <div className="flex justify-center">
          <Breadcrumbs
            items={[
              { name: 'Home', path: '/' },
              { name: 'Donate', path: '/donate/' },
            ]}
          />
        </div>
        <div className="flex justify-center mb-6">
          <HudButton to="/" variant="ghost" size="sm" arrow="left">
            Return to Core Node
          </HudButton>
        </div>
        <AnimatedContent distance={28} blur={6} duration={0.9} ease="power3.out" threshold={0.12} once>
          <div className="max-w-2xl mx-auto mb-10 sm:mb-12">
            <div className="flex justify-center mb-4">
              <HudBadge tone="cyan" ping className="px-3.5 py-1.5 text-[11px] sm:text-xs">
                // Community Sustainability
              </HudBadge>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">
              Fuel the <span className="brand-gradient-text">Ecosystem</span>
            </h1>
            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              AntherOS is completely free and open-source, the development team is limited to one personnel (Anagh Barnwal) only. Your backing directly funds our costs.
            </p>
          </div>

          {/* Buy Me a Coffee Embed Container */}
          <HudPanel
            tone="cyan"
            className="max-w-2xl mx-auto shadow-2xl"
            innerClassName="p-6 sm:p-12 flex flex-col items-center justify-center gap-6"
          >
            <span className="hud-icon-tile hud-icon-tile--lg" data-tone="cyan">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
              </svg>
            </span>

            <h2 className="text-lg sm:text-xl font-bold text-white">Support via Buy Me a Coffee</h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md">
              Click below to open our secure support portal. You can choose a quick one-time coffee boost or set up recurring developer backing.
            </p>

            {/* Custom Buy Me a Coffee Button */}
            <div className="py-2">
              <GlareHover
                width="auto"
                height="auto"
                background="transparent"
                borderRadius="12px"
                borderColor="transparent"
                glareColor="#67e8f9"
                glareOpacity={0.4}
                glareAngle={-30}
                glareSize={42}
                variant="sheen"
                transitionDuration={800}
                className="shadow-xl shadow-cyan-500/10"
              >
                <a
                  href="https://www.buymeacoffee.com/anagh9090"
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                >
                  <img
                    src="https://img.buymeacoffee.com/button-api/?text=Help AntherOS Grow&emoji=☕&slug=anagh9090&button_colour=00ffff&font_colour=000000&font_family=Comic&outline_colour=000000&coffee_colour=FFDD00"
                    alt="Buy Me a Coffee"
                    width={262}
                    height={50}
                    className="block rounded-xl w-[262px] max-w-full h-auto"
                  />
                </a>
              </GlareHover>
            </div>

            <p className="w-full border-t border-neutral-900 pt-4 flex items-center justify-center gap-2 text-[11px] text-slate-400 mono-text">
              🔒 Secure transactions processed externally by Buy Me a Coffee.
            </p>
          </HudPanel>
        </AnimatedContent>
      </main>
    </div>
  );
}
