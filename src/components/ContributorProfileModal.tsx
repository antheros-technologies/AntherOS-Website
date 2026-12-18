import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import HudBadge from './ui/HudBadge';
import HudButton from './ui/HudButton';
import HudPanel from './ui/HudPanel';
import { CloseIcon } from './ui/icons';
import type { Contributor } from '../data/contributors';

interface ContributorProfileModalProps {
  member: Contributor | null;
  onClose: () => void;
}

/**
 * HUD dossier window for a contributor. Accessible modal dialog rendered in a
 * portal: focus is trapped, Escape / backdrop closes, body scroll locks, and
 * focus returns to the card that opened it.
 */
export default function ContributorProfileModal({
  member,
  onClose,
}: ContributorProfileModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!member) return undefined;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 40);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]):not([tabindex="-1"])',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialogRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [member, onClose]);

  if (!member) return null;

  return createPortal(
    <div className="hud-modal" data-tone={member.tone}>
      <div
        className="hud-modal__backdrop"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="contributor-profile-title"
        aria-describedby="contributor-profile-bio"
        className="hud-modal__dialog w-full max-w-lg"
      >
        <HudPanel
          tone={member.tone}
          className="shadow-2xl"
          innerClassName="flex max-h-[min(88dvh,52rem)] flex-col overflow-hidden"
        >
          <div className="hud-terminal__bar shrink-0">
            <span className="hud-terminal__dot bg-cyan-400/80" />
            <span className="hud-terminal__dot bg-indigo-400/70" />
            <span className="hud-terminal__dot bg-teal-400/70" />
            <span className="ml-2 truncate">antheros-team // node-profile</span>
            <span className="ml-auto hidden sm:inline text-cyan-300/70">
              {member.nodeId}
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="hud-icon-btn hud-icon-btn--sm ml-2"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="hud-modal__scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="hud-modal__hero">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div
                  className="hud-avatar hud-avatar--xl mx-auto sm:mx-0"
                  data-tone={member.tone}
                >
                  {member.initials}
                </div>
                <div className="min-w-0 text-center sm:text-left">
                  <p className="hud-label justify-center sm:justify-start mb-1.5">
                    <span className="hud-label__index">[{member.nodeId}]</span>
                    Operator Dossier
                  </p>
                  <h2
                    id="contributor-profile-title"
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
                  >
                    {member.name}
                  </h2>
                  <p
                    className={`mt-1 text-xs sm:text-sm font-mono font-semibold ${member.roleClass}`}
                  >
                    {member.role}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <HudBadge tone={member.tone} ping>
                      {member.access}
                    </HudBadge>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.12em] ${member.statusClass}`}
                    >
                      <span
                        className="hud-status-dot hud-status-dot--pulse"
                        data-tone={member.tone}
                        aria-hidden="true"
                      />
                      {member.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <section>
                <p className="hud-label">
                  <span className="hud-label__index">01</span>
                  Profile Summary
                </p>
                <p
                  id="contributor-profile-bio"
                  className="text-sm sm:text-[0.95rem] text-slate-300 leading-relaxed"
                >
                  {member.dossier}
                </p>
              </section>

              <section>
                <p className="hud-label">
                  <span className="hud-label__index">02</span>
                  Core Responsibilities
                </p>
                <ul className="space-y-2.5">
                  {member.responsibilities.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-300 leading-relaxed"
                    >
                      <span className="hud-bullet" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <p className="hud-label">
                  <span className="hud-label__index">03</span>
                  Primary Operations Area
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {member.areas.map((area) => (
                    <span
                      key={area}
                      className="hud-chip"
                      data-tone={member.tone}
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="hud-meta">
                  <span className="hud-meta__label">Node ID</span>
                  <span className="hud-meta__value">{member.nodeId}</span>
                </div>
                <div className="hud-meta">
                  <span className="hud-meta__label">Clearance</span>
                  <span className="hud-meta__value">{member.access}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <HudButton
                  type="button"
                  variant="primary"
                  arrow="none"
                  onClick={onClose}
                  className="w-full sm:flex-1"
                >
                  Return to Terminal
                </HudButton>
                <HudButton
                  to="/contact"
                  variant="secondary"
                  arrow="right"
                  onClick={onClose}
                  className="w-full sm:w-auto"
                >
                  Contact Node
                </HudButton>
              </div>
              <p className="text-center text-[10px] font-mono uppercase tracking-[0.14em] text-slate-600">
                Esc or click outside to close
              </p>
            </div>
          </div>
        </HudPanel>
      </div>
    </div>,
    document.body,
  );
}
