import fs from 'node:fs';
import { test, expect, openApp, asOwner, go, scrollToMap, waitFlight, DIST, DIST_P2, DIST_P3 } from './helpers';

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'phase checks run once'); });

test('each phase file exists with its title, and phases 2–3 speak for Africa', async ({ page }) => {
  for (const [file, title] of [[DIST, 'FlyGuide · South African fly fishing guide'], [DIST_P2, 'FlyGuide · African fly fishing guide'], [DIST_P3, 'FlyGuide · African fly fishing guide']]) {
    const html = fs.readFileSync(file, 'utf8');
    expect(html).toContain(`<title>${title}</title>`);
    expect(html).toContain('<html lang="en-ZA">');
  }
  await openApp(page, { file: DIST_P2 }); await asOwner(page);
  await expect(page.locator('#explore-title')).toHaveText('The waters of Africa');
});

test('the phase-1 file shows no phase-3-only country names in its visible UI', async ({ page }) => {
  await openApp(page); await asOwner(page);
  const names = await page.evaluate(() => (window as any).COUNTRY_NAMES.filter((c: any) => c.phase === 3 && c.iso !== 'SZ').flatMap((c: any) => c.names));
  expect(names.length).toBeGreaterThan(40);
  const seen = new Set<string>();
  const scan = async (where: string) => {
    // geographic labels printed on the imagery (Botswana, Namibia, Mozambique; §4.4) are map context, not UI copy
    const text = await page.evaluate(() => { const c = document.body.cloneNode(true) as HTMLElement; c.querySelectorAll('.mk-label, script, style, svg, [hidden]').forEach((e) => e.remove()); return c.innerText; });
    for (const n of names) if (new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(text)) seen.add(`${n} (${where})`);
  };
  await scan('explore');
  await scrollToMap(page);
  await page.evaluate(() => (window as any).mapAfrica()); await waitFlight(page); await scan('Africa view');
  for (const k of ['za_kzn_coast', 'za_jozini', 'za_garden_route']) { await page.evaluate((k) => { (window as any).setRegion(k, { silent: true }); (window as any).mapRegion(k); }, k); await waitFlight(page); await scan(k); }
  for (const p of ['recommend', 'flybox', 'knowledge', 'hatch', 'rules', 'chat']) { await go(page, p); await scan(p); }
  await page.evaluate(() => document.querySelectorAll('.know-section').forEach((s) => s.classList.add('active'))); await scan('Learn, all tabs');
  expect([...seen]).toEqual([]);
});

test('rollout: phase 2 renders only its wave countries; hidden countries\' hazards and operators do not render', async ({ page }) => {
  await openApp(page, { file: DIST_P2 }); await asOwner(page); await scrollToMap(page);
  const shown = await page.evaluate(() => [...document.querySelectorAll('.mk-country')].map((e) => e.getAttribute('data-c')).sort());
  expect(shown).toEqual(['BW', 'LS', 'NA', 'ZA', 'ZM', 'ZW']);
  await go(page, 'rules');
  const opts = await page.locator('#rules-country option').evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value).sort());
  for (const iso of opts) expect(shown).toContain(iso);
  // Kenya, Seychelles and Mauritius are in the phase-2 data but not in wave 2
  expect(await page.evaluate(() => ['KE', 'SC', 'MU'].map((i) => !!(window as any).AF.countries[i]))).toEqual([true, true, true]);
  expect(await page.evaluate(() => ['KE', 'SC', 'MU'].map((i) => (window as any).countryVisible(i)))).toEqual([false, false, false]);
});
