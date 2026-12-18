import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { prefersReducedMotion } from '../../lib/firebase';

/**
 * Scroll to top on page change; scroll to the hashed section when present.
 * Retries briefly so hash links targeting lazily loaded pages still land.
 */
export default function ScrollManager() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      let cancelled = false;
      let attempts = 0;
      let timer = 0;

      const tryScroll = () => {
        if (cancelled) return;
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'start',
          });
          return;
        }
        if (attempts++ < 25) timer = window.setTimeout(tryScroll, 80);
      };

      timer = window.setTimeout(tryScroll, 60);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [location.pathname, location.hash]);

  return null;
}
