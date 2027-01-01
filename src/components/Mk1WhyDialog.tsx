import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import HudButton from './ui/HudButton';
import HudPanel from './ui/HudPanel';
import { CloseIcon } from './ui/icons';

export const MK1_WHY_MESSAGE =
  'Because of some security reasons, MK1 is taken down by the owner, it is not stable, further releases wont be taken down, MK1 needed to be taken down. Enjoy MK2';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Accessible popup explaining why MK1 was taken down. */
export default function Mk1WhyDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);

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
  }, [onClose]);

  return createPortal(
    <div className="hud-modal" data-tone="amber" data-mk1-why-dialog>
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
        aria-labelledby="mk1-why-title"
        aria-describedby="mk1-why-message"
        tabIndex={-1}
        className="hud-modal__dialog w-full max-w-lg outline-none"
      >
        <HudPanel
          tone="amber"
          className="w-full shadow-2xl"
          innerClassName="overflow-hidden"
        >
          <div className="hud-modal__hero">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mono-text text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-300">
                  MK1 // Status notice
                </p>
                <h2
                  id="mk1-why-title"
                  className="mt-1.5 text-xl font-extrabold tracking-tight text-white"
                >
                  Why is MK1 taken down?
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close MK1 explanation"
                className="hud-icon-btn hud-icon-btn--sm shrink-0"
              >
                <CloseIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            <p
              id="mk1-why-message"
              data-mk1-why-message
              className="text-sm leading-relaxed text-slate-200 sm:text-base"
            >
              {MK1_WHY_MESSAGE}
            </p>
            <div className="flex justify-end">
              <HudButton type="button" variant="primary" size="sm" onClick={onClose}>
                Got it
              </HudButton>
            </div>
          </div>
        </HudPanel>
      </div>
    </div>,
    document.body,
  );
}
