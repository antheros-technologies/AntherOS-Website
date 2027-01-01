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

  test('sticky docs TOC tracks sections and section permalinks copy', async ({ page }) => {
    await page.goto('/docs/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    const toc = page.locator('[data-docs-toc]');
    await expect(toc).toBeVisible();
    await expect(toc.locator('[data-docs-toc-link]')).toHaveCount(6);
    await expect(toc.locator('[data-docs-toc-link="requirements"]')).toHaveAttribute(
      'aria-current',
      'location',
    );

    await toc.locator('[data-docs-toc-link="faq"]').click();
    await expect(page).toHaveURL(/#faq$/);
    await expect(toc.locator('[data-docs-toc-link="faq"]')).toHaveAttribute(
      'aria-current',
      'location',
    );

    await page.locator('[data-copy-section-link="build"]').click();
    await expect(page.locator('.hud-toast')).toHaveText('Link to Build steps copied');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('/docs/#build');
    await expect(page.locator('#build')).toBeVisible();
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

  test('MK2 is very close, MK1 is struck through and Why dialog explains takedown', async ({
    page,
  }) => {
    const message =
      'Because of some security reasons, MK1 is taken down by the owner, it is not stable, further releases wont be taken down, MK1 needed to be taken down. Enjoy MK2';
    await page.goto('/releases/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });

    const mk2 = page.locator('[data-mk2-card]');
    await expect(mk2).toContainText('Very Close to Releasing');
    await expect(mk2).toContainText(/very close to releasing/i);
    await expect(mk2.getByRole('progressbar', { name: /MK2 build progress/i })).toHaveAttribute(
      'aria-valuetext',
      /very close to releasing/i,
    );

    const mk1Title = page.locator('[data-mk1-title]');
    await expect(mk1Title).toHaveText('AntherOS MK1');
    const decoration = await mk1Title.evaluate(
      (element) => getComputedStyle(element).textDecorationLine,
    );
    expect(decoration).toContain('line-through');

    const why = page.locator('[data-mk1-why]');
    await expect(why).toHaveAttribute('aria-haspopup', 'dialog');
    await expect(why).toHaveAttribute('aria-expanded', 'false');
    await why.click();

    const dialog = page.getByRole('dialog', { name: /Why is MK1 taken down\?/i });
    await expect(dialog).toBeVisible();
    await expect(dialog).toBeFocused();
    await expect(dialog.locator('[data-mk1-why-message]')).toHaveText(message);
    await expect(why).toHaveAttribute('aria-expanded', 'true');

    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(why).toHaveAttribute('aria-expanded', 'false');
    await expect(why).toBeFocused();

    await why.click();
    await page.getByRole('button', { name: 'Got it' }).click();
    await expect(dialog).toHaveCount(0);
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

test.describe('wallpaper gallery viewer and contribute hub', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('wallpaper lightbox navigates with arrow keys, copies URL and closes', async ({
    page,
  }) => {
    await page.goto('/wallpapers/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('link', { name: /Submission guide/i })).toHaveAttribute(
      'href',
      '/contribute#wallpapers',
    );

    const preview = page.locator('[data-wallpaper-preview="event-horizon"]');
    await preview.click();

    const dialog = page.locator('[data-wallpaper-lightbox] [role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await expect(dialog).toHaveAttribute('data-lightbox-id', 'event-horizon');
    await expect(dialog.getByRole('heading', { level: 2, name: 'Event Horizon' })).toBeVisible();

    await page.keyboard.press('ArrowRight');
    await expect(dialog).toHaveAttribute('data-lightbox-id', 'solar-flare');
    await expect(dialog.getByRole('heading', { level: 2, name: 'Solar Flare' })).toBeVisible();

    await page.keyboard.press('ArrowLeft');
    await expect(dialog).toHaveAttribute('data-lightbox-id', 'event-horizon');

    await dialog.locator('[data-lightbox-copy-url]').click();
    await expect(page.locator('.hud-toast')).toHaveText('Image URL copied');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('/wallpapers/event-horizon-1920.webp');

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(preview).toBeFocused();
  });

  test('contribute hub documents PR workflow, copies section link and stays honest', async ({
    page,
  }) => {
    await page.goto('/contribute/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByRole('heading', { level: 1, name: /Contribute to AntherOS/i }),
    ).toBeVisible();
    for (const id of ['ways', 'wallpapers', 'local-dev', 'checklist', 'contact']) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }

    await expect(page.getByText(/no upload backend/i)).toBeVisible();
    const main = page.locator('main#main-content');
    await expect(main).toContainText(
      'git clone https://github.com/antheros-technologies/AntherOS-Website.git',
    );
    await expect(main).toContainText('npm run check:static');
    await expect(
      page.getByRole('link', { name: /Open wallpaper manifest on GitHub/i }),
    ).toHaveAttribute('href', /src\/data\/wallpapers\.json$/);
    await expect(
      page.getByRole('link', { name: /Website repository/i }),
    ).toHaveAttribute('href', 'https://github.com/antheros-technologies/AntherOS-Website');

    await page.locator('[data-copy-section-link="wallpapers"]').click();
    await expect(page.locator('.hud-toast')).toHaveText('Link to Wallpaper submissions copied');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('/contribute/#wallpapers');
  });

  test('offline banner shows on offline event and clears with an online toast', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('main#main-content')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-network-banner="offline"]')).toHaveCount(0);

    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    const banner = page.locator('[data-network-banner="offline"]');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('You are offline');
    await expect(banner.getByRole('button', { name: /Retry/i })).toBeVisible();

    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(banner).toHaveCount(0);
    await expect(page.locator('.hud-toast')).toContainText('Back online');
  });
});
