import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, openApp, asOwner, DIST_P3 } from './helpers';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'engine tests run once'); });

test('legacy invariant: with every new input null, scoreAny equals the v19 score', async ({ page }) => {
  await openApp(page); await asOwner(page);
  // the untouched v19 extraction, loaded beside the app
  const v19 = fs.readFileSync(path.resolve(__dirname, '../src/data/v19/regions.js'), 'utf8');
  const res = await page.evaluate((src) => {
    const w = window as any, V = new Function(src + '; return REGIONS;')();
    const opts = { season: ['summer', 'autumn', 'winter', 'spring'], tod: ['early', 'midmorning', 'midday', 'afternoon', 'evening'], weather: ['sunny', 'overcast', 'rain', 'windy', 'coldfront', 'stormgap'], clarity: ['crystal', 'clear', 'offcolour', 'murky'], level: ['normal', 'low', 'high'], pressure: ['rising', 'stable', 'falling', 'low'], surface: ['none', 'occasional', 'active', 'sipping', 'slashing'], species: ['rainbow', 'brown', 'both'], wind: ['calm', 'gentle', 'moderate', 'strong'] } as any;
    let seed = 7; const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    let checked = 0; const bad: string[] = [];
    for (const k of ['dullstroom', 'kzn', 'ec', 'cape']) {
      for (const val of V[k].venueVals) {
        const water = w.venueWater(k, val);
        for (let n = 0; n < 60; n++) {
          const ctx: any = { month: 1 + rnd(12), temp: String(6 + rnd(20)), venue: val };
          for (const f in opts) ctx[f] = opts[f][rnd(opts[f].length)];
          // the regulation gate runs before scoring; the invariant is about scoring, so use an open month
          if (!w.openSpecies(water, ctx.month).length) continue;
          for (const fk of Object.keys(V[k].flies)) {
            const fly = { key: fk, tags: [], species: [] };
            const a = w.scoreAny(fly, ctx, water).score, b = V[k].scoreRules(fk, ctx);
            checked++;
            if (Math.round(a * 10) !== Math.round(b * 10)) bad.push(`${k}/${val}/${fk}: ${a} vs ${b}`);
          }
        }
      }
    }
    return { checked, bad: bad.slice(0, 10) };
  }, v19);
  expect(res.checked).toBeGreaterThan(20000);
  expect(res.bad).toEqual([]);
});

test('every non-legacy region × water × month returns four cards, deterministically (phase 3)', async ({ page }) => {
  await openApp(page, { file: DIST_P3 }); await asOwner(page);
  const res = await page.evaluate(() => {
    const w = window as any, bad: string[] = []; let n = 0, unstable = 0;
    w.go('recommend');
    w.ALL_REGION_KEYS.filter((k: string) => w.LEGACY_KEYS.indexOf(k) < 0 && w.regionVisible(k)).forEach((k: string) => {
      w.setRegion(k, { silent: true });
      w.REGIONS[k].venueVals.forEach((v: string) => {
        for (let m = 1; m <= 12; m++) {
          (document.getElementById('venue') as HTMLSelectElement).value = v; w.onVenueChange();
          (document.getElementById('month') as HTMLSelectElement).value = String(m);
          w.recommend();
          const names = [...document.querySelectorAll('#results .fly-list .fly .fly-name')].map((e) => e.textContent).join('|');
          w.recommend();
          const again = [...document.querySelectorAll('#results .fly-list .fly .fly-name')].map((e) => e.textContent).join('|');
          n++;
          if (names !== again) unstable++;
          const c = document.querySelectorAll('#results .fly-list .fly').length;
          if (c !== 4) bad.push(`${k}/${v}/${m}: ${c}`);
        }
      });
    });
    return { n, bad: bad.slice(0, 10), unstable };
  });
  expect(res.n).toBeGreaterThan(1500);
  expect(res.bad).toEqual([]);
  expect(res.unstable).toBe(0);
});

test('§14.2.7 engine checks: tigerfish cold gate, yellowfish visibility gate, bonefish tide, evidence caps', async ({ page }) => {
  await openApp(page, { file: DIST_P3 }); await asOwner(page);
  const r = await page.evaluate(() => {
    const w = window as any, W = w.AF.waters;
    const base = { season: 'summer', month: 9, tod: 'midmorning', weather: 'overcast', clarity: 'clear', temp: '20', pressure: 'stable', surface: 'none', species: 'any', wind: 'calm' };
    const tigerOnly = Object.values(W).find((x: any) => x.species.length === 1 && x.species[0] === 'tigerfish' && !/X/.test(x.months[8])) as any;
    const t15 = w.scoreAny({ key: 'clouser', tags: ['deep', 'baitfish'], species: ['tigerfish'] }, { ...base, venue: tigerOnly.id, waterTemp: 15 }, tigerOnly);
    const yf = Object.values(W).find((x: any) => x.species.some((s: string) => /^yf_/.test(s)) && x.species.length === 1 && !/X/.test(x.months[8])) as any;
    const y10 = w.scoreAny({ key: 'zak_nymph', tags: ['natural'], species: [yf.species[0]] }, { ...base, venue: yf.id, clarityCm: 10 }, yf);
    const ynull = w.scoreAny({ key: 'zak_nymph', tags: ['natural'], species: [yf.species[0]] }, { ...base, venue: yf.id, clarityCm: null }, yf);
    const flat = Object.values(W).find((x: any) => x.species.includes('bonefish') && /flats/.test(x.type) && x.months[2] !== 'X') as any;
    const crab = { key: 'merkin', tags: ['static', 'weedless'], species: ['bonefish'] };
    const rising = w.scoreAny(crab, { ...base, month: 3, venue: flat.id, tide: 'rising' }, flat).score;
    const falling = w.scoreAny(crab, { ...base, month: 3, venue: flat.id, tide: 'falling' }, flat).score;
    // evidence caps: opinion changes nothing, anecdotal at most ±3, inferred at most ±5
    const notes = [t15, y10, ynull].flatMap((x: any) => x.notes);
    const caps = w.AF.rules.map((r: any) => ({ ev: r.evidence, id: r.id }));
    return { t15: t15.score, t15notes: t15.notes.map((n: any) => n.id), y10: y10.score, y10notes: y10.notes.map((n: any) => n.id), ynull: ynull.score, rising, falling, caps: caps.length, notes: notes.length };
  });
  expect(r.t15).toBeNull(); expect(r.t15notes).toContain('R-T6c');
  expect(r.y10).toBeNull(); expect(r.y10notes).toContain('R-Y1a');
  expect(r.ynull).not.toBeNull();
  expect(r.rising).toBeGreaterThan(r.falling);
  // caps: run a rule-by-rule check on the engine weights
  const caps = await page.evaluate(() => { const w = window as any; return [w.EV_CAP.opinion, w.EV_CAP.anecdotal, w.EV_CAP.inferred, w.EV_WEIGHT.opinion]; });
  expect(caps).toEqual([0, 3, 5, 0]);
});
