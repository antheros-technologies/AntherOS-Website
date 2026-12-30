import { useEffect } from 'react';
import routeMetaData from '../data/route-meta.json';
import { findRelease } from './releases';

/**
 * Per-route title/description/social meta manager.
 *
 * `src/data/route-meta.json` is the single source of truth for fixed routes:
 * this module updates <title>, meta description, Open Graph, Twitter cards,
 * robots and the canonical link as the router changes, while
 * `scripts/make-404.mjs` bakes the same values into static per-route HTML
 * files at build time so crawlers and social scrapers that don't execute JS
 * see them too. Release detail pages (/releases/:slug) resolve their meta
 * from the release snapshot.
 */

export interface RouteMeta {
  title: string;
  description: string;
  /** Keeps thin/private pages out of search indexes. */
  noindex?: boolean;
}

export interface ResolvedRouteMeta {
  meta: RouteMeta;
  /** Canonical URL, omitted for unknown routes. */
  url: string | null;
  known: boolean;
}

const SITE_ORIGIN = 'https://antheros.org';
const OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;

const NOT_FOUND_META: RouteMeta = {
  title: '404 | Signal Lost — AntherOS',
  description: 'This route does not exist on antheros.org.',
  noindex: true,
};

export const ROUTE_META: Record<string, RouteMeta> = routeMetaData;

function cleanPathname(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
}

export function resolveRouteMeta(pathname: string): ResolvedRouteMeta {
  const cleanPath = cleanPathname(pathname);

  if (cleanPath in ROUTE_META) {
    return {
      meta: ROUTE_META[cleanPath],
      url:
        cleanPath === '/'
          ? `${SITE_ORIGIN}/`
          : `${SITE_ORIGIN}${cleanPath}/`,
      known: true,
    };
  }

  const releaseMatch = cleanPath.match(/^\/releases\/([^/]+)$/);
  if (releaseMatch) {
    let id = releaseMatch[1];
    try {
      id = decodeURIComponent(id);
    } catch {
      /* keep the raw segment */
    }
    const release = findRelease(id);
    if (release) {
      const assetLabel = `${release.assets.length} asset${
        release.assets.length === 1 ? '' : 's'
      }`;
      return {
        meta: {
          title: `${release.title} | AntherOS Releases`,
          description: `Download ${release.name} from the AntherOS GitHub release channel — ${assetLabel}, file sizes and SHA-256 checksums.`,
          noindex: release.isPrerelease,
        },
        url: `${SITE_ORIGIN}/releases/${release.slug}/`,
        known: true,
      };
    }
  }

  return { meta: NOT_FOUND_META, url: null, known: false };
}

function setMeta(
  selector: string,
  create: () => HTMLMetaElement,
  attr: string,
  value: string,
) {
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
  const { meta, url, known } = resolveRouteMeta(pathname);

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
  propertyMeta('og:url', url ?? `${SITE_ORIGIN}/`);
  propertyMeta('og:image', OG_IMAGE);
  propertyMeta('og:image:width', '1200');
  propertyMeta('og:image:height', '630');
  propertyMeta('og:image:alt', 'AntherOS — the Linux workspace built for competitive play');

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (known && url) {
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
