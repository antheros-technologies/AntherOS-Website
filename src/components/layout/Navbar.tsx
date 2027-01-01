import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import GradualBlur from '../GradualBlur/GradualBlur';
import HudButton from '../ui/HudButton';
import { ArrowRightIcon, ArrowUpRightIcon, CloseIcon, KeyboardIcon, MenuIcon } from '../ui/icons';
import { assetUrl } from '../../lib/assets';
import { useSession, userAvatarSrc } from '../../lib/session';

const NAV_LINKS = [
  { label: 'Home', to: '/', index: '01' },
  { label: 'About', to: '/#about', index: '02' },
  { label: 'Architecture', to: '/#features', index: '03' },
  { label: 'Desktop Preview', to: '/#environment', index: '04' },
  { label: 'Releases', to: '/releases', index: '05' },
  { label: 'The Lab', to: '/lab', index: '06' },
  { label: 'Contributors', to: '/contributors', index: '07' },
  { label: 'Donate', to: '/donate', index: '08' },
  { label: 'Contact Node', to: '/contact', index: '09' },
  { label: 'Install Guide', to: '/docs', index: '10' },
  { label: 'Contribute', to: '/contribute', index: '11' },
];

const DESKTOP_LINKS = [
  { label: 'About', to: '/#about' },
  { label: 'Architecture', to: '/#features' },
  { label: 'Desktop Preview', to: '/#environment' },
  { label: 'Install Guide', to: '/docs' },
  { label: 'The Lab', to: '/lab' },
  { label: 'Contributors', to: '/contributors' },
];

function isRouteActive(pathname: string, hash: string, to: string) {
  if (to === '/') return pathname === '/' && hash === '';
  if (to.startsWith('/#')) {
    return pathname === '/' && hash === `#${to.slice(2)}`;
  }
  return pathname === to;
}

export default function Navbar() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useSession();
  const location = useLocation();
  const progressRef = useRef<HTMLSpanElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const hadOpenedRef = useRef(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen]);

  // Move focus into the drawer when it opens and hand it back on close.
  useEffect(() => {
    if (sidebarOpen) {
      hadOpenedRef.current = true;
      const timer = window.setTimeout(() => closeButtonRef.current?.focus(), 80);
      return () => window.clearTimeout(timer);
    }
    if (hadOpenedRef.current) {
      hadOpenedRef.current = false;
      menuButtonRef.current?.focus();
    }
    return undefined;
  }, [sidebarOpen]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !drawerRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  // Thin scroll-progress beam under the sticky nav.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <>
      <nav className="sticky top-0 z-50 glass-panel border-b border-neutral-900 px-4 sm:px-6 py-4 transition-all duration-300">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-3">
          <Link to="/" className="flex items-center space-x-2 sm:space-x-3 group shrink-0">
            <img
              src={assetUrl('logo-128.webp')}
              srcSet={`${assetUrl('logo-64.webp')} 64w, ${assetUrl('logo-128.webp')} 128w`}
              sizes="32px"
              width={32}
              height={32}
              alt="AntherOS Logo"
              className="logo-blend h-7 w-7 sm:h-8 sm:w-8 object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <span className="text-lg sm:text-2xl font-extrabold tracking-tight text-white transition-all duration-300 group-hover:text-cyan-400">
              Anther<span className="text-cyan-400 group-hover:text-white">OS</span>
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-4 xl:gap-7 text-sm font-medium">
            {DESKTOP_LINKS.map((link) => {
              const active = isRouteActive(location.pathname, location.hash, link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="nav-link"
                  aria-current={active ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
            <span aria-hidden="true" className="h-4 w-px bg-neutral-800" />
            <Link
              to="/donate"
              className="nav-link text-cyan-300"
              aria-current={location.pathname === '/donate' ? 'page' : undefined}
            >
              Donate
            </Link>
            <Link
              to="/contact"
              className="nav-link"
              aria-current={location.pathname === '/contact' ? 'page' : undefined}
            >
              Contact Node
            </Link>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('anther:open-palette'))}
              className="hud-icon-btn hidden md:inline-flex"
              aria-label="Open quick jump"
              aria-keyshortcuts="Control+K"
              title="Quick jump (Ctrl K)"
            >
              <KeyboardIcon className="h-4 w-4" />
            </button>
            <a
              href="https://github.com/antheros-technologies"
              target="_blank"
              rel="noreferrer"
              className="nav-link hidden xl:inline-flex items-center gap-1 text-sm"
            >
              GitHub
              <ArrowUpRightIcon className="w-3.5 h-3.5" />
            </a>

            <div className="hidden md:block shrink-0">
              {user ? (
                <div className="flex items-center gap-2.5">
                  <Link
                    to="/account"
                    title="Open account"
                    className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-300 uppercase mono-text border border-neutral-800 bg-neutral-950/50 px-2 py-1 rounded-lg max-w-[180px] transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <img
                      src={userAvatarSrc(user)}
                      alt=""
                      className="w-6 h-6 rounded-full object-cover border border-cyan-500/30 bg-neutral-900 shrink-0"
                    />
                    <span className="truncate">
                      {user.name || user.email || 'Authenticated Node'}
                    </span>
                  </Link>
                  <HudButton variant="danger" size="sm" onClick={() => void logout()}>
                    Disconnect
                  </HudButton>
                </div>
              ) : (
                <HudButton
                  to="/login"
                  variant="secondary"
                  size="sm"
                  arrow="none"
                  className="tracking-wide"
                >
                  Login
                </HudButton>
              )}
            </div>

            <HudButton
              to="/#download"
              variant="primary"
              size="sm"
              className="hidden md:inline-flex"
            >
              Get AntherOS
            </HudButton>

            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="mobile-navigation"
              onClick={() => setSidebarOpen(true)}
              className="hud-icon-btn lg:hidden"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
        <span ref={progressRef} className="nav-progress" aria-hidden="true" />
      </nav>

      {/* Progressive blur strip that fades in under the sticky nav as content scrolls */}
      <GradualBlur
        position="top"
        target="page"
        height="2rem"
        strength={1.15}
        layers={4}
        opacity={0.8}
        zIndex={40}
        autoHide
        className="hidden md:block"
        style={{ top: '4.75rem' }}
      />

      {/* Mobile Sidebar */}
      <div
        aria-hidden="true"
        onClick={closeSidebar}
        className={`fixed inset-0 z-[55] bg-black/65 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />
      <aside
        ref={drawerRef}
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!sidebarOpen}
        inert={!sidebarOpen}
        className={`mobile-drawer fixed top-0 right-0 z-[60] h-full w-80 max-w-[86vw] p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-y-auto overscroll-contain transform transition-transform duration-300 ease-in-out lg:hidden ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-neutral-800/80">
            <span className="flex items-center gap-2.5">
              <img
                src={assetUrl('logo-128.webp')}
                srcSet={`${assetUrl('logo-64.webp')} 64w, ${assetUrl('logo-128.webp')} 128w`}
                sizes="28px"
                width={28}
                height={28}
                alt=""
                className="logo-blend h-7 w-7 object-contain"
              />
              <span className="text-lg font-extrabold tracking-tight text-white">
                Anther<span className="text-cyan-400">OS</span>
              </span>
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Close navigation menu"
              onClick={closeSidebar}
              className="hud-icon-btn hud-icon-btn--sm"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Mobile" className="flex flex-col gap-1.5 mt-4">
            {NAV_LINKS.map((link) => {
              const active = isRouteActive(location.pathname, location.hash, link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={closeSidebar}
                  className="hud-menu-link"
                  aria-current={active ? 'page' : undefined}
                >
                  <span>
                    <span className="hud-menu-link__index">{link.index}</span>
                    {link.label}
                  </span>
                  <ArrowRightIcon className="w-3.5 h-3.5 opacity-60" />
                </Link>
              );
            })}
            <a
              href="https://github.com/antheros-technologies"
              target="_blank"
              rel="noreferrer"
              className="hud-menu-link"
            >
              <span>
                <span className="hud-menu-link__index">12</span>
                GitHub Pipeline
              </span>
              <ArrowUpRightIcon className="w-3.5 h-3.5 opacity-60" />
            </a>
          </nav>
        </div>

        <div className="space-y-3 pt-5 border-t border-neutral-800/80">
          {user ? (
            <div className="flex items-center justify-between gap-2 bg-neutral-950 border border-neutral-800/80 p-2.5 rounded-xl">
              <Link
                to="/account"
                onClick={closeSidebar}
                className="flex items-center space-x-2.5 min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                title="Open account"
              >
                <img
                  src={userAvatarSrc(user)}
                  alt=""
                  className="w-8 h-8 rounded-full object-cover border border-cyan-500/30 bg-neutral-900 shrink-0"
                />
                <span className="text-xs font-mono text-slate-300 truncate">
                  {user.email || user.name || 'Authenticated Node'}
                </span>
              </Link>
              <HudButton
                variant="danger"
                size="sm"
                onClick={() => {
                  void logout();
                  closeSidebar();
                }}
              >
                Exit
              </HudButton>
            </div>
          ) : (
            <HudButton
              to="/login"
              variant="secondary"
              block
              onClick={closeSidebar}
            >
              Login
            </HudButton>
          )}
          <HudButton
            to="/#download"
            variant="primary"
            arrow="right"
            block
            onClick={closeSidebar}
          >
            Get AntherOS
          </HudButton>
        </div>
      </aside>
    </>
  );
}
