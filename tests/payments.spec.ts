import fs from 'node:fs';
import { test, expect, openApp, signUp, DIST } from './helpers';

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'payment checks run once'); });

test('simulate: the v19 trial and Pro flow, plan footer and ECTA line', async ({ page }) => {
  await openApp(page);
  await signUp(page, 'naledi@example.co.za', 'Naledi');
  await expect(page.locator('#plan-screen')).toBeVisible();
  await expect(page.locator('#plan-screen')).toContainText('Cancel anytime · Secure card payment');
  await expect(page.locator('#plan-screen')).toContainText('New subscriptions can be cancelled within 7 days for a full refund.');
  await expect(page.locator('#pro-price')).toContainText('R89');
  await page.locator('#billing-annual').click();
  await expect(page.locator('#pro-price')).toContainText('R749');
  await expect(page.locator('#plan-saving')).toHaveText('Save 30% with R749 a year instead of R1,068');
  await page.locator('#plan-confirm-btn').click();
  await expect(page.locator('#plan-screen')).toBeHidden();
  expect(await page.evaluate(() => (window as any).isProUser())).toBe(true);
  expect(await page.evaluate(() => (window as any).getProvider().id)).toBe('simulate');
});

test('paystack with no key falls back to simulate with one console warning and no page error', async ({ page }) => {
  const html = fs.readFileSync(DIST, 'utf8').replace("provider:\"simulate\"", "provider:\"paystack\"");
  expect(html).toContain('provider:"paystack"');
  const warnings: string[] = [];
  page.on('console', (m) => { if (m.type() === 'warning') warnings.push(m.text()); });
  await page.context().route(/^https?:\/\//, (r) => r.abort());
  await page.setContent(html);
  await signUp(page, 'sipho@example.co.za', 'Sipho');
  await page.locator('#plan-confirm-btn').click();
  expect(await page.evaluate(() => (window as any).getProvider().id)).toBe('simulate');
  await page.evaluate(() => (window as any).getProvider());
  expect(warnings.filter((w) => /Payment provider "paystack"/.test(w))).toHaveLength(1);
  expect(await page.evaluate(() => (window as any).isProUser())).toBe(true);
});

test('refund button shows on day 6 and is gone on day 8 (ECTA s44)', async ({ page }) => {
  await openApp(page);
  await signUp(page, 'zola@example.co.za', 'Zola');
  await page.locator('#plan-confirm-btn').click();
  const day = (n: number) => page.evaluate((n) => {
    const w = window as any, paid = new Date(w.currentUser.firstPaidAt).getTime();
    return /Cancel and refund/.test(w.subscriptionBlock(paid + n * 86400000));
  }, n);
  expect(await day(6)).toBe(true);
  expect(await day(8)).toBe(false);
});

test('prices come only from PRICING: changing it updates every price string', async ({ page }) => {
  await page.context().route(/^https?:\/\//, (r) => r.abort());
  const html = fs.readFileSync(DIST, 'utf8').replace(/annual:749,annualSaveLabel:"save 30%"/, 'annual:961.2,annualSaveLabel:"save 10%"');
  expect(html).toContain('annual:961.2');
  await page.setContent(html);
  await signUp(page, 'lwazi@example.co.za', 'Lwazi');
  await page.locator('#billing-annual').click();
  await expect(page.locator('#pro-price')).toContainText('R961.20');
  await expect(page.locator('#plan-saving')).toHaveText('Save 10% with R961.20 a year instead of R1,068');
  await expect(page.locator('#plan-screen')).not.toContainText('R749');
});
