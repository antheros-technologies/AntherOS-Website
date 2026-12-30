import { test, expect } from './fixtures';

test.describe('Lab upgrades', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('renders insights, featured repos, filters and repo cards', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/lab/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await expect(
      page.getByRole('img', { name: /original repositories were last pushed/i }),
    ).toBeVisible();
    await expect(page.locator('[data-activity-bar]')).toHaveCount(12);
    await expect(page.getByRole('heading', { name: 'Language mix' })).toBeVisible();

    await expect(page.getByRole('heading', { name: /Pinned & featured/i })).toBeVisible();
    await expect(page.locator('[data-featured-repo]')).toHaveCount(3);

    const cards = page.locator('[data-repo-card]');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(3);

    await page.locator('#repo-search').fill('AntherOS');
    await expect(page.getByRole('status').filter({ hasText: /Showing \d+ of \d+ repositories/ })).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);

    await page.getByRole('button', { name: /Clear filters/i }).click();
    await expect(page.locator('#repo-search')).toHaveValue('');
    expect(errors).toEqual([]);
  });

  test('opens a repository detail drawer and deep-links with ?repo=', async ({ page }) => {
    await page.goto('/lab/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    const card = page.locator('[data-repo-card]').first();
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: 'Details', exact: true }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/[?&]repo=/);
    await expect(dialog.getByText('Language breakdown')).toBeVisible();
    await expect(dialog.getByText('Timeline')).toBeVisible();
    await expect(dialog.getByRole('link', { name: /Open on GitHub/i })).toBeVisible();
    await expect(dialog.getByText(/Fetching live|GitHub Languages API unavailable|Live from GitHub/)).toBeVisible();

    // Focus stays trapped inside the dialog while pressing Tab.
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => {
        const active = document.activeElement;
        // The closed mobile nav drawer also uses role="dialog" and sits
        // earlier in the DOM, so target the visible repository drawer.
        const modal = document.querySelector('.hud-modal [role="dialog"]');
        return Boolean(modal && active && modal.contains(active));
      });
      expect(inside).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page).not.toHaveURL(/[?&]repo=/);
  });

  test('deep link opens the matching repository and copy link works', async ({ page }) => {
    const target = 'antheros-technologies/AntherOS-Core';
    await page.goto(`/lab/?repo=${encodeURIComponent(target)}`);
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'AntherOS-Core', exact: true })).toBeVisible();

    await dialog.getByRole('button', { name: /Copy link/i }).click();
    await expect(page.locator('.hud-toast')).toHaveText('Repository link copied');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain(`repo=${encodeURIComponent(target)}`);

    // Share falls back to copying when navigator.share is unavailable.
    await dialog.getByRole('button', { name: /Share/i }).click();
    await expect(page.locator('.hud-toast')).toContainText(/shared|link copied/i);

    await dialog.getByRole('button', { name: /Close repository details/i }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).not.toHaveURL(/[?&]repo=/);
  });

  test('featured card opens the drawer too', async ({ page }) => {
    await page.goto('/lab/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    const featured = page.locator('[data-featured-repo]').first();
    await featured.getByRole('button', { name: 'Inspect' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page).toHaveURL(/[?&]repo=/);
  });
});
