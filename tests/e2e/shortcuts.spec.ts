import { test, expect } from './fixtures';
import { releasesData } from './data';

const sha = releasesData.releases[0].assets[0].sha256;
const assetUrl = releasesData.releases[0].assets[0].downloadUrl;

test.describe('quick-jump palette & shortcuts', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('Ctrl+K filters pages and navigates on Enter', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    await expect(dialog).toBeVisible();
    const input = dialog.getByRole('combobox');
    await expect(input).toBeFocused();

    await input.fill('Install Guide');
    await expect(dialog.getByRole('option', { name: /Install Guide/i }).first()).toBeVisible();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/docs$/);
    await expect(page.locator('#step-clone')).toBeVisible();
  });

  test('Escape closes the palette and restores focus', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    const trigger = page.getByRole('link', { name: 'Install Guide' }).first();
    await trigger.focus();
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('command mode > copy-sha copies the release checksum', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    await dialog.getByRole('combobox').fill('> copy-sha');
    await expect(dialog.getByRole('option', { name: /^> copy-sha/ })).toBeVisible();
    await page.keyboard.press('Enter');

    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.hud-toast')).toHaveText('SHA-256 checksum copied');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe(sha);
  });

  test('command mode > download opens the GitHub release asset', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __openedUrls?: string[] };
      w.__openedUrls = [];
      w.open = ((url?: string | URL) => {
        w.__openedUrls?.push(String(url ?? ''));
        return null;
      }) as typeof window.open;
    });
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    await dialog.getByRole('combobox').fill('> download');
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.hud-toast')).toContainText('Opening wallpaper.zip');

    const opened = await page.evaluate(
      () => (window as unknown as { __openedUrls?: string[] }).__openedUrls ?? [],
    );
    expect(opened[0]).toBe(assetUrl);
  });

  test('command mode > toggle-cursor toggles reticle cursor preference', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    await dialog.getByRole('combobox').fill('> toggle-cursor');
    await page.keyboard.press('Enter');
    await expect(page.locator('.hud-toast')).toContainText(/Reticle cursor/);
  });

  test('site search finds docs, releases, Lab and wallpapers', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    const input = dialog.getByRole('combobox');

    await input.fill('What build.sh changes');
    const docsResult = dialog.getByRole('option', { name: /What build\.sh changes — Docs/i });
    await expect(docsResult).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/docs#pipeline$/);
    await expect(page.locator('#pipeline')).toBeVisible();

    await page.keyboard.press('Control+k');
    await page
      .getByRole('dialog', { name: /Quick jump/i })
      .getByRole('combobox')
      .fill('Event Horizon');
    const wallpaperResult = page
      .getByRole('dialog', { name: /Quick jump/i })
      .getByRole('option', { name: /Event Horizon — Wallpapers/i });
    await expect(wallpaperResult).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/wallpapers#event-horizon$/);
    await expect(page.locator('#event-horizon')).toBeVisible();

    await page.keyboard.press('Control+k');
    await page
      .getByRole('dialog', { name: /Quick jump/i })
      .getByRole('combobox')
      .fill('AntherOS Wallpaper Pack 1.5');
    const releaseResult = page
      .getByRole('dialog', { name: /Quick jump/i })
      .getByRole('option', { name: /^AntherOS Wallpaper Pack 1\.5 — Release/ });
    await expect(releaseResult).toBeVisible();
    await releaseResult.click();
    await expect(page).toHaveURL(/\/releases\/1\.5$/);
  });


  test('site search includes contribute guide sections', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    await dialog.getByRole('combobox').fill('community wallpaper');
    const result = dialog.getByRole('option', {
      name: /Add a community wallpaper — Contribute/i,
    });
    await expect(result).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/contribute#wallpapers$/);
    await expect(page.locator('#wallpapers')).toBeVisible();
  });

  test('accent themes switch via footer and palette and persist', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-accent', 'cyan');

    await page.getByRole('button', { name: 'Amber accent theme' }).click();
    await expect(html).toHaveAttribute('data-accent', 'amber');
    expect(await page.evaluate(() => localStorage.getItem('antherAccent'))).toBe('amber');

    await page.reload();
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(html).toHaveAttribute('data-accent', 'amber');

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    await dialog.getByRole('combobox').fill('> theme-violet');
    await expect(dialog.getByRole('option', { name: /^> theme-violet/ })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(html).toHaveAttribute('data-accent', 'violet');
    expect(await page.evaluate(() => localStorage.getItem('antherAccent'))).toBe('violet');
    await expect(page.locator('.hud-toast')).toContainText('Accent theme: Violet');
  });

  test('recent pages appear in the palette after navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    // Visit docs through the palette, then return home.
    await page.keyboard.press('Control+k');
    await page.getByRole('dialog', { name: /Quick jump/i }).getByRole('combobox').fill('Install Guide');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/docs$/);

    await page.keyboard.press('Control+k');
    await page.getByRole('dialog', { name: /Quick jump/i }).getByRole('combobox').fill('Home');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/$/);

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /Quick jump/i });
    await expect(dialog.getByText('Recent', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('option', { name: /Install Guide.*Recently visited/i })).toBeVisible();
  });

  test('? opens keyboard help and Escape closes it', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await page.keyboard.press('Shift+/');
    const help = page.getByRole('dialog', { name: /Keyboard controls/i });
    await expect(help).toBeVisible();
    await expect(help.getByText('Command mode', { exact: false })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(help).toHaveCount(0);
  });

  test('g sequences jump to pages without firing inside inputs', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await page.locator('#repo-search').count();
    await page.keyboard.press('g');
    await page.keyboard.press('i');
    await expect(page).toHaveURL(/\/docs$/);

    await page.keyboard.press('g');
    await page.keyboard.press('w');
    await expect(page).toHaveURL(/\/wallpapers$/);

    await page.goto('/contact/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    const input = page.locator('input, textarea').first();
    if ((await input.count()) > 0) {
      await input.focus();
      await input.pressSequentially('gr');
      const value = await input.inputValue();
      expect(value).toBe('gr');
      await expect(page).toHaveURL(/\/contact/);
    }
  });
});
