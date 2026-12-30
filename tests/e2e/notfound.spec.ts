import { test, expect } from './fixtures';
import { releasesData } from './data';

const assetUrl = releasesData.releases[0].assets[0].downloadUrl;

async function runCommand(page: import('@playwright/test').Page, command: string) {
  const input = page.locator('#diagnostic-command');
  await input.fill(command);
  await input.press('Enter');
}

test.describe('interactive 404 terminal', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('help, ls, sudo and unknown commands respond', async ({ page }) => {
    await page.goto('/missing-node/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    const log = page.getByRole('log', { name: /Diagnostic terminal output/i });

    await runCommand(page, 'help');
    await expect(log).toContainText('show this command list');

    await runCommand(page, 'ls');
    await expect(log).toContainText('/releases/1.5');

    await runCommand(page, 'whoami');
    await expect(log).toContainText('guest@antheros.org');

    await runCommand(page, 'sudo ls');
    await expect(log).toContainText('not in the sudoers file');

    await runCommand(page, 'not-a-real-command');
    await expect(log).toContainText('command not found: not-a-real-command');
  });

  test('history navigation recalls previous commands and clear resets', async ({ page }) => {
    await page.goto('/missing-node/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    const input = page.locator('#diagnostic-command');

    await runCommand(page, 'echo hello antheros');
    await expect(page.getByRole('log')).toContainText('hello antheros');

    await input.press('ArrowUp');
    await expect(input).toHaveValue('echo hello antheros');

    await runCommand(page, 'clear');
    await expect(page.getByRole('log')).toContainText('terminal cleared');

    await runCommand(page, 'history');
    await expect(page.getByRole('log')).toContainText('1  echo hello antheros');
    await expect(page.getByRole('log')).toContainText('2  clear');
  });

  test('download opens the latest release asset', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __openedUrls?: string[] };
      w.__openedUrls = [];
      w.open = ((url?: string | URL) => {
        w.__openedUrls?.push(String(url ?? ''));
        return null;
      }) as typeof window.open;
    });
    await page.goto('/missing-node/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await runCommand(page, 'download');
    await expect(page.getByRole('log')).toContainText('opening wallpaper.zip');
    const opened = await page.evaluate(
      () => (window as unknown as { __openedUrls?: string[] }).__openedUrls ?? [],
    );
    expect(opened[0]).toBe(assetUrl);
  });

  test('copy-email copies the contact address', async ({ page }) => {
    await page.goto('/missing-node/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await runCommand(page, 'copy-email');
    await expect(page.getByRole('log')).toContainText('contact email copied to clipboard');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('@gmail.com');
    await expect(page.locator('.hud-toast')).toHaveText('Contact email copied');
  });

  test('releases 1.5 navigates to the release detail page', async ({ page }) => {
    await page.goto('/missing-node/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await runCommand(page, 'releases 1.5');
    await expect(page).toHaveURL(/\/releases\/1\.5$/);
    await expect(
      page.getByRole('heading', { level: 1, name: /Wallpaper Pack 1\.5/i }),
    ).toBeVisible();
  });

  test('home command navigates back to the Core Node', async ({ page }) => {
    await page.goto('/missing-node/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await runCommand(page, 'home');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('main#main-content')).toBeVisible();
  });
});
