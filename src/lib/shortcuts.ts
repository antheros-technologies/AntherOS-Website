import { prefersReducedMotion } from './firebase';

/**
 * Site-wide keyboard shortcuts:
 *   Ctrl+K .......... quick-jump palette (pages, actions, `>` command mode)
 *   ? (Shift+/) ..... shortcuts help overlay
 *   1–9 ............. jump straight to a page
 *   g then <key> .... "go to" sequences (Home, Lab, Contributors, Releases,
 *                     Donate, About, Preview, Install guide)
 *   Esc ............. close palette/help
 *
 * Shortcuts are suppressed while typing in inputs/textareas/selects or
 * contentEditable elements, and never fire with Alt held. The palette and
 * help overlays manage their own focus trap (see ShortcutOverlays).
 */

export interface ShortcutDestination {
  label: string;
  /** Router target (`/lab`, `/#download`, …). */
  to: string;
  hint: string;
  keywords: string;
}

export const SHORTCUT_DESTINATIONS: ShortcutDestination[] = [
  { label: 'Home', to: '/', hint: 'Overview & hero', keywords: 'home start main' },
  { label: 'Install Guide', to: '/docs', hint: 'Build AntherOS from source', keywords: 'docs install guide build source pop os flatpak setup terminal help' },
  { label: 'About AntherOS', to: '/#about', hint: 'What AntherOS is', keywords: 'about intro what' },
  { label: 'Architecture', to: '/#features', hint: 'System capabilities', keywords: 'architecture features kernel drivers' },
  { label: 'Desktop Preview', to: '/#environment', hint: 'Live desktop screenshot', keywords: 'desktop preview environment screenshot shell' },
  { label: 'Download & Releases', to: '/#download', hint: 'Release channel & checksums', keywords: 'download release iso install get checksum sha256' },
  { label: 'Releases', to: '/releases', hint: 'Release archive & checksums', keywords: 'releases versions changelog sha256 archive' },
  { label: 'Wallpaper Pack 1.5', to: '/releases/1.5', hint: 'Release detail, assets & SHA-256', keywords: 'release 1.5 wallpaper pack asset download checksum' },
  { label: 'The Lab', to: '/lab', hint: 'All of Anagh’s GitHub work', keywords: 'lab repos portfolio github projects deelum' },
  { label: 'Wallpapers', to: '/wallpapers', hint: 'Original HUD wallpaper gallery', keywords: 'wallpapers gallery desktop backgrounds images webp wallpapers' },
  { label: 'Contributors', to: '/contributors', hint: 'Team dossiers', keywords: 'contributors team people anagh' },
  { label: 'Donate', to: '/donate', hint: 'Fund the project', keywords: 'donate support fund coffee sponsor' },
  { label: 'Contact Node', to: '/contact', hint: 'Reach the team', keywords: 'contact email message support' },
  { label: 'Contribute', to: '/contribute', hint: 'Submit wallpapers, docs fixes and site PRs', keywords: 'contribute contribution guide pull request pr wallpaper docs github local development help' },
  { label: 'Account', to: '/account', hint: 'Profile & session controls', keywords: 'account profile user auth session settings' },
  { label: 'Login', to: '/login', hint: 'Control hub sign-in', keywords: 'login signin register auth password reset' },
  { label: 'AntherOS on GitHub', to: 'https://github.com/antheros-technologies', hint: 'External · new tab', keywords: 'github organisation source code external' },
  { label: 'AntherOS-Core source', to: 'https://github.com/antheros-technologies/AntherOS-Core', hint: 'External · new tab', keywords: 'github core source code repository external install' },
  { label: 'anagh9090 on GitHub', to: 'https://github.com/anagh9090', hint: 'External · new tab', keywords: 'anagh github profile external' },
  { label: 'deelum-lang on GitHub', to: 'https://github.com/deelum-lang', hint: 'External · new tab', keywords: 'deelum language github external' },
];

/** Number-key jumps (1–9), in navbar order. */
export const NUMBER_JUMPS: Record<string, string> = {
  '1': '/',
  '2': '/#about',
  '3': '/#features',
  '4': '/#environment',
  '5': '/releases',
  '6': '/lab',
  '7': '/contributors',
  '8': '/donate',
  '9': '/contact',
};

/** `g` then <key> sequences. */
export const GO_SEQUENCES: Record<string, string> = {
  h: '/',
  l: '/lab',
  w: '/wallpapers',
  c: '/contributors',
  r: '/releases',
  d: '/donate',
  a: '/#about',
  e: '/#environment',
  i: '/docs',
};

/**
 * Opens the quick-jump palette pre-filled with a site-wide search query.
 * Used by the 404 terminal's `find` / site-search bridge and other overlays.
 */
export function openSiteSearch(query: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('anther:open-palette', { detail: { query } }),
  );
}

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return EDITABLE_TAGS.has(target.tagName);
}

/** Smooth-scrolls to a home section, honouring reduced-motion. */
export function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });
}

/* -------------------------------------------------------------------------- */
/* Palette recent destinations                                                */
/* -------------------------------------------------------------------------- */

export const RECENT_ROUTES_KEY = 'antherRecentRoutes';
const MAX_RECENT_ROUTES = 4;
const ROUTE_PATHS = new Set(
  SHORTCUT_DESTINATIONS.filter(
    (dest) => dest.to.startsWith('/') && !dest.to.includes('#'),
  ).map((dest) => dest.to),
);

export function isRememberableRoute(pathname: string): boolean {
  return ROUTE_PATHS.has(pathname) || /^\/releases\/[^/]+$/.test(pathname);
}

export function readRecentRoutes(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_ROUTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (value): value is string =>
          typeof value === 'string' && isRememberableRoute(value),
      )
      .slice(0, MAX_RECENT_ROUTES);
  } catch {
    return [];
  }
}

/** Records a visited route and returns the updated recent list. */
export function rememberRoute(pathname: string): string[] {
  const current = readRecentRoutes();
  if (!isRememberableRoute(pathname)) return current;
  const next = [pathname, ...current.filter((route) => route !== pathname)].slice(
    0,
    MAX_RECENT_ROUTES,
  );
  try {
    localStorage.setItem(RECENT_ROUTES_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — recent routes just won't persist */
  }
  return next;
}
