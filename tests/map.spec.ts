import { test, expect, openApp, asGuest, asOwner, scrollToMap, waitFlight, REGIONS, DIST_P2, DIST_P3 } from './helpers';

const inside = (r: any, s: any, tol = 0.5) => r.left >= s.left - tol && r.right <= s.right + tol && r.top >= s.top - tol && r.bottom <= s.bottom + tol;
const overlaps = (A: any, B: any) => A.left < B.right - 0.5 && B.left < A.right - 0.5 && A.top < B.bottom - 0.5 && B.top < A.bottom - 0.5;

// Every visible chip label sits inside the stage and none overlaps another (§4.4, §23.16)
async function labelCheck(page: any) {
  const res = await page.evaluate(() => {
    const st = document.getElementById('map-stage')!.getBoundingClientRect();
    const labels = [...document.querySelectorAll('.mk-region:not(.hide):not(.nolabel) .mk-text, .mk-country:not(.clash) .cn-text')].filter((e) => !e.closest('.mk-group.hide')).map((e) => ({ r: e.getBoundingClientRect().toJSON(), t: (e as HTMLElement).innerText.split('\n').join(' ') }));
    return { st: st.toJSON(), labels };
  });
  for (const l of res.labels) expect(inside(l.r, res.st), `${l.t} inside the stage`).toBe(true);
  for (let i = 0; i < res.labels.length; i++) for (let j = i + 1; j < res.labels.length; j++)
    expect(overlaps(res.labels[i].r, res.labels[j].r), `labels ${res.labels[i].t} and ${res.labels[j].t} overlap`).toBe(false);
  return res.labels.length;
}

test('phase 1 opens on the South Africa country view, which fits with no clipped labels', async ({ page }) => {
  await openApp(page); await asGuest(page); await scrollToMap(page);
  expect(await page.evaluate(() => [(window as any).MAP.mode, (window as any).MAP.country])).toEqual(['country', 'ZA']);
  const res = await page.evaluate(() => {
    const M = (window as any).MAP;
    const a = (window as any).proj([16.45, -22.1]), b = (window as any).proj([32.9, -34.85]);
    const toScreen = (p: number[]) => [(p[0] - M.cam.x) * M.cam.s + M.W / 2, (p[1] - M.cam.y) * M.cam.s + M.H / 2];
    return { a: toScreen(a), b: toScreen(b), W: M.W, H: M.H };
  });
  for (const p of [res.a, res.b]) { expect(p[0]).toBeGreaterThanOrEqual(0); expect(p[0]).toBeLessThanOrEqual(res.W); expect(p[1]).toBeGreaterThanOrEqual(0); expect(p[1]).toBeLessThanOrEqual(res.H); }
  expect(await labelCheck(page)).toBeGreaterThanOrEqual(4);
  // the four legacy regions always keep a label
  for (const k of REGIONS) await expect(page.locator(`.mk[data-r="${k}"]`)).not.toHaveClass(/nolabel/);
});

test('each legacy region flies in with sharp detail imagery', async ({ page }, info) => {
  await openApp(page); await asOwner(page); await scrollToMap(page);
  for (const k of REGIONS) {
    await page.evaluate((k) => (window as any).mapRegion(k), k);
    await waitFlight(page);
    await page.waitForFunction((k) => {
      const img = document.querySelector(`.map-img[data-id="${k}-detail"]`) as HTMLImageElement;
      return img && img.classList.contains('on') && getComputedStyle(img).opacity === '1';
    }, k);
    const d = await page.evaluate((k) => {
      const img = document.querySelector(`.map-img[data-id="${k}-detail"]`) as HTMLImageElement;
      const r = img.getBoundingClientRect();
      return { mode: (window as any).MAP.mode, density: img.naturalWidth / r.width, region: (window as any).currentRegion };
    }, k);
    expect(d.mode).toBe(k);
    expect(d.density, 'image pixels per CSS pixel').toBeGreaterThanOrEqual(1);
    expect(d.region).toBe(k); // owner: app region switches after landing
    await expect(page.locator(`.mk-venue[data-k="venue-${k}"]:not(.extra)`)).toHaveCount(4);
    await page.locator('#map-card').screenshot({ path: info.outputPath(`map-region-${k}.jpg`), type: 'jpeg', quality: 80 });
    await page.keyboard.press('Escape');
    await waitFlight(page);
    expect(await page.evaluate(() => (window as any).MAP.mode)).toBe('country');
  }
});

test('pin opens detail and Fish here sets the venue', async ({ page }) => {
  await openApp(page); await asOwner(page); await scrollToMap(page);
  await page.locator('.mk[data-r="kzn"] .mk-btn').click();
  await waitFlight(page);
  await page.locator('.mk-venue[data-w="kzn:mooi"] .v-btn').click();
  await expect(page.locator('#map-side .venue-detail')).toContainText('Mooi River');
  await expect(page.locator('#map-side .venue-detail')).toContainText('Rules');
  await page.locator('#map-side .venue-detail').getByRole('button', { name: 'Fish here' }).click();
  await expect(page.locator('#panel-recommend')).toBeVisible();
  await expect(page.locator('#venue')).toHaveValue('mooi');
  await expect(page.locator('#toast')).toHaveText('Venue set to Mooi River');
});

test('legacy extras: small unnumbered pins, listed under More waters, Fish here passes scoreAs', async ({ page }) => {
  await openApp(page); await asOwner(page); await scrollToMap(page);
  await page.evaluate(() => (window as any).mapRegion('kzn')); await waitFlight(page);
  await expect(page.locator('#map-side')).toContainText('More waters in KwaZulu-Natal');
  await page.locator('.mk-venue[data-w="kamberg_nr"] .v-btn').click();
  await page.locator('#map-side .venue-detail').getByRole('button', { name: 'Fish here' }).click();
  await expect(page.locator('#venue')).toHaveValue('kamberg_nr');
  expect(await page.evaluate(() => (window as any).venueWater('kzn', 'kamberg_nr').scoreAs)).toBe('mooi');
});

test('guest sees the Pro lock on a Pro region and Fish here opens the plan screen', async ({ page }) => {
  await openApp(page); await asGuest(page); await scrollToMap(page);
  await expect(page.locator('.mk[data-r="cape"] .mk-lock')).toHaveCount(1);
  await page.locator('.mk[data-r="cape"] .mk-btn').click();
  await waitFlight(page);
  await expect(page.locator('#map-side .lock-banner')).toContainText('Cape Streams is part of FlyGuide Pro');
  expect(await page.evaluate(() => (window as any).currentRegion)).toBe('dullstroom');
  await page.locator('.mk-venue[data-w="cape:smalblaar"] .v-btn').click();
  await page.locator('#map-side .venue-detail').getByRole('button', { name: 'Fish here' }).click();
  await expect(page.locator('#plan-screen')).toBeVisible();
});

test('estimate pins have a dashed ring and an Approximate location chip; tbd waters have no pin', async ({ page }) => {
  await openApp(page); await asOwner(page); await scrollToMap(page);
  await page.evaluate(() => (window as any).mapRegion('za_garden_route')); await waitFlight(page);
  const pin = page.locator('.mk-venue.approx[data-k="venue-za_garden_route"]').first();
  await expect(pin).toHaveCount(1);
  await pin.locator('.v-btn').click();
  await expect(page.locator('#map-side .venue-detail')).toContainText('Approximate location');
  // tbd waters: listed, never pinned
  const tbd = await page.evaluate(() => (window as any).AFRICA_WATERS.filter((w: any) => w.pPrecision === 'tbd' && w.region).map((w: any) => w.id));
  expect(tbd.length).toBeGreaterThan(5);
  for (const id of tbd) await expect(page.locator(`.mk-venue[data-w="${id}"]`)).toHaveCount(0);
});

test('keyboard focus never scrolls the clipped stage or clips the breadcrumb', async ({ page }) => {
  await openApp(page); await asOwner(page); await scrollToMap(page);
  for (const mode of ['country', 'ec', 'africa']) {
    if (mode === 'ec') { await page.evaluate(() => (window as any).mapRegion('ec')); await waitFlight(page); }
    if (mode === 'africa') { await page.evaluate(() => (window as any).mapAfrica()); await waitFlight(page); }
    await page.locator('#crumb-home').focus();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => {
        const st = document.getElementById('map-stage')!, c = document.getElementById('crumb')!.getBoundingClientRect(), s = st.getBoundingClientRect();
        return { sl: st.scrollLeft, stp: st.scrollTop, inside: c.left >= s.left && c.top >= s.top && c.right <= s.right };
      });
      expect(r.sl).toBe(0); expect(r.stp).toBe(0); expect(r.inside).toBe(true);
    }
  }
});

test('Escape goes up one level: region → country → Africa', async ({ page }) => {
  await openApp(page); await asOwner(page); await scrollToMap(page);
  await page.evaluate(() => (window as any).mapRegion('ec')); await waitFlight(page);
  await page.locator('#crumb-home').focus();
  const modes: string[] = [];
  for (let i = 0; i < 2; i++) { await page.keyboard.press('Escape'); await waitFlight(page); modes.push(await page.evaluate(() => (window as any).MAP.mode)); }
  expect(modes).toEqual(['country', 'africa']);
  await expect(page.locator('#crumb-home')).toContainText('Africa');
});

test('Ctrl + wheel zooms about the cursor, plain wheel does not', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'mouse wheel on desktop');
  await openApp(page); await asGuest(page); await scrollToMap(page);
  const box = (await page.locator('#map-stage').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const s0 = await page.evaluate(() => (window as any).MAP.cam.s);
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as any).MAP.cam.s)).toBeCloseTo(s0, 5);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -300);
  await page.keyboard.up('Control');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as any).MAP.cam.s)).toBeGreaterThan(s0 * 1.5);
});

test('two finger pinch zooms (emulated touch)', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'touch emulation on the phone project');
  await openApp(page); await asGuest(page); await scrollToMap(page);
  const box = (await page.locator('#map-stage').boundingBox())!;
  // touch down where neither finger lands on a pin, label or control
  const spot = await page.evaluate(({ x, y, w, h }) => {
    const free = (px: number, py: number) => { const e = document.elementFromPoint(px, py); return !!e && !e.closest('button, a, .mk-text, .map-foot, .map-ui'); };
    for (let fy = 0.25; fy <= 0.75; fy += 0.05) for (let fx = 0.3; fx <= 0.7; fx += 0.05) { const cx = x + w * fx, cy = y + h * fy; if ([-110, -30, 30, 110].every((d) => free(cx + d, cy))) return [cx, cy]; }
    return [x + w / 2, y + h / 2];
  }, { x: box.x, y: box.y, w: box.width, h: box.height });
  const cx = spot[0], cy = spot[1];
  const s0 = await page.evaluate(() => (window as any).MAP.cam.s);
  const cdp = await page.context().newCDPSession(page);
  const pts = (d: number) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(30) });
  for (let d = 34; d <= 110; d += 4) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d) }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => (window as any).MAP.cam.s)).toBeGreaterThan(s0 * 2);
});

test('double click zooms', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'mouse');
  await openApp(page); await asGuest(page); await scrollToMap(page);
  const box = (await page.locator('#map-stage').boundingBox())!;
  const s0 = await page.evaluate(() => (window as any).MAP.cam.s);
  await page.mouse.dblclick(box.x + 80, box.y + box.height - 160);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => (window as any).MAP.cam.s)).toBeCloseTo(s0 * 1.8, 3);
});

// §23.16: phases 2–3 open on the Africa view, which fits with no label overlaps
for (const [name, file] of [['phase 2', DIST_P2], ['phase 3', DIST_P3]] as const) {
  test(`${name} opens on the Africa view, fitted, with no label overlaps`, async ({ page }) => {
    await openApp(page, { file }); await asOwner(page); await scrollToMap(page);
    expect(await page.evaluate(() => (window as any).MAP.mode)).toBe('africa');
    const fit = await page.evaluate(() => {
      const M = (window as any).MAP, P = (window as any).proj;
      const toScreen = (p: number[]) => { const w = P(p); return [(w[0] - M.cam.x) * M.cam.s + M.W / 2, (w[1] - M.cam.y) * M.cam.s + M.H / 2]; };
      return { pts: [toScreen([-17, 14.7]), toScreen([51.2, 11.8]), toScreen([20, -34.8]), toScreen([10, 37])], W: M.W, H: M.H };
    });
    for (const p of fit.pts) { expect(p[0]).toBeGreaterThanOrEqual(0); expect(p[0]).toBeLessThanOrEqual(fit.W); expect(p[1]).toBeGreaterThanOrEqual(0); expect(p[1]).toBeLessThanOrEqual(fit.H); }
    expect(await labelCheck(page)).toBeGreaterThanOrEqual(2);
    // Africa view: names only, no pins; South Africa's name is always shown
    await expect(page.locator('.g-africa .mk-pin')).toHaveCount(0);
    await expect(page.locator('.mk-country[data-c="ZA"]')).not.toHaveClass(/clash/);
    // a tap anywhere inside a country's outline opens it, with its regions
    const pt = await page.evaluate(() => { const M = (window as any).MAP, w = (window as any).proj([18, -24]); return [(w[0] - M.cam.x) * M.cam.s + M.W / 2, (w[1] - M.cam.y) * M.cam.s + M.H / 2]; });
    const sb = (await page.locator('#map-stage').boundingBox())!;
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)!.getAttribute('data-c'), [sb.x + pt[0], sb.y + pt[1]])).toBe('NA');
    await page.mouse.click(sb.x + pt[0], sb.y + pt[1]); await waitFlight(page);
    expect(await page.evaluate(() => [(window as any).MAP.mode, (window as any).MAP.country])).toEqual(['country', 'NA']);
    await expect(page.locator('.g-country:not(.hide) .mk-region[data-r]')).toHaveCount(4);
    await page.evaluate(() => (window as any).mapAfrica()); await waitFlight(page);
    // and so does its name
    await page.locator('.mk-country[data-c="ZM"] .cn-btn').click(); await waitFlight(page);
    expect(await page.evaluate(() => (window as any).MAP.country)).toBe('ZM');
    await page.evaluate(() => (window as any).mapAfrica()); await waitFlight(page);
    // into a country and back out with Escape
    await page.evaluate(() => (window as any).mapCountry('ZA')); await waitFlight(page);
    await labelCheck(page);
    await page.locator('#crumb-home').focus();
    await page.keyboard.press('Escape'); await waitFlight(page);
    expect(await page.evaluate(() => (window as any).MAP.mode)).toBe('africa');
  });
}
