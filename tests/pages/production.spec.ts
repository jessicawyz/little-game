import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { PNG } from 'pngjs';

test('Pages production build loads every asset and supports a saved adventure without developer hooks', async ({ page }) => {
  const errors: string[] = [];
  const failures: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('requestfailed', request => failures.push(`${request.url()}: ${request.failure()?.errorText}`));
  page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
  await page.goto('./?test=1');
  await page.getByRole('button', { name: 'Begin wandering', exact: true }).click();
  await expect(page.getByTestId('area-name')).toHaveText('Mammoth Valley');
  await expect(page.locator('#world')).toBeVisible();
  expect(await page.evaluate(() => '__wildtime' in window)).toBe(false);
  const assets = await page.locator('script[src], link[rel="stylesheet"], link[rel="icon"]').evaluateAll(elements =>
    elements.map(element => element.getAttribute('src') ?? element.getAttribute('href') ?? ''));
  expect(assets.length).toBeGreaterThanOrEqual(3);
  expect(assets.every(url => url.startsWith('/little-game/'))).toBe(true);
  const favicon = await page.request.get('/little-game/wisp.svg');
  expect(favicon.ok()).toBe(true);
  expect(favicon.headers()['content-type']).toContain('image/svg+xml');
  expect(errors).toEqual([]);
  expect(failures).toEqual([]);
  await page.bringToFront();
  await page.keyboard.down('w');
  try {
    await expect.poll(async () => {
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      return page.evaluate(() => JSON.parse(localStorage.getItem('wildtime-save-v1')!).player.z as number);
    }, { message: 'real keyboard movement changes the saved player position', timeout: 15_000 }).toBeLessThan(5);
  } finally {
    await page.keyboard.up('w');
  }
  await page.getByRole('button', { name: /Gather nearby/ }).click();
  await expect(page.getByTestId('toast')).toContainText('Gathered');
  await page.getByRole('button', { name: 'Wildex', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your Wildex', exact: true })).toBeVisible();
  await expect(page.getByText(/of 97 discovered/)).toBeVisible();
  await page.getByRole('button', { name: 'Close panel', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wildtime-save-v1')!));
  expect(saved.player.z).toBeLessThan(5);
  expect(saved.stats.foraged).toBeGreaterThan(0);
  await page.reload();
  await page.getByRole('button', { name: 'Continue wandering', exact: true }).click();
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('wildtime-save-v1')!));
  expect(restored).toEqual(saved);
  await page.getByRole('button', { name: 'Meet Woolly Mammoth', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Portrait of Woolly Mammoth' })).toBeVisible();
  await page.getByRole('button', { name: 'Play together', exact: true }).click();
  const trail = new Map([
    ['Deep round prints in the snow', 'Tracks'],
    ['Ripples where the herd drank', 'Water'],
    ['Cropped stems under the snow', 'Grazing patch'],
  ]);
  for (let i = 0; i < 3; i++) {
    const hint = await page.getByTestId('field-clue').innerText();
    expect(trail.has(hint)).toBe(true);
    await page.getByRole('button', { name: trail.get(hint), exact: true }).click();
  }
  await expect(page.getByTestId('toast')).toContainText('Meltwater Trail complete');
  await page.getByRole('button', { name: 'Atlas', exact: true }).click();
  await page.getByTestId('travel-coast').click();
  await expect(page.getByTestId('area-name')).toHaveText('Opal Tide');
  await expect(page.getByRole('button', { name: 'Meet Placodus', exact: true })).toBeVisible();
  mkdirSync('test-results/screenshots', { recursive: true });
  const image = PNG.sync.read(await page.screenshot({ path: 'test-results/screenshots/pages-production.png' }));
  const colors = new Set<number>();
  for (let i = 0; i < image.data.length; i += 32) {
    colors.add((image.data[i] << 16) | (image.data[i + 1] << 8) | image.data[i + 2]);
  }
  expect(colors.size, 'production screenshot is not blank or uniform').toBeGreaterThan(100);
  const scene = PNG.sync.read(await page.locator('#world').screenshot());
  const sceneColors = new Set<number>();
  for (let i = 0; i < scene.data.length; i += 32) {
    sceneColors.add((scene.data[i] << 16) | (scene.data[i + 1] << 8) | scene.data[i + 2]);
  }
  expect(sceneColors.size, 'production WebGL canvas contains the rendered world').toBeGreaterThan(100);
  expect(errors).toEqual([]);
  expect(failures).toEqual([]);
  expect(await page.evaluate(() => '__wildtime' in window)).toBe(false);
});
