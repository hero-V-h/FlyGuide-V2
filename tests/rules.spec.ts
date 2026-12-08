import { test, expect, openApp, asGuest, asOwner, go, DIST_P3 } from './helpers';

test('rules panel: a card for every regulation, with source, last verified and pills; free for guests', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'card sweep runs once');
  await openApp(page, { file: DIST_P3 }); await asGuest(page);
  await go(page, 'rules');
  const isos = await page.locator('#rules-country option').evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
  let cards = 0;
  for (const iso of isos) {
    await page.locator('#rules-country').selectOption(iso);
    const res = await page.evaluate((iso) => {
      const w = window as any, want = w.AFRICA_REGULATIONS.filter((g: any) => g.jurisdiction.country === iso).map((g: any) => g.id).sort();
      const els = [...document.querySelectorAll('#rules-content .rules-card[data-reg]')] as HTMLElement[];
      return {
        want, got: els.map((e) => e.getAttribute('data-reg')).sort(),
        bad: els.filter((e) => !/Last verified/.test(e.textContent || "") || !(e.querySelector(".rc-foot a") || /Source:/.test(e.textContent || ""))).map((e) => e.getAttribute('data-reg')),
        expiredOk: els.filter((e) => w.AF.regs[e.getAttribute('data-reg')!].flags.includes('expired')).every((e) => /Expired/.test(e.textContent || ""))
      };
    }, iso);
    expect(res.got, iso).toEqual(res.want);
    expect(res.bad, iso).toEqual([]);
    expect(res.expiredOk, iso).toBe(true);
    cards += res.got.length;
  }
  expect(cards).toBeGreaterThan(100);
});

test('South Africa: DFFE permit link and iPhone note; expired Ezemvelo tariff shows its pill', async ({ page }) => {
  await openApp(page); await asGuest(page);
  await go(page, 'rules');
  await expect(page.getByRole('link', { name: 'Buy your DFFE permit' })).toHaveAttribute('href', 'https://fishing.dffe.gov.za');
  await expect(page.locator('#rules-content')).toContainText('use Chrome on Android or Windows');
  await expect(page.locator('.rules-card[data-reg="za_kzn_ezemvelo"]')).toContainText('Expired');
  await expect(page.locator('.rules-card[data-reg]').first()).toContainText('Confirm with the authority before you fish.');
});

test('permit wallet: Pro only, save and delete through the confirm sheet', async ({ page }) => {
  await openApp(page); await asOwner(page);
  await go(page, 'rules');
  await page.locator('#permit-name').fill('DFFE recreational permit');
  await page.locator('#permit-issuer').fill('DFFE');
  await page.locator('#permit-expiry').fill('2027-03-31');
  await page.getByRole('button', { name: 'Save permit' }).click();
  await expect(page.locator('#permit-wallet .permit')).toHaveCount(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('fg_permits') || '[]').length)).toBe(1);
  await page.getByRole('button', { name: 'Delete DFFE recreational permit' }).click();
  await page.locator('#confirm-ok').click();
  await expect(page.locator('#permit-wallet .permit')).toHaveCount(0);
});
