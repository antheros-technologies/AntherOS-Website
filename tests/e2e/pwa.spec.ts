import { test, expect, ORIGIN } from './fixtures';

test.describe('PWA + offline shell', () => {
  test('manifest and icons are served', async ({ page }) => {
    const manifestRes = await page.request.get(`${ORIGIN}/manifest.webmanifest`);
    expect(manifestRes.ok()).toBe(true);
    const manifest = (await manifestRes.json()) as {
      name: string;
      display: string;
      start_url: string;
      icons: { src: string; sizes: string; type: string; purpose?: string }[];
      shortcuts: { name: string; url: string }[];
    };
    expect(manifest.name).toContain('AntherOS');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('./');
    expect(manifest.icons.some((icon) => icon.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((icon) => icon.sizes === '512x512')).toBe(true);
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
    for (const icon of manifest.icons) {
      const iconRes = await page.request.get(`${ORIGIN}/${icon.src}`);
      expect(iconRes.ok(), `icon ${icon.src}`).toBe(true);
      expect(iconRes.headers()['content-type']).toContain('image/png');
    }
    for (const shortcut of manifest.shortcuts) {
      expect(shortcut.url).toMatch(/^\.\//);
    }
    const swRes = await page.request.get(`${ORIGIN}/sw.js`);
    expect(swRes.ok()).toBe(true);
    expect(await swRes.text()).toContain('antheros-shell-');
  });

  test('service worker registers, controls the page and serves offline', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    const scope = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return null;
      const registration = await navigator.serviceWorker.ready;
      return registration.scope;
    });
    expect(scope).toBe(`${ORIGIN}/`);

    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
      timeout: 15_000,
    });

    // Wait until every hashed build asset injected into sw.js is in a cache.
    const swSource = await (await page.request.get(`${ORIGIN}/sw.js`)).text();
    const match = swSource.match(/const BUILD_ASSETS = (\[[^\]]*\]);/);
    expect(match, 'BUILD_ASSETS was not injected into dist/sw.js').not.toBeNull();
    const buildAssets = JSON.parse(match![1]) as string[];
    const expectedAssets = buildAssets.filter((file) =>
      /\.(?:js|css)$/.test(file),
    ).length;
    expect(expectedAssets).toBeGreaterThan(1);

    await page.waitForFunction(
      async (expected: number) => {
        const keys = await caches.keys();
        for (const key of keys) {
          const cache = await caches.open(key);
          const requests = await cache.keys();
          const count = requests.filter((request) =>
            /\/assets\/.+\.(?:js|css)$/.test(request.url),
          ).length;
          if (count >= expected) return true;
        }
        return false;
      },
      expectedAssets,
      { timeout: 20_000 },
    );

    // Drop the test-wide request routing so the service worker (not the route
    // interceptor) answers the offline navigation and asset requests.
    await page.unroute('**/*');
    await context.setOffline(true);
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(
        page.getByRole('navigation', { name: /Footer navigation/i }),
      ).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  });

  test('offline fallback route still renders the cached shell', async ({ page, context }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
      timeout: 15_000,
    });
    await page.waitForFunction(
      async () => {
        const keys = await caches.keys();
        for (const key of keys) {
          const cache = await caches.open(key);
          const requests = await cache.keys();
          if (requests.some((request) => /\/assets\/Docs-.*\.js$/.test(request.url))) {
            return true;
          }
        }
        return false;
      },
      null,
      { timeout: 20_000 },
    );

    await page.unroute('**/*');
    await context.setOffline(true);
    try {
      await page.goto('/docs/', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    } finally {
      await context.setOffline(false);
    }
  });

  test('service worker update toast can be dismissed', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await page.evaluate(() => {
      window.dispatchEvent(new Event('anther:sw-update-ready'));
    });
    const toast = page.locator('[data-sw-update-toast]');
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('New version ready');
    await expect(toast.getByRole('button', { name: 'Refresh now' })).toBeVisible();
    await toast.getByRole('button', { name: 'Dismiss update notice' }).click();
    await expect(toast).toHaveCount(0);
  });

  test('service worker update toast refresh action reloads the page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await page.evaluate(() => {
      (window as unknown as { __updateMarker?: boolean }).__updateMarker = true;
      window.dispatchEvent(new Event('anther:sw-update-ready'));
    });
    const toast = page.locator('[data-sw-update-toast]');
    await expect(toast).toBeVisible();
    await toast.getByRole('button', { name: 'Refresh now' }).click();
    await page.waitForFunction(
      () => (window as unknown as { __updateMarker?: boolean }).__updateMarker === undefined,
      null,
      { timeout: 6_000 },
    );
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
  });
});
