import { test, expect, openApp, asOwner, go, DIST_P2, DIST_P3, scrollToMap, waitFlight } from './helpers';

async function rec(page: any, region: string, venue: string, month: number, species?: string) {
  return page.evaluate(({ region, venue, month, species }: any) => {
    const w = window as any;
    w.setRegion(region, { silent: true }); w.go('recommend');
    (document.getElementById('venue') as HTMLSelectElement).value = venue; w.onVenueChange();
    (document.getElementById('month') as HTMLSelectElement).value = String(month);
    if (species) (document.getElementById('species') as HTMLSelectElement).value = species;
    w.recommend();
    return {
      cards: document.querySelectorAll('#results .fly-list .fly').length,
      closed: [...document.querySelectorAll('#results .status-banner.closed')].map((e) => (e as HTMLElement).innerText),
      forLabel: (document.querySelector('#results .for-label') as HTMLElement | null)?.innerText || '',
      locked: document.getElementById('panel-recommend')!.classList.contains('advisory-locked')
    };
  }, { region, venue, month, species });
}

test('KZN Mooi River in July, target trout: closed banner and four cards for scalies', async ({ page }) => {
  await openApp(page); await asOwner(page);
  const r = await rec(page, 'kzn', 'mooi', 7, 'both');
  expect(r.closed.join(' ')).toContain('Closed season for Rainbow trout and Brown trout on Mooi River');
  expect(r.closed.join(' ')).toMatch(/verified 29 Nov 2026/);
  expect(r.cards).toBe(4);
  expect(r.forLabel.toLowerCase()).toContain('yellowfish');
  // stillwaters stay open: no banner
  const s = await rec(page, 'kzn', 'stillwater', 7, 'both');
  expect(s.closed).toEqual([]); expect(s.cards).toBe(4);
});

test('Upper Zambezi in January (phase 2): closed banner', async ({ page }) => {
  await openApp(page, { file: DIST_P2 }); await asOwner(page);
  const venue = await page.evaluate(() => (window as any).REGIONS.zm_upper_zambezi.venueVals[0]);
  const r = await rec(page, 'zm_upper_zambezi', venue, 1);
  expect(r.closed.join(' ')).toContain('Closed season for Tigerfish');
  expect(r.closed.join(' ')).toContain('banned on major rivers including the Zambezi and Kafue');
  expect(r.cards).toBe(4);
});

test('Sudan Nubian Flats (phase 3): advisory banner, no Fish here and no print', async ({ page }) => {
  await openApp(page, { file: DIST_P3 }); await asOwner(page);
  await scrollToMap(page);
  await page.evaluate(() => (window as any).mapRegion('sd_nubian')); await waitFlight(page);
  await expect(page.locator('#map-side .status-banner.closed')).toContainText('Travel advisory');
  await page.locator('.mk-venue[data-k="venue-sd_nubian"] .v-btn').first().click({ force: true }).catch(async () => {
    await page.evaluate(() => { const w = window as any; w.MAP.showBlocked = true; w.selectWater('sd_nubian', w.regionWaters('sd_nubian')[0].id); });
  });
  await page.evaluate(() => { const w = window as any; w.selectWater('sd_nubian', w.regionWaters('sd_nubian')[0].id); });
  await expect(page.locator('#map-side .venue-detail')).toBeVisible();
  await expect(page.locator('#map-side .venue-detail').getByRole('button', { name: 'Fish here' })).toHaveCount(0);
  const venue = await page.evaluate(() => (window as any).REGIONS.sd_nubian.venueVals[0]);
  const r = await rec(page, 'sd_nubian', venue, 4);
  expect(r.closed.join(' ')).toContain('Travel advisory');
  expect(r.locked).toBe(true);
  await expect(page.getByRole('button', { name: 'Print card' })).toBeHidden();
});

test('a tbd water has no pin but is listed with "Location to be confirmed"', async ({ page }) => {
  await openApp(page); await asOwner(page); await scrollToMap(page);
  const id = await page.evaluate(() => (window as any).AFRICA_WATERS.find((w: any) => w.region === 'za_vaal_orange' && w.pPrecision === 'tbd').id);
  await page.evaluate(() => (window as any).mapRegion('za_vaal_orange')); await waitFlight(page);
  await expect(page.locator(`.mk-venue[data-w="${id}"]`)).toHaveCount(0);
  await expect(page.locator('#map-side')).toContainText('Location to be confirmed');
});

test('Clanwilliam yellowfish in November are gated even when every other input is ideal', async ({ page }) => {
  await openApp(page); await asOwner(page);
  const v = await page.evaluate(() => (window as any).REGIONS.za_cederberg.venueVals.find((x: string) => (window as any).AF.waters[x].species.includes('yf_clanwilliam')));
  const r = await page.evaluate((v) => {
    const w = window as any, water = w.AF.waters[v];
    const fly = { key: 'zak_nymph', tags: ['natural'], species: ['yf_clanwilliam'] };
    const ctx = { season: 'spring', month: 11, tod: 'early', weather: 'overcast', clarity: 'clear', temp: '18', pressure: 'stable', surface: 'active', species: 'yf_clanwilliam', venue: v, wind: 'calm', waterTemp: 18, flowTrend: 'stable' };
    return w.scoreAny(fly, ctx, water);
  }, v);
  expect(r.score).toBeNull();
  // closed by the water's own November code (X, avoid spawning) before the welfare rule R-Y4d; either gate blocks it
  const ruleOnly = await page.evaluate((v) => { const w = window as any, water = { ...w.AF.waters[v], months: 'GGGGGGGGGGGG' };
    return w.scoreAny({ key: 'zak_nymph', tags: [], species: ['yf_clanwilliam'] }, { season: 'spring', month: 11, tod: 'early', weather: 'overcast', clarity: 'clear', temp: '18', pressure: 'stable', surface: 'active', species: 'yf_clanwilliam', venue: v, wind: 'calm' }, water); }, v);
  expect(ruleOnly.score).toBeNull();
  expect(ruleOnly.notes.map((n: any) => n.id)).toContain('R-Y4d');
});
