import { test as base, expect } from '@playwright/test';

const LOCAL_ORIGIN = 'http://127.0.0.1:4173';

/**
 * All tests run fully offline against the local preview: same-origin requests
 * are served by `vite preview`, everything else (fonts, Firebase auth, GitHub
 * API, avatars, external links) is aborted so tests are deterministic.
 */
export const test = base.extend({
  page: async ({ page }, run) => {
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin === LOCAL_ORIGIN) return route.continue();
      return route.abort();
    });
    await run(page);
  },
});

export { expect };
export const ORIGIN = LOCAL_ORIGIN;
