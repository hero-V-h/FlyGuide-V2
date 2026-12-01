import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { test, expect } from './helpers';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// §23.12 data validation and §23.13 corrections, checked on the files the build reads
test.describe.configure({ mode: 'serial' });
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'data tests run once'); });

function load() {
  const ctx = vm.createContext({});
  for (const f of ['src/data/regions.js', 'src/data/notifications.js', 'src/data/knowledge.js', 'src/data/geo.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
  for (const f of fs.readdirSync(path.join(ROOT, 'src/data/africa'))) if (f.endsWith('.js')) vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/data/africa', f), 'utf8'), ctx);
  return ctx as any;
}

test('every record passes the §11 schema and the coordinate sanity check', async () => {
  const { validate } = await import('../scripts/validate-data.mjs');
  const res = validate();
  expect(res.errors).toEqual([]);
  expect(res.stats.waters).toBeGreaterThan(150);
});

test('month strings, regulation fields, rule evidence, foreign keys', async () => {
  const D = load();
  for (const w of D.AFRICA_WATERS) expect(w.months, w.id).toMatch(/^[PGTWXU]{12}$/);
  for (const r of D.AFRICA_REGIONS.filter((r: any) => !r.legacyKey)) expect(r.months, r.key).toMatch(/^[PGTWXU]{12}$/);
  for (const g of D.AFRICA_REGULATIONS) {
    expect(g.lastVerified, g.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(['high', 'medium', 'low', 'none'], g.id).toContain(g.confidence);
    // a source URL, or a named source from the research with figures hidden in the UI
    expect(!!g.sourceUrl || g.sources.length > 0 || g.confidence === 'none' || g.flags.includes('nodata') || g.flags.includes('aggregator'), g.id).toBe(true);
  }
  for (const r of D.AFRICA_RULES_META) expect(['evidence-based', 'guide-consensus', 'anecdotal', 'inferred', 'opinion'], r.id).toContain(r.evidence);
  const sp = new Set(D.AFRICA_SPECIES.species.map((s: any) => s.key)), ops = new Set(D.AFRICA_OPERATORS.map((o: any) => o.id));
  const hz = new Set(D.AFRICA_HAZARDS.map((h: any) => h.id)), rg = new Set(D.AFRICA_REGULATIONS.map((g: any) => g.id));
  for (const w of D.AFRICA_WATERS) {
    for (const s of w.species) expect(sp.has(s), `${w.id} species ${s}`).toBe(true);
    for (const o of w.operatorIds) expect(ops.has(o), `${w.id} operator ${o}`).toBe(true);
    for (const h of w.hazardIds) expect(hz.has(h), `${w.id} hazard ${h}`).toBe(true);
    for (const g of w.regulationIds) expect(rg.has(g), `${w.id} regulation ${g}`).toBe(true);
  }
  // Kinshasa and Brazzaville keep their minus sign (§4.6)
  for (const w of D.AFRICA_WATERS.filter((w: any) => /kinshasa|brazzaville/.test(w.id))) expect(w.p[1]).toBeLessThan(0);
});

test('§12 corrections are applied and logged', async () => {
  const D = load();
  const R = D.REGIONS;
  for (const i of [5, 6, 7]) {
    expect(R.ec.hatch[i].r).not.toBe('wd');
    expect(R.ec.hatch[i].flies + R.ec.hatch[i].note).not.toContain('Closed season (most WTA waters)');
  }
  expect(R.kzn.hatch[6].r).toBe('closed');
  for (const k of ['kzn', 'ec']) expect(R[k].flies.ddd.name).toContain("Duckworth's Dargle Delight");
  expect(R.cape.venueInfo.find((v: any) => v.name === 'Witte River').access).toContain('Cape Piscatorial Society');
  expect(R.cape.venueInfo.find((v: any) => v.name === 'Smalblaar River').desc).not.toContain('no wading required');
  const vr = D.REGION_META.dullstroom.venues.find((v: any) => v.val === 'rainbow_valley');
  expect(vr.p).toEqual([29.9329, -25.4083]);
  expect(D.NOTIFICATIONS).toHaveLength(11);
  const log = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/corrections.applied.json'), 'utf8'));
  const ids = new Set(log.patches.map((p: any) => p.id));
  for (const id of ['D1.1', 'D1.2', 'D1.15', 'D2.3', 'D2.4', 'D2.11', 'D3.1', 'D3.2', 'D3.7', 'D3.13', 'D3.15', 'D4.1', 'D4.2', 'D5.2', 'D5.3']) expect(ids.has(id), id).toBe(true);
  for (const p of log.patches.filter((p: any) => p.result === 'applied')) for (const c of p.changes) expect('after' in c && 'before' in c, p.id).toBe(true);
});
