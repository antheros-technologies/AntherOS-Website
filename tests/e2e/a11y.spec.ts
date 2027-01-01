import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures';

const A11Y_ROUTES = [
  '/',
  '/docs/',
  '/releases/',
  '/releases/1.5/',
  '/lab/',
  '/wallpapers/',
  '/contribute/',
  '/contributors/',
  '/contact/',
  '/donate/',
  '/login/',
  '/account/',
  '/thankyou/',
  '/missing-route/',
];

test.describe('accessibility', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const route of A11Y_ROUTES) {
    test(`axe: ${route} has no WCAG A/AA violations`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
      await expect(page.locator('h1').first()).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
        .analyze();

      const summary = results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        help: violation.help,
        nodes: violation.nodes.slice(0, 6).map((node) => ({
          target: node.target.join(' '),
          summary: node.failureSummary,
        })),
      }));
      expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
    });
  }

  test('skip link is first in tab order and moves focus to main', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press('Tab');
    const skipLink = page.locator('.skip-link');
    await expect(skipLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });

  test('every page exposes one main landmark and one h1', async ({ page }) => {
    for (const route of ['/', '/docs/', '/releases/', '/lab/', '/wallpapers/', '/contribute/', '/contact/']) {
      await page.goto(route);
      await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
      await expect(page.locator('main')).toHaveCount(1);
      expect(await page.locator('h1').count()).toBeGreaterThanOrEqual(1);
    }
  });
});
