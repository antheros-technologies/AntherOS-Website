import { prefersReducedMotion } from './firebase';

/**
 * Site-wide keyboard shortcuts:
 *   Ctrl+K .......... quick jump palette (jump to any page/section)
 *   ? (Shift+/) ..... shortcuts help overlay
 *   1–9 ............. jump straight to a page
 *   g then h/l/c/r/d  "go to" sequences (Home, Lab, Contributors, Releases, Donate)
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
  { label: 'About AntherOS', to: '/#about', hint: 'What AntherOS is', keywords: 'about intro what' },
  { label: 'Architecture', to: '/#features', hint: 'System capabilities', keywords: 'architecture features kernel drivers' },
  { label: 'Desktop Preview', to: '/#environment', hint: 'Live desktop screenshot', keywords: 'desktop preview environment screenshot shell' },
  { label: 'Download Latest ISO', to: '/#download', hint: 'Get the latest build', keywords: 'download iso install get' },
  { label: 'Releases', to: '/releases', hint: 'Release archive & checksums', keywords: 'releases versions changelog sha256' },
  { label: 'The Lab', to: '/lab', hint: 'All of Anagh’s GitHub work', keywords: 'lab repos portfolio github projects deelum' },
  { label: 'Contributors', to: '/contributors', hint: 'Team dossiers', keywords: 'contributors team people anagh' },
  { label: 'Donate', to: '/donate', hint: 'Fund the project', keywords: 'donate support fund coffee sponsor' },
  { label: 'Contact Node', to: '/contact', hint: 'Reach the team', keywords: 'contact email message support' },
  { label: 'Login', to: '/login', hint: 'Control hub sign-in', keywords: 'login signin account auth' },
  { label: 'AntherOS on GitHub', to: 'https://github.com/antheros-technologies', hint: 'External · new tab', keywords: 'github organisation source code external' },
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
  c: '/contributors',
  r: '/releases',
  d: '/donate',
  a: '/#about',
  e: '/#environment',
};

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
