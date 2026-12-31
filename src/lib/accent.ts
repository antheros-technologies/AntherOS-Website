import { useSyncExternalStore } from 'react';

/**
 * HUD accent theme preference (cyan, amber or violet).
 *
 * The chosen accent is stored in localStorage and mirrored onto
 * `document.documentElement.dataset.accent`; CSS overrides the cyan theme
 * variables and HUD tokens for the active accent. `previewAccent` applies a
 * temporary preview (used by the 404 terminal) without persisting it until
 * `setAccent` / `applyPreview` is called.
 */
export const ACCENTS = ['cyan', 'amber', 'violet'] as const;
export type Accent = (typeof ACCENTS)[number];

export const ACCENT_STORAGE_KEY = 'antherAccent';

export const ACCENT_META: Record<
  Accent,
  { label: string; color: string; rgb: string; gradient: [string, string, string] }
> = {
  cyan: {
    label: 'Cyan',
    color: '#22d3ee',
    rgb: '34 211 238',
    gradient: ['#22d3ee', '#2dd4bf', '#818cf8'],
  },
  amber: {
    label: 'Amber',
    color: '#fbbf24',
    rgb: '251 191 36',
    gradient: ['#fbbf24', '#f59e0b', '#fb923c'],
  },
  violet: {
    label: 'Violet',
    color: '#a78bfa',
    rgb: '167 139 250',
    gradient: ['#a78bfa', '#c084fc', '#818cf8'],
  },
};

export function isAccent(value: unknown): value is Accent {
  return typeof value === 'string' && (ACCENTS as readonly string[]).includes(value);
}

function readStoredAccent(): Accent {
  if (typeof window === 'undefined') return 'cyan';
  try {
    const stored = localStorage.getItem(ACCENT_STORAGE_KEY);
    return isAccent(stored) ? stored : 'cyan';
  } catch {
    return 'cyan';
  }
}

function applyToDom(accent: Accent) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.accent = accent;
}

let persistedAccent: Accent = readStoredAccent();
let currentAccent: Accent = persistedAccent;
applyToDom(currentAccent);

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAccent(): Accent {
  return currentAccent;
}

export function getPersistedAccent(): Accent {
  return persistedAccent;
}

/** Applies an accent and persists it as the visitor's preference. */
export function setAccent(accent: Accent): void {
  if (!isAccent(accent)) return;
  persistedAccent = accent;
  currentAccent = accent;
  applyToDom(accent);
  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  } catch {
    /* storage unavailable — the theme still applies for this visit */
  }
  emit();
}

/** Temporarily applies an accent without writing to localStorage. */
export function previewAccent(accent: Accent): void {
  if (!isAccent(accent)) return;
  currentAccent = accent;
  applyToDom(accent);
  emit();
}

/** Commits the current preview as the persisted preference. */
export function applyPreview(): Accent {
  setAccent(currentAccent);
  return currentAccent;
}

export function nextAccent(accent: Accent = currentAccent): Accent {
  const index = ACCENTS.indexOf(accent);
  return ACCENTS[(index + 1) % ACCENTS.length];
}

export function useAccent() {
  const accent = useSyncExternalStore(
    subscribe,
    getAccent,
    () => 'cyan' as Accent,
  );
  const persisted = useSyncExternalStore(
    subscribe,
    getPersistedAccent,
    () => 'cyan' as Accent,
  );
  return {
    accent,
    persisted,
    previewing: accent !== persisted,
    setAccent,
    previewAccent,
    applyPreview,
    nextAccent: () => setAccent(nextAccent(accent)),
  };
}
