import { useSyncExternalStore } from 'react';

/**
 * Service-worker update coordinator.
 *
 * When a new service worker finishes installing while an older worker still
 * controls the page it enters the `waiting` state. We surface a persistent
 * "update ready" notice; clicking refresh asks the waiting worker to skip
 * waiting and reloads the page once the new worker takes control.
 */
interface WaitingWorker {
  postMessage: (message: unknown) => void;
}

let waitingWorker: WaitingWorker | null = null;
let ready = false;
let dismissed = false;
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

function markReady(worker: WaitingWorker | null | undefined) {
  if (!worker) return;
  waitingWorker = worker;
  ready = true;
  dismissed = false;
  emit();
}

function trackWorker(worker: ServiceWorker | null | undefined, hasController: boolean) {
  if (!worker) return;
  const check = () => {
    if (worker.state === 'installed' && hasController) markReady(worker);
  };
  worker.addEventListener('statechange', check);
  check();
}

/** Wires update detection into the active service worker registration. */
export function initSwUpdate(registration: ServiceWorkerRegistration): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const hasController = Boolean(navigator.serviceWorker.controller);
  if (registration.waiting && hasController) markReady(registration.waiting);
  trackWorker(registration.installing, hasController);
  registration.addEventListener('updatefound', () => {
    trackWorker(registration.installing, Boolean(navigator.serviceWorker.controller));
  });
}

/**
 * Allows the page (and tests) to surface an update-ready notice without
 * owning a raw ServiceWorker instance. `applySwUpdate` works with both.
 */
export function notifySwUpdateReady(worker?: WaitingWorker): void {
  markReady(worker ?? { postMessage: () => undefined });
}

export function applySwUpdate(): void {
  if (typeof window === 'undefined' || !waitingWorker) return;
  const worker = waitingWorker;
  let reloaded = false;
  const reload = () => {
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  };
  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
  }
  worker.postMessage({ type: 'SKIP_WAITING' });
  // Fallback if the host/browser never fires controllerchange.
  window.setTimeout(reload, 1800);
}

export function dismissSwUpdate(): void {
  dismissed = true;
  emit();
}

/** Primarily for tests/custom hosts: reset module state between runs. */
export function resetSwUpdate(): void {
  waitingWorker = null;
  ready = false;
  dismissed = false;
  emit();
}

function getSnapshot(): boolean {
  return ready && !dismissed;
}

export function useSwUpdateReady(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

// Custom event bridge so non-module callers can trigger the notice.
if (typeof window !== 'undefined') {
  window.addEventListener('anther:sw-update-ready', () => {
    notifySwUpdateReady();
  });
}
