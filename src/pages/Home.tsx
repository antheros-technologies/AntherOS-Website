import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Aurora from '../components/Aurora/Aurora';
import Counter from '../components/Counter/Counter';
import GradientText from '../components/GradientText/GradientText';
import LogoLoop, { type LogoItem } from '../components/LogoLoop/LogoLoop';
import Magnet from '../components/Magnet/Magnet';
import ShaBox from '../components/ShaBox';
import SplitText from '../components/SplitText/SplitText';
import SpotlightCard from '../components/SpotlightCard/SpotlightCard';
import StarBorder from '../components/StarBorder/StarBorder';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import SectionIntro from '../components/ui/SectionIntro';
import { TerminalIcon } from '../components/ui/icons';
import { assetUrl } from '../lib/assets';
import { useFinePointer, useInView, usePrefersReducedMotion } from '../lib/hooks';
import { formatBytes, useCoreReleases } from '../lib/releases';

const BRAND_GRADIENT = ['#22d3ee', '#2dd4bf', '#818cf8'];
const SPOTLIGHT_STYLE = {
  backgroundColor: 'rgba(255, 255, 255, 0.04)',
  backdropFilter: 'blur(16px) saturate(120%)',
  WebkitBackdropFilter: 'blur(16px) saturate(120%)',
} as const;

const STACK_ITEMS = [
  'Pop!_OS Stability Core',
  'XanMod Kernel',
  'Flawless Vulkan Layers',
  'GameMode Daemon',
  'Stripped Compositor',
  'Zero Bloat',
  'Low System Latency',
  'Native Driver Integration',
];

const HERO_STATS = [
  { value: 5, decimals: 0, suffix: '', label: 'Wallpapers · Pack 1.5', tone: 'cyan' },
  { value: 100, decimals: 0, suffix: '%', label: 'Open Source', tone: 'teal' },
  { value: 1, decimals: 0, suffix: '', label: 'Solo Maintainer', tone: 'purple' },
  { value: 2, decimals: 0, suffix: '', label: 'Active Core Nodes', tone: 'blue' },
] as const;

const ICONS = {
  kernel: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="7" y="7" width="10" height="10" rx="2" />
      <rect x="10" y="10" width="4" height="4" rx="1" />
      <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
    </svg>
  ),
  gpu: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="7" width="20" height="10" rx="2" />
      <circle cx="8" cy="12" r="2" />
      <circle cx="15.5" cy="12" r="2" />
      <path d="M5.5 17v3M17.5 17v3" />
    </svg>
  ),
  layers: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 3 8l9 5 9-5-9-5Z" />
      <path d="m3 13 9 5 9-5" />
      <path d="m3 18 9 5 9-5" />
    </svg>
  ),
};

const ABOUT_CARDS = [
  {
    index: '01',
    icon: ICONS.kernel,
    title: 'Kernel Tuning',
    body: 'You can choose between latest kernel for stability and XanMod kernel for the max performance',
  },
  {
    index: '02',
    icon: ICONS.gpu,
    title: 'Driver Integration',
    body: 'Out-of-the-box support for modern graphics cards alongside native Vulkan translation layers to handle highly intensive processing environments.',
  },
  {
    index: '03',
    icon: ICONS.layers,
    title: 'Stripped Compositor',
    body: 'A lightweight rendering shell completely bypasses traditional desktop lag, preserving computing resources solely for your running tasks.',
  },
];

const FEATURE_CARDS = [
  {
    badge: 'Performance Mod',
    badgeTone: 'cyan',
    title: 'GameMode Daemon Built-In',
    body: 'AntherOS hooks natively into Feral GameMode scripting variables, allocating high-priority CPU thread structures and adjusting power profiles automatically upon runtime execution.',
    status: 'Status: Fully Operational',
  },
  {
    badge: 'UI Engine',
    badgeTone: 'purple',
    title: 'Immersive Desktop Topology',
    body: 'No heavy graphical suites. Enjoy optimized desktop layouts built to minimize context switches, featuring deep dark aesthetic patterns and smooth workspace swapping.',
    status: 'Render Pipeline: Hardware Accelerated',
  },
] as const;

const RELEASE_TAGS = [
  'GameMode Daemon',
  'Hardware Accelerated',
  'Custom Desktop Topology',
  'Pop!_OS Core',
];

function SectionReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <AnimatedContent
      distance={28}
      blur={6}
      duration={0.9}
      ease="power3.out"
      threshold={0.12}
      delay={delay}
      once
      className={className}
    >
      {children}
    </AnimatedContent>
  );
}

/**
 * Full desktop screenshot preview. The 16:9 capture is always rendered at its
 * natural aspect ratio with no clipping, zoom or overlays — every pixel stays
 * visible on phones, tablets and desktops alike.
 */
function EnvironmentPreview() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
      <HudPanel tone="cyan" className="shadow-2xl" innerClassName="overflow-hidden">
        <div className="hud-terminal__bar">
          <TerminalIcon className="h-3.5 w-3.5 shrink-0 text-cyan-300/80" aria-hidden="true" />
          <span className="truncate">AntherOS // desktop-environment</span>
          <span className="ml-auto shrink-0 text-cyan-300/70">1920 × 1080</span>
        </div>
        <div className="bg-black/40 p-2 sm:p-3 md:p-4">
          <div className="border border-neutral-900/80 bg-black shadow-inner">
            <picture>
              <source
                type="image/avif"
                srcSet={[640, 960, 1280, 1920]
                  .map((w) => `${assetUrl(`mockup-${w}.avif`)} ${w}w`)
                  .join(', ')}
                sizes="(min-width: 1280px) 1152px, (min-width: 768px) calc(100vw - 64px), calc(100vw - 40px)"
              />
              <source
                type="image/webp"
                srcSet={[640, 960, 1280, 1920]
                  .map((w) => `${assetUrl(`mockup-${w}.webp`)} ${w}w`)
                  .join(', ')}
                sizes="(min-width: 1280px) 1152px, (min-width: 768px) calc(100vw - 64px), calc(100vw - 40px)"
              />
              <img
                src={assetUrl('mockup-1280.webp')}
                alt="AntherOS Custom Desktop Workspace Environment Screenshot"
                width={1920}
                height={1080}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="block h-auto w-full select-none"
              />
            </picture>
          </div>
        </div>
        <div className="flex flex-col items-center gap-3 border-t border-neutral-900/70 px-4 pb-5 pt-4 sm:flex-row sm:flex-wrap sm:justify-between sm:px-6 sm:pb-6">
          <HudBadge tone="cyan" ping>
            Native Shell · Zero Bloat
          </HudBadge>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-end">
            {RELEASE_TAGS.map((tag) => (
              <span key={tag} className="hud-chip" data-tone="cyan">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </HudPanel>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const { ref: heroRef, inView: heroInView } = useInView<HTMLElement>('200px');
  const { latest, downloads } = useCoreReleases();
  const latestAsset = latest?.assets[0];

  const stackLogos = useMemo<LogoItem[]>(
    () =>
      STACK_ITEMS.map((label) => ({
        node: (
          <span
            className="hud-chip px-3.5 py-1.5 text-[11px] sm:text-xs"
            data-tone="cyan"
          >
            {label}
          </span>
        ),
        title: label,
        ariaLabel: label,
      })),
    [],
  );

  const handleDownload = () => {
    if (!latestAsset) {
      navigate('/releases');
      return;
    }
    window.open(latestAsset.downloadUrl, '_blank', 'noopener,noreferrer');
    navigate('/thankyou');
  };

  return (
    <>
      {/* Ambient page glows (original) */}
      <div className="fixed top-0 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-cyan-500/5 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-indigo-500/5 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <main id="main-content" tabIndex={-1}>
      {/* Header / Hero */}
      <header ref={heroRef} className="relative overflow-hidden text-center">
        <div aria-hidden="true" className="absolute inset-0">
          <Aurora
            colorStops={BRAND_GRADIENT}
            amplitude={1.1}
            blend={0.65}
            speed={0.65}
            glow={0.9}
            opacity={0.72}
            mouseInteraction={false}
            intro
            paused={reducedMotion || !heroInView}
          />
        </div>
        <div aria-hidden="true" className="hero-vignette" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-24 pb-14 sm:pb-20">
          <div className="flex justify-center mb-6">
            <img
              src={assetUrl('logo-256.webp')}
              srcSet={`${assetUrl('logo-128.webp')} 128w, ${assetUrl('logo-256.webp')} 256w`}
              sizes="(min-width: 640px) 112px, 80px"
              width={112}
              height={112}
              alt="AntherOS Graphic"
              fetchPriority="high"
              className="h-20 w-20 sm:h-28 sm:w-28 object-contain"
            />
          </div>
          <div className="mb-6 sm:mb-8 flex justify-center">
            <HudBadge
              tone="cyan"
              ping
              className="px-3.5 sm:px-4 py-2 text-[11px] sm:text-xs tracking-[0.12em]"
            >
              Engineered on the Rock-Solid Pop!_OS Stability Core
            </HudBadge>
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-7xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.15] sm:leading-[1.1] mb-6">
            <SplitText
              text="The Linux Workspace"
              tag="span"
              splitType="words"
              effect="rise"
              trigger="view"
              duration={0.9}
              delay={70}
              ease="power3.out"
              threshold={0.2}
              className="block"
              textAlign="center"
            />
            <br className="hidden sm:inline" />
            <GradientText colors={BRAND_GRADIENT} animationSpeed={6}>
              Built for Competitive Play.
            </GradientText>
          </h1>
          <p className="text-sm sm:text-lg md:text-xl text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed mb-10 sm:mb-12 px-2">
            AntherOS balances high-tier styling with specialized performance tuning. Zero bloat, low system latency, and total game driver integration built over custom desktop configurations.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto px-4">
            <HudButton
              to="/donate"
              variant="primary"
              size="lg"
              arrow="right"
              className="w-full sm:w-auto"
            >
              Fund Project
            </HudButton>
            <HudButton
              href="https://github.com/antheros-technologies"
              target="_blank"
              rel="noreferrer"
              variant="secondary"
              size="lg"
              arrow="external"
              className="w-full sm:w-auto"
            >
              GitHub Pipeline
            </HudButton>
            <Magnet
              padding={90}
              magnetStrength={2.5}
              maxOffset={10}
              disabled={!finePointer || reducedMotion}
              wrapperClassName="w-full sm:w-auto"
            >
              <HudButton
                to="/#download"
                variant="secondary"
                size="lg"
                arrow="right"
                data-cursor-label="Download"
                className="w-full sm:w-auto"
              >
                Download Release
              </HudButton>
            </Magnet>
          </div>

          {/* Live spec band */}
          <div className="mt-12 sm:mt-18 grid grid-cols-2 lg:grid-cols-4 gap-3 text-left">
            {HERO_STATS.map((stat, i) => (
              <div
                key={stat.label}
                className="hud-stat"
                data-tone={stat.tone}
              >
                <span className="hud-stat__index" aria-hidden="true">
                  [0{i + 1}]
                </span>
                <span className="block text-2xl sm:text-3xl font-extrabold text-white mono-text leading-none">
                  <Counter
                    value={stat.value}
                    decimals={stat.decimals}
                    suffix={stat.suffix}
                    fontSize="1em"
                    fontWeight={800}
                    textColor="#ffffff"
                    duration={1.4}
                    stagger={0.05}
                    intro
                  />
                </span>
                <span className="block mt-2 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 mono-text">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Core stack marquee */}
      <section className="relative border-y border-neutral-900 bg-neutral-950/40 py-5 overflow-hidden">
        <LogoLoop
          logos={stackLogos}
          speed={42}
          gap={14}
          logoHeight={24}
          direction="left"
          pauseOnHover
          fadeOut
          fadeOutColor="#030303"
          fadeOutWidth={0.1}
          ariaLabel="AntherOS core stack"
        />
      </section>

      {/* About Directive */}
      <section id="about" className="py-16 sm:py-24 border-b border-neutral-950 bg-black relative scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionReveal className="max-w-3xl mx-auto mb-16 sm:mb-20">
            <SectionIntro
              index="01"
              eyebrow="Core Directive"
              title="Why drop frames when you can drop targets? We optimized the pipeline."
            />
          </SectionReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {ABOUT_CARDS.map((card, i) => (
              <SectionReveal key={card.index} delay={i * 0.08} className="h-full">
                <SpotlightCard
                  spotlightColor="rgba(34, 211, 238, 0.22)"
                  intensity={1.1}
                  theme="dark"
                  className="h-full hud-frame"
                  style={SPOTLIGHT_STYLE}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="text-cyan-400 font-bold mono-text text-sm">[{card.index}]</div>
                    <div className="hud-icon-tile" data-tone="cyan">
                      {card.icon}
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{card.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{card.body}</p>
                </SpotlightCard>
              </SectionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 sm:py-24 border-b border-neutral-900 bg-neutral-950/40 relative scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionReveal className="max-w-3xl mx-auto mb-16 sm:mb-20">
            <SectionIntro
              index="02"
              eyebrow="System Capabilities"
              title="Advanced System Configurations"
            />
          </SectionReveal>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            {FEATURE_CARDS.map((card, i) => (
              <SectionReveal key={card.title} delay={i * 0.08} className="h-full">
                <SpotlightCard
                  spotlightColor="rgba(34, 211, 238, 0.22)"
                  intensity={1.1}
                  theme="dark"
                  className="h-full flex flex-col justify-between hud-frame"
                  style={SPOTLIGHT_STYLE}
                >
                  <div>
                    <HudBadge tone={card.badgeTone}>{card.badge}</HudBadge>
                    <h3 className="text-2xl font-bold text-white mt-4 mb-2">{card.title}</h3>
                    <p className="text-sm sm:text-base text-slate-400 leading-relaxed">{card.body}</p>
                  </div>
                  <div className="mt-8 border-t border-neutral-900 pt-4 flex items-center gap-2.5 text-xs font-medium text-slate-400 tracking-wider uppercase mono-text">
                    <span
                      className="hud-status-dot hud-status-dot--pulse"
                      data-tone={card.badgeTone}
                      aria-hidden="true"
                    />
                    {card.status}
                  </div>
                </SpotlightCard>
              </SectionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Desktop Preview — full uncropped 16:9 capture */}
      <section id="environment" className="bg-black relative scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-10 sm:pb-14 text-center">
          <SectionReveal className="max-w-3xl mx-auto">
            <SectionIntro
              index="03"
              eyebrow="Environment Interface"
              title="Desktop Environment & Shell Setup"
              subtitle="A true native look at the production interface execution layout."
            />
          </SectionReveal>
        </div>

        <EnvironmentPreview />
      </section>

      {/* Download Section */}
      <section id="download" className="py-16 sm:py-24 border-t border-neutral-900 bg-neutral-950/20 relative scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionReveal>
            <HudPanel
              tone="cyan"
              className="max-w-2xl mx-auto"
              innerClassName="p-6 sm:p-12 text-center relative overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="absolute -top-24 -left-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"
              />
              <div className="relative z-10">
                <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
                  Deploy <span className="brand-gradient-text">AntherOS</span> Architecture
                </h2>
                <p className="text-sm sm:text-base text-slate-400 max-w-md mx-auto mb-8">
                  Published release assets are delivered from the AntherOS-Core GitHub release
                  channel. For the current reproducible pipeline, build AntherOS from source on a
                  clean Pop!_OS installation. Always back up active partitions before flashing
                  removable media.
                </p>
                <div className="mb-6 flex justify-center">
                  <HudBadge
                    tone="cyan"
                    ping
                    className="px-4 py-2 text-[11px] sm:text-xs tracking-[0.12em]"
                  >
                    Release Channel Downloads:{' '}
                    <Counter
                      value={downloads}
                      fontSize="1em"
                      fontWeight={700}
                      textColor="#ffffff"
                      duration={1.3}
                      intro
                    />
                  </HudBadge>
                </div>
                <div className="max-w-md mx-auto">
                  <StarBorder
                    as="button"
                    type="button"
                    onClick={handleDownload}
                    data-cursor-label="Download"
                    className="w-full font-extrabold text-sm sm:text-base shadow-xl shadow-cyan-500/10"
                    style={{ background: 'linear-gradient(90deg, #06b6d4, #2dd4bf)' }}
                    color="#ffffff"
                    trailColor="#a5f3fc"
                    backgroundColor="#06b6d4"
                    textColor="#000000"
                    borderColor="rgba(0, 0, 0, 0.22)"
                    radius={12}
                    thickness={1.5}
                    duration={4.5}
                    stars={2}
                    glow={1}
                    hover="brighten"
                    sparkle
                  >
                    {latestAsset ? 'Download Latest Release' : 'Open Release Archive'}
                  </StarBorder>
                  {latest && latestAsset && (
                    <p className="mt-3 text-xs text-slate-400">
                      Latest:{' '}
                      <Link
                        to={`/releases/${latest.slug}`}
                        className="text-cyan-300 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:text-cyan-200"
                      >
                        {latest.title}
                      </Link>{' '}
                      · {latestAsset.name} · {formatBytes(latestAsset.size)}
                    </p>
                  )}
                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <HudButton
                      to="/docs"
                      variant="secondary"
                      size="md"
                      arrow="right"
                      block
                    >
                      Install from Source
                    </HudButton>
                    <HudButton
                      to="/releases"
                      variant="secondary"
                      size="md"
                      arrow="right"
                      block
                    >
                      View All Releases
                    </HudButton>
                  </div>
                  <div className="flex flex-col items-center gap-4 mt-6">
                    <HudButton
                      href="https://github.com/antheros-technologies"
                      target="_blank"
                      rel="noreferrer"
                      variant="ghost"
                      size="sm"
                      arrow="external"
                    >
                      Explore GitHub Org
                    </HudButton>
                    {latestAsset?.sha256 && (
                      <ShaBox
                        label={`${latestAsset.name} SHA-256 · Release ${latest.tag}`}
                        hash={latestAsset.sha256}
                        collapsible
                      />
                    )}
                  </div>
                </div>
              </div>
            </HudPanel>
          </SectionReveal>
        </div>
      </section>
      </main>
    </>
  );
}
