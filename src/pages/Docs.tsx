import { Link } from 'react-router-dom';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import BuildTracker from '../components/BuildTracker';
import CodeBlock from '../components/CodeBlock';
import DocsToc, { type DocsTocItem } from '../components/DocsToc';
import JsonLd from '../components/JsonLd';
import SectionPermalink from '../components/SectionPermalink';
import TroubleshootWizard from '../components/TroubleshootWizard';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import SectionIntro from '../components/ui/SectionIntro';
import {
  AlertTriangleIcon,
  CopyIcon,
  PrinterIcon,
  TerminalIcon,
} from '../components/ui/icons';
import { ALL_BUILD_COMMANDS, BUILD_COMMANDS } from '../data/build-commands';
import docsContent from '../data/docs-content.json';
import { copyToClipboard } from '../lib/browser-actions';
import { faqJsonLd } from '../lib/structured-data';
import { dispatchToast } from '../lib/toast';

const CORE_REPO = 'https://github.com/antheros-technologies/AntherOS-Core';
const SITE_ORIGIN = 'https://antheros.org';
const PIPELINE_STAGES = docsContent.pipeline;
const TROUBLESHOOTING = docsContent.troubleshooting;
const FAQ = docsContent.faq;

const TOC_ITEMS: DocsTocItem[] = [
  { id: 'requirements', label: 'Requirements' },
  { id: 'build', label: 'Build steps' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'iso', label: 'Flash an ISO' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
  { id: 'faq', label: 'FAQ' },
];

const DOCS_HOWTO = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'Install AntherOS from source',
  description:
    'Transform a clean Pop!_OS installation into AntherOS using the official AntherOS-Core build script.',
  totalTime: 'PT20M',
  supply: [
    { '@type': 'HowToSupply', name: 'Pop!_OS 22.04 LTS or newer with COSMIC' },
    { '@type': 'HowToSupply', name: 'AntherOS-Core repository' },
  ],
  tool: [
    { '@type': 'HowToTool', name: 'Terminal with sudo' },
    { '@type': 'HowToTool', name: 'apt and flatpak with network access' },
  ],
  step: [
    {
      '@type': 'HowToStep',
      name: 'Clone the repository',
      text: 'Clone AntherOS-Core from GitHub and move into the source directory.',
      url: `${SITE_ORIGIN}/docs/#step-clone`,
    },
    {
      '@type': 'HowToStep',
      name: 'Export your Flatpak manifest (optional)',
      text: 'Optionally list installed Flatpak apps into flatpaks.txt for custom builds.',
      url: `${SITE_ORIGIN}/docs/#step-flatpaks`,
    },
    {
      '@type': 'HowToStep',
      name: 'Make the build script executable',
      text: 'Run chmod +x build.sh inside the source directory.',
      url: `${SITE_ORIGIN}/docs/#step-chmod`,
    },
    {
      '@type': 'HowToStep',
      name: 'Run the transformation',
      text: 'Execute sudo ./build.sh and reboot when the pipeline completes.',
      url: `${SITE_ORIGIN}/docs/#step-build`,
    },
  ],
};

const REQUIREMENTS = [
  {
    label: 'Operating system',
    value: 'Pop!_OS 22.04 LTS or newer with the COSMIC desktop',
  },
  {
    label: 'Privileges',
    value: 'Administrative access — the build script runs with sudo',
  },
  {
    label: 'Package managers',
    value: 'apt and flatpak installed and configured',
  },
  {
    label: 'Network',
    value: 'Active internet connection for APT packages and Flathub',
  },
] as const;

export default function Docs() {
  const copyAllCommands = async () => {
    const ok = await copyToClipboard(ALL_BUILD_COMMANDS);
    dispatchToast(ok ? 'All build commands copied' : 'Could not copy build commands');
  };

  return (
    <>
      <JsonLd id="docs" data={DOCS_HOWTO} />
      <JsonLd id="faq" data={faqJsonLd(FAQ)} />
      <div className="cyber-grid" />
      <div className="grid-fade" />
      <div className="fixed top-0 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-cyan-500/5 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-0 right-1/4 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-indigo-500/5 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <header className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-10 sm:pb-12 w-full">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Install Guide', path: '/docs/' },
          ]}
        />
        <HudButton to="/" variant="ghost" size="sm" arrow="left" className="mb-6 no-print">
          Return to Core Node
        </HudButton>
        <div className="mb-5">
          <HudBadge tone="cyan" ping className="px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs">
            Field Manual // Installation
          </HudBadge>
        </div>
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.15] mb-4">
          Install <span className="brand-gradient-text">AntherOS.</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-400 max-w-2xl font-normal leading-relaxed">
          AntherOS is built as a reproducible transformation pipeline over a clean Pop!_OS
          installation. Follow the steps below to turn your machine into an authentic AntherOS
          desktop, or jump to the ISO flashing guide when a release image is available.
        </p>
        <div className="docs-toolbar mt-6 flex flex-wrap items-center gap-2 no-print">
          <HudButton
            type="button"
            variant="primary"
            size="sm"
            onClick={() => void copyAllCommands()}
          >
            <span className="inline-flex items-center gap-2">
              <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Copy all build commands
            </span>
          </HudButton>
          <HudButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => window.print()}
          >
            <span className="inline-flex items-center gap-2">
              <PrinterIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Print guide
            </span>
          </HudButton>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24 relative z-10 space-y-10">
        <DocsToc items={TOC_ITEMS} />
        <AnimatedContent distance={24} blur={6} duration={0.8} ease="power3.out" threshold={0.1} once>
          <HudPanel tone="cyan" innerClassName="p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <span className="hud-icon-tile shrink-0" data-tone="cyan">
                <TerminalIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">
                  Build from source, or use a published release
                </h2>
                <p className="text-sm text-slate-400 leading-relaxed">
                  The AntherOS-Core repository does not distribute static pre-baked ISO images.
                  It provides the automated scripts, package manifests and desktop assets that
                  transform a clean Pop!_OS system. Published release artifacts (such as the
                  Wallpaper Pack 1.5 archive) are available on the{' '}
                  <Link
                    to="/releases"
                    className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
                  >
                    Releases page
                  </Link>
                  , complete with SHA-256 checksums.
                </p>
              </div>
            </div>
          </HudPanel>
        </AnimatedContent>

        <section id="requirements" aria-label="Prerequisites" className="scroll-mt-32">
          <SectionIntro
            index="01"
            eyebrow="Prerequisites"
            title="What you need before starting"
            permalinkId="requirements"
            permalinkLabel="Prerequisites"
          />
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {REQUIREMENTS.map((item, i) => (
              <AnimatedContent
                key={item.label}
                distance={20}
                blur={4}
                duration={0.7}
                ease="power3.out"
                threshold={0.1}
                delay={i * 0.05}
                once
              >
                <div className="hud-frame h-full rounded-xl border border-neutral-900 bg-neutral-950/50 p-4">
                  <p className="mono-text text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
                    {item.label}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{item.value}</p>
                </div>
              </AnimatedContent>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs sm:text-sm text-amber-100/90">
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <p>
              Use a fresh Pop!_OS install or back up your data first. The transformation
              modifies system packages, boot assets and desktop defaults.
            </p>
          </div>
        </section>

        <section id="build" aria-label="Build AntherOS from source" className="scroll-mt-32">
          <SectionIntro
            index="02"
            eyebrow="Step-by-step"
            title="Build AntherOS from source"
            permalinkId="build"
            permalinkLabel="Build steps"
          />
          <ol className="mt-6 space-y-5 list-none p-0">
            <li id="step-clone" className="scroll-mt-32">
              <HudPanel tone="cyan" innerClassName="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="mono-text text-xs font-bold text-cyan-300">[01]</span>
                  <h3 className="text-base sm:text-lg font-bold text-white">Clone the repository</h3>
                  <SectionPermalink id="step-clone" label="Clone the repository" className="ml-auto" />
                </div>
                <p className="text-sm text-slate-400 mb-4">
                  Start on a clean Pop!_OS installation with network access, then clone
                  AntherOS-Core and enter the source directory.
                </p>
                <CodeBlock label="terminal" code={BUILD_COMMANDS.clone} />
              </HudPanel>
            </li>

            <li id="step-flatpaks" className="scroll-mt-32">
              <HudPanel tone="purple" innerClassName="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="mono-text text-xs font-bold text-purple-300">[02]</span>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Export your Flatpak manifest <span className="text-slate-400 font-normal">(optional)</span>
                  </h3>
                  <SectionPermalink id="step-flatpaks" label="Export Flatpak manifest" className="ml-auto" />
                </div>
                <p className="text-sm text-slate-400 mb-4">
                  Running inside <code className="text-slate-300">AntherOS-Core/source</code>,
                  list currently installed Flatpak apps into <code className="text-slate-300">flatpaks.txt</code>{' '}
                  to customise what gets deployed on the next stage.
                </p>
                <CodeBlock label="terminal" code={BUILD_COMMANDS.flatpaks} />
              </HudPanel>
            </li>

            <li id="step-chmod" className="scroll-mt-32">
              <HudPanel tone="cyan" innerClassName="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="mono-text text-xs font-bold text-cyan-300">[03]</span>
                  <h3 className="text-base sm:text-lg font-bold text-white">Make the script executable</h3>
                  <SectionPermalink id="step-chmod" label="Make script executable" className="ml-auto" />
                </div>
                <p className="text-sm text-slate-400 mb-4">
                  Grant execute permissions to the main transformation script.
                </p>
                <CodeBlock label="terminal" code={BUILD_COMMANDS.chmod} />
              </HudPanel>
            </li>

            <li id="step-build" className="scroll-mt-32">
              <HudPanel tone="emerald" innerClassName="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="mono-text text-xs font-bold text-emerald-300">[04]</span>
                  <h3 className="text-base sm:text-lg font-bold text-white">Run the transformation</h3>
                  <SectionPermalink id="step-build" label="Run the transformation" className="ml-auto" />
                </div>
                <p className="text-sm text-slate-400 mb-4">
                  Execute the pipeline with sudo, wait for all six stages to finish, then reboot
                  into your AntherOS desktop.
                </p>
                <CodeBlock label="terminal" code={BUILD_COMMANDS.run} />
              </HudPanel>
            </li>
          </ol>
        </section>

        <section id="pipeline" aria-label="Execution pipeline" className="scroll-mt-32">
          <SectionIntro
            index="03"
            eyebrow="Execution pipeline"
            title="What build.sh changes"
            permalinkId="pipeline"
            permalinkLabel="Pipeline"
          />
          <div className="mt-6">
            <BuildTracker stages={PIPELINE_STAGES} />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PIPELINE_STAGES.map((stage) => (
              <div
                key={stage.index}
                className="hud-frame rounded-xl border border-neutral-900 bg-neutral-950/50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="mono-text text-[11px] font-bold text-cyan-300">[{stage.index}]</span>
                  <span className="hud-status-dot" data-tone="cyan" aria-hidden="true" />
                </div>
                <h3 className="mt-2 text-sm font-bold text-white">{stage.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{stage.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="iso" aria-label="Flash an ISO" className="scroll-mt-32">
          <SectionIntro
            index="04"
            eyebrow="Optical / USB media"
            title="If you have an AntherOS ISO"
            subtitle="When an image is published to the release channel, verify it before flashing."
            permalinkId="iso"
            permalinkLabel="Flash an ISO"
          />
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <HudPanel tone="emerald" innerClassName="p-5 sm:p-6">
              <h3 className="text-base font-bold text-white mb-2">1. Verify the SHA-256 checksum</h3>
              <p className="text-sm text-slate-400 mb-4 leading-relaxed">
                Compare the output with the checksum shown on the release detail page. Do not
                flash an image whose checksum does not match.
              </p>
              <CodeBlock label="terminal" code="sha256sum AntherOS.iso" />
            </HudPanel>
            <HudPanel tone="cyan" innerClassName="p-5 sm:p-6">
              <h3 className="text-base font-bold text-white mb-2">2. Flash the image</h3>
              <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
                <li>
                  <strong className="text-white">Ventoy:</strong> install Ventoy to a USB drive,
                  copy the ISO onto its data partition, then boot from the USB and pick the image.
                </li>
                <li>
                  <strong className="text-white">BalenaEtcher:</strong> select the ISO, choose the
                  target USB drive and click Flash. Every byte on the target drive is erased.
                </li>
                <li>
                  <strong className="text-white">Boot:</strong> open your firmware boot menu
                  (usually F12, F9 or Esc) and select the USB device.
                </li>
              </ul>
            </HudPanel>
          </div>
          <p className="mt-4 text-xs text-slate-400 leading-relaxed">
            No ISO is currently attached to the AntherOS-Core GitHub releases. Check the{' '}
            <Link to="/releases" className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200">
              release archive
            </Link>{' '}
            for the latest published artifacts before flashing.
          </p>
        </section>

        <section id="troubleshooting" aria-label="Troubleshooting" className="scroll-mt-32">
          <SectionIntro
            index="05"
            eyebrow="Troubleshooting"
            title="Common failures and fixes"
            permalinkId="troubleshooting"
            permalinkLabel="Troubleshooting"
          />
          <div className="mt-6 space-y-4">
            <TroubleshootWizard items={TROUBLESHOOTING} />
            <div className="space-y-3">
              {TROUBLESHOOTING.map((item) => (
                <div
                  key={item.problem}
                  className="rounded-xl border border-neutral-900 bg-neutral-950/50 p-4 sm:p-5"
                >
                  <p className="text-sm font-bold text-white">
                    <span className="text-rose-300" aria-hidden="true">! </span>
                    {item.problem}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{item.fix}</p>
                  {item.command && (
                    <p className="mt-2 mono-text text-xs text-cyan-300/90 break-all">
                      $ {item.command}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" aria-label="FAQ" className="scroll-mt-32">
          <SectionIntro
            index="06"
            eyebrow="FAQ"
            title="Questions from the field"
            permalinkId="faq"
            permalinkLabel="FAQ"
          />
          <div className="mt-6 space-y-3">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-neutral-900 bg-neutral-950/50 p-4 sm:p-5 open:border-cyan-500/30"
              >
                <summary className="cursor-pointer list-none text-sm font-bold text-white marker:hidden focus-visible:outline-none focus-visible:text-cyan-200">
                  <span className="inline-flex w-full items-center justify-between gap-3">
                    {item.q}
                    <span
                      aria-hidden="true"
                      className="mono-text shrink-0 text-lg leading-none text-cyan-300 transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-sm text-slate-400 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <HudButton to="/releases" variant="primary" size="md" arrow="right">
            Browse Releases
          </HudButton>
          <HudButton
            href={CORE_REPO}
            target="_blank"
            rel="noreferrer"
            variant="secondary"
            size="md"
            arrow="external"
          >
            AntherOS-Core on GitHub
          </HudButton>
          <HudButton to="/contact" variant="ghost" size="md" arrow="right">
            Need help?
          </HudButton>
        </div>
      </main>
    </>
  );
}
