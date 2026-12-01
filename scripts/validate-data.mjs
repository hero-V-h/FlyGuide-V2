// Validate every data file against the §11 schema plus the §4.6 coordinate sanity
// check. Runs in npm run build and npm test; any error fails the run.
//
//   node scripts/validate-data.mjs           print a summary, exit 1 on errors
//   import { validate } from './validate-data.mjs'   → { errors, warnings, stats }
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export function loadData() {
  const ctx = vm.createContext({});
  const files = ['src/data/regions.js', 'src/data/notifications.js', 'src/data/geo.js'];
  for (const f of fs.readdirSync(path.join(ROOT, 'src/data/africa')).sort()) if (f.endsWith('.js')) files.push('src/data/africa/' + f);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return ctx;
}

const MONTHS = /^[PGTWXU]{12}$/;
const KIND_REGION = ['freshwater', 'saltwater', 'mixed'];
const STATUS_COUNTRY = ['live', 'phase2', 'phase3', 'info', 'excluded', 'not-researched'];
const PREC = ['exact-reach', 'feature', 'village', 'town', 'estimate', 'tbd'];
const WSTATUS = ['active', 'unverified', 'closed', 'conservation-only'];
const CONF = ['high', 'medium', 'low', 'none'];
const EVIDENCE = ['evidence-based', 'guide-consensus', 'anecdotal', 'inferred', 'opinion'];
const SEV = ['block', 'warn', 'info'];
const HKIND = ['advisory', 'wildlife', 'health', 'biosecurity', 'water', 'access', 'security'];
const OKIND = ['club', 'association', 'lodge', 'camp', 'guide', 'agent', 'shop', 'authority', 'research'];
const FTYPES = ['dry', 'emerger', 'nymph', 'streamer', 'wet', 'popper', 'crab', 'shrimp', 'baitfish', 'egg', 'algae'];
const RATINGS = ['prime', 'good', 'tech', 'wd', 'closed', 'unknown'];

export function validate(D = loadData()) {
  const errors = [], warnings = [];
  const E = (m) => errors.push(m), Wn = (m) => warnings.push(m);
  const countries = D.AFRICA_COUNTRIES, regions = D.AFRICA_REGIONS, waters = D.AFRICA_WATERS;
  const species = D.AFRICA_SPECIES.species, regs = D.AFRICA_REGULATIONS, hazards = D.AFRICA_HAZARDS, ops = D.AFRICA_OPERATORS;
  const C = new Set(countries.map((c) => c.iso2)), R = new Set(regions.map((r) => r.key)), Wt = new Set(waters.map((w) => w.id));
  const SP = new Set(species.map((s) => s.key)), RG = new Set(regs.map((r) => r.id)), HZ = new Set(hazards.map((h) => h.id)), OP = new Set(ops.map((o) => o.id));
  const uniq = (list, key, what) => { const seen = new Set(); for (const x of list) { if (seen.has(x[key])) E(`${what} ${x[key]}: duplicate id`); seen.add(x[key]); } };
  uniq(countries, 'iso2', 'Country'); uniq(regions, 'key', 'Region'); uniq(waters, 'id', 'Water'); uniq(species, 'key', 'Species'); uniq(regs, 'id', 'Regulation'); uniq(hazards, 'id', 'Hazard'); uniq(ops, 'id', 'Operator');

  const lonlat = (p, where, iso) => {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)) return E(`${where}: p must be [lon, lat]`);
    const [lon, lat] = p;
    if (lon < -26 || lon > 64 || lat < -36 || lat > 38) E(`${where}: [${p}] outside Africa bounds (lon −26..64, lat −36..38)`);
    if (iso === 'ZA' && !(lon > 16 && lat < -22)) E(`${where}: South African point [${p}] must have lon > 16 and lat < −22`);
    const north = ['MA', 'EH', 'EG', 'SD', 'ET', 'ER', 'DJ', 'SO', 'SS', 'ML', 'DZ', 'TN', 'LY', 'GH', 'LR', 'CI', 'SN', 'GM', 'GN', 'GW', 'SL', 'MR', 'CV', 'NE', 'BF', 'TD', 'NG', 'TG', 'BJ', 'CM', 'CF'];
    if (north.includes(iso) && !(lat > 0)) E(`${where}: point [${p}] in ${iso} is north of the equator, so lat must be > 0`);
  };

  for (const c of countries) {
    if (!/^[A-Z]{2}$/.test(c.iso2) || !/^\d{3}$/.test(c.isoNum) || !c.name) E(`Country ${c.iso2}: iso2, isoNum and name required`);
    if (!STATUS_COUNTRY.includes(c.status)) E(`Country ${c.iso2}: status ${c.status}`);
    if (![1, 2, 3].includes(c.phase)) E(`Country ${c.iso2}: phase ${c.phase}`);
  }
  for (const r of regions) {
    for (const iso of r.countries) if (!C.has(iso)) E(`Region ${r.key}: unknown country ${iso}`);
    if (!KIND_REGION.includes(r.kind)) E(`Region ${r.key}: kind ${r.kind}`);
    lonlat(r.c, `Region ${r.key}`, r.country);
    if (!r.legacyKey && !MONTHS.test(r.months || '')) E(`Region ${r.key}: months must be 12 characters from PGTWXU`);
    if (r.legacyKey && !D.REGIONS[r.legacyKey]) E(`Region ${r.key}: legacyKey ${r.legacyKey} not in REGIONS`);
  }
  for (const w of waters) {
    const where = `Water ${w.id}`;
    if (!w.name || !w.type) E(`${where}: name and type required`);
    if (w.region && !R.has(w.region)) E(`${where}: unknown region ${w.region}`);
    if (!w.region && !w.noPin) E(`${where}: no region and not marked info-only`);
    if (!C.has(w.country)) E(`${where}: unknown country ${w.country}`);
    if (!MONTHS.test(w.months || '')) E(`${where}: months must be 12 characters from PGTWXU`);
    if (!PREC.includes(w.pPrecision)) E(`${where}: pPrecision ${w.pPrecision}`);
    if (w.pPrecision !== 'tbd') lonlat(w.p, where, w.countryTag === 'SZ' ? 'SZ' : w.country);
    if (w.pPrecision === 'tbd' && w.p) E(`${where}: tbd water must not have a pin`);
    if (!WSTATUS.includes(w.status)) E(`${where}: status ${w.status}`);
    if (!w.species.length && w.status !== 'conservation-only' && !w.noPin) Wn(`${where}: no species`);
    for (const s of w.species) if (!SP.has(s)) E(`${where}: species ${s} is not defined (STOP §24)`);
    for (const o of w.operatorIds) if (!OP.has(o)) E(`${where}: operator ${o} is not defined (STOP §24)`);
    for (const h of w.hazardIds) if (!HZ.has(h)) E(`${where}: hazard ${h} is not defined`);
    for (const g of w.regulationIds) if (!RG.has(g)) E(`${where}: regulation ${g} is not defined (STOP §24)`);
    if (w.scoreAs && w.legacyExtra) { const R0 = D.REGIONS[w.region]; if (!R0 || !R0.venueVals.includes(w.scoreAs)) E(`${where}: scoreAs ${w.scoreAs} is not a ${w.region} venue value`); }
    if (!w.sources.length) Wn(`${where}: no sources`);
  }
  for (const s of species) {
    if (!s.key || !s.common) E(`Species ${s.key}: key and common name required`);
    for (const m of s.group || []) if (!SP.has(m)) E(`Species group ${s.key}: member ${m} undefined`);
  }
  for (const g of regs) {
    const where = `Regulation ${g.id}`;
    if (!g.lastVerified || !/^\d{4}-\d{2}-\d{2}$/.test(g.lastVerified)) E(`${where}: lastVerified required`);
    if (!CONF.includes(g.confidence)) E(`${where}: confidence required`);
    if (!g.sourceUrl) {
      if (g.confidence === 'none' || g.flags.includes('nodata') || g.flags.includes('aggregator') || (g.sources || []).length) Wn(`${where}: no source URL in the research (shown as "Rules not yet verified")`);
      else E(`${where}: sourceUrl required`);
    }
    if (!C.has(g.jurisdiction.country)) E(`${where}: unknown country ${g.jurisdiction.country}`);
  }
  const meta = D.AFRICA_RULES_META, logic = D.RULE_LOGIC;
  for (const r of meta) {
    if (!EVIDENCE.includes(r.evidence)) E(`Rule ${r.id}: evidence tag ${r.evidence}`);
    if (!logic[r.id]) E(`Rule ${r.id}: no condition logic in rule-logic.js`);
    else for (const s of logic[r.id].species) if (s !== '*' && !SP.has(s)) E(`Rule ${r.id}: species ${s} undefined`);
  }
  for (const id of Object.keys(logic)) if (!meta.find((r) => r.id === id)) E(`rule-logic.js: ${id} is not a rule in the brief`);
  for (const h of hazards) {
    if (!SEV.includes(h.severity)) E(`Hazard ${h.id}: severity`);
    if (!HKIND.includes(h.kind)) E(`Hazard ${h.id}: kind ${h.kind}`);
    if (!h.source && h.id !== 'hz_not_checked' && h.id !== 'hz_zw_mana') E(`Hazard ${h.id}: source required`);
    if (!h.sourceDate && !['hz_not_checked', 'hz_zw_mana'].includes(h.id)) Wn(`Hazard ${h.id}: no source date`);
  }
  for (const o of ops) {
    if (!OKIND.includes(o.kind)) E(`Operator ${o.id}: kind ${o.kind}`);
    if (!['active', 'unverified', 'closed'].includes(o.status)) E(`Operator ${o.id}: status ${o.status}`);
    for (const w of o.waterIds) if (!Wt.has(w)) E(`Operator ${o.id}: water ${w} undefined`);
  }
  for (const f of D.AFRICA_FLIES.flies) {
    if (!FTYPES.includes(f.type)) E(`Fly ${f.key}: type ${f.type}`);
    for (const s of f.species) if (!SP.has(s)) E(`Fly ${f.key}: species ${s} undefined`);
  }
  for (const c of D.AFRICA_CLOSURES) {
    if (!RG.has(c.regulationId)) E(`Closure: regulation ${c.regulationId} undefined`);
    if (!/^[OXC]{12}$/.test(c.mask)) E(`Closure ${c.regulationId}: mask must be 12 of O, X, C`);
    for (const s of c.species) if (s !== '*' && !SP.has(s)) E(`Closure ${c.regulationId}: species ${s} undefined`);
    for (const k of (c.scope.regions || [])) if (!R.has(k)) E(`Closure ${c.regulationId}: region ${k} undefined`);
  }
  // Legacy regions: hatch ratings and pins
  for (const k of ['dullstroom', 'kzn', 'ec', 'cape']) {
    const reg = D.REGIONS[k];
    if (reg.hatch.length !== 12) E(`REGIONS.${k}: 12 hatch rows required`);
    for (const h of reg.hatch) if (!RATINGS.includes(h.r)) E(`REGIONS.${k} ${h.m}: rating ${h.r}`);
    for (const v of D.REGION_META[k].venues) lonlat(v.p, `Legacy venue ${k}.${v.val}`, 'ZA');
  }
  const stats = { countries: countries.length, regions: regions.length, waters: waters.length, species: species.length, rules: meta.length, regulations: regs.length, hazards: hazards.length, operators: ops.length, flies: D.AFRICA_FLIES.flies.length };
  return { errors, warnings, stats };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const { errors, warnings, stats } = validate();
  console.log('Data:', Object.entries(stats).map(([k, v]) => `${v} ${k}`).join(', '));
  if (warnings.length) console.log(`${warnings.length} warnings (listed in dist/validation.json)`);
  fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'dist/validation.json'), JSON.stringify({ errors, warnings, stats }, null, 1));
  if (errors.length) { console.error(`${errors.length} data errors:\n` + errors.map((e) => '  - ' + e).join('\n')); process.exit(1); }
  console.log('Data valid.');
}
