import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';

export default function ThankYou() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="relative flex items-center justify-center flex-grow min-h-[70vh] px-4 py-12 sm:py-16"
    >
      <div className="fixed top-1/4 left-1/3 w-[360px] h-[360px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none -z-20" />
      <div
        className="fixed bottom-1/4 right-1/3 w-[380px] h-[380px] bg-teal-500/5 rounded-full blur-[130px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <HudPanel
        tone="cyan"
        className="max-w-md w-full shadow-2xl"
        innerClassName="p-6 sm:p-8 text-center relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full bg-cyan-500/10 blur-3xl"
        />
        <div className="relative z-10">
          <div className="hud-success-ring mx-auto mb-6" aria-hidden="true">
            <svg viewBox="0 0 100 100" fill="none">
              <circle
                className="ring"
                cx="50"
                cy="50"
                r="42"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset="100"
                stroke="#22d3ee"
                strokeWidth="3"
                strokeLinecap="round"
                transform="rotate(-90 50 50)"
              />
              <path
                className="check"
                d="M32 52 L45 64 L70 38"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset="100"
                stroke="#2dd4bf"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mb-2 text-white">
            Download <span className="brand-gradient-text">Started</span>
          </h1>
          <p className="text-neutral-300 text-sm sm:text-base leading-relaxed mb-8">
            Thank you for choosing AntherOS. Your release download is opening in a new tab
            from GitHub. If it did not start, open the release archive to grab the file
            directly and verify its SHA-256 checksum.
          </p>
          <HudButton to="/releases" variant="primary" size="md" arrow="right" block>
            Browse Releases
          </HudButton>
          <HudButton to="/docs" variant="secondary" size="md" arrow="right" block className="mt-3">
            Install Guide
          </HudButton>
          <HudButton to="/" variant="ghost" size="md" arrow="left" block className="mt-3">
            Return to Core Node
          </HudButton>
        </div>
      </HudPanel>
    </main>
  );
}
