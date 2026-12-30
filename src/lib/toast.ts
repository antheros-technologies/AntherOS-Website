/**
 * Tiny global toast dispatcher. Any component can request a short status
 * message without prop-drilling; <Toast /> in App listens and announces it
 * through an aria-live region.
 */
export const TOAST_EVENT = 'anther:toast';

export function dispatchToast(message: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<string>(TOAST_EVENT, { detail: message }),
  );
}
