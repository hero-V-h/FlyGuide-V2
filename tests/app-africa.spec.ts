import { test, expect, openApp, asOwner, go, scrollToMap, waitFlight, APP } from './helpers';

// The one app (all of Africa): tackle cards, operator cards, the extra calendars and My data
test('the app opens on Africa with every country', async ({ page }) => {
  await openApp(page, { file: APP }); await asOwner(page); await scrollToMap(page);
  expect(await page.evaluate(() => (window as any).MAP.mode)).toBe('africa');
  await expect(page.locator('.mk-country')).toHaveCount(57);
  await expect(page.locator('#explore-title')).toHaveText('The waters of Africa');
});

test('water detail shows tackle and operator cards; operator cards carry the date and the confirm line', async ({ page }) => {
  await openApp(page, { file: APP }); await asOwner(page); await scrollToMap(page);
  await page.evaluate(() => (window as any).mapRegion('za_garden_route')); await waitFlight(page);
  await page.evaluate(() => (window as any).selectWater('za_garden_route', 'swartvlei'));
  const detail = page.locator('#map-side .venue-detail');
  await detail.locator('summary', { hasText: 'Tackle for' }).click();
  await expect(detail.locator('.tackle-card').first()).toContainText('Rod');
  await detail.locator('summary', { hasText: 'Clubs and operators' }).click();
  const op = detail.locator('.op-card').first();
  await expect(op).toContainText('Last verified 29 Nov 2026');
  await expect(op).toContainText('Prices and seasons change. Confirm with the operator.');
  // contacts are text only: no mailto or tel links anywhere
  expect(await page.locator('a[href^="mailto:"], a[href^="tel:"]').count()).toBe(0);
});

test('operators inside a block advisory hide their contact details', async ({ page }) => {
  await openApp(page, { file: APP }); await asOwner(page);
  await go(page, 'rules');
  await page.locator('#rules-country').selectOption('SD');
  const btn = page.getByRole('button', { name: 'Show contact details anyway' }).first();
  await expect(btn).toBeVisible();
});

test('Learn: tackle on species cards, the SA food calendars and wire knots', async ({ page }) => {
  await openApp(page, { file: APP }); await asOwner(page);
  await go(page, 'knowledge');
  await page.locator('.know-nav-btn').nth(1).click();
  for (const t of ['Eastern Cape terrestrial calendar', 'SA stillwaters', 'SA streams', 'Western Cape streams']) await expect(page.locator('#know-entomology .know-card-title', { hasText: t })).toHaveCount(1);
  await page.locator('.know-nav-btn').nth(4).click();
  await expect(page.locator('#know-knots .know-card-title', { hasText: 'Wire and bite-tippet knots' })).toHaveCount(1);
  expect(await page.locator('#know-species .tackle-block').count()).toBeGreaterThan(10);
});

test('Account → My data: view, correct the name, delete everything', async ({ page }) => {
  await openApp(page, { file: APP }); await asOwner(page);
  await page.locator('#account-avatar').click();
  await page.getByRole('button', { name: 'My data' }).click();
  await expect(page.locator('#acct-sheet-body')).toContainText('owner@flyguide.app');
  await page.locator('#my-name').fill('Owner Two');
  await page.getByRole('button', { name: 'Save name' }).click();
  expect(await page.evaluate(() => (window as any).currentUser.name)).toBe('Owner Two');
  await page.getByRole('button', { name: 'Delete my data' }).click();
  await page.locator('#confirm-ok').click();
  await expect(page.locator('#auth-overlay')).toBeVisible();
  const left = await page.evaluate(() => ({ users: JSON.parse(localStorage.getItem('fg_users') || '{}'), user: localStorage.getItem('fg_user'), consent: localStorage.getItem('fg_consent') }));
  expect(left.users['owner@flyguide.app']).toBeUndefined();
  expect(left.user).toBeNull(); expect(left.consent).toBeNull();
});
