import path from 'node:path';
import { test, expect, openApp, asGuest, asOwner, APP } from './helpers';
import type { Page } from '@playwright/test';

// Proto-FlyGuide: the full app in a quieter shell. Every feature must still be there and near.
const DIST_PROTO = path.resolve(path.dirname(APP), 'Proto-FlyGuide.html');
const PANELS = ['explore', 'recommend', 'flybox', 'hatch', 'rig', 'tippet', 'knowledge', 'rules', 'chat', 'log', 'stats'];
const open = async (page: Page, owner = true) => {
  await page.addInitScript(() => { try { localStorage.setItem('fg_phase_seen', '3'); } catch (e) {} });
  await openApp(page, { file: DIST_PROTO });
  await (owner ? asOwner(page) : asGuest(page));
};
const settled = (page: Page) => page.waitForFunction(() => !(window as any).MAP.anim);
const phone = (page: Page) => page.viewportSize()!.width < 960;

test.describe('Proto-FlyGuide', () => {
  test('is called Proto-FlyGuide and keeps every region, water and rule', async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle(/Proto-FlyGuide/);
    const n = await page.evaluate(() => { const w = window as any; return [w.eval('ALL_REGION_KEYS.filter(regionVisible).length'), w.eval('visibleCountries().length'), w.eval('AFRICA_REGULATIONS.length')]; });
    expect(n[0]).toBeGreaterThan(40); expect(n[1]).toBe(57); expect(n[2]).toBeGreaterThan(50);
  });

  test('every feature is one click away on a computer, two taps at most on a phone', async ({ page }) => {
    await open(page);
    const groups: Record<string, string> = { explore: 'map', recommend: 'pick', flybox: 'flies', hatch: 'flies', rig: 'flies', tippet: 'flies', knowledge: 'guide', rules: 'guide', chat: 'guide', log: 'log', stats: 'log' };
    for (const id of PANELS) {
      if (phone(page)) {
        await page.locator(`.tabbar [data-group="${groups[id]}"]`).click();
        if (!(await page.locator(`#panel-${id}`).isVisible())) await page.locator(`.subtabs button[onclick*="'${id}'"]`).click();
      } else await page.locator(`.side-nav [data-go="${id}"]`).click();
      await expect(page.locator(`#panel-${id}`)).toBeVisible();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over, `${id} scrolls sideways`).toBeLessThanOrEqual(0);
    }
  });

  test('the place box follows the map: Africa unless a region is open', async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('fg_region', 'kzn'); localStorage.setItem('fg_country', 'NA'); });
    await open(page);
    const box = page.locator('.region-pill');
    await expect(box).toHaveText(/Africa\s*Choose a country/);
    await page.evaluate(() => (window as any).mapCountry('NA')); await settled(page);
    await expect(box).toHaveText(/Africa\s*Namibia · choose a region/);
    await page.evaluate(() => (window as any).mapRegion('dullstroom')); await settled(page);
    await expect(box).toHaveText(/Dullstroom\s*Mpumalanga Highlands/);
    await page.locator('#crumb-home').click(); await settled(page);
    await page.locator('#crumb-home').click(); await settled(page);
    await expect(box).toHaveText(/Africa\s*Choose a country/);
  });

  test('region panel: waters, season and shortcuts; one water at a time', async ({ page }) => {
    await open(page);
    await page.evaluate(() => (window as any).mapRegion('dullstroom')); await settled(page);
    await page.waitForFunction(() => (window as any).eval('currentRegion') === 'dullstroom');
    await page.locator('#tab-season').click();
    await expect(page.locator('#season-bar')).toBeVisible();
    await expect(page.locator('#hp-flies')).not.toBeEmpty();
    await page.locator('#tab-waters').click();
    await page.locator('#map-side .list-btn').nth(1).click();
    await expect(page.locator('.venue-detail')).toBeVisible();
    await expect(page.locator('#map-side .list-btn').first()).toBeHidden();
    await page.locator('.all-waters').click();
    await expect(page.locator('#map-side .list-btn').first()).toBeVisible();
    await page.locator('#place-acts button').first().click();
    await expect(page.locator('#panel-recommend')).toBeVisible();
  });

  test('water names on the map stay inside it', async ({ page }) => {
    await open(page);
    for (const k of ['na_zambezi', 'dullstroom', 'ke_highlands', 'sc_outer_atolls']) {
      await page.evaluate((r) => (window as any).mapRegion(r), k); await page.waitForTimeout(900); await settled(page); await page.waitForTimeout(400);
      const cut = await page.evaluate(() => {
        const st = document.getElementById('map-stage')!.getBoundingClientRect();
        return [...document.querySelectorAll('.mk-venue .v-label')].filter((e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 0 && +c.opacity > 0.05 && c.visibility !== 'hidden' && (r.left < st.left - 1 || r.right > st.right + 1); }).map((e) => e.textContent);
      });
      expect(cut, k).toEqual([]);
    }
  });

  test('search finds tools as well as fish, from any screen', async ({ page }) => {
    await open(page);
    await page.evaluate(() => (window as any).go('rules'));
    const input = page.locator('#find-input');
    await input.fill('knots'); await page.keyboard.press('Enter');
    await expect(page.locator('#know-knots')).toBeVisible();
    await input.fill('tigerfish'); await page.keyboard.press('Enter');
    await expect(page.locator('#panel-explore')).toBeVisible();
    await expect(page.locator('.find-side')).toContainText('Tigerfish');
    await expect(page.locator('.find-side')).toContainText('18 regions in 11 countries');
  });

  test('Pick a fly answers on arrival and follows the form', async ({ page }) => {
    await open(page);
    await page.evaluate(() => (window as any).go('recommend'));
    await expect(page.locator('#results .fly')).toHaveCount(4);
    const at = () => page.evaluate(() => (window as any).eval('lastRec.ctx.weather'));
    await page.selectOption('#weather', 'rain');
    await expect.poll(at).toBe('rain');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.locator('.cond-more summary').click();
    for (const id of ['species', 'level', 'temp', 'wind', 'season', 'month', 'pressureRow']) await expect(page.locator('#' + id)).toBeVisible();
    const second = page.locator('#results .fly').nth(1);
    await expect(second.locator('.fly-why')).toBeHidden();
    await second.locator('.fly-header').click();
    await expect(second.locator('.fly-why')).toBeVisible();
    // the region picker carries the map with it
    await page.selectOption('#region-rec', 'na_zambezi');
    await expect.poll(() => page.evaluate(() => (window as any).eval('currentRegion + "|" + MAP.mode'))).toBe('na_zambezi|na_zambezi');
    await expect(page.locator('#water-temp')).toBeVisible();   // asked only where the region uses it, as in the app
    await expect(page.locator('#results .fly')).toHaveCount(4);
  });

  test('gives the same picks as the app for the same conditions', async ({ page, browser }) => {
    const picks = async (p: Page) => p.evaluate(() => { const w = window as any; w.go('recommend'); (document.getElementById('month') as HTMLSelectElement).value = '4'; w.recommend(); return w.eval('lastRec.top.map(function(t){ return t.key + ":" + t.score; })'); });
    await open(page); const mine = await picks(page);
    const ctx = await browser.newContext(), other = await ctx.newPage();
    await openApp(other, { file: APP }); await asOwner(other);
    expect(await picks(other)).toEqual(mine);
    await ctx.close();
  });

  test('catch log: open the form, save, see it, chart it, delete it', async ({ page }) => {
    await open(page);
    await page.evaluate(() => (window as any).go('log'));
    await expect(page.locator('#log-form')).toBeHidden();
    await page.locator('#log-open').click();
    await page.fill('#log-flies', 'Woolly Bugger #8'); await page.fill('#log-fish', '3');
    await page.locator('#log-form .btn-primary, #log-form [onclick="saveEntry()"]').first().click();
    await expect(page.locator('#log-form')).toBeHidden();
    await expect(page.locator('.log-entry')).toHaveCount(1);
    await expect(page.locator('.hist-tools button')).toHaveCount(2);
    await page.evaluate(() => (window as any).go('stats'));
    await expect(page.locator('#s-fish')).toHaveText('3');
    await page.evaluate(() => (window as any).go('log'));
    await page.locator('.log-entry-del').click();
    await page.locator('#confirm-sheet.open').getByRole('button', { name: 'Delete session' }).click();
    await expect(page.locator('.log-entry')).toHaveCount(0);
  });

  test('rules and species show a line each until opened, by mouse or keyboard', async ({ page }) => {
    await open(page);
    await page.evaluate(() => (window as any).go('rules'));
    const card = page.locator('#rules-content .rules-card.fold').first();
    await expect(card.locator('.rc-foot')).toBeHidden();
    await card.locator('.fold-head').focus(); await page.keyboard.press('Enter');
    await expect(card.locator('.rc-foot')).toBeVisible();
    await expect(card.locator('.fold-head')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('.wallet-box summary').click();
    await expect(page.locator('#permit-name')).toBeVisible();
    await page.evaluate(() => (window as any).go('knowledge'));
    const sp = page.locator('#know-species .species-card').first();
    await expect(sp.locator('.species-body')).toBeHidden();
    await sp.locator('.species-header').click();
    await expect(sp.locator('.species-body')).toBeVisible();
  });

  test('the menu holds account, alerts, appearance and legal', async ({ page }) => {
    await open(page, false);
    const menu = page.locator('#menu-sheet');
    const pick = async (name: string) => { await page.locator('#you-btn').click(); await menu.getByRole('button', { name }).click(); };
    await pick('Alerts and tips'); await expect(page.locator('#notif-overlay')).toHaveClass(/open/); await page.keyboard.press('Escape');
    await pick("What's new"); await expect(page.locator('#whatsnew-sheet')).toHaveClass(/open/); await page.evaluate(() => (window as any).dismissWhatsNew());
    await pick('Dark mode'); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); await page.keyboard.press('Escape');
    await pick('Privacy policy'); await expect(page.locator('#legal-overlay')).toBeVisible(); await page.keyboard.press('Escape');
    await pick('Guest'); await expect(page.locator('#auth-overlay')).toBeVisible();
  });

  test('guests meet the same Pro limits as in the app', async ({ page }) => {
    await open(page, false);
    await page.evaluate(() => (window as any).go('log'));
    await expect(page.locator('#paywall-log')).toBeVisible();
    await page.evaluate(() => (window as any).go('flybox'));
    await page.selectOption('#region-fb', 'kzn');
    await expect(page.locator('#plan-screen')).toBeVisible();
    await expect(page.locator('#region-fb')).toHaveValue('dullstroom');
  });

  test('the map pans with one drag, even from a country name, and a tap on it still opens it', async ({ page }) => {
    await open(page); await settled(page);
    const cam = () => page.evaluate(() => { const c = (window as any).MAP.cam; return [Math.round(c.x), Math.round(c.y), +c.s.toFixed(4)]; });
    const name = page.locator('.mk-country[data-c="KE"] .cn-btn');
    const b = (await name.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2, before = await cam();
    if (phone(page)) {
      const cdp = await page.context().newCDPSession(page);
      const t = (type: string, px?: number) => cdp.send('Input.dispatchTouchEvent', { type: type as any, touchPoints: px === undefined ? [] : [{ x: px, y }] });
      await t('touchStart', x); for (let i = 1; i <= 8; i++) await t('touchMove', x - i * 8); await t('touchEnd');
    } else {
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 60, y, { steps: 6 }); await page.mouse.up();
    }
    await expect.poll(async () => (await cam())[0]).toBeGreaterThan(before[0]);
    expect(await page.evaluate(() => (window as any).MAP.mode)).toBe('africa');
    if (!phone(page)) { const s = (await cam())[2]; await page.mouse.wheel(0, -200); await expect.poll(async () => (await cam())[2]).toBeGreaterThan(s); }
    await page.locator('.zoom-ctl button').last().click(); await page.waitForTimeout(800); await settled(page);
    await name.click(); await settled(page);
    expect(await page.evaluate(() => (window as any).MAP.country)).toBe('KE');
  });

  test('phone sheet: drag up, tap down, credits stay in view', async ({ page }) => {
    test.skip(!phone(page), 'The sheet is for phones');
    await open(page); await settled(page);
    const at = () => page.locator('#map-card').getAttribute('data-sheet');
    expect(await at()).toBe('half');
    const foot = (await page.locator('#map-attr').boundingBox())!, sheet = (await page.locator('#place').boundingBox())!;
    expect(foot.y + foot.height).toBeLessThanOrEqual(sheet.y);
    const g = (await page.locator('#grab').boundingBox())!;
    await page.mouse.move(g.x + g.width / 2, g.y + 12); await page.mouse.down(); await page.mouse.move(g.x + g.width / 2, 140, { steps: 8 }); await page.waitForTimeout(60); await page.mouse.up();
    await expect.poll(at).toBe('full');
    await page.waitForTimeout(400); await page.locator('#grab').click();
    await expect.poll(at).toBe('half');
  });

  test('the sidebar collapses to icons, stays that way, and every feature still opens', async ({ page }) => {
    test.skip(phone(page), 'Phones use the tab bar');
    await open(page); await settled(page);
    const width = async () => (await page.locator('.bar').boundingBox())!.width;
    const wide = await width(), stage = (await page.locator('#map-stage').boundingBox())!.width;
    await page.getByRole('button', { name: 'Collapse the sidebar' }).click();
    expect(await width()).toBeLessThan(80);
    expect((await page.locator('#map-stage').boundingBox())!.width).toBeGreaterThan(stage + 120);
    for (const name of ['Fly box', 'Rules and permits', 'Stats']) {
      await page.getByRole('navigation', { name: 'All features' }).getByRole('button', { name }).click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    }
    await page.locator('.find-box').click(); await page.keyboard.type('knots');
    expect((await page.locator('.find-box').boundingBox())!.width).toBeGreaterThan(300);
    await page.keyboard.press('Enter');
    await expect(page.locator('#know-knots')).toBeVisible();
    await page.reload(); await expect(page.locator('body')).toHaveClass(/side-slim/);
    await page.getByRole('button', { name: 'Expand the sidebar' }).click();
    expect(await width()).toBe(wide);
  });

  test('fly photos show when a card is open', async ({ page }) => {
    await open(page);
    await page.evaluate(() => (window as any).go('flybox'));
    const card = page.locator('#flybox-list .fly:has(.fly-photo)').first();
    await card.locator('.fly-header').click();
    await expect(card.locator('.fly-photo img')).toHaveJSProperty('naturalWidth', 560);
    await expect(card.locator('.fly-photo a')).toBeVisible();
  });
});
