import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AnimatedContent from '../components/AnimatedContent/AnimatedContent';
import GlitchText from '../components/GlitchText/GlitchText';
import Meteors from '../components/premium/Meteors';
import HudBadge from '../components/ui/HudBadge';
import HudButton from '../components/ui/HudButton';
import HudPanel from '../components/ui/HudPanel';
import {
  AlertTriangleIcon,
  HistoryIcon,
  TerminalIcon,
} from '../components/ui/icons';
import {
  ACCENTS,
  ACCENT_META,
  applyPreview,
  getAccent,
  getPersistedAccent,
  isAccent,
  previewAccent,
  setAccent,
  useAccent,
} from '../lib/accent';
import { copyToClipboard } from '../lib/browser-actions';
import { decodedContactEmail } from '../lib/firebase';
import { formatBytes, RELEASES_SNAPSHOT } from '../lib/releases';
import { openSiteSearch } from '../lib/shortcuts';
import { dispatchToast } from '../lib/toast';

const QUICK_ROUTES = [
  { label: 'Install Guide', to: '/docs' },
  { label: 'Releases', to: '/releases' },
  { label: 'The Lab', to: '/lab' },
  { label: 'Wallpapers', to: '/wallpapers' },
  { label: 'Contribute', to: '/contribute' },
  { label: 'Contributors', to: '/contributors' },
  { label: 'Contact', to: '/contact' },
] as const;

const ROUTES: Record<string, string> = {
  home: '/',
  docs: '/docs',
  install: '/docs',
  lab: '/lab',
  wallpapers: '/wallpapers',
  wallpaper: '/wallpapers',
  contribute: '/contribute',
  contributors: '/contributors',
  team: '/contributors',
  donate: '/donate',
  contact: '/contact',
  login: '/login',
  account: '/account',
};

const CANONICAL_ROUTES = [
  '/',
  '/docs',
  '/releases',
  '/lab',
  '/wallpapers',
  '/contribute',
  '/contributors',
  '/donate',
  '/contact',
  '/login',
  '/account',
];

const HELP_LINES = [
  'help                 show this command list',
  'ls                   list site routes and release pages',
  'open <route>         navigate to a route (lab, docs, wallpapers, releases…)',
  'home | docs | lab     navigate to a core node',
  'releases [id]        open the release archive or a release page',
  'download [file]      open the latest release asset in a new tab',
  'search-site <q>      find docs, releases, Lab and wallpapers (alias: find)',
  'copy-email           copy the AntherOS contact email',
  'github | search <q>  open GitHub org / repository search',
  'theme [preview|apply] <accent>  preview or save cyan / amber / violet',
  'neofetch             show HUD system diagnostics',
  'man <command>        show the manual entry for a command',
  'shortcuts            open the keyboard shortcuts overlay',
  'whoami | pwd | date  inspect the diagnostic session',
  'sudo <cmd>           attempt privileged access (spoiler: denied)',
  'clear | history      clear output / show command history',
];

const MAN_PAGES: Record<string, string[]> = {
  help: ['NAME', '  help — show the command list', 'USAGE', '  help'],
  ls: ['NAME', '  ls — list site routes and published release pages', 'USAGE', '  ls'],
  open: ['NAME', '  open — navigate to a site route', 'USAGE', '  open <route>', '  Routes: ' + CANONICAL_ROUTES.join(' ')],
  releases: ['NAME', '  releases — open the release archive or a selected release', 'USAGE', '  releases [tag|slug]'],
  download: ['NAME', '  download — open a published release asset in a new tab', 'USAGE', '  download [filename-part]'],
  'search-site': ['NAME', '  search-site — open the palette with a site search query (alias: find)', 'USAGE', '  search-site <query>'],
  find: ['NAME', '  find — alias for search-site', 'USAGE', '  find <query>'],
  theme: ['NAME', '  theme — preview or save the HUD accent', 'USAGE', '  theme preview <cyan|amber|violet>', '  theme apply [cyan|amber|violet]', '  theme status'],
  neofetch: ['NAME', '  neofetch — show HUD system diagnostics', 'USAGE', '  neofetch'],
  shortcuts: ['NAME', '  shortcuts — open the keyboard shortcuts overlay', 'USAGE', '  shortcuts'],
  'copy-email': ['NAME', '  copy-email — copy the AntherOS contact email', 'USAGE', '  copy-email'],
  history: ['NAME', '  history — print commands entered in this session', 'USAGE', '  history'],
  clear: ['NAME', '  clear — clear the diagnostic terminal output', 'USAGE', '  clear'],
};

const COMMAND_NAMES = [
  'help',
  'ls',
  'home',
  'docs',
  'install',
  'open',
  'releases',
  'download',
  'search-site',
  'find',
  'copy-email',
  'github',
  'search',
  'theme',
  'neofetch',
  'whoami',
  'pwd',
  'echo',
  'sudo',
  'uname',
  'date',
  'history',
  'clear',
  'cat',
  'exit',
  'man',
  'shortcuts',
];

const COMMANDS_WITH_ARG = new Set([
  'releases',
  'download',
  'search',
  'search-site',
  'find',
  'open',
  'theme',
  'cat',
  'echo',
  'sudo',
  'man',
]);

const THEME_USAGE =
  'usage: theme preview <cyan|amber|violet> · theme apply [cyan|amber|violet]';

type LineKind = 'input' | 'out' | 'muted' | 'error';

interface TerminalLine {
  id: number;
  kind: LineKind;
  text: string;
}

let lineCounter = 0;
const makeLine = (kind: LineKind, text: string): TerminalLine => ({
  id: ++lineCounter,
  kind,
  text,
});

export default function NotFound() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { accent: activeAccent } = useAccent();
  const accentMeta = ACCENT_META[activeAccent];
  const missingRoute = `${pathname}${search}` || '/';
  const [lines, setLines] = useState<TerminalLine[]>(() => [
    makeLine('input', `resolve-route --path "${missingRoute}"`),
    makeLine('error', '✕ ERR_ROUTE_UNRESOLVED :: no matching node in routing table'),
    makeLine('muted', '→ registry.lookup() returned no bound address'),
    makeLine('muted', '→ type "help" to explore available commands'),
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [historyOpen, setHistoryOpen] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!historyOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!formRef.current?.contains(event.target as Node)) {
        setHistoryOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [historyOpen]);

  useEffect(() => {
    const el = outputRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const append = (kind: LineKind, ...texts: string[]) => {
    setLines((prev) => [...prev, ...texts.map((text) => makeLine(kind, text))]);
  };

  const openExternal = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    setHistory((prev) => [...prev, trimmed]);
    setHistoryIndex(-1);

    if (trimmed === 'clear') {
      setLines([]);
      return;
    }

    append('input', `guest@antheros:~$ ${trimmed}`);

    const [commandRaw, ...args] = trimmed.split(/\s+/);
    const command = commandRaw.toLowerCase();
    const rest = args.join(' ');

    if (ROUTES[command]) {
      const target = ROUTES[command];
      append('out', `→ routing to ${target} …`);
      navigate(target);
      return;
    }

    switch (command) {
      case 'help':
        append('out', ...HELP_LINES);
        return;
      case 'open': {
        const needle = rest.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
        if (!needle) {
          append('out', `usage: open <route> — available: ${CANONICAL_ROUTES.join(' ')}`);
          return;
        }
        const target =
          ROUTES[needle] ??
          (needle === 'releases' || needle === 'release' ? '/releases' : undefined);
        if (!target) {
          append(
            'error',
            `route not found: ${rest.trim()} — available: ${CANONICAL_ROUTES.join(' ')}`,
          );
          return;
        }
        append('out', `→ opening ${target} …`);
        navigate(target);
        return;
      }
      case 'search-site':
      case 'find': {
        const query = rest.trim();
        if (!query) {
          append('error', 'usage: search-site <query>');
          return;
        }
        append('out', `→ opening site search for "${query}" …`);
        openSiteSearch(query);
        return;
      }
      case 'neofetch': {
        const current = getAccent();
        const saved = getPersistedAccent();
        const previewing = current !== saved;
        append(
          'out',
          '┌──────────────────────────────────┐',
          '│       A N T H E R O S  H U D     │',
          '└──────────────────────────────────┘',
          'guest@antheros',
          '-------------------',
          'OS: AntherOS Web · 404 diagnostic node',
          'Kernel: React 19 · Vite 8 · TypeScript',
          'Shell: antheros://diagnostics',
          `Accent: ${ACCENT_META[current].label}${previewing ? ' (preview — not saved)' : ' (saved)'}`,
          `Viewport: ${window.innerWidth}x${window.innerHeight}`,
          `Locale: ${navigator.language || 'en'}`,
          `Route: ${missingRoute}`,
        );
        return;
      }
      case 'theme': {
        const parts = rest.split(/\s+/).filter(Boolean);
        const sub = (parts[0] || '').toLowerCase();
        const target = parts.slice(1).join(' ').toLowerCase();
        if (!sub || sub === 'list' || sub === 'status') {
          const current = getAccent();
          const saved = getPersistedAccent();
          append(
            'out',
            `current: ${current}${current !== saved ? ' (preview, not saved)' : ' (saved)'}`,
            `available: ${ACCENTS.join(', ')}`,
            THEME_USAGE,
          );
          return;
        }
        if (sub === 'preview') {
          if (!isAccent(target)) {
            append(
              'error',
              target
                ? `unknown accent: ${target} — choose ${ACCENTS.join(', ')}`
                : `missing accent — choose ${ACCENTS.join(', ')}`,
            );
            return;
          }
          previewAccent(target);
          append(
            'out',
            `◐ previewing ${ACCENT_META[target].label} — run "theme apply" to save it`,
          );
          return;
        }
        if (sub === 'apply') {
          if (!target) {
            const applied = applyPreview();
            append('out', `✓ accent saved: ${ACCENT_META[applied].label}`);
            return;
          }
          if (!isAccent(target)) {
            append('error', `unknown accent: ${target} — choose ${ACCENTS.join(', ')}`);
            return;
          }
          setAccent(target);
          append('out', `✓ accent saved: ${ACCENT_META[target].label}`);
          return;
        }
        if (isAccent(sub)) {
          previewAccent(sub);
          append(
            'out',
            `◐ previewing ${ACCENT_META[sub].label} — run "theme apply" to save it`,
          );
          return;
        }
        append('error', `unknown theme action: ${parts[0]} — ${THEME_USAGE}`);
        return;
      }
      case 'man': {
        const topic = rest.trim().toLowerCase();
        if (!topic) {
          append(
            'out',
            `usage: man <command> — available: ${Object.keys(MAN_PAGES).join(', ')}`,
          );
          return;
        }
        const page = MAN_PAGES[topic];
        if (!page) {
          append('error', `no manual entry for ${topic} — try "man help"`);
          return;
        }
        append('out', ...page);
        return;
      }
      case 'shortcuts':
        append('out', '→ opening keyboard shortcuts overlay …');
        window.dispatchEvent(new Event('anther:open-help'));
        return;
      case 'ls':
        append(
          'out',
          '/  /docs  /releases  /lab  /wallpapers  /contribute  /contributors  /donate  /contact  /login  /account',
          ...RELEASES_SNAPSHOT.releases.map(
            (release) => `/releases/${release.slug}  (${release.title})`,
          ),
        );
        return;
      case 'releases':
      case 'release': {
        if (!rest) {
          append('out', '→ routing to /releases …');
          navigate('/releases');
          return;
        }
        const needle = rest.toLowerCase();
        const release = RELEASES_SNAPSHOT.releases.find(
          (item) =>
            item.slug.toLowerCase() === needle || item.tag.toLowerCase() === needle,
        );
        if (!release) {
          append('error', `release not found: ${rest} — run "ls" to see available releases`);
          return;
        }
        append('out', `→ routing to /releases/${release.slug} …`);
        navigate(`/releases/${release.slug}`);
        return;
      }
      case 'download': {
        const needle = rest.toLowerCase();
        let asset = RELEASES_SNAPSHOT.releases[0]?.assets[0];
        let release = RELEASES_SNAPSHOT.releases[0];
        if (needle) {
          for (const candidate of RELEASES_SNAPSHOT.releases) {
            const match = candidate.assets.find((item) =>
              item.name.toLowerCase().includes(needle),
            );
            if (match) {
              asset = match;
              release = candidate;
              break;
            }
          }
        }
        if (!asset || !release) {
          append('error', 'no published release asset is available right now');
          return;
        }
        append(
          'out',
          `→ opening ${asset.name} (${formatBytes(asset.size)}) from ${release.title} in a new tab …`,
        );
        openExternal(asset.downloadUrl);
        return;
      }
      case 'copy-email': {
        void copyToClipboard(decodedContactEmail()).then((ok) => {
          dispatchToast(ok ? 'Contact email copied' : 'Could not copy contact email');
          append('out', ok ? '✓ contact email copied to clipboard' : '✕ clipboard access denied');
        });
        return;
      }
      case 'github':
        append('out', '→ opening github.com/antheros-technologies …');
        openExternal('https://github.com/antheros-technologies');
        return;
      case 'search': {
        const query = rest || 'org:antheros-technologies';
        append('out', `→ searching GitHub for "${query}" …`);
        openExternal(
          `https://github.com/search?q=${encodeURIComponent(query)}&type=repositories`,
        );
        return;
      }
      case 'whoami':
        append('out', 'guest@antheros.org (unauthenticated diagnostic session)');
        return;
      case 'pwd':
        append('out', missingRoute);
        return;
      case 'echo':
        append('out', rest);
        return;
      case 'uname':
        append('out', 'AntherOS-Web 404-edge route-not-found x86_64 GNU/Linux');
        return;
      case 'date':
        append('out', new Date().toString());
        return;
      case 'history':
        append(
          'out',
          ...(history.length ? history.map((item, i) => `${i + 1}  ${item}`) : ['no commands yet']),
        );
        return;
      case 'cat':
        append(
          'out',
          rest.replace(/^\/?etc\/antheros-release$/, '') === ''
            ? 'AntherOS Website · 404 diagnostic node · https://antheros.org'
            : `cat: ${rest || 'missing operand'}: No such file or directory`,
        );
        return;
      case 'sudo':
        append(
          'error',
          'guest is not in the sudoers file. This incident has been reported.',
        );
        return;
      case 'exit':
      case 'logout':
        append('muted', 'no shell session to exit — type "home" to return to the core node');
        return;
      default:
        append(
          'error',
          `command not found: ${commandRaw} — type "help" for available commands`,
        );
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    runCommand(input);
    setInput('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && historyOpen) {
      event.preventDefault();
      setHistoryOpen(false);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!history.length) return;
      const nextIndex =
        historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInput(history[nextIndex] ?? '');
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIndex === -1) return;
      const nextIndex = historyIndex + 1;
      if (nextIndex >= history.length) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex] ?? '');
      }
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const prefix = input.trim().toLowerCase();
      const matches = prefix
        ? COMMAND_NAMES.filter((name) => name.startsWith(prefix))
        : COMMAND_NAMES;
      if (matches.length > 0) {
        setInput(COMMANDS_WITH_ARG.has(matches[0]) ? `${matches[0]} ` : matches[0]);
      }
    }
  };

  const lineClass: Record<LineKind, string> = {
    input: 'text-slate-300',
    out: 'text-slate-200',
    muted: 'text-slate-400',
    error: 'text-red-300',
  };

  return (
    <div className="relative flex flex-col flex-grow overflow-hidden">
      <div className="error-grid" aria-hidden="true" />
      <Meteors number={9} className="error-meteors" />
      <div className="fixed top-1/4 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-cyan-500/5 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none animate-pulse-glow -z-20" />
      <div
        className="fixed bottom-1/4 right-1/4 w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-indigo-500/5 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none animate-pulse-glow -z-20"
        style={{ animationDelay: '2s' }}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 flex-grow flex flex-col items-center justify-center text-center px-4 sm:px-6 pt-12 sm:pt-16 pb-12 sm:pb-16"
      >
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
            <h1
              aria-label="404 — Page Not Found"
              className="error-code m-0"
            >
              <GlitchText
                mode="slices"
                trigger="hover"
                enableShadows
                shadowColors={[accentMeta.color, '#f43f5e']}
                speed={0.55}
                intensity={0.55}
                offset={10}
                color="#f8fafc"
                fontSize="clamp(5.25rem, 20vw, 10rem)"
                fontWeight={900}
              >
                404
              </GlitchText>
            </h1>
          </div>

          <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight mb-3 text-balance">
            Target Node Missing From Pipeline
          </h2>
          <p className="text-sm sm:text-base text-slate-400 max-w-lg mx-auto mb-8 leading-relaxed">
            The page environment layout you are trying to sync with does not exist or has been
            shifted to a clean partition logic block. Try a command in the diagnostic terminal
            below.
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
              to="/docs"
              variant="secondary"
              size="lg"
              arrow="none"
              className="w-full sm:w-auto"
            >
              Install Guide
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
          className="w-full max-w-2xl mt-8 sm:mt-10"
        >
          <HudPanel
            tone="red"
            className="w-full text-left shadow-2xl"
            innerClassName="overflow-hidden"
          >
            <div className="hud-terminal__bar">
              <TerminalIcon className="h-3.5 w-3.5 shrink-0 text-red-300/80" aria-hidden="true" />
              <span className="truncate">antheros://diagnostics</span>
              <span className="ml-auto hidden sm:inline text-red-300/80">
                TRACE_FAILED · INTERACTIVE
              </span>
            </div>
            <div
              ref={outputRef}
              role="log"
              aria-live="polite"
              aria-label="Diagnostic terminal output"
              className="hud-terminal__body max-h-72 overflow-y-auto text-left"
            >
              {lines.length === 0 ? (
                <p className="text-slate-400">// terminal cleared — type "help"</p>
              ) : (
                lines.map((line) => (
                  <p
                    key={line.id}
                    className={`${lineClass[line.kind]} break-words ${
                      line.kind === 'input' ? 'text-cyan-300' : ''
                    }`}
                  >
                    {line.text}
                  </p>
                ))
              )}
            </div>
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="relative flex items-center gap-2 border-t border-neutral-800/80 bg-[#02050b] px-4 py-3"
            >
              {historyOpen && (
                <div
                  role="menu"
                  aria-label="Command history"
                  data-terminal-history-menu
                  className="absolute bottom-full right-3 z-20 mb-2 max-h-56 w-72 max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-lg border border-neutral-800 bg-[#050a14] p-1.5 shadow-2xl"
                >
                  {history.length === 0 ? (
                    <p className="px-2.5 py-2 text-xs text-slate-400">
                      No commands yet — run something first.
                    </p>
                  ) : (
                    history.map((item, i) => (
                      <button
                        key={`${i}-${item}`}
                        type="button"
                        role="menuitem"
                        data-history-command={item}
                        onClick={() => {
                          setHistoryOpen(false);
                          runCommand(item);
                          inputRef.current?.focus();
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left mono-text text-[11px] text-slate-200 transition-colors hover:bg-white/5 focus-visible:bg-white/5 focus-visible:outline-none"
                      >
                        <span className="w-5 shrink-0 text-right text-slate-500">{i + 1}</span>
                        <span className="truncate">{item}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
              <label htmlFor="diagnostic-command" className="shrink-0 text-cyan-400 mono-text text-xs">
                $
              </label>
              <input
                ref={inputRef}
                id="diagnostic-command"
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a command — try 'help'"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Diagnostic terminal command"
                className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-slate-400 outline-none mono-text"
              />
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={historyOpen}
                aria-label="Command history"
                data-terminal-history-toggle
                onClick={() => setHistoryOpen((open) => !open)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-neutral-800 px-2 py-1 mono-text text-[10px] uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <HistoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">History</span>
              </button>
              <button
                type="submit"
                className="shrink-0 rounded-md border border-neutral-800 px-2.5 py-1 mono-text text-[10px] uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                Run
              </button>
            </form>
          </HudPanel>
        </AnimatedContent>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
          <span className="text-slate-400">Explore:</span>
          {QUICK_ROUTES.map(({ label, to }) => (
            <Link key={to} to={to} className="error-quick-link">
              {label}
            </Link>
          ))}
        </div>
      </main>

      <section
        aria-label="Diagnostic status"
        className="relative z-10 px-4 sm:px-6 pb-6 max-w-7xl w-full mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-center text-[10px] sm:text-[11px] mono-text text-slate-400 tracking-wider uppercase"
      >
        <div className="inline-flex items-center gap-2">
          <span className="hud-status-dot" data-tone="emerald" aria-hidden="true" />
          System State: Operational
        </div>
        <div>Diagnostic Code: 0x00000194</div>
      </section>
    </div>
  );
}
