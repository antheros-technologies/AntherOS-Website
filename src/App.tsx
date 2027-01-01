import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import ClickSpark from './components/ClickSpark/ClickSpark';
import Footer from './components/layout/Footer';
import MobileDock from './components/layout/MobileDock';
import Navbar from './components/layout/Navbar';
import NetworkStatus from './components/NetworkStatus';
import ScrollManager from './components/layout/ScrollManager';
import ShortcutOverlays from './components/ShortcutOverlays';
import SwUpdateToast from './components/SwUpdateToast';
import Toast from './components/Toast';
import { ACCENT_META, useAccent } from './lib/accent';
import { useFinePointer, usePrefersReducedMotion } from './lib/hooks';
import { initPwaInstallListener } from './lib/pwa';
import { useRouteMeta } from './lib/seo';
import { SessionProvider } from './lib/session';
import { dispatchToast } from './lib/toast';

// Route-level splitting keeps the first paint lean: Home carries the hero
// effects, every other page loads only its own small chunk on demand.
const Home = lazy(() => import('./pages/Home'));
const Contributors = lazy(() => import('./pages/Contributors'));
const Donate = lazy(() => import('./pages/Donate'));
const Contact = lazy(() => import('./pages/Contact'));
const Login = lazy(() => import('./pages/Login'));
const Account = lazy(() => import('./pages/Account'));
const Docs = lazy(() => import('./pages/Docs'));
const Releases = lazy(() => import('./pages/Releases'));
const ReleaseDetail = lazy(() => import('./pages/ReleaseDetail'));
const Lab = lazy(() => import('./pages/Lab'));
const Wallpapers = lazy(() => import('./pages/Wallpapers'));
const Contribute = lazy(() => import('./pages/Contribute'));
const ThankYou = lazy(() => import('./pages/ThankYou'));
const NotFound = lazy(() => import('./pages/NotFound'));
const TargetCursor = lazy(() => import('./components/TargetCursor/TargetCursor'));

const CURSOR_PREF_KEY = 'antherCursor';

/**
 * React Router basename for sub-path hosting (e.g. GitHub Pages project sites
 * served from /<repo>/). At the root base "/" this is undefined.
 */
const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '') || undefined;

function readCursorPref(): boolean | null {
  try {
    const stored = localStorage.getItem(CURSOR_PREF_KEY);
    return stored === null ? null : stored === 'on';
  } catch {
    return null;
  }
}

/** Syncs document title + social meta with the active route (must live
 *  inside the Router, unlike App itself). */
function RouteMetaSync() {
  const location = useLocation();
  useRouteMeta(location.pathname);
  return null;
}

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex-grow flex flex-col items-center justify-center gap-3 min-h-screen"
    >
      <span className="hud-spinner hud-spinner--lg" aria-hidden="true" />
      <span className="mono-text text-[10px] uppercase tracking-[0.25em] text-cyan-300/80">
        Syncing Node
      </span>
    </div>
  );
}

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const { accent } = useAccent();
  const accentMeta = ACCENT_META[accent];
  const [cursorPref, setCursorPref] = useState<boolean | null>(readCursorPref);

  // Reticle cursor: fine pointers only, off for reduced motion, opt-out in footer.
  const cursorEnabled = finePointer && !reducedMotion && (cursorPref ?? true);

  const toggleCursor = useCallback(() => {
    if (!finePointer || reducedMotion) {
      dispatchToast('Reticle cursor is off for this display or motion setting');
      return;
    }
    const next = !cursorEnabled;
    setCursorPref(next);
    try {
      localStorage.setItem(CURSOR_PREF_KEY, next ? 'on' : 'off');
    } catch {
      /* storage unavailable — preference just won't persist */
    }
    dispatchToast(next ? 'Reticle cursor enabled' : 'Reticle cursor disabled');
  }, [cursorEnabled, finePointer, reducedMotion]);

  useEffect(() => {
    initPwaInstallListener();
  }, []);

  useEffect(() => {
    const onToggleCursor = () => toggleCursor();
    window.addEventListener('anther:toggle-cursor', onToggleCursor);
    return () => window.removeEventListener('anther:toggle-cursor', onToggleCursor);
  }, [toggleCursor]);

  return (
    <SessionProvider>
      <BrowserRouter basename={ROUTER_BASENAME}>
        <RouteMetaSync />
        <ClickSpark
          sparkColor={accentMeta.gradient}
          sparkCount={9}
          sparkSize={9}
          sparkRadius={20}
          sparkWidth={1.6}
          duration={460}
          easing="ease-out"
          glow={0.35}
          shape="line"
          disabled={reducedMotion}
          className="min-h-screen"
        >
          <div className="text-slate-300 min-h-screen selection:bg-cyan-500 selection:text-black overflow-x-clip flex flex-col">
            <a href="#main-content" className="skip-link">
              Skip to main content
            </a>
            <Navbar />
            <NetworkStatus />
            <div className="flex-grow flex flex-col">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/docs" element={<Docs />} />
                  <Route path="/contributors" element={<Contributors />} />
                  <Route path="/donate" element={<Donate />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/releases" element={<Releases />} />
                  <Route path="/releases/:slug" element={<ReleaseDetail />} />
                  <Route path="/lab" element={<Lab />} />
                  <Route path="/wallpapers" element={<Wallpapers />} />
                  <Route path="/contribute" element={<Contribute />} />
                  <Route path="/thankyou" element={<ThankYou />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </div>
            <Footer
              showCursorToggle={finePointer && !reducedMotion}
              cursorEnabled={cursorEnabled}
              onToggleCursor={toggleCursor}
            />
            <ShortcutOverlays />
            <MobileDock />
            <ScrollManager />
            <Toast />
            <SwUpdateToast />
          </div>
        </ClickSpark>

        {cursorEnabled && (
          <Suspense fallback={null}>
            <TargetCursor
              targetSelector="a, button, [role='button'], .cursor-target"
              cursorColor={accentMeta.color}
              cursorColorOnTarget="#ffffff"
              spinDuration={2.8}
              hoverDuration={0.18}
              parallaxOn={false}
              hideDefaultCursor
              size={30}
              cornerSize={11}
              thickness={2}
              padding={6}
              dotSize={3}
              blendMode="normal"
              showLabel
              clickEffect
            />
          </Suspense>
        )}
      </BrowserRouter>
    </SessionProvider>
  );
}
