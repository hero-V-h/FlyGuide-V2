import { test, expect, openApp, asOwner, asGuest, waitFlight, APP, DIST } from './helpers';

// The header names the selected region and, under it, its area or country; with none selected, Africa
test('the region pill follows the map: Africa, a country, a region with its sub-region', async ({ page }) => {
  await openApp(page, { file: APP }); await asOwner(page);
  await expect(page.locator('#region-pill-label')).toHaveText('Africa');
  await expect(page.locator('#hero-tag')).toHaveText(/^Africa · \d+ countries$/);
  await page.evaluate(() => (window as any).mapCountry('BW')); await waitFlight(page);
  await expect(page.locator('#region-pill-label')).toHaveText('Africa');
  await expect(page.locator('#region-pill-sub')).toHaveText('Botswana · choose a region');
  await page.evaluate(() => (window as any).mapRegion('bw_panhandle')); await waitFlight(page);
  await expect(page.locator('#region-pill-label')).toHaveText('Okavango Panhandle');
  await expect(page.locator('#region-pill-sub')).toHaveText('Botswana');
  await expect(page.locator('.region-pill')).toHaveAttribute('aria-label', /Okavango Panhandle, Botswana/);
  await page.evaluate(() => (window as any).mapRegion('dullstroom')); await waitFlight(page);
  await expect(page.locator('#region-pill-label')).toHaveText('Dullstroom');
  await expect(page.locator('#region-pill-sub')).toHaveText('Mpumalanga Highlands');
  await expect(page.locator('#hero-tag')).toContainText('Mpumalanga Highlands');
  // back up to Africa: no region selected
  await page.evaluate(() => (window as any).mapAfrica()); await waitFlight(page);
  await expect(page.locator('#region-pill-label')).toHaveText('Africa');
  // the account button stays inside the header on a phone
  const vw = page.viewportSize()!.width;
  expect((await page.locator('#account-avatar').boundingBox())!.x + 40).toBeLessThanOrEqual(vw);
});

test('a fish search opens the map on every region that holds it, marked', async ({ page }) => {
  await openApp(page, { file: APP }); await asOwner(page);
  const box = page.locator('#find-input');
  await box.fill('where can I catch tigerfish');
  const first = page.locator('#find-list li').first();
  await expect(first).toContainText('Tigerfish');
  await expect(first).toContainText('Fish');
  await expect(box).toHaveAttribute('aria-expanded', 'true');
  await box.press('Enter'); await waitFlight(page);
  const st = await page.evaluate(() => { const M = (window as any).MAP; return { mode: M.mode, countries: M.find.countries, regions: M.find.regions.map((r: any) => r.k) }; });
  expect(st.mode).toBe('africa');
  expect(st.countries).toEqual(expect.arrayContaining(['ZA', 'ZM', 'BW']));
  expect(st.regions).toContain('za_jozini');
  await expect(page.locator('.mk-country.match')).toHaveCount(st.countries.length);
  await expect(page.locator('#map-side .find-side')).toContainText('Where to catch');
  await expect(page.locator('#map-side .find-side .list-btn')).toHaveCount(st.regions.length);
  // into a country: its matching regions are marked, the others step back
  await page.evaluate(() => (window as any).mapCountry('ZA')); await waitFlight(page);
  await expect(page.locator('.mk[data-r="za_jozini"]')).toHaveClass(/match/);
  await expect(page.locator('.mk[data-r="cape"]')).toHaveClass(/dim/);
  // clearing removes the marks
  await page.locator('#map-side .find-side button[aria-label="Clear the fish search"]').click();
  await expect(page.locator('.mk.match')).toHaveCount(0);
  await expect(page.locator('#map-side .find-side')).toHaveCount(0);
});

test('places: a water, a country (with a typo) and a town go straight there', async ({ page }) => {
  await openApp(page, { file: APP }); await asOwner(page);
  const box = page.locator('#find-input');
  await box.fill('mooi');
  await expect(page.locator('#find-list li').first()).toContainText('Mooi River');
  await box.press('Enter'); await waitFlight(page);
  expect(await page.evaluate(() => [(window as any).MAP.mode, (window as any).MAP.sel])).toEqual(['kzn', 'kzn:mooi']);
  await expect(page.locator('#map-side .venue-detail')).toBeVisible();
  await box.fill('lesoto');
  await page.locator('#find-list li', { hasText: 'Country' }).first().click(); await waitFlight(page);
  expect(await page.evaluate(() => [(window as any).MAP.mode, (window as any).MAP.country])).toEqual(['country', 'LS']);
  await box.fill('Kasane');
  await page.keyboard.press('Enter'); await waitFlight(page);
  expect(await page.evaluate(() => (window as any).MAP.mode)).toBe('bw_chobe');
  // the keyboard moves through the list and Escape clears it
  await box.fill('trout');
  await box.press('ArrowDown');
  await expect(page.locator('#find-opt-1')).toHaveAttribute('aria-selected', 'true');
  await expect(box).toHaveAttribute('aria-activedescendant', 'find-opt-1');
  await box.press('Escape');
  await expect(box).toHaveValue('');
  await expect(page.locator('#find-list')).toBeHidden();
  await box.fill('zzzz');
  await expect(page.locator('#find-list')).toContainText('Nothing found');
});

test('"/" opens the search from another panel', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard shortcut');
  await openApp(page, { file: APP }); await asOwner(page);
  await page.locator('.desk-link[data-go="flybox"]').click();
  await page.keyboard.press('/');
  await expect(page.locator('#panel-explore')).toHaveClass(/active/);
  await expect(page.locator('#find-input')).toBeFocused();
});

test('phase 1 never finds what it does not show', async ({ page }) => {
  await openApp(page, { file: DIST }); await asGuest(page);
  const box = page.locator('#find-input');
  for (const q of ['Kenya', 'Zambezi', 'Okavango', 'Seychelles']) {
    await box.fill(q);
    await expect(page.locator('#find-list'), q).toContainText('Nothing found');
  }
  await box.fill('tigerfish');
  await expect(page.locator('#find-list li').first()).toContainText('South Africa');
});
