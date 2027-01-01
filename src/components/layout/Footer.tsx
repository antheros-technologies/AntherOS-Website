import { Link } from 'react-router-dom';
import HudButton from '../ui/HudButton';
import { ReticleIcon } from '../ui/icons';
import ThemeSwitcher from '../ThemeSwitcher';
import { assetUrl } from '../../lib/assets';

const FOOTER_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/#about' },
  { label: 'Architecture', to: '/#features' },
  { label: 'Desktop Preview', to: '/#environment' },
  { label: 'Install Guide', to: '/docs' },
  { label: 'Releases', to: '/releases' },
  { label: 'The Lab', to: '/lab' },
  { label: 'Wallpapers', to: '/wallpapers' },
  { label: 'Contributors', to: '/contributors' },
  { label: 'Donate', to: '/donate' },
  { label: 'Contact', to: '/contact' },
  { label: 'Contribute', to: '/contribute' },
  { label: 'Account', to: '/account' },
] as const;

interface FooterProps {
  showCursorToggle?: boolean;
  cursorEnabled?: boolean;
  onToggleCursor?: () => void;
}

export default function Footer({
  showCursorToggle = false,
  cursorEnabled = false,
  onToggleCursor,
}: FooterProps) {
  const handleTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <footer className="site-footer border-t border-neutral-900 bg-black">
      <div className="max-w-7xl mx-auto flex flex-col gap-6 sm:gap-7">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex flex-col items-center text-center sm:items-start sm:text-left gap-2 max-w-md mx-auto lg:mx-0">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <span className="text-base font-extrabold text-white tracking-tight">
                Anther<span className="text-cyan-400">OS</span>
              </span>
              <span aria-hidden="true" className="text-xs text-slate-400">
                |
              </span>
              <span className="text-xs text-slate-400 font-medium">
                Next-Generation Operating System Ecosystem
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium leading-relaxed tracking-normal">
              &copy; 2026 AntherOS Technologies. Compiled open source assets managed under community guidelines.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center lg:justify-end gap-x-5 gap-y-2.5 max-w-lg mx-auto lg:mx-0"
          >
            {FOOTER_LINKS.map((link) => (
              <Link key={link.to} to={link.to} className="footer-link">
                {link.label}
              </Link>
            ))}
            <a href={assetUrl('releases.xml')} className="footer-link">
              Atom Feed
            </a>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 border-t border-neutral-900/80 pt-5">
          <ThemeSwitcher />
          {showCursorToggle && onToggleCursor && (
            <button
              type="button"
              role="switch"
              aria-checked={cursorEnabled}
              onClick={onToggleCursor}
              className="hud-switch"
            >
              <ReticleIcon className="h-3.5 w-3.5 shrink-0 text-cyan-400/70" />
              <span>Reticle cursor</span>
              <span className="hud-switch__track" aria-hidden="true">
                <span className="hud-switch__thumb" />
              </span>
              <span className="hud-switch__state" aria-hidden="true">
                {cursorEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('anther:open-help'))}
            className="hud-shortcut-hint"
            aria-keyshortcuts="?"
            title="Keyboard shortcuts (?)"
          >
            <span>Shortcuts</span>
            <kbd className="hud-kbd">?</kbd>
            <kbd className="hud-kbd">Ctrl</kbd>
            <kbd className="hud-kbd">K</kbd>
          </button>
          <HudButton
            type="button"
            variant="ghost"
            size="sm"
            arrow="up"
            onClick={handleTop}
          >
            Back to top
          </HudButton>
        </div>
      </div>
    </footer>
  );
}
