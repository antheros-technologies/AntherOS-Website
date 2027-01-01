import { Link } from 'react-router-dom';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import Breadcrumbs from '../components/Breadcrumbs';
import CodeBlock from '../components/CodeBlock';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import SectionIntro from '../components/ui/SectionIntro';
import {
  ArchiveIcon,
  CheckIcon,
  GithubIcon,
  ImageIcon,
  TerminalIcon,
} from '../components/ui/icons';

const SITE_REPO = 'https://github.com/antheros-technologies/AntherOS-Website';
const CORE_REPO = 'https://github.com/antheros-technologies/AntherOS-Core';
const MANIFEST_URL = `${SITE_REPO}/blob/main/src/data/wallpapers.json`;
const DOCS_DATA_URL = `${SITE_REPO}/blob/main/src/data/docs-content.json`;
const ISSUES_URL = `${SITE_REPO}/issues`;

const DEV_COMMANDS = `git clone ${SITE_REPO}.git
cd AntherOS-Website
npm install
npm run dev`;

const CHECK_COMMANDS = `npm run build
npm run check:static
npm run lint
npm run test:e2e`;

const WALLPAPER_ENTRY_EXAMPLE = `{
  "id": "your-wallpaper-id",
  "title": "Your Wallpaper Title",
  "author": "Your Name (@handle)",
  "kind": "community",
  "resolution": "1920×1080",
  "width": 1920,
  "height": 1080,
  "accent": "cyan",
  "tags": ["grid", "dark"],
  "alt": "Describe the artwork for screen readers.",
  "sources": {
    "640": "wallpapers/your-wallpaper-id-640.webp",
    "1280": "wallpapers/your-wallpaper-id-1280.webp",
    "1920": "wallpapers/your-wallpaper-id-1920.webp"
  }
}`;

const WALLPAPER_PATHS = `public/wallpapers/your-wallpaper-id-640.webp
public/wallpapers/your-wallpaper-id-1280.webp
public/wallpapers/your-wallpaper-id-1920.webp`;

const WAYS = [
  {
    icon: ImageIcon,
    tone: 'cyan' as const,
    title: 'Submit a wallpaper',
    body: 'Add 640 / 1280 / 1920 px WebP sources and a real manifest entry. Community entries appear only after the pull request is merged.',
    href: '#wallpapers',
    action: 'Wallpaper steps',
  },
  {
    icon: TerminalIcon,
    tone: 'emerald' as const,
    title: 'Fix or clarify docs',
    body: 'Correct a command, explain a failure mode or expand the FAQ. The visible guide, wizard and print view all read from docs-content.json.',
    href: DOCS_DATA_URL,
    action: 'Open docs data',
    external: true,
  },
  {
    icon: GithubIcon,
    tone: 'purple' as const,
    title: 'Improve the site',
    body: 'Work on React, Vite and Tailwind HUD features while keeping keyboard access, focus handling and reduced-motion fallbacks intact.',
    href: SITE_REPO,
    action: 'Website repository',
    external: true,
  },
  {
    icon: ArchiveIcon,
    tone: 'amber' as const,
    title: 'Core pipeline changes',
    body: 'Changes to build.sh, package lists, Plymouth assets or COSMIC defaults belong in AntherOS-Core rather than this website.',
    href: CORE_REPO,
    action: 'AntherOS-Core',
    external: true,
  },
];

const CHECKLIST = [
  'Use real data only — never invent release assets, download counts, ISO links, contributors or wallpaper submissions.',
  'For community wallpapers use kind "community", a real author name, unique id, accurate alt text and 640 / 1280 / 1920 px WebP sources.',
  'Keep every wallpaper WebP source under the 600 KB ceiling enforced by npm run check:static.',
  'Preserve keyboard navigation, focus traps, labels, reduced-motion fallbacks and Linux-native visuals (no macOS iconography).',
  'Run the build, static checks and lint before opening a pull request; add or update Playwright coverage when behaviour changes.',
];

export default function Contribute() {
  return (
    <>
      <div className="cyber-grid" />
      <div className="grid-fade" />
      <div className="fixed top-0 left-1/4 h-[300px] w-[300px] rounded-full bg-cyan-500/5 blur-[100px] pointer-events-none animate-pulse-glow -z-20 sm:h-[500px] sm:w-[500px] sm:blur-[140px]" />
      <div
        className="fixed bottom-0 right-1/4 h-[400px] w-[400px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none animate-pulse-glow -z-20 sm:h-[600px] sm:w-[600px] sm:blur-[160px]"
        style={{ animationDelay: '2s' }}
      />

      <header className="relative mx-auto w-full max-w-5xl px-4 pt-12 pb-10 sm:px-6 sm:pt-20 sm:pb-12">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Contribute', path: '/contribute/' },
          ]}
        />
        <HudButton to="/" variant="ghost" size="sm" arrow="left" className="mb-6">
          Return to Core Node
        </HudButton>
        <div className="mb-5">
          <HudBadge tone="cyan" ping className="px-3 py-1.5 text-[11px] sm:px-4 sm:text-xs">
            <GithubIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Open Source // Contribution Guide
          </HudBadge>
        </div>
        <h1 className="mb-4 text-3xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl md:text-6xl">
          Contribute to <span className="brand-gradient-text">AntherOS.</span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          AntherOS improves through public, reviewable changes. There is no upload backend or
          hidden submission form on this site — contributions happen through pull requests and
          issues on GitHub, and nothing is listed or counted until it is actually merged.
        </p>
        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2">
          {[
            ['ways', 'Ways to help'],
            ['wallpapers', 'Wallpapers'],
            ['local-dev', 'Local setup'],
            ['checklist', 'PR checklist'],
            ['contact', 'Questions'],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="hud-chip" data-tone="cyan">
              {label}
            </a>
          ))}
        </nav>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 mx-auto w-full max-w-5xl flex-grow space-y-12 px-4 pb-16 sm:px-6 sm:pb-24"
      >
        <AnimatedContent distance={24} blur={6} duration={0.8} ease="power3.out" threshold={0.1} once>
          <HudPanel tone="cyan" innerClassName="p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <span className="hud-icon-tile shrink-0" data-tone="cyan">
                <GithubIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="mb-2 text-lg font-bold text-white sm:text-xl">
                  Pull requests over promises
                </h2>
                <p className="text-sm leading-relaxed text-slate-400">
                  The wallpaper gallery, install guide, Lab data and release archive are all
                  generated from files in the public repository. Open a pull request against{' '}
                  <a
                    href={SITE_REPO}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
                  >
                    antheros-technologies/AntherOS-Website
                  </a>{' '}
                  or report a problem in the issue tracker.
                </p>
              </div>
            </div>
          </HudPanel>
        </AnimatedContent>

        <section id="ways" aria-label="Ways to help" className="scroll-mt-24">
          <SectionIntro
            index="01"
            eyebrow="Entry points"
            title="Ways to help"
            permalinkId="ways"
            permalinkLabel="Ways to help"
          />
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {WAYS.map((way, index) => {
              const Icon = way.icon;
              const isExternal = Boolean(way.external);
              return (
                <AnimatedContent
                  key={way.title}
                  distance={20}
                  blur={4}
                  duration={0.7}
                  ease="power3.out"
                  threshold={0.1}
                  delay={index * 0.05}
                  once
                >
                  <HudPanel tone={way.tone} className="h-full" innerClassName="flex h-full flex-col gap-3 p-5">
                    <div className="flex items-center gap-3">
                      <span className="hud-icon-tile shrink-0" data-tone={way.tone}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="text-base font-bold text-white">{way.title}</h3>
                    </div>
                    <p className="flex-1 text-sm leading-relaxed text-slate-400">{way.body}</p>
                    {isExternal ? (
                      <a
                        href={way.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 self-start mono-text text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-300 underline-offset-4 hover:text-cyan-200 hover:underline focus-visible:outline-none focus-visible:text-cyan-200"
                      >
                        {way.action} ↗
                      </a>
                    ) : (
                      <a
                        href={way.href}
                        className="inline-flex items-center gap-1.5 self-start mono-text text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-300 underline-offset-4 hover:text-cyan-200 hover:underline focus-visible:outline-none focus-visible:text-cyan-200"
                      >
                        {way.action} →
                      </a>
                    )}
                  </HudPanel>
                </AnimatedContent>
              );
            })}
          </div>
        </section>

        <section id="wallpapers" aria-label="Wallpaper submissions" className="scroll-mt-24">
          <SectionIntro
            index="02"
            eyebrow="Gallery submissions"
            title="Add a community wallpaper"
            permalinkId="wallpapers"
            permalinkLabel="Wallpaper submissions"
          />
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <HudPanel tone="cyan" innerClassName="space-y-4 p-5 sm:p-6">
              <h3 className="text-base font-bold text-white">1. Export three WebP sources</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Create a 16:9 wallpaper and export it at 640, 1280 and 1920 pixels wide. Put
                each file in <code className="text-slate-300">public/wallpapers/</code> using a
                unique lowercase id. Every source must stay under 600 KB.
              </p>
              <CodeBlock label="public/wallpapers" code={WALLPAPER_PATHS} />
            </HudPanel>
            <HudPanel tone="emerald" innerClassName="space-y-4 p-5 sm:p-6">
              <h3 className="text-base font-bold text-white">2. Add one manifest entry</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Add the entry to{' '}
                <code className="text-slate-300">src/data/wallpapers.json</code> with{' '}
                <code className="text-slate-300">kind: "community"</code>, your real name or
                handle and descriptive alt text. Do not mark community work as generated.
              </p>
              <HudButton
                href={MANIFEST_URL}
                target="_blank"
                rel="noreferrer"
                variant="secondary"
                size="sm"
                arrow="external"
              >
                Open wallpaper manifest on GitHub
              </HudButton>
            </HudPanel>
          </div>
          <div className="mt-5">
            <CodeBlock
              label="src/data/wallpapers.json · entry shape"
              language="json"
              code={WALLPAPER_ENTRY_EXAMPLE}
            />
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs leading-relaxed text-amber-100/90 sm:text-sm">
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <p>
              The static checks verify unique ids, required manifest fields and that the 640 /
              1280 / 1920 WebP files exist under the 600 KB size ceiling. Only submit artwork
              you have the right to share.
            </p>
          </div>
          <p className="mt-4 text-sm text-slate-400">
            Browse the current gallery on the{' '}
            <Link
              to="/wallpapers/"
              className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
            >
              Wallpapers page
            </Link>
            .
          </p>
        </section>

        <section id="local-dev" aria-label="Local setup" className="scroll-mt-24">
          <SectionIntro
            index="03"
            eyebrow="Development"
            title="Run the site locally"
            permalinkId="local-dev"
            permalinkLabel="Local setup"
          />
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <HudPanel tone="cyan" innerClassName="space-y-4 p-5 sm:p-6">
              <h3 className="text-base font-bold text-white">Start the dev server</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Use Node.js 20.19+ or 22.12+ (npm is included). The dev server runs on{' '}
                <code className="text-slate-300">http://localhost:5173</code>.
              </p>
              <CodeBlock label="local setup" code={DEV_COMMANDS} />
            </HudPanel>
            <HudPanel tone="emerald" innerClassName="space-y-4 p-5 sm:p-6">
              <h3 className="text-base font-bold text-white">Verify before pushing</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Build refreshes snapshots and writes static route shells; static checks validate
                routes, feed, sitemap, PWA assets and source guardrails. Playwright tests run
                against the production preview.
              </p>
              <CodeBlock label="verification" code={CHECK_COMMANDS} />
              <p className="text-xs leading-relaxed text-slate-400">
                First time running Playwright? Install its browser with{' '}
                <code className="text-slate-300">npx playwright install chromium</code>, or reuse
                system Chrome with{' '}
                <code className="text-slate-300">PLAYWRIGHT_CHANNEL=chrome npm run test:e2e</code>.
              </p>
            </HudPanel>
          </div>
        </section>

        <section id="checklist" aria-label="Pull request checklist" className="scroll-mt-24">
          <SectionIntro
            index="04"
            eyebrow="Before you open a PR"
            title="Pull request checklist"
            permalinkId="checklist"
            permalinkLabel="PR checklist"
          />
          <HudPanel tone="purple" className="mt-6" innerClassName="p-5 sm:p-6">
            <ul className="m-0 list-none space-y-3 p-0">
              {CHECKLIST.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-cyan-400/40 bg-cyan-400/10 text-cyan-300">
                    <CheckIcon className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </HudPanel>
        </section>

        <section id="contact" aria-label="Questions" className="scroll-mt-24">
          <SectionIntro
            index="05"
            eyebrow="Need a hand?"
            title="Questions before opening a PR"
            permalinkId="contact"
            permalinkLabel="Questions"
          />
          <HudPanel tone="slate" className="mt-6" innerClassName="p-5 sm:p-7">
            <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
              Not sure whether a change belongs here or in AntherOS-Core? Open a GitHub issue,
              check the install guide, or reach the team through the contact page.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <HudButton
                href={ISSUES_URL}
                target="_blank"
                rel="noreferrer"
                variant="primary"
                size="sm"
                arrow="external"
              >
                Open an issue
              </HudButton>
              <HudButton to="/docs" variant="secondary" size="sm" arrow="right">
                Install Guide
              </HudButton>
              <HudButton to="/contact" variant="ghost" size="sm" arrow="right">
                Contact Node
              </HudButton>
            </div>
          </HudPanel>
        </section>
      </main>
    </>
  );
}
