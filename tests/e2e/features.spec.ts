import { test, expect } from './fixtures';
import { releasesData } from './data';

test.describe('install guide tools', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('build tracker persists, copy-all works and symptom wizard answers', async ({
    page,
  }) => {
    await page.goto('/docs/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    const tracker = page.locator('#build-progress-tracker');
    await expect(tracker).toBeVisible();
    const progress = tracker.getByRole('progressbar', { name: /Source build progress/i });
    await expect(progress).toHaveAttribute('aria-valuenow', '0');

    await tracker.locator('label:has(input[data-build-stage="wallpapers"])').click();
    await expect(progress).not.toHaveAttribute('aria-valuenow', '0');
    const stored = await page.evaluate(() =>
      localStorage.getItem('antherBuildProgress:v1'),
    );
    expect(stored).toContain('wallpapers');

    await page.reload();
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(
      page.locator('#build-progress-tracker input[data-build-stage="wallpapers"]'),
    ).toBeChecked();

    await page
      .locator('#build-progress-tracker')
      .getByRole('button', { name: /Reset progress/i })
      .click();
    await expect(
      page
        .locator('#build-progress-tracker')
        .getByRole('progressbar', { name: /Source build progress/i }),
    ).toHaveAttribute('aria-valuenow', '0');

    await page.getByRole('button', { name: /Copy all build commands/i }).click();
    await expect(page.locator('.hud-toast')).toHaveText('All build commands copied');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('chmod +x build.sh');
    expect(clipboard).toContain('sudo ./build.sh');
    await expect(page.getByRole('button', { name: /Print guide/i })).toBeVisible();

    const wizard = page.locator('[data-troubleshoot-wizard]');
    await expect(wizard).toBeVisible();
    await wizard.getByRole('button', { name: /Permission denied/i }).click();
    await expect(wizard).toContainText('Grant execute permission');
    await expect(wizard).toContainText('chmod +x build.sh');
  });
});

test.describe('release verification & history', () => {
  test('sparklines render real observations and checksum helper compares digests', async ({
    page,
  }) => {
    await page.goto('/releases/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    await expect(
      page.getByRole('heading', { level: 2, name: 'Release history', exact: true }),
    ).toBeVisible();
    const sparklines = page.locator('[data-sparkline]');
    await expect(sparklines).toHaveCount(2);
    const labels = await sparklines.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('aria-label') ?? ''),
    );
    expect(labels.some((label) => label.includes('Download history'))).toBe(true);
    expect(labels.some((label) => label.includes('Release cadence'))).toBe(true);

    await page.goto('/releases/1.5/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    const asset = releasesData.releases[0].assets[0];
    const sha = asset.sha256;
    expect(sha).toBeTruthy();

    const input = page.locator('#checksum-pasted-hash');
    const result = page.locator('[data-checksum-result]');
    await input.fill(sha as string);
    await expect(result).toHaveAttribute('data-checksum-result', 'match');
    await input.fill('0'.repeat(64));
    await expect(result).toHaveAttribute('data-checksum-result', 'mismatch');
    await input.fill('not-a-hash');
    await expect(result).toHaveAttribute('data-checksum-result', 'invalid');
    await expect(page.getByText(`sha256sum ${asset.name}`).first()).toBeVisible();
  });
});

test('wallpaper gallery lists real manifest entries and an honest community empty state', async ({
  page,
}) => {
  await page.goto('/wallpapers/');
  await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
  await expect(
    page.getByRole('heading', { level: 1, name: /Wallpapers/i }),
  ).toBeVisible();

  const cards = page.locator('[data-wallpaper-card]');
  await expect(cards).toHaveCount(3);
  await expect(page.getByText('Generated original').first()).toBeVisible();
  await expect(page.getByText(/not a community submission/i).first()).toBeVisible();
  await expect(
    page.getByRole('heading', { name: /Community submissions/i }),
  ).toBeVisible();
  await expect(page.getByText(/No community wallpapers published yet/i)).toBeVisible();

  const image = cards.first().locator('img');
  await expect(image).toHaveAttribute('srcset', /640w.*1280w.*1920w/);
  await expect(image).toHaveAttribute('width', '1920');
  await expect(image).toHaveAttribute('height', '1080');
});
