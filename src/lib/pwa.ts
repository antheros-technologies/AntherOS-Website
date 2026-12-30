import { useSyncExternalStore } from 'react';

/**
 * Progressive Web App install helpers.
 *
 * `beforeinstallprompt` only fires in supporting browsers after the manifest,
 * service worker and engagement criteria are met. We hold onto the event so an
 * "Install app" action inside the quick-jump palette can trigger the native
 * prompt at a moment the visitor chose.
 */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function initPwaInstallListener(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emit();
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function canPromptInstall(): boolean {
  return deferredPrompt !== null;
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export async function promptInstall(): Promise<InstallOutcome> {
  const prompt = deferredPrompt;
  if (!prompt) return 'unavailable';
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    deferredPrompt = null;
    emit();
    return choice.outcome;
  } catch {
    deferredPrompt = null;
    emit();
    return 'unavailable';
  }
}

export function useCanInstall(): boolean {
  return useSyncExternalStore(subscribe, canPromptInstall, () => false);
}
