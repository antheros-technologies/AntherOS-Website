/** Small browser capability helpers with graceful fallbacks. */

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

/**
 * Uses the Web Share API when available (and allowed by the browser), then
 * falls back to copying the URL to the clipboard.
 */
export async function shareOrCopy(input: {
  title: string;
  text?: string;
  url: string;
}): Promise<ShareOutcome> {
  const nav = navigator as Navigator & {
    share?: (data: { title: string; text?: string; url: string }) => Promise<void>;
  };
  if (typeof nav.share === 'function') {
    try {
      await nav.share(input);
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
      /* fall back to copying */
    }
  }
  const copied = await copyToClipboard(input.url);
  return copied ? 'copied' : 'failed';
}
