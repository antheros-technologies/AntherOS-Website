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

    const clone = dialog.locator('[data-repo-clone]');
    await expect(clone).toBeVisible();
    await expect(clone).toContainText(
      'git clone https://github.com/antheros-technologies/AntherOS-Core.git',
    );
    await expect(clone).toContainText(
      'git clone git@github.com:antheros-technologies/AntherOS-Core.git',
    );
    await dialog.getByRole('button', { name: /Copy HTTPS clone command/i }).click();
    await expect(page.locator('.hud-toast')).toHaveText('HTTPS clone command copied');
    const cloneClipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(cloneClipboard).toBe(
      'git clone https://github.com/antheros-technologies/AntherOS-Core.git',
    );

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

  test('bookmarks persist locally and filter the grid', async ({ page }) => {
    await page.goto('/lab/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    const firstCard = page.locator('[data-repo-card]').first();
    const bookmarkBtn = firstCard.locator('[data-bookmark-toggle]');
    const fullName = await bookmarkBtn.getAttribute('data-bookmark-toggle');
    expect(fullName).toBeTruthy();
    const repoName = fullName!.split('/')[1];

    await bookmarkBtn.click();
    await expect(page.locator('.hud-toast')).toContainText(
      new RegExp(`${repoName} bookmarked`, 'i'),
    );
    await expect(page.locator('[data-bookmarks-section]')).toBeVisible();
    await expect(page.locator(`[data-bookmark-repo="${fullName}"]`)).toBeVisible();
    const saved = await page.evaluate(() => localStorage.getItem('antherLabBookmarks:v1'));
    expect(saved).toContain(fullName);

    await page.locator('[data-bookmarks-only]').click();
    await expect(page.locator('[data-bookmarks-only]')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.locator('[data-repo-card]')).toHaveCount(1);

    await page.reload();
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-bookmarks-section]')).toBeVisible();
    await expect(page.locator(`[data-bookmark-repo="${fullName}"]`)).toBeVisible();
    await expect(
      page.locator('[data-bookmarks-only]'),
    ).toHaveAttribute('aria-checked', 'false');
  });

  test('side-by-side comparison and org totals render', async ({ page }) => {
    await page.goto('/lab/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    const orgTotals = page.locator('[data-org-totals]');
    expect(await orgTotals.count()).toBeGreaterThanOrEqual(2);
    await expect(orgTotals.first()).toBeVisible();
    for (const attr of ['repos', 'originals', 'languages', 'stars', 'forks', 'size']) {
      await expect(orgTotals.first().locator(`[data-org-total="${attr}"]`)).not.toHaveText('');
    }

    const compareButtons = page.locator('[data-compare-toggle]');
    await expect(compareButtons.nth(1)).toBeVisible();
    const nameA = await compareButtons.nth(0).getAttribute('data-compare-toggle');
    const nameB = await compareButtons.nth(1).getAttribute('data-compare-toggle');
    await compareButtons.nth(0).click();
    await compareButtons.nth(1).click();

    const table = page.locator('[data-compare-table]');
    await expect(table).toBeVisible();
    await expect(table).toContainText(nameA!);
    await expect(table).toContainText(nameB!);
    await expect(table.getByRole('row', { name: /Stars/i })).toBeVisible();
    await expect(page).toHaveURL(/compareA=/);
    await expect(page).toHaveURL(/compareB=/);

    await page.reload();
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-compare-table]')).toContainText(nameA!);
    await expect(page.locator('[data-compare-table]')).toContainText(nameB!);

    await page.locator('[data-copy-compare-link]').click();
    await expect(page.locator('.hud-toast')).toHaveText('Comparison link copied');
    const compareClipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(compareClipboard).toContain('compareA=');
    expect(compareClipboard).toContain('compareB=');

    await page
      .locator('[data-compare-panel]')
      .getByRole('button', { name: /Clear comparison/i })
      .click();
    await expect(page.locator('[data-compare-table]')).toHaveCount(0);
    await expect(page).not.toHaveURL(/compareA=/);
    await expect(page).not.toHaveURL(/compareB=/);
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
