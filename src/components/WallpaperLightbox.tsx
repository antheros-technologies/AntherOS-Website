import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import HudButton from './ui/HudButton';
import HudPanel from './ui/HudPanel';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  ImageIcon,
} from './ui/icons';
import { assetUrl } from '../lib/assets';
import { copyToClipboard } from '../lib/browser-actions';
import { dispatchToast } from '../lib/toast';

export interface WallpaperEntry {
  id: string;
  title: string;
  author: string;
  kind: 'generated' | 'community' | string;
  resolution: string;
  width: number;
  height: number;
  accent: string;
  tags: string[];
  alt: string;
  sources: Record<string, string>;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function sortedSources(wallpaper: WallpaperEntry) {
  return Object.entries(wallpaper.sources)
    .map(([width, path]) => [Number(width), path] as const)
    .sort((a, b) => a[0] - b[0]);
}

/**
 * Fullscreen wallpaper preview with keyboard navigation (←/→, Esc), a focus
 * trap, download / full-resolution links and copyable image URL.
 */
export default function WallpaperLightbox({
  wallpapers,
  index,
  onClose,
  onNavigate,
}: {
  wallpapers: WallpaperEntry[];
  index: number;
  onClose: () => void;
  onNavigate: (delta: number) => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  const wallpaper = wallpapers[index] ?? wallpapers[0];
  const count = wallpapers.length;

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 40);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onNavigate(-1);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNavigate(1);
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
      );
      if (!focusable.length) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || active === dialogRef.current || !dialogRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialogRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [count, onClose, onNavigate]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Reset the copied indicator when navigating to another wallpaper.
  useEffect(() => {
    setCopied(false);
  }, [index]);

  if (!wallpaper) return null;

  const sources = sortedSources(wallpaper);
  const srcSet = sources.map(([width, path]) => `${assetUrl(path)} ${width}w`).join(', ');
  const fallback = sources[sources.length - 1]?.[1] ?? '';
  const full = assetUrl(fallback);
  const absoluteUrl = new URL(full, window.location.origin).href;
  const isCommunity = wallpaper.kind !== 'generated';
  const multiple = count > 1;

  const copyImageUrl = async () => {
    const ok = await copyToClipboard(absoluteUrl);
    if (!ok) {
      dispatchToast('Could not copy image URL');
      return;
    }
    setCopied(true);
    dispatchToast('Image URL copied');
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return createPortal(
    <div className="hud-modal" data-tone="cyan" data-wallpaper-lightbox>
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        className="hud-modal__backdrop cursor-default"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallpaper-lightbox-title"
        tabIndex={-1}
        data-lightbox-index={index}
        data-lightbox-id={wallpaper.id}
        className="hud-modal__dialog w-full max-w-5xl outline-none"
      >
        <HudPanel
          tone="cyan"
          className="w-full shadow-2xl"
          innerClassName="flex max-h-[min(90dvh,54rem)] flex-col overflow-hidden"
        >
          <div className="hud-terminal__bar shrink-0">
            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-cyan-300/80" aria-hidden="true" />
            <span className="truncate">
              wallpaper-preview // {index + 1} of {count}
            </span>
            <span className="ml-auto hidden sm:inline text-cyan-300/70">
              {wallpaper.resolution}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close wallpaper preview"
              className="hud-icon-btn hud-icon-btn--sm ml-2"
            >
              <CloseIcon className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="hud-modal__scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="relative flex items-center justify-center bg-black">
              <img
                src={full}
                srcSet={srcSet}
                sizes="(min-width: 1024px) 64rem, 100vw"
                alt={wallpaper.alt}
                width={wallpaper.width}
                height={wallpaper.height}
                decoding="async"
                className="max-h-[52dvh] w-full object-contain"
              />
              {multiple && (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate(-1)}
                    aria-label="Previous wallpaper"
                    data-lightbox-prev
                    className="absolute left-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white backdrop-blur transition-colors hover:border-cyan-300/60 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:left-4"
                  >
                    <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(1)}
                    aria-label="Next wallpaper"
                    data-lightbox-next
                    className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white backdrop-blur transition-colors hover:border-cyan-300/60 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:right-4"
                  >
                    <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="mono-text text-[10px] uppercase tracking-[0.16em] text-cyan-300/80">
                    {isCommunity ? 'Community submission' : 'Generated original'}
                  </p>
                  <h2
                    id="wallpaper-lightbox-title"
                    className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
                  >
                    {wallpaper.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    By {wallpaper.author} · {wallpaper.resolution} · {wallpaper.accent}
                  </p>
                </div>
                <p
                  aria-live="polite"
                  className="mono-text shrink-0 text-[10px] uppercase tracking-[0.14em] text-slate-400"
                >
                  {index + 1} / {count}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-slate-400">
                {isCommunity
                  ? 'Submitted through a pull request to the static wallpaper manifest.'
                  : 'Original AntherOS HUD artwork made for this site — not a community submission.'}
              </p>

              <ul className="flex flex-wrap gap-1.5" aria-label="Wallpaper tags">
                {wallpaper.tags.map((tag) => (
                  <li key={tag} className="hud-chip" data-tone={isCommunity ? 'emerald' : 'cyan'}>
                    {tag}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <HudButton
                  href={full}
                  download={`${wallpaper.id}-${wallpaper.width}x${wallpaper.height}.webp`}
                  variant="primary"
                  size="sm"
                  arrow="none"
                >
                  <span className="inline-flex items-center gap-2">
                    <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    Download WebP
                  </span>
                </HudButton>
                <HudButton
                  href={full}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  arrow="external"
                >
                  Full resolution
                </HudButton>
                <button
                  type="button"
                  onClick={() => void copyImageUrl()}
                  data-lightbox-copy-url
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 px-3 py-2 mono-text text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  {copied ? (
                    <CheckIcon className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'URL copied' : 'Copy image URL'}
                </button>
              </div>

              <p className="mono-text text-[10px] uppercase tracking-[0.14em] text-slate-500">
                Responsive widths: {sources.map(([width]) => `${width}px`).join(' · ')}
                {multiple ? ' · ← / → to browse · Esc to close' : ' · Esc to close'}
              </p>
            </div>
          </div>
        </HudPanel>
      </div>
    </div>,
    document.body,
  );
}
