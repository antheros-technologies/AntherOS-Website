import { useEffect } from 'react';

/**
 * Keeps a JSON-LD script in sync with the active client-side route.
 * If a static shell already contains the tag (written at build time by
 * scripts/make-404.mjs), it is updated in place and removed on unmount so
 * release/docs structured data never leaks onto other pages.
 */
export default function JsonLd({ id, data }: { id: string; data: unknown }) {
  const json = JSON.stringify(data);

  useEffect(() => {
    const selector = `script[data-jsonld="${id}"]`;
    const existing = document.head.querySelector<HTMLScriptElement>(selector);
    const script = existing ?? document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.jsonld = id;
    script.textContent = json;
    if (!existing) document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [id, json]);

  return null;
}
