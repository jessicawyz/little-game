import { test, expect, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ANIMALS, AREAS, ERAS, FOODS } from '../../src/content';
import { gameFor } from '../../src/field-games';
import type { State, TestHooks } from '../../src/simulation';

declare global { interface Window { __wildtime?: TestHooks } }

const shots: string[] = [];
async function state(page: Page): Promise<State> {
  return page.evaluate(() => window.__wildtime!.getState());
}
async function screenshot(page: Page, name: string) {
  await expect(page.locator('canvas#world')).toBeVisible();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__wildtime!.getRenderStats().animals), `${name}: wildlife exists in the scene`).toBeGreaterThan(0);
  const path = `test-results/screenshots/${name}.png`;
  const image = PNG.sync.read(await page.screenshot({ path }));
  const colors = new Set<number>();
  let low = 255, high = 0, total = 0;
  for (let i = 0; i < image.data.length; i += 32) {
    colors.add((image.data[i] << 16) | (image.data[i + 1] << 8) | image.data[i + 2]);
    low = Math.min(low, image.data[i]);
    high = Math.max(high, image.data[i]);
    total += image.data[i] + image.data[i + 1] + image.data[i + 2];
  }
  expect(colors.size, `${name}: enough visual variation`).toBeGreaterThan(100);
  expect(high - low, `${name}: not blank`).toBeGreaterThan(70);
  expect(total / (image.data.length / 32 * 3), `${name}: not black`).toBeGreaterThan(20);
  const canvas = PNG.sync.read(await page.locator('#world').screenshot());
  const sceneColors = new Set<number>();
  for (let i = 0; i < canvas.data.length; i += 64) sceneColors.add((canvas.data[i] << 16) | (canvas.data[i + 1] << 8) | canvas.data[i + 2]);
  expect(sceneColors.size, `${name}: 3D canvas is rendered`).toBeGreaterThan(100);
  shots.push(path);
}

test('complete M1–M5, every area/era/UI, 3-minute soak, and headed WebGL performance', async ({ page }) => {
  mkdirSync('test-results/screenshots', { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/?test=1');
  await page.waitForFunction(() => !!window.__wildtime);
  await screenshot(page, '00-title');
  await page.getByRole('button', { name: 'Begin wandering', exact: true }).click();
  await expect(page.getByTestId('area-name')).toHaveText('Mammoth Valley');
  const origin = (await state(page)).player;
  await page.keyboard.down('w');
  await page.waitForTimeout(700);
  await page.keyboard.up('w');
  const moved = (await state(page)).player;
  expect(Math.hypot(moved.x - origin.x, moved.z - origin.z)).toBeGreaterThan(1);
  await page.keyboard.down('Shift');
  await page.keyboard.down('d');
  await page.waitForTimeout(700);
  expect((await state(page)).sneaking).toBe(true);
  await page.keyboard.up('d');
  await page.keyboard.up('Shift');
  const sneaked = (await state(page)).player;
  expect(Math.hypot(sneaked.x - moved.x, sneaked.z - moved.z)).toBeLessThan(2);
  expect(Math.hypot(sneaked.x - moved.x, sneaked.z - moved.z)).toBeGreaterThan(0.1);
  await page.evaluate(() => window.__wildtime!.teleport('meadow', 'present'));
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => window.__wildtime!.getState().area === 'forest', undefined, { timeout: 15_000 });
  } finally { await page.keyboard.up('w'); }
  await page.evaluate(() => window.__wildtime!.teleport('meadow', 'present'));
  await page.getByRole('button', { name: /Gather nearby/ }).click();
  expect((await state(page)).stats.foraged).toBeGreaterThan(0);
  await page.getByRole('button', { name: /Meet Moss Rabbit/ }).click();
  await screenshot(page, '01-interaction-wheel');
  const rabbit = ANIMALS[0];
  const disliked = FOODS.find(f => f.id !== rabbit.favorite && !rabbit.likes.includes(f.id))!;
  for (const [food, reaction] of [[rabbit.favorite, 'favorite'], [rabbit.likes[0], 'liked'], [disliked.id, 'disliked']]) {
    await page.evaluate(id => window.__wildtime!.giveItem(id, 3), food);
    await page.getByRole('button', { name: 'Offer a treat', exact: true }).click();
    if (reaction === 'favorite') await screenshot(page, '01-treat-satchel');
    await page.getByTestId(`feed-${food}`).click();
    await expect(page.getByTestId('toast')).toContainText(reaction);
    await page.evaluate(() => window.__wildtime!.advanceTime({ days: 1 }));
  }
  await page.getByRole('button', { name: 'Play together', exact: true }).click();
  await page.getByRole('button', { name: 'Firefly chase', exact: true }).click();
  await screenshot(page, '02-play');
  for (let i = 0; i < 3; i++) {
    await page.getByTestId('play-target').click();
  }
  expect((await state(page)).stats.gamesPlayed).toBe(1);
  await page.getByRole('button', { name: 'Back to wandering', exact: true }).click();
  await page.getByRole('button', { name: 'Journal', exact: true }).click();
  const request = (await state(page)).requests[0];
  await page.evaluate(r => window.__wildtime!.giveItem(r.food, r.quantity), request);
  await screenshot(page, '03-journal');
  await page.getByTestId(`request-${request.id}`).click();
  expect((await state(page)).stats.requestsCompleted).toBe(1);
  await page.getByRole('button', { name: 'Close panel', exact: true }).click();
  await page.evaluate(id => window.__wildtime!.setHearts(id, 8), rabbit.id);
  await page.getByRole('button', { name: /Meet Moss Rabbit/ }).click();
  await page.getByRole('button', { name: 'Offer a treat', exact: true }).click();
  await page.evaluate(id => window.__wildtime!.giveItem(id, 3), rabbit.favorite);
  await page.getByTestId(`feed-${rabbit.favorite}`).click();
  await page.getByRole('button', { name: 'Play together', exact: true }).click();
  await page.getByRole('button', { name: 'Firefly chase', exact: true }).click();
  for (let i = 0; i < 3; i++) await page.getByTestId('play-target').click();
  expect((await state(page)).bonds[rabbit.id].hearts).toBe(10);
  await page.getByRole('button', { name: 'Invite to Grove', exact: true }).click();
  expect((await state(page)).grove.some(a => a.species === rabbit.id)).toBe(true);
  await page.getByRole('button', { name: 'Back to wandering', exact: true }).click();
  await page.getByRole('button', { name: 'Wildex', exact: true }).click();
  await screenshot(page, '04-wildex');
  await page.getByRole('button', { name: 'Close panel', exact: true }).click();
  await page.getByRole('button', { name: 'Atlas', exact: true }).click();
  await screenshot(page, '05-atlas');
  await page.getByTestId('travel-grove').click();
  await page.getByRole('button', { name: 'Decorate', exact: true }).click();
  await screenshot(page, '06-decorate');
  await page.getByRole('button', { name: 'Mossy nest', exact: true }).click();
  await page.getByTestId('placement-2-2').click();
  expect((await state(page)).decorations.length).toBe(1);
  await page.getByRole('button', { name: 'Close panel', exact: true }).click();
  const bird = ANIMALS.find(a => a.egg && a.rarity === 'common')!;
  await page.evaluate(id => { window.__wildtime!.setHearts(id, 10); window.__wildtime!.teleport('meadow', 'present'); }, bird.id);
  await page.getByRole('button', { name: `Meet ${bird.name}`, exact: true }).click();
  await page.getByRole('button', { name: 'Play together', exact: true }).click();
  await page.getByRole('button', { name: 'Echo song', exact: true }).click();
  const notes = (await page.getByTestId('echo-pattern').innerText()).split(' · ');
  await screenshot(page, '02-echo-song');
  await page.getByRole('button', { name: 'Remember the melody', exact: true }).click();
  for (const note of notes) await page.getByRole('button', { name: `Play ${note} note`, exact: true }).click();
  expect((await state(page)).stats.gamesPlayed).toBe(2);
  await page.getByRole('button', { name: 'Invite to Grove', exact: true }).click();
  await page.getByRole('button', { name: 'Back to wandering', exact: true }).click();
  await page.evaluate(() => window.__wildtime!.teleport('grove', 'present'));
  await page.getByRole('button', { name: `Meet ${bird.name}`, exact: true }).click();
  await page.getByRole('button', { name: 'Start a family', exact: true }).click();
  expect((await state(page)).grove.some(a => a.stage === 'egg')).toBe(true);
  await screenshot(page, '06-nesting');
  await page.evaluate(() => window.__wildtime!.advanceTime({ days: 2 }));
  expect((await state(page)).grove.some(a => a.stage === 'baby')).toBe(true);
  await screenshot(page, '06-hatchling');
  await page.evaluate(() => window.__wildtime!.advanceTime({ days: 3 }));
  expect((await state(page)).grove.some(a => a.generation > 0 && a.stage === 'adult')).toBe(true);
  await page.getByRole('button', { name: 'Back to wandering', exact: true }).click();
  await page.getByRole('button', { name: /Meet Moss Rabbit/ }).click();
  await page.getByRole('button', { name: 'Start a family', exact: true }).click();
  await page.evaluate(() => window.__wildtime!.advanceTime({ days: 2 }));
  expect((await state(page)).grove.some(a => a.species === rabbit.id && a.stage === 'baby')).toBe(true);
  await page.getByRole('button', { name: 'Back to wandering', exact: true }).click();
  const rideable = ANIMALS.find(a => a.rideable && a.rarity === 'common' && a.era === 'present')!;
  await page.evaluate(a => { window.__wildtime!.setHearts(a.id, 10); window.__wildtime!.teleport(a.area, a.era); }, rideable);
  await page.getByRole('button', { name: `Meet ${rideable.name}`, exact: true }).click();
  await page.getByRole('button', { name: 'Ride together', exact: true }).click();
  expect((await state(page)).riding).toBe(rideable.id);
  await screenshot(page, '06-riding');
  await page.keyboard.down('w');
  await page.waitForTimeout(300);
  await page.keyboard.up('w');
  await page.getByRole('button', { name: 'Dismount', exact: true }).click();
  await page.getByRole('button', { name: 'Time Stone', exact: true }).click();
  await screenshot(page, '07-time-stone');
  await page.getByRole('button', { name: 'Rootwild · Ancient', exact: true }).click();
  expect((await state(page)).era).toBe('past');
  for (const area of AREAS) {
    for (const era of ERAS) {
      await page.evaluate(({ area, era }) => window.__wildtime!.teleport(area, era), { area: area.id, era: era.id });
      await screenshot(page, `area-${area.id}-${era.id}`);
      expect((await state(page)).area).toBe(area.id);
      if (area.id === 'underwater') expect((await state(page)).swimming).toBe(true);
    }
  }
  await page.evaluate(ids => ids.forEach(id => window.__wildtime!.setHearts(id, 10)), ANIMALS.slice(0, 5).map(a => a.id));
  await page.evaluate(() => window.__wildtime!.advanceTime({ days: 15 }));
  const legend = ANIMALS.find(a => a.rarity === 'legendary')!;
  await page.evaluate(a => window.__wildtime!.teleport(a.area, a.era), legend);
  await page.getByRole('button', { name: `Meet ${legend.name}`, exact: true }).click();
  expect((await state(page)).discovered).toContain(legend.id);
  await screenshot(page, '08-legendary');
  await page.getByRole('button', { name: 'Back to wandering', exact: true }).click();
  await page.getByRole('button', { name: 'Photo', exact: true }).click();
  await screenshot(page, '09-photo');
  await page.getByRole('button', { name: 'Capture memory', exact: true }).click();
  expect((await state(page)).photos.length).toBe(1);
  await page.getByRole('button', { name: 'Close panel', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await screenshot(page, '10-settings');
  await page.getByRole('button', { name: 'Sound on', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sound off', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close panel', exact: true }).click();
  await page.getByRole('button', { name: 'Field guide', exact: true }).click();
  await screenshot(page, '11-guide');
  await page.getByRole('button', { name: 'Close panel', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const before = await state(page);
  await page.reload();
  await page.getByRole('button', { name: 'Continue wandering', exact: true }).click();
  const after = await state(page);
  expect(after.grove).toEqual(before.grove);
  expect(after.bonds).toEqual(before.bonds);
  expect(after.photos).toEqual(before.photos);
  expect(after.day).toBe(before.day);
  await page.evaluate(() => window.__wildtime!.teleport('grove', 'present'));
  await page.getByRole('button', { name: 'Grand Gathering', exact: true }).click();
  await page.getByRole('button', { name: 'Light the Gathering', exact: true }).click();
  await screenshot(page, '12-grand-gathering');
  expect((await state(page)).gathering).toBe(true);
  await page.getByRole('button', { name: 'Close panel', exact: true }).click();

  await page.evaluate(() => {
    const hooks = window.__wildtime!;
    const state = hooks.getState();
    hooks.advanceTime({ hours: (23 - state.hour + 24) % 24 });
    hooks.setWeather('clear');
  });
  await screenshot(page, '14-moonlit');
  expect((await state(page)).hour).toBeGreaterThanOrEqual(23);
  await page.evaluate(() => window.__wildtime!.setWeather('snow'));
  await screenshot(page, '15-snow');
  await page.evaluate(() => window.__wildtime!.setWeather('mist'));
  await screenshot(page, '16-mist');

  // Real wall-clock soak: vary direction, area, era and weather with no synthetic frames.
  const soakStart = Date.now();
  const memory: number[] = [];
  let step = 0;
  let seed = 0x5eed;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000; };
  while (Date.now() - soakStart < 180_000) {
    const area = AREAS[step % AREAS.length];
    const era = ERAS[step % ERAS.length];
    await page.evaluate(({ area, era, weather }) => {
      window.__wildtime!.teleport(area, era);
      window.__wildtime!.setWeather(weather);
    }, { area: area.id, era: era.id, weather: step % 2 ? 'rain' as const : 'clear' as const });
    const initial = (await state(page)).player;
    const key = ['w', 'a', 's', 'd'][Math.floor(random() * 4)];
    await page.keyboard.down(key);
    await page.waitForTimeout(1200);
    await page.keyboard.up(key);
    const next = await state(page);
    expect(Math.hypot(next.player.x - initial.x, next.player.z - initial.z), `soak movement ${step}`).toBeGreaterThan(0.5);
    const heap = await page.evaluate(() => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0);
    if (heap) memory.push(heap);
    step++;
  }
  expect(memory.length, 'Chromium heap memory samples are available').toBeGreaterThan(10);
  if (memory.length > 10) {
    const median = (a: number[]) => [...a].sort((a, b) => a - b)[Math.floor(a.length / 2)];
    expect(median(memory.slice(-10)) - median(memory.slice(0, 10)), 'bounded retained memory growth').toBeLessThan(35_000_000);
    expect(memory.slice(-5).every((v, i, a) => i === 0 || v > a[i - 1] + 1_000_000), 'not steadily leaking').toBe(false);
  }
  const soakSeconds = (Date.now() - soakStart) / 1000;
  expect(errors).toEqual([]);

  // Fill the Grove through the same simulation operations used by interaction controls.
  await page.evaluate(async () => {
    const hooks = window.__wildtime!;
    hooks.fillGrove();
    hooks.teleport('grove', 'present');
    hooks.setWeather('rain');
  });
  expect((await state(page)).grove.length).toBe(12);
  await expect(page.getByTestId('quality')).toHaveText('Medium');
  await page.waitForTimeout(2000);
  const performanceResult = await page.evaluate(async () => {
    const frames: number[] = [];
    const start = performance.now();
    let previous = start;
    await new Promise<void>(resolve => {
      function frame(now: number) {
        frames.push(now - previous);
        previous = now;
        if (now - start < 15_000) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
    const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
    const gl = canvas.getContext('webgl2')!;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      fps: frames.length * 1000 / (previous - start),
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) as string : gl.getParameter(gl.RENDERER) as string,
      webgl: gl.getParameter(gl.VERSION) as string,
      frames: frames.length,
      elapsed: previous - start,
      exposedFPS: window.__wildtime!.fps,
    };
  });
  await screenshot(page, '13-full-grove-rain');
  writeFileSync('test-results/performance.json', JSON.stringify({ ...performanceResult, soakSeconds, soakSteps: step, heapSamples: memory, renderStats: await page.evaluate(() => window.__wildtime!.getRenderStats()), screenshots: shots }, null, 2));
  expect(performanceResult.fps, `Medium, full Grove + rain: ${performanceResult.renderer}`).toBeGreaterThanOrEqual(30);
  expect(performanceResult.exposedFPS).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('normal play never exposes developer hooks', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /wandering/ })).toBeVisible();
  expect(await page.evaluate(() => '__wildtime' in window)).toBe(false);
});

test('switches cards directly from the scene and nearby list, with distinct rendered portraits', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => !!window.__wildtime);
  await page.getByRole('button', { name: 'Begin wandering', exact: true }).click();
  await page.evaluate(() => window.__wildtime!.teleport('meadow', 'present'));
  await page.getByRole('button', { name: 'Meet Moss Rabbit', exact: true }).click();
  const rabbit = page.getByRole('img', { name: 'Portrait of Moss Rabbit' });
  const image = PNG.sync.read(Buffer.from((await rabbit.getAttribute('src'))!.split(',')[1], 'base64'));
  const colors = new Set<number>();
  for (let i = 0; i < image.data.length; i += 4) colors.add(image.data.readUInt32BE(i));
  expect(colors.size, 'portrait contains a rendered animal, not a blank color').toBeGreaterThan(50);
  const rabbitSrc = await rabbit.getAttribute('src');
  await page.getByRole('button', { name: 'Play together', exact: true }).click();
  await page.getByRole('button', { name: 'Firefly chase', exact: true }).click();
  const firefly = await page.waitForFunction(() => {
    const point = window.__wildtime!.getFirefly();
    return point && document.elementFromPoint(point.x, point.y)?.id === 'world' && point;
  });
  const spark = await firefly.jsonValue();
  if (!spark) throw new Error('Firefly is not clickable in the world');
  await page.mouse.click(spark.x, spark.y);
  await expect(page.getByTestId('play-target')).toHaveClass(/pos-1/);
  const fox = await page.waitForFunction(() => {
    const point = window.__wildtime!.getWildlife().find(a => a.id === 'ember-fox')?.screen;
    return point && document.elementFromPoint(point.x, point.y)?.id === 'world' && point;
  });
  const point = await fox.jsonValue();
  if (!point) throw new Error('Ember Fox is not clickable in the world');
  await page.mouse.click(point.x, point.y);
  const foxPortrait = page.getByRole('img', { name: 'Portrait of Ember Fox' });
  await expect(foxPortrait).toBeVisible();
  expect(await foxPortrait.getAttribute('src')).not.toBe(rabbitSrc);
  await expect(page.getByTestId('play-target')).toHaveCount(0);
  await page.getByRole('button', { name: 'Meet Blue Finch', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Portrait of Blue Finch' })).toBeVisible();
  await expect(page.getByRole('region', { name: /interaction$/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Play together', exact: true }).click();
  await page.getByRole('button', { name: 'Echo song', exact: true }).click();
  const melody = await page.getByTestId('echo-pattern').innerText();
  await page.evaluate(() => window.__wildtime!.advanceTime({ days: 1 }));
  await expect(page.getByTestId('echo-pattern')).toHaveText(melody);
});

test('plays trait challenges with four mechanics and shares the daily friendship reward', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => !!window.__wildtime);
  await page.getByRole('button', { name: 'Begin wandering', exact: true }).click();
  for (const [index, id] of ['woolly-mammoth', 'moss-rabbit', 'clover-tortoise', 'lantern-unicorn'].entries()) {
    const animal = ANIMALS.find(a => a.id === id)!;
    const game = gameFor(animal);
    await page.evaluate(({ area, era }) => window.__wildtime!.teleport(area, era), animal);
    await page.getByRole('button', { name: `Meet ${animal.name}`, exact: true }).click();
    await page.getByRole('button', { name: 'Play together', exact: true }).click();
    await expect(page.getByRole('heading', { name: game.title })).toBeVisible();
    if (game.kind === 'recall') {
      const preview = page.getByTestId('field-preview');
      const steps = (await preview.innerText()).split(' · ');
      await page.getByRole('button', { name: 'Ready to copy' }).click();
      await expect(preview).toHaveCount(0);
      await page.getByRole('button', { name: game.options.find(([, label]) => label !== steps[0])![1], exact: true }).click();
      await expect(preview).toBeVisible();
      await page.getByRole('button', { name: 'Ready to copy' }).click();
      for (const label of steps) await page.getByRole('button', { name: label, exact: true }).click();
    } else {
      const clue = page.getByTestId('field-clue');
      if (game.kind === 'align') await screenshot(page, '02-hornlight');
      for (let i = 0; i < 3; i++) {
        const clueText = await clue.innerText();
        const [, label] = game.options.find(([, , hint]) => hint === clueText)!;
        if (game.kind === 'align') {
          const shift = page.getByRole('button', { name: /Shift signal, currently/ });
          const shiftLabel = await shift.getAttribute('aria-label');
          const current = game.options.findIndex(([, name]) => shiftLabel?.endsWith(name));
          const target = game.options.findIndex(([, name]) => name === label);
          for (let moves = (target - current + 3) % 3; moves > 0; moves--) await shift.click();
          await page.getByRole('button', { name: 'Send signal' }).click();
        } else {
          if (game.kind === 'trace') await expect(page.getByRole('list', { name: 'Trail progress' }).locator('[aria-current="step"]')).toHaveText(String(i + 1));
          await page.getByRole('button', { name: label, exact: true }).click();
        }
      }
    }
    await expect(page.getByTestId('toast')).toContainText(`${game.title} complete`);
    expect((await state(page)).stats.gamesPlayed).toBe(index + 1);
  }
  const hearts = (await state(page)).bonds['lantern-unicorn'].hearts;
  await page.getByRole('button', { name: 'Play together', exact: true }).click();
  await page.getByRole('button', { name: 'Firefly chase', exact: true }).click();
  for (let i = 0; i < 3; i++) await page.getByTestId('play-target').click();
  await expect(page.getByTestId('toast')).toContainText('Come play again tomorrow');
  const after = await state(page);
  expect(after.stats.gamesPlayed).toBe(4);
  expect(after.bonds['lantern-unicorn'].hearts).toBe(hearts);
});

test('follows the Ice Age tracks to a moving herd and records drinking without a friendship gate', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => !!window.__wildtime);
  await page.getByRole('button', { name: 'Begin wandering', exact: true }).click();
  await expect(page.getByTestId('area-name')).toHaveText('Mammoth Valley');
  const herd = () => page.evaluate(() => window.__wildtime!.getWildlife().filter(a => a.id.startsWith('woolly-mammoth')));
  const before = await herd();
  expect(before.length).toBe(3);
  await expect(page.getByRole('button', { name: 'Meet Woolly Rhinoceros', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Fresh mammoth tracks/ }).click();
  await expect(page.getByTestId('toast')).toContainText('Meltwater Pool');
  await page.keyboard.down('a');
  try { await page.waitForFunction(() => window.__wildtime!.getState().player.x < -5); }
  finally { await page.keyboard.up('a'); }
  await page.keyboard.down('w');
  try { await page.waitForFunction(() => window.__wildtime!.getState().player.z < -10); }
  finally { await page.keyboard.up('w'); }
  await page.getByRole('button', { name: /Meltwater Pool/ }).click();
  await expect.poll(async () => (await herd())[0].z).toBeLessThan(before[0].z - 7);
  await page.getByRole('button', { name: 'Meet Woolly Mammoth', exact: true }).click();
  await expect(page.getByTestId('animal-activity')).toHaveText('Drinking');
  await page.getByRole('button', { name: 'Record behavior', exact: true }).click();
  expect((await state(page)).bonds['woolly-mammoth'].hearts).toBe(0);
  await screenshot(page, '17-mammoth-valley');
  await page.getByRole('button', { name: 'Wildex', exact: true }).click();
  await expect(page.getByText('Observed: Drinking')).toBeVisible();
  expect((await state(page)).landmarks).toEqual(['mammoth-tracks', 'meltwater-pool']);
});
