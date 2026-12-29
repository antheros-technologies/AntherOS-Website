import { useEffect } from 'react';
import routeMetaData from '../data/route-meta.json';

/**
 * Per-route title/description/social meta manager.
 *
 * `src/data/route-meta.json` is the single source of truth: this module
 * updates <title>, meta description, Open Graph, Twitter cards, robots and
 * the canonical link as the router changes, while `scripts/make-404.mjs`
 * bakes the same values into static per-route HTML files at build time so
 * crawlers and social scrapers that don't execute JS see them too.
 */

export interface RouteMeta {
  title: string;
  description: string;
  /** Keeps thin/private pages out of search indexes. */
  noindex?: boolean;
}

const SITE_ORIGIN = 'https://antheros.org';
const OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;

const NOT_FOUND_META: RouteMeta = {
  title: '404 | Signal Lost — AntherOS',
  description: 'This route does not exist on antheros.org.',
  noindex: true,
};

export const ROUTE_META: Record<string, RouteMeta> = routeMetaData;

function setMeta(selector: string, create: () => HTMLMetaElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

function namedMeta(name: string, content: string) {
  setMeta(
    `meta[name="${name}"]`,
    () => {
      const el = document.createElement('meta');
      el.setAttribute('name', name);
      return el;
    },
    'content',
    content,
  );
}

function propertyMeta(property: string, content: string) {
  setMeta(
    `meta[property="${property}"]`,
    () => {
      const el = document.createElement('meta');
      el.setAttribute('property', property);
      return el;
    },
    'content',
    content,
  );
}

export function applyRouteMeta(pathname: string) {
  // Normalise trailing slashes so /lab/ resolves like /lab.
  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const known = cleanPath in ROUTE_META;
  const meta = known ? ROUTE_META[cleanPath] : NOT_FOUND_META;
  // GitHub Pages serves nested route shells from /route/ and redirects
  // /route -> /route/, so canonical/og URLs use the trailing slash.
  const url = cleanPath === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${cleanPath}/`;

  document.title = meta.title;

  namedMeta('description', meta.description);
  namedMeta('robots', meta.noindex ? 'noindex, follow' : 'index, follow');
  namedMeta('twitter:card', 'summary_large_image');
  namedMeta('twitter:title', meta.title);
  namedMeta('twitter:description', meta.description);
  namedMeta('twitter:image', OG_IMAGE);

  propertyMeta('og:type', 'website');
  propertyMeta('og:site_name', 'AntherOS');
  propertyMeta('og:title', meta.title);
  propertyMeta('og:description', meta.description);
  propertyMeta('og:url', known ? url : SITE_ORIGIN + '/');
  propertyMeta('og:image', OG_IMAGE);
  propertyMeta('og:image:width', '1200');
  propertyMeta('og:image:height', '630');
  propertyMeta('og:image:alt', 'AntherOS — the Linux workspace built for competitive play');

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (known) {
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', url);
  } else {
    canonical?.remove();
  }
}

/** Applies route meta on mount and whenever the pathname changes. */
export function useRouteMeta(pathname: string) {
  useEffect(() => {
    applyRouteMeta(pathname);
  }, [pathname]);
}
