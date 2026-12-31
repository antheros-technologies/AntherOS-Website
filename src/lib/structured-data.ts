/** Structured data helpers shared by React pages and build-time shells. */
export const SITE_ORIGIN = 'https://antheros.org';

export interface BreadcrumbEntry {
  name: string;
  /** Root-relative path with trailing slash except for `/`. */
  path: string;
}

/** Builds a schema.org BreadcrumbList for the given ordered trail. */
export function breadcrumbJsonLd(items: BreadcrumbEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}

export interface FaqEntry {
  q: string;
  a: string;
}

/** Builds a schema.org FAQPage from rendered FAQ questions and answers. */
export function faqJsonLd(faq: readonly FaqEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}
