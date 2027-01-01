import { test, expect } from './fixtures';
import { releasesData, routeMeta } from './data';

// Canonical URLs always point at the production origin (also baked into the
// static route shells by scripts/make-404.mjs), even when previewing locally.
const SITE_ORIGIN = 'https://antheros.org';

const INDEXABLE_ROUTES = [
  '/',
  '/docs/',
  '/releases/',
  '/lab/',
  '/wallpapers/',
  '/contribute/',
  '/contributors/',
  '/donate/',
  '/contact/',
];

const NOINDEX_ROUTES = ['/login/', '/account/', '/thankyou/'];

function expectedTitle(path: string): string {
  if (path.startsWith('/releases/1.5')) {
    return `${releasesData.releases[0].title} | AntherOS Releases`;
  }
  const key = path === '/' ? '/' : path.replace(/\/+$/, '');
  return routeMeta[key].title;
}

test.describe('route rendering and metadata', () => {
  for (const path of INDEXABLE_ROUTES) {
    test(`${path} renders with metadata`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await page.goto(path);
      await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('main#main-content')).toHaveCount(1);

      await expect(page).toHaveTitle(expectedTitle(path));
      const canonical = path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        'index, follow',
      );
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        /.+/,
      );
      if (path !== '/') {
        await expect(page.locator('script[data-jsonld="breadcrumbs"]')).toHaveCount(1);
        const breadcrumbLd = await page
          .locator('script[data-jsonld="breadcrumbs"]')
          .textContent();
        expect(breadcrumbLd).toContain('"@type":"BreadcrumbList"');
      }
      expect(errors).toEqual([]);
    });
  }

  test('/releases/1.5/ renders the published release', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/releases/1.5/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByRole('heading', { level: 1, name: /Wallpaper Pack 1\.5/i }),
    ).toBeVisible();
    await expect(page).toHaveTitle(expectedTitle('/releases/1.5/'));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${SITE_ORIGIN}/releases/1.5/`,
    );
    const asset = releasesData.releases[0].assets[0];
    await expect(page.getByText(asset.name).first()).toBeVisible();
    await expect(page.getByText(asset.sha256, { exact: false }).first()).toBeVisible();
    const download = page.locator(`a[href="${asset.downloadUrl}"]`).first();
    await expect(download).toBeVisible();
    await expect(page.locator('script[data-jsonld="release"]')).toHaveCount(1);
    await expect(page.locator('script[data-jsonld="breadcrumbs"]')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('/docs/ exposes HowTo JSON-LD and copyable commands', async ({ page }) => {
    await page.goto('/docs/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('script[data-jsonld="docs"]')).toHaveCount(1);
    await expect(page.locator('script[data-jsonld="faq"]')).toHaveCount(1);
    const faqLd = await page.locator('script[data-jsonld="faq"]').textContent();
    expect(faqLd).toContain('"@type":"FAQPage"');
    await expect(page.locator('script[data-jsonld="breadcrumbs"]')).toHaveCount(1);
    for (const id of ['step-clone', 'step-flatpaks', 'step-chmod', 'step-build']) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await expect(page.getByRole('button', { name: /Copy terminal/i }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Build AntherOS from source/i })).toBeVisible();
  });

  test('/releases/unknown-slug falls back to the 404 terminal', async ({ page }) => {
    await page.goto('/releases/does-not-exist/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#diagnostic-command')).toBeVisible();
    await expect(page).toHaveTitle('404 | Signal Lost — AntherOS');
  });

  for (const path of NOINDEX_ROUTES) {
    test(`${path} is noindex`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
      await expect(page).toHaveTitle(expectedTitle(path));
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        'noindex, follow',
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `${SITE_ORIGIN}${path}`,
      );
    });
  }

  test('unknown route renders the 404 terminal without a canonical', async ({ page }) => {
    await page.goto('/this-route-does-not-exist/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#diagnostic-command')).toBeVisible();
    await expect(page).toHaveTitle('404 | Signal Lost — AntherOS');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, follow',
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);

    const jsonLd = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((node) => node.textContent ?? '').join('\n'));
    expect(jsonLd).toContain('AntherOS Technologies');
  });

  test('client-side navigation keeps metadata in sync', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press('Control+k');
    const palette = page.getByRole('dialog', { name: /Quick jump/i });
    await expect(palette).toBeVisible();
    await palette.getByRole('combobox').fill('Install Guide');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/docs$/);
    await expect(page).toHaveTitle(expectedTitle('/docs/'));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${SITE_ORIGIN}/docs/`,
    );
  });

  test('root shell has PWA + Atom + icon head links', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      '/manifest.webmanifest',
    );
    await expect(
      page.locator('link[rel="alternate"][type="application/atom+xml"]'),
    ).toHaveAttribute('href', '/releases.xml');
    await expect(page.locator('link[rel="icon"][href="/favicon-32.png"]')).toHaveCount(1);
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
    const rootJsonLd = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(rootJsonLd.join('\n')).toContain('SoftwareApplication');
  });
});
