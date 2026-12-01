// Load the Africa catalogue (§13–§21 of BUILD_FLYGUIDE_AFRICA.md) into src/data/africa/*.js.
//
//   node scripts/import-brief.mjs
//
// The brief is the single source of these records. Its markdown tables are parsed
// by header signature and mapped onto the §11 shapes; nothing is retyped. Rows keep
// every flag and source. Machine-readable season closures and the condition logic of
// the scoring rules are not in the tables as data, so they live in hand-written files
// (src/data/africa/closures.js, src/data/africa/rule-logic.js) that the validator
// cross-checks against these records.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const r = (p) => path.join(ROOT, p);
const MD = fs.readFileSync(r('BUILD_FLYGUIDE_AFRICA.md'), 'utf8').split('\n');
const LAST_VERIFIED = '2026-11-29';
const log = { merges: [], notes: [], unsourced: [], regionFit: [] };

// ── Markdown → tables and bullet records, with their section headings ──
const tables = [];
const bullets = [];
let h2 = '', h3 = '', h4 = '', cur = null, lastBold = '';
for (let i = 0; i < MD.length; i++) {
  const line = MD[i];
  if (/^## /.test(line)) { h2 = line.slice(3); h3 = h4 = ''; }
  else if (/^### /.test(line)) { h3 = line.slice(4); h4 = ''; }
  else if (/^#### /.test(line)) h4 = line.slice(5);
  if (/^\*\*[^*]+\*\*\s*$/.test(line.trim()) || /^\*\*[^*]+\*\*/.test(line.trim())) lastBold = line.trim();
  if (/^\|/.test(line)) {
    const cells = splitRow(line);
    if (!cur) { cur = { header: cells.map((c) => c.trim()), rows: [], h2, h3, h4, line: i + 1, label: lastBold }; tables.push(cur); continue; }
    if (/^\|\s*-{3}/.test(line)) continue;
    cur.rows.push(cells);
  } else {
    cur = null;
    const m = /^(?:- |\*\*Rules:\*\* )`([a-z0-9_]+)`(?:\s*\(([^)]*)\))?:\s*(.*)$/.exec(line);
    if (m) bullets.push({ id: m[1], paren: m[2] || '', text: m[3], h2, h3, h4, line: i + 1 });
  }
}
function splitRow(line) {
  // split on | outside backticks; a trailing pipe is optional
  const out = []; let cell = '', tick = false;
  const s = line.trim().replace(/^\|/, '');
  for (let k = 0; k < s.length; k++) {
    const ch = s[k];
    if (ch === '`') tick = !tick;
    if (ch === '|' && !tick && s[k - 1] !== '\\') { out.push(cell.trim()); cell = ''; continue; }
    cell += ch;
  }
  if (cell.trim()) out.push(cell.trim());
  return out;
}
const sig = (t) => t.header.map((h) => h.replace(/`/g, '').toLowerCase()).join('|');
const byHead = (re) => tables.filter((t) => re.test(sig(t)));

// ── Cell helpers ──
const links = (s) => [...String(s || '').matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map((m) => ({ t: m[1], u: m[2] }));
const bareUrls = (s) => [...String(s || '').replace(/\[[^\]]+\]\([^)]+\)/g, '').matchAll(/https?:\/\/[^\s)|,;]+/g)].map((m) => m[0]);
function clean(s) {
  if (s == null) return '';
  return String(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/`([^`]*)`/g, '$1').replace(/\s+/g, ' ').trim();
}
const none = (s) => { const c = clean(s); return !c || c === '—' || c === '-' || /^not sourced$/i.test(c); };
const val = (s) => (none(s) ? '' : clean(s));
const ticks = (s) => [...String(s || '').matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const idsIn = (s, re) => [...new Set([...String(s || '').matchAll(re)].map((m) => m[0]))];
const OP_RE = /\b(?:op|ag|org)_[a-z0-9_]+/g, HZ_RE = /\bhz_[a-z0-9_]+/g;
function lonlat(s) {
  const m = /\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/.exec(String(s || ''));
  return m ? [Number(m[1]), Number(m[2])] : null;
}
function monthsCell(s) {
  const c = String(s || '');
  const m = /`([PGTWXU]{12})`/.exec(c) || /\b([PGTWXU]{12})\b/.exec(c);
  if (!m) return null;
  const after = c.slice(c.indexOf(m[1]) + 13);
  const ev = /^\s*`?\s*s\b/.test(after) ? 'sourced' : /^\s*`?\s*i\b/.test(after) ? 'inferred' : null;
  const note = clean(after.replace(/^\s*`?\s*[si]\b/, '')).replace(/^[()\s]+|[()\s]+$/g, '');
  return { code: m[1], evidence: ev, note };
}
const PREC = { R: 'exact-reach', F: 'feature', V: 'village', T: 'town', E: 'estimate', tbd: 'tbd' };
function precCell(s) {
  const c = clean(s);
  const m = /^(tbd|[RFVTE])\b\s*(.*)$/.exec(c);
  if (!m) return { pPrecision: 'tbd', note: c };
  return { pPrecision: PREC[m[1]], note: m[2].replace(/^\(|\)$/g, '') };
}
const CONF = { R: 'high', F: 'medium', V: 'medium', T: 'low', E: 'low', tbd: 'low' };

// Every [text](url) in the brief, so a plain source name used elsewhere ("FOSAF Mpumalanga") resolves to its URL
const LINKS = {};
for (const l of links(MD.join('\n'))) { const k = l.t.toLowerCase().replace(/\s+/g, ' ').trim(); if (!LINKS[k]) LINKS[k] = l.u; }
const SRC_IDS = {};
const resolveName = (t) => { const k = t.toLowerCase().replace(/\s+/g, ' ').replace(/\s*\((agg|low|title|not fetched|undated)[^)]*\)\s*$/, '').trim(); return SRC_IDS[k] || LINKS[k] || LINKS[k.replace(/,? \d{1,2}? ?\w{3,9} \d{4}$/, '').trim()] || null; };
// Source cells: links become URLs; plain names resolve through the link registry or stay as text; "same" repeats the previous row
function sourcesCell(s, prev) {
  const c = clean(s);
  if (/^same$/i.test(c) || /^as above$/i.test(c)) return prev || [];
  const out = links(s).map((l) => l.u);
  out.push(...bareUrls(s));
  const rest = String(s || '').replace(/\[[^\]]+\]\([^)]+\)/g, '').replace(/https?:\/\/\S+/g, '');
  for (const part of rest.split(/;/)) { const t = clean(part).replace(/^[,·\s]+|[,·\s]+$/g, ''); if (t && t !== '—' && t !== '(gap)' && !/^same$/i.test(t)) out.push(resolveName(t) || t); }
  return [...new Set(out)];
}
// Species cells: keys separated by commas; annotations in brackets dropped
function speciesCell(s) {
  const c = String(s || '').replace(/\*\*add\*\*/g, '').replace(/\([^)]*\)/g, '').replace(/`/g, '');
  return [...new Set(c.split(/[,;]| and /).map((x) => x.trim().split(/\s+/)[0]).filter((x) => /^[a-z][a-z0-9_]*$/.test(x) && x !== 'keep'))];
}
const flagsIn = (s) => {
  const known = ['estimate', 'tbd', 'unverified', 'conflict', 'inferred', 'old', 'old-source', 'draft', 'expired', 'nodata', 'fly-unverified', 'aggregator', 'title-only', 'gk-verify', 'name-conflict', 'no-profile', 'iucn-missing', 'no-site', 'not-fetched', 'no-fly', 'region-fit'];
  const c = String(s || '').toLowerCase();
  return known.filter((f) => new RegExp('(^|[^a-z-])' + f.replace('-', '\\-') + '([^a-z-]|$)').test(c));
};
for (let i = 0; i < MD.length; i++) { const m = /^\| ([a-z0-9_]+) \| (https?:\/\/\S+) \| [a-z]+ \|/.exec(MD[i]); if (m) SRC_IDS[m[1]] = m[2]; }
const firstUrl = (s) => (links(s)[0] || {}).u || bareUrls(s)[0] || '';

// ── 13.A Countries ──
const countries = [];
for (const t of byHead(/^iso2\|isonum\|country\|status/)) {
  for (const row of t.rows) {
    const [iso2, isoNum, name, st, belts, summary, adv] = row;
    const m = /^([a-z0-9-]+)\s*\/\s*(\d)\s*(.*)$/.exec(clean(st));
    countries.push({
      iso2: clean(iso2), isoNum: clean(isoNum), name: clean(name), status: m[1], phase: Number(m[2]),
      statusNote: m[3].replace(/^\(|\)$/g, ''), belts: none(belts) ? [] : clean(belts).split(/,\s*/), summary: clean(summary),
      advisoryNote: val(adv), regionKeys: [], regulationIds: [], hazardIds: [], notCovered: [], cardLines: [], lastVerified: LAST_VERIFIED, sources: []
    });
  }
}
const C = Object.fromEntries(countries.map((c) => [c.iso2, c]));

// ── 13.B Regions ──
const LEGACY = ['dullstroom', 'kzn', 'ec', 'cape'];
const regions = [];
for (const t of byHead(/^key\|country\|name \(short\)\|kind/)) {
  for (const row of t.rows) {
    const [key, ctry, name, kind, c, months, phase, notes] = row;
    const k = clean(key);
    const legacy = LEGACY.includes(k);
    const mc = monthsCell(months);
    const precM = /\]\s*([RFVTE]|tbd)\b/.exec(c);
    const iso = clean(ctry).split('/')[0];
    regions.push({
      key: k, country: iso, countries: clean(ctry).split('/'), legacyKey: legacy ? k : null,
      name: clean(name).replace(/\s*\(legacy\)$/, ''), short: clean(name).replace(/\s*\(legacy\)$/, '').split(/ and | \(/)[0],
      sub: '', tag: '', kind: clean(kind), c: lonlat(c), cPrecision: precM ? PREC[precM[1]] : 'feature', dir: null,
      bestMonths: '', months: mc ? mc.code : null, monthsEvidence: mc ? mc.evidence : null, monthsNote: legacy ? clean(months) : '',
      phase: Number(clean(phase).match(/\d/)[0]), free: /free/.test(clean(phase)), premium: k !== 'dullstroom', hero: legacy ? 'legacy' : null,
      notes: val(notes), waterIds: [], flyKeys: [], speciesKeys: [], towns: [], notCovered: [], lastVerified: LAST_VERIFIED
    });
    for (const iso2 of clean(ctry).split('/')) if (C[iso2]) C[iso2].regionKeys.push(k);
  }
}
const R = Object.fromEntries(regions.map((x) => [x.key, x]));

// ── Waters: Table A (freshwater, 9 columns) and saltwater (13 columns) ──
const waters = [];
const W = {};
const pending = []; // patch rows, applied after all base rows
function addWater(w) {
  if (W[w.id]) throw new Error('Duplicate water ' + w.id);
  W[w.id] = w; waters.push(w);
}
function countryOfSection(h3) {
  const map = { 'South Africa': 'ZA', Lesotho: 'LS', eSwatini: 'SZ', Namibia: 'NA', Botswana: 'BW', Zimbabwe: 'ZW', Zambia: 'ZM', Malawi: 'MW', Mozambique: 'MZ', Angola: 'AO', Kenya: 'KE', Tanzania: 'TZ', Uganda: 'UG', Ethiopia: 'ET', Morocco: 'MA', Egypt: 'EG', Seychelles: 'SC', Mauritius: 'MU', Madagascar: 'MG', Gabon: 'GA' };
  for (const [n, iso] of Object.entries(map)) if (h3.includes(n)) return iso;
  return null;
}
function baseWater(id, region, country, o) {
  return Object.assign({
    id, val: id, name: '', region, country, type: '', species: [], months: null, monthsEvidence: null, monthsNote: '',
    access: '', operatorIds: [], regulationIds: [], hazardIds: [], p: null, pPrecision: 'tbd', pNote: '', pSource: '', pConfidence: 'low',
    desc: '', flies: '', tackle: '', topFlies: [], best: '', tide: '', season: '', scoreAs: null, legacyExtra: false,
    status: country === 'ZA' ? 'active' : 'unverified', flags: [], sources: [], lastVerified: LAST_VERIFIED, system: null
  }, o);
}
function waterTable(t, salt) {
  let region = null, scoreAsDefault = null, legacyExtra = false, patch = false, cardOnly = false, hold = false, conservationOnly = false, prevSrc = [];
  const sectionCountry = countryOfSection(t.h3);
  for (const row of t.rows) {
    // group rows: bold region key, all other cells empty
    if (/^\*\*/.test(row[0]) && row.slice(1).every((c) => !clean(c))) {
      const label = row[0];
      const key = /\*\*([a-z]{2,}_[a-z0-9_]+|dullstroom|kzn|ec|cape|congo_basin)\b/.exec(label);
      cardOnly = /country card only/.test(label);
      hold = /no E2 region/.test(label);
      conservationOnly = /conservation-only/.test(label);
      region = cardOnly || hold ? null : key ? key[1] : null;
      legacyExtra = /legacy extras/.test(label);
      patch = /patch to E3\.1/.test(label);
      const sa = /scoreAs `([a-z_]+)`/.exec(label);
      scoreAsDefault = sa ? sa[1] : null;
      if (region && !R[region]) throw new Error(`Table at line ${t.line}: unknown region ${region}`);
      continue;
    }
    let id, rg = region, ctry, name, type, species, months, tide = '', season = '', access, ops = '', p, prec, src;
    if (salt) {
      [id, rg, name, type, species, months, tide, season, access, ops, p, prec, src] = row;
      const col = t.header[1].toLowerCase();
      if (col === 'country') { ctry = clean(rg); rg = null; }
      else if (/^—/.test(clean(rg))) { const iso = /\b([A-Z]{2})\b/.exec(clean(rg)); ctry = iso ? iso[1] : sectionCountry; rg = null; }
      else {
        const tag = /\(([A-Z]{2})\)/.exec(clean(rg));
        if (tag) row.countryTag = tag[1];
        const rk = /^([a-z0-9_]+)/.exec(clean(rg));
        if (/OWNER/.test(rg)) log.regionFit.push({ id: clean(id), note: clean(rg) });
        rg = rk ? rk[1] : null;
      }
    } else [id, name, type, species, months, access, p, prec, src] = row;
    id = clean(id);
    const srcs = sourcesCell(src, prevSrc); prevSrc = srcs;
    if (/_unsourced$/.test(id)) {
      const target = rg && R[rg] ? R[rg] : C[ctry || sectionCountry];
      const text = clean(name).replace(/^Not yet covered:\s*/, '');
      if (target) target.notCovered.push(text);
      log.unsourced.push({ id, where: rg || ctry || sectionCountry, text });
      continue;
    }
    if (hold) { log.notes.push(`Water ${id} held (no E2 region; owner decision): not loaded`); log.held = (log.held || []).concat({ id, name: clean(name) }); continue; }
    if (!rg && !ctry && !cardOnly) throw new Error(`Water ${id} at line ${t.line} has no region`);
    let nm = clean(name);
    let scoreAs = scoreAsDefault;
    const sa = /;?\s*scoreAs `?([a-z_]+)`?/.exec(name);
    if (sa) { scoreAs = sa[1]; nm = clean(name.replace(sa[0], '')); }
    const mc = monthsCell(months);
    const pr = precCell(prec);
    const fields = {
      name: nm, type: clean(type), species: speciesCell(species), months: mc ? mc.code : null, monthsEvidence: mc ? mc.evidence : null,
      monthsNote: mc ? mc.note : '', access: val(access), p: /^keep/.test(clean(p)) ? undefined : lonlat(p), pNote: clean(p).replace(/^\[[^\]]*\]\s*/, '').replace(/^\(|\)$/g, ''),
      pPrecision: pr.pPrecision, tide: val(tide), season: val(season), operatorIds: idsIn(ops, OP_RE), sources: srcs,
      flags: flagsIn([months, access, prec, season].join(' '))
    };
    if (fields.p === null && pr.pPrecision !== 'tbd') fields.pPrecision = 'tbd';
    const regFromAccess = idsIn(access, /\b[a-z]{2}_[a-z0-9_]+/g).filter((x) => !/^(op|hz)_/.test(x) && !W[x] && !R[x] && !/^(yf|gt)_/.test(x));
    if (patch || (W[id] && /^keep|append/.test(clean(access)))) { pending.push({ id, fields, species, access, regFromAccess, line: t.line }); continue; }
    const country = ctry || (rg && R[rg] ? R[rg].country : sectionCountry);
    const w = baseWater(id, rg, country, fields);
    w.regulationIds = regFromAccess;
    w.hazardIds = idsIn(access, HZ_RE);
    if (legacyExtra) { w.legacyExtra = true; w.scoreAs = scoreAs; }
    else if (scoreAs) w.scoreAs = scoreAs;
    if (/SZ/.test(nm) || /country tag SZ/.test(String(name))) { w.countryTag = 'SZ'; w.name = nm.replace(/,\s*country tag SZ$/, ''); }
    if (row.countryTag) w.countryTag = row.countryTag;
    if (!rg && ctry) { w.noPin = true; if (!w.flags.includes('info-only')) w.flags.push('info-only'); }
    const st = /status `?([a-z-]+)`?/.exec(access || '');
    if (st && ['active', 'unverified', 'closed', 'conservation-only'].includes(st[1])) w.status = st[1];
    if (cardOnly || (ctry && C[ctry] && C[ctry].status === 'info')) { w.noPin = true; w.flags.push('info-only'); }
    if (conservationOnly) { w.status = 'conservation-only'; w.noPin = true; }
    w.pSource = w.p ? (srcs.find((x) => /^https?:/.test(x)) || srcs[0] || '') : '';
    if (w.pPrecision === 'estimate') w.pSource = 'estimate';
    w.pConfidence = CONF[Object.keys(PREC).find((k) => PREC[k] === w.pPrecision)] || 'low';
    if (w.pPrecision === 'estimate' && !w.flags.includes('estimate')) w.flags.push('estimate');
    if (w.pPrecision === 'tbd' && !w.flags.includes('tbd')) w.flags.push('tbd');
    addWater(w);
  }
}
for (const t of byHead(/^id\|water\|type\|species\|months \(ev\)\|access, permit, rules/)) waterTable(t, false);
for (const t of byHead(/^id\|(region|country)\|water\|type\|species\|months \(ev\)\|tide/)) waterTable(t, true);
for (const pt of pending) {
  const w = W[pt.id];
  if (!w) throw new Error('Patch for unknown water ' + pt.id);
  const add = speciesCell(String(pt.species).split('**add**')[1] || '');
  w.species = [...new Set([...w.species, ...add])];
  const ap = /append:\s*(.*)$/.exec(clean(pt.access));
  if (ap) w.access = (w.access ? w.access + '; ' : '') + ap[1];
  w.sources = [...new Set([...w.sources, ...pt.fields.sources])];
  w.regulationIds = [...new Set([...w.regulationIds, ...pt.regFromAccess])];
  log.merges.push(`Water ${pt.id}: patch row (line ${pt.line}) merged into the existing record`);
}

// Table B: desc, flies, tackle, operator, hazard and regulation ids, status and flags
for (const t of byHead(/^id\|desc[^|]*\|flies \(sizes\)\|tackle\|operatorids\|hazardids\|regulationids/)) {
  for (const row of t.rows) {
    const [id, desc, flies, tackle, ops, hz, regs, stf] = row;
    const w = W[clean(id)];
    if (!w) { log.notes.push(`Table B row ${clean(id)} (line ${t.line}) has no Table A water; skipped`); continue; }
    w.desc = val(desc); w.flies = val(flies); w.tackle = val(tackle);
    w.operatorIds = [...new Set([...w.operatorIds, ...idsIn(ops, OP_RE)])];
    w.hazardIds = [...new Set([...w.hazardIds, ...idsIn(hz, HZ_RE)])];
    w.regulationIds = [...new Set([...w.regulationIds, ...(none(regs) ? [] : clean(regs).split(/[,;]\s*/).map((x) => x.split(/\s/)[0]).filter((x) => /^[a-z]{2}_[a-z0-9_]+$/.test(x)))])];
    const s = clean(stf).split('·')[0].trim();
    if (['active', 'unverified', 'closed', 'conservation-only'].includes(s)) w.status = s;
    w.flags = [...new Set([...w.flags, ...flagsIn(stf)])];
    const tk = /tackle_[a-z_]+/.exec(flies + ' ' + tackle);
    if (tk) w.tackleId = tk[0];
  }
}
// Amendments to 13.1 rows (13.23)
const AMEND_KEYS = ['access', 'name', 'towns', 'desc', 'tide', 'best', 'operatorIds', 'topFlies', 'rules', 'hazard', 'sources', 'Tackle', 'Species', 'Charter'];
for (const t of byHead(/^13\.1 id\|add\|source/)) {
  for (const row of t.rows) {
    const w = W[clean(row[0])];
    if (!w) throw new Error('Amendment for unknown water ' + clean(row[0]));
    const text = row[1];
    w.operatorIds = [...new Set([...w.operatorIds, ...idsIn(text, OP_RE)])];
    const nm = /name:\s*`([^`]+)`/.exec(text);
    if (nm) w.name = nm[1];
    const parts = clean(text).split(new RegExp('(?:^|\\.\\s+)(' + AMEND_KEYS.join('|') + ')\\s*:\\s*'));
    let lead = parts.shift();
    if (lead) w.desc = (w.desc ? w.desc + ' ' : '') + lead;
    for (let i = 0; i < parts.length; i += 2) {
      const k = parts[i], v = (parts[i + 1] || '').replace(/\.$/, '') + '.';
      if (k === 'name' || k === 'operatorIds') continue;
      if (k === 'access' || k === 'rules') w.access = (w.access ? w.access + ' ' : '') + v;
      else if (k === 'tide') w.tide = (w.tide ? w.tide + ' ' : '') + v;
      else if (k === 'best') w.best = (w.best ? w.best + ' ' : '') + v;
      else if (k === 'topFlies') w.topFliesText = v;
      else if (k === 'towns') w.towns = [...String(v).matchAll(/([A-Z][A-Za-z' ]+?)(?: mouth)? \[(-?[\d.]+),(-?[\d.]+)\]/g)].map((m) => ({ n: m[1].trim(), p: [Number(m[2]), Number(m[3])] }));
      else if (k === 'hazard') w.hazardNote = v;
      else w.desc = (w.desc ? w.desc + ' ' : '') + v;
    }
    w.sources = [...new Set([...w.sources, ...sourcesCell(row[2])])];
    if (/conflict/.test(text)) w.flags = [...new Set([...w.flags, 'conflict'])];
  }
}
for (const w of waters) if (w.region && R[w.region]) R[w.region].waterIds.push(w.id);

// Country-card text tables (13.16, 13.18, 13.22, 13.33)
for (const t of byHead(/^iso2\|(country card line|text)/)) {
  for (const row of t.rows) {
    const c = C[clean(row[0])];
    if (!c) continue;
    c.cardLines.push({ text: clean(row[1]), advisory: t.header.length > 4 ? val(row[2]) : '', sources: sourcesCell(row[row.length - 1]) });
  }
}

// ── Operators ──
const operators = [];
const OPS = {};
function op(id, o) {
  if (OPS[id]) { for (const [k, v] of Object.entries(o)) if (v !== '' && v != null && !(Array.isArray(v) && !v.length)) OPS[id][k] = Array.isArray(v) ? [...new Set([...(OPS[id][k] || []), ...v])] : v; log.merges.push(`Operator ${id}: rows merged`); return; }
  OPS[id] = Object.assign({ id, name: '', kind: '', countries: [], waterIds: [], regionIds: [], contact: '', url: '', sourceUrl: '', status: 'unverified', note: '', fly: null, season: '', booking: '', price: '', flags: [], lastVerified: LAST_VERIFIED }, o);
  operators.push(OPS[id]);
}
const KINDS = ['club', 'association', 'lodge', 'camp', 'guide', 'agent', 'shop', 'authority', 'research'];
const kindOf = (s) => KINDS.find((k) => clean(s).toLowerCase().includes(k)) || 'guide';
for (const t of tables.filter((t) => /^id\|name\|kind/.test(sig(t)))) {
  const H = t.header.map((h) => h.toLowerCase());
  const countryGuess = countryOfSection(t.h3);
  for (const row of t.rows) {
    const g = (n) => { const i = H.findIndex((h) => h.startsWith(n)); return i < 0 ? '' : row[i]; };
    const urlCell = g('url'), contact = g('contact');
    const u = firstUrl(urlCell) || (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(clean(urlCell)) ? 'https://' + clean(urlCell) : '');
    op(clean(row[0]), {
      name: clean(g('name')), kind: kindOf(g('kind')), url: u, sourceUrl: u, contact: val(contact) || (u ? '' : val(urlCell)),
      status: /active/.test(clean(g('status'))) ? 'active' : /closed/.test(clean(g('status'))) ? 'closed' : 'unverified', note: val(g('note')),
      countries: countryGuess ? [countryGuess] : []
    });
  }
}
for (const t of byHead(/^id\|name\|country\|waters \/ region ids\|kind\|fly/)) {
  for (const row of t.rows) {
    const [id, name, ctry, wr, kind, fly, season, booking, price, url, flags] = row;
    const refs = [...ticks(wr), ...clean(wr).split(/,\s*/)].map((x) => x.trim()).filter(Boolean);
    op(clean(id), {
      name: clean(name), countries: clean(ctry).split(/[,/]\s*/).filter((x) => /^[A-Z]{2}$/.test(x)), kind: kindOf(kind),
      waterIds: [...new Set(refs.filter((x) => W[x]))], regionIds: [...new Set(refs.filter((x) => R[x]))],
      fly: /^yes/i.test(clean(fly)) ? true : /^no/i.test(clean(fly)) ? false : null, season: val(season), booking: val(booking), price: val(price),
      url: firstUrl(url), sourceUrl: firstUrl(url), flags: flagsIn(flags), status: /closed/i.test(clean(flags) + clean(name)) ? 'closed' : undefined
    });
    if (OPS[clean(id)].status === undefined) OPS[clean(id)].status = 'active';
  }
}
for (const t of byHead(/^id\|name\|role\|url/)) {
  for (const row of t.rows) {
    if (/^see /.test(clean(row[1]))) { log.merges.push(`Operator ${clean(row[0])} merged into ${ticks(row[1])[0]}`); continue; }
    op(clean(row[0]), { name: clean(row[1]), kind: /^org_/.test(clean(row[0])) ? (/research|scientific|tagging|bonefish|D'Arros|SOSF/i.test(row[2]) ? 'research' : 'association') : 'agent', note: clean(row[2]), url: firstUrl(row[3]), sourceUrl: firstUrl(row[3]), flags: flagsIn(row[4]), status: 'active' });
  }
}
let prevListSrc = '';
for (const t of byHead(/^ids \(one per name\)\|names/)) {
  for (const row of t.rows) {
    const ids = clean(row[0]).split(/,\s*/);
    const names = clean(row[1]).replace(/\s+—\s+.*$/, '').split(/;\s*/);
    const src = /^same$/i.test(clean(row[3])) ? prevListSrc : firstUrl(row[3]);
    prevListSrc = src;
    const refs = ticks(row[2]);
    const ctry = (clean(row[2]).match(/\b[A-Z]{2}\b/g) || []);
    ids.forEach((id, i) => op(id, { name: names[i] || names[names.length - 1], kind: 'guide', url: '', sourceUrl: src, countries: ctry, waterIds: refs.filter((x) => W[x]), regionIds: refs.filter((x) => R[x]), flags: [...new Set(['no-site', ...flagsIn(row[4])])], status: 'unverified', note: 'Name-only listing' }));
  }
}

// ── Hazards ──
const hazards = [];
const HZ = {};
const parseScope = (s) => {
  const c = String(s || '');
  const iso = [...new Set((clean(c).match(/\b[A-Z]{2}\b/g) || []).filter((x) => C[x]))];
  const refs = ticks(c);
  const areas = clean(c.replace(/`[^`]+`/g, '')).replace(/^([A-Z]{2}(,\s*)?)+:?\s*/, '');
  return { country: iso[0] || null, countries: iso, areas: areas ? [areas] : [], regionKeys: refs.filter((x) => R[x]), waterIds: refs.filter((x) => W[x]) };
};
const sev = (s) => { const c = clean(s).toLowerCase(); return /block/.test(c) ? 'block' : /warn/.test(c) ? 'warn' : 'info'; };
const KIND_MAP = { advisory: 'advisory', wildlife: 'wildlife', health: 'health', biosecurity: 'biosecurity', water: 'water', access: 'access', security: 'security' };
for (const t of byHead(/^id\|kind\|severity\|text/)) {
  const ctry = countryOfSection(t.h3);
  let prev = [];
  for (const row of t.rows) {
    const [id, kind, s, text, src, flags] = row;
    const sources = sourcesCell(src, prev); prev = sources;
    const k = clean(id);
    const h = { id: k, kind: KIND_MAP[clean(kind)] || 'access', severity: sev(s), text: clean(text).replace(/^"|"$/g, ''), source: sources.find((x) => /^https?:/.test(x)) || sources[0] || '', sources, sourceDate: '', flags: flagsIn(flags), flagNote: val(flags), scope: { country: ctry, countries: ctry ? [ctry] : [], areas: [], regionKeys: [], waterIds: [] }, lastVerified: LAST_VERIFIED };
    if (HZ[k]) { log.merges.push(`Hazard ${k}: duplicate row merged`); continue; }
    HZ[k] = h; hazards.push(h);
  }
}
for (const t of byHead(/^id\|country \/ area \(scope\)\|kind\|severity\|user-facing text\|source\|date/)) {
  let prev = [];
  for (const row of t.rows) {
    const [id, scope, kind, s, text, src, date] = row;
    const sources = sourcesCell(src, prev); prev = sources;
    const k = clean(id);
    const qt = /^"(.+?)"(?=\s|$)/.exec(clean(text));
    const o = { id: k, kind: KIND_MAP[clean(kind)] || 'advisory', severity: sev(s), severityNote: /;/.test(clean(s)) ? clean(s) : '', text: qt ? qt[1] : clean(text), buildNote: qt ? clean(text).slice(qt[0].length).trim() : '', source: sources.find((x) => /^https?:/.test(x)) || '', sources, sourceDate: val(date).replace(/^updated\s+/i, ''), scope: parseScope(scope), flags: flagsIn(text + ' ' + src), lastVerified: LAST_VERIFIED };
    if (/secondary summary|summary of/i.test(clean(src) + clean(text))) o.flags.push('secondary');
    if (HZ[k]) { Object.assign(HZ[k], o, { scope: { ...o.scope, waterIds: [...new Set([...HZ[k].scope.waterIds, ...o.scope.waterIds])] } }); log.merges.push(`Hazard ${k}: §17 row overrides the country-section row`); }
    else { HZ[k] = Object.assign({ flags: [] }, o); hazards.push(HZ[k]); }
  }
}

// ── Regulations ──
const regulations = [];
const RG = {};
const confOf = (s) => { const m = /(?:conf:\s*|confidence\s+|^)(high|medium|low|none)\b/i.exec(clean(s)); return m ? m[1].toLowerCase() : null; };
function reg(id, o) {
  if (RG[id]) {
    for (const [k, v] of Object.entries(o)) {
      if (v === '' || v == null || (Array.isArray(v) && !v.length)) continue;
      if (k === 'text' && RG[id].text) RG[id].text += ' ' + v;
      else if (k === 'flags') RG[id].flags = [...new Set([...RG[id].flags, ...v])];
      else if (!RG[id][k] || k === 'structured') RG[id][k] = v;
    }
    log.merges.push(`Regulation ${id}: rows merged`);
    return;
  }
  RG[id] = Object.assign({ id, jurisdiction: { country: null, province: null, park: null, club: null, text: '' }, appliesTo: { waterIds: [], speciesKeys: [], waterTypes: [] }, issuer: '', licence: { name: '', price: null, currency: '', validity: '', buy: '', url: '', costText: '' }, season: { closedMonths: '', rule: '' }, limits: { bag: '', size: '', gear: '', cnr: '' }, legalBasis: '', protectedAreas: '', text: '', sourceUrl: '', sources: [], sourceDate: '', lastVerified: LAST_VERIFIED, confidence: null, flags: [] }, o);
  regulations.push(RG[id]);
}
const isoFromJur = (s) => { const m = /^([A-Z]{2})\b/.exec(clean(s)); return m ? m[1] : null; };
for (const t of byHead(/^id\|jurisdiction\|fw issuer\|marine issuer/)) {
  for (const row of t.rows) {
    const [id, jur, fw, marine, buy, cost, closed, bag, cnr, pa, lv, src, flags] = row;
    const sources = sourcesCell(src);
    const lvd = /\d{4}-\d{2}-\d{2}/.exec(lv);
    const costDate = /\((\d{1,2} \w{3} \d{4}|\w{3} \d{4}|\d{4})\)|\[(\d{4})\]/.exec(clean(cost));
    for (const one of clean(id).split(/,\s*/)) reg(one, {
      structured: true, jurisdiction: { country: isoFromJur(jur), province: null, park: null, club: null, text: clean(jur) },
      issuer: [val(fw), val(marine)].filter(Boolean).join(' · '),
      licence: { name: '', price: null, currency: '', validity: '', buy: val(buy), url: firstUrl(buy), costText: val(cost) },
      season: { closedMonths: '', rule: val(closed) }, limits: { bag: val(bag), size: '', gear: '', cnr: val(cnr) },
      protectedAreas: val(pa), sourceUrl: sources.find((x) => /^https?:/.test(x)) || '', sources, sourceDate: costDate ? (costDate[1] || costDate[2]) : '',
      lastVerified: lvd ? lvd[0] : LAST_VERIFIED, confidence: confOf(flags), flags: flagsIn(flags), flagNote: val(flags)
    });
  }
}
for (const t of byHead(/^id\|issuer\|rule/)) {
  const ctry = countryOfSection(t.h3);
  let prev = [];
  for (const row of t.rows) {
    const [id, issuer, rule, cf, src] = row;
    const sources = sourcesCell(src, prev); prev = sources;
    const rid = clean(id);
    if (/^hz_/.test(rid)) {
      const hid = rid.split(/\s/)[0];
      if (!HZ[hid]) { const h = { id: hid, kind: /coral|health|medical/.test(hid) ? 'health' : /access/.test(hid) ? 'access' : 'advisory', severity: sev(rid.slice(hid.length) || cf), text: clean(rule), source: sources.find((x) => /^https?:/.test(x)) || '', sources, sourceDate: '', flags: flagsIn(cf), scope: { country: ctry, countries: ctry ? [ctry] : [], areas: [], regionKeys: [], waterIds: [] }, lastVerified: LAST_VERIFIED }; HZ[hid] = h; hazards.push(h); log.merges.push(`Hazard ${hid}: defined in a rules table (line ${t.line})`); }
      continue;
    }
    for (const one of rid.split(/,\s*/)) reg(one, { jurisdiction: { country: ctry || isoFromJur(one.toUpperCase()), province: null, park: null, club: null, text: '' }, issuer: clean(issuer), text: clean(rule), sourceUrl: sources.find((x) => /^https?:/.test(x)) || '', sources, confidence: confOf(cf), flags: flagsIn(cf) });
  }
}
let prevBulletSources = [];
for (const b of bullets) {
  if (/^(op|hz|tackle)_/.test(b.id)) continue;
  if (!/^[a-z]{2}_/.test(b.id)) continue;
  if (!C[b.id.slice(0, 2).toUpperCase()]) continue;
  let sources = links(b.text).map((l) => l.u);
  if (!sources.length && /Same sources/i.test(b.text)) sources = prevBulletSources;
  if (!sources.length) { const tail = /([A-Z][A-Za-z.]+(?: [A-Z][A-Za-z.]+)*,? (?:\w{3} )?\d{4})\.?\s*$/.exec(clean(b.text)); if (tail) sources = [resolveName(tail[1]) || tail[1]]; }
  if (sources.length) prevBulletSources = sources;
  const text = clean(b.text.replace(/\[[^\]]+\]\([^)]+\)/g, '').replace(/\s*;\s*$/, ''));
  const cm = /confidence\s+`?(high|medium|low|none)`?/i.exec(b.paren + ' ' + text);
  reg(b.id, { jurisdiction: { country: countryOfSection(b.h3) || b.id.slice(0, 2).toUpperCase(), province: null, park: null, club: null, text: '' }, text, sourceUrl: sources.find((x) => /^https?:/.test(x)) || '', sources, confidence: cm ? cm[1].toLowerCase() : null, flags: [...flagsIn(b.paren), ...flagsIn(text)] });
}
// Regulation ids named by waters but defined only as prose stay out; the validator reports them.
for (const g of regulations) {
  // the id's own country prefix (sd_, eh_, mr_…) wins over the section the row sat in
  const pre = g.id.slice(0, 2).toUpperCase();
  if (C[pre] && /^[a-z]{2}_/.test(g.id) && g.jurisdiction.country !== pre) { log.notes.push(`Regulation ${g.id}: country ${g.jurisdiction.country} → ${pre} (id prefix)`); g.jurisdiction.country = pre; }
  if (!g.jurisdiction.country) g.jurisdiction.country = pre;
  if (!g.confidence) g.confidence = g.flags.includes('nodata') ? 'none' : g.flags.some((f) => ['aggregator', 'unverified'].includes(f)) ? 'low' : 'medium';
  if (/draft/i.test(g.licence.costText + ' ' + g.text) && !g.flags.includes('draft')) g.flags.push('draft');
  if (/expired/i.test(g.licence.costText + ' ' + g.text + ' ' + (g.flagNote || '')) && !g.flags.includes('expired')) g.flags.push('expired');
  const c = C[g.jurisdiction.country];
  if (c) c.regulationIds.push(g.id);
}

// ── Sources (14.0) ──
const sources = [];
for (const t of byHead(/^id\|url\|kind\|note/)) for (const row of t.rows) sources.push({ id: clean(row[0]), url: clean(row[1]), title: val(row[3]), publisher: '', date: '', kind: clean(row[2]) });

// ── Species (14.1a biology, 14.1b status) ──
const species = [];
const SP = {};
for (const t of byHead(/^key\|common\|sci\|distribution/)) {
  const kind = /Saltwater|saltwater/.test(t.label + ' ' + t.h4) ? 'saltwater' : 'freshwater';
  for (const row of t.rows) {
    const [key, common, sci, dist, temp, feeding, spawning] = row;
    const k = clean(key);
    const s = SP[k] || (SP[k] = { key: k, common: clean(common), sci: val(sci), kind, distribution: val(dist), tempText: val(temp), feeding: val(feeding), spawning: val(spawning), status: { iucn: null, iucnYear: null, sa: null, notes: '' }, legal: [], handling: '', records: '', thermal: null, seasons: [], tackleId: null, ruleIds: [], flyTags: [], flags: [], sources: [] });
    if (!species.includes(s)) species.push(s);
  }
}
for (const t of byHead(/^key\|status \(iucn \/ national\)/)) {
  for (const row of t.rows) {
    const [key, status, legal, cnr, records, flags, srcs] = row;
    const k = clean(key);
    const s = SP[k];
    if (!s) { log.notes.push(`Species status row ${k} has no biology row`); continue; }
    const st = clean(status);
    const iucn = /IUCN\s+(LC|NT|VU|EN|CR|DD)\b/.exec(st) || /\b(Least Concern|Near Threatened|Vulnerable|Endangered|Critically Endangered)\b/.exec(st);
    const IU = { 'Least Concern': 'LC', 'Near Threatened': 'NT', Vulnerable: 'VU', Endangered: 'EN', 'Critically Endangered': 'CR' };
    s.status = { iucn: iucn ? IU[iucn[1]] || iucn[1] : null, iucnYear: null, sa: /TOPS/.test(st) ? 'TOPS' : null, notes: st };
    s.legalText = val(legal);
    const lt = clean(legal).toLowerCase();
    if (/mandatory c&r|catch and release required|mandatory catch/.test(lt + ' ' + clean(cnr).toLowerCase())) s.legal.push({ flag: 'mandatory-cnr', scope: 'ZA', text: val(legal) || val(cnr), regulationId: '' });
    if (/closed season/.test(lt)) s.legal.push({ flag: 'closed-season', scope: '', text: val(legal), regulationId: '' });
    if (/protected|tops/.test(lt)) s.legal.push({ flag: 'protected', scope: 'ZA', text: val(legal), regulationId: '' });
    if (/kill/.test(lt)) s.legal.push({ flag: 'kill-in-rivers', scope: 'ZA', text: val(legal), regulationId: '' });
    if (/do not fish|spawning/.test(lt) && /nov/i.test(lt)) s.legal.push({ flag: 'do-not-fish-month', scope: 'ZA', months: 'GGGGGGGGGGXG', text: val(legal), regulationId: '' });
    s.handling = val(cnr); s.records = val(records);
    s.flags = [...new Set([...s.flags, ...flagsIn(flags)])];
    s.sources = clean(srcs).split(/,\s*/).filter((x) => x && x !== '—');
  }
}
// Species keys proposed in §13 sections ("New species keys: …") and the §14.1 no-profile list.
// They are defined there, so they load as stub records flagged `no-profile` (names only; no card).
// Duplicates of a §14.1 key are merged into it and logged.
const SPECIES_ALIAS = { goliath_tigerfish: 'goliath_tiger', indo_pacific_permit: 'permit', titan_trigger: 'trigger_titan', yellowmargin_trigger: 'trigger_yellowmargin' };
const SPECIES_GROUPS = { trout: ['rainbow_trout', 'brown_trout'], bass: ['largemouth_bass', 'smallmouth_bass'], yellowfish: ['yf_smallmouth', 'yf_largemouth', 'yf_natal', 'yf_clanwilliam', 'yf_largescale', 'yf_smallscale', 'yf_upper_zambezi'] };
const NOT_SPECIES = ['not', 'unspecified', 'unknown', 'species', 'estuary'];
function splitTop(str) { const out = []; let d = 0, cur2 = ''; for (const ch of str) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur2); cur2 = ''; } else cur2 += ch; } if (cur2.trim()) out.push(cur2); return out; }
const stubDefs = [];
for (let i = 0; i < MD.length; i++) {
  const line = MD[i];
  let body = null;
  if (/[Nn]ew species keys/.test(line) && !/^\*\*New species keys used below/.test(line)) body = line.slice(line.indexOf(':') + 1);
  if (/^\*\*New species keys used below/.test(line)) body = MD[i + 1].split('. 13.1 already defines')[0] + ', ' + (MD[i + 1].split('13.1 already defines')[1] || '');
  if (/^\*\*No-profile species\*\*/.test(line)) body = ticks(line.split('create stubs')[0].split('Part E keys not covered')[1] || '').join(', ');
  if (!body) continue;
  for (const item of splitTop(body)) {
    const m = /^\s*(?:and\s+)?`?([a-z][a-z0-9_]+)`?\s*(?:\((.*)\))?/.exec(item.replace(/\.$/, ''));
    if (!m || /^(define|existing|more|scientific|give)$/.test(m[1])) continue;
    const note = (m[2] || '').trim();
    const sci = /\*([A-Z][^*]+)\*/.exec(note);
    stubDefs.push({ key: m[1], sci: sci ? sci[1] : '', note: clean(note), line: i + 1, generic: /generic/.test(note) });
  }
}
for (const d of stubDefs) {
  if (SPECIES_ALIAS[d.key]) { log.merges.push(`Species ${d.key} (line ${d.line}) merged into ${SPECIES_ALIAS[d.key]}`); continue; }
  if (SP[d.key]) continue;
  const s = { key: d.key, common: d.key.replace(/_/g, ' ').replace(/^./, (x) => x.toUpperCase()), sci: d.sci, kind: '', distribution: '', tempText: '', feeding: '', spawning: '', status: { iucn: null, iucnYear: null, sa: null, notes: '' }, legal: [], handling: '', records: '', thermal: null, seasons: [], tackleId: null, ruleIds: [], flyTags: [], flags: ['no-profile'], sources: [], note: d.note, definedAt: 'brief line ' + d.line };
  if (SPECIES_GROUPS[d.key] || d.generic) { s.generic = true; s.group = SPECIES_GROUPS[d.key] || []; }
  SP[d.key] = s; species.push(s);
}
for (const [g, members] of Object.entries(SPECIES_GROUPS)) if (!SP[g]) { const s = { key: g, common: g.replace(/^./, (x) => x.toUpperCase()), sci: '', kind: 'freshwater', generic: true, group: members, status: { iucn: null, iucnYear: null, sa: null, notes: '' }, legal: [], flags: ['no-profile'], sources: [], definedAt: 'generic group (E3.1)' }; SP[g] = s; species.push(s); log.merges.push(`Species ${g}: generic group of ${members.join(', ')}`); }
// Rewrite water and fly species lists through the aliases; drop parse words that are not species
const fixSpecies = (list) => [...new Set(list.map((k) => SPECIES_ALIAS[k] || k).filter((k) => !NOT_SPECIES.includes(k)))];
for (const w of waters) w.species = fixSpecies(w.species);
// NEMBA status (16.1c) adds a legal line
for (const t of byHead(/^species key\|status\|app wording/)) {
  for (const row of t.rows) for (const k of clean(row[0]).split(/,\s*/)) if (SP[k]) SP[k].nemba = { status: clean(row[1]), wording: val(row[2]).replace(/^"|"$/g, ''), flags: flagsIn(row[3]) };
}
// MLRA Annexure 7 table goes on its regulation
const mlra = byHead(/^species key\|species\|min size\|bag/)[0];
if (mlra && RG.za_mlra_ann7) RG.za_mlra_ann7.limits.table = mlra.rows.map((row) => ({ species: clean(row[0]), name: clean(row[1]), size: val(row[2]), bag: val(row[3]), note: val(row[4]), flags: flagsIn(row[6]) }));

// ── Rules (14.2.6): metadata from the brief; logic is in rule-logic.js ──
const rules = [];
for (const t of tables.filter((t) => /^id\|species\|condition/.test(sig(t)) && /14\.2\.6/.test(t.h4))) {
  const H = t.header.map((h) => h.toLowerCase());
  const group = clean(t.label || '').replace(/\(.*$/, '').trim();
  for (const row of t.rows) {
    const g = (n) => { const i = H.findIndex((h) => h.startsWith(n)); return i < 0 ? '' : row[i]; };
    const ev = clean(g('evidence')).split(/\s/)[0];
    const lg = clean(g('legacy'));
    rules.push({ id: clean(row[0]), group, speciesText: clean(g('species')), condition: clean(g('condition')), effectText: clean(g('effect')), evidence: ev, legacy: lg || 'N', source: clean(g('source')).split(/,\s*/).filter((x) => x && x !== 'same'), note: val(g('note')) });
  }
}
// "same" in a source cell repeats the row above
for (let i = 1; i < rules.length; i++) if (!rules[i].source.length) rules[i].source = rules[i - 1].source;

// ── Flies (15.1) ──
const flies = [];
const TAGS = 'clear murky lowlight surface deep static bulky dark flash natural baitfish terrestrial beetle ant hopper tide-rising tide-falling weedless calm wind'.split(' ');
const TYPES = ['dry', 'emerger', 'nymph', 'streamer', 'wet', 'popper', 'crab', 'shrimp', 'baitfish', 'egg', 'algae'];
const typeOf = (s) => { const c = clean(s).toLowerCase(); return TYPES.find((t) => c.startsWith(t)) || TYPES.find((t) => c.includes(t)) || (/prawn/.test(c) ? 'shrimp' : /slider|gurgler/.test(c) ? 'popper' : 'streamer'); };
const tagsOf = (s) => { const c = clean(s).toLowerCase(); return TAGS.filter((t) => new RegExp('(^|[^a-z-])' + t + '([^a-z]|$)').test(c) || (t === 'lowlight' && /low light|low-light/.test(c))); };
const confFrom = (s) => { const m = /\((high|medium|low|unknown)\)\s*$/.exec(clean(s)); return m ? m[1] : (none(s) ? 'unknown' : 'medium'); };
for (const t of byHead(/^key\|name\|type\|hooks\|colours\|species/)) {
  for (const row of t.rows) {
    const [key, name, type, hooks, colours, sp, tags, how, origin, flags, srcs] = row;
    const sps = speciesCell(sp);
    flies.push({
      key: clean(key), name: clean(name), type: typeOf(type), typeText: clean(type), sz: val(hooks) || 'Not documented', colours: val(colours),
      species: sps, speciesText: clean(sp), tags: tagsOf(tags + ' ' + type), conditions: val(tags),
      why: val(tags) ? clean(tags).replace(/^./, (x) => x.toUpperCase()) + '.' : 'Not documented', tip: val(how) || 'Not documented', when: '',
      origin: val(origin).replace(/\s*\((high|medium|low|unknown)\)\s*$/, ''), originConfidence: /\[gk\]/.test(origin) ? 'low' : confFrom(origin),
      flags: [...new Set([...flagsIn(flags), ...(/\[gk\]/.test(origin) ? ['gk-verify'] : [])])], sources: clean(srcs).split(/,\s*/).filter((x) => x && x !== '—'), v19: false
    });
  }
}
for (const f of flies) f.species = fixSpecies(f.species);
const flyPatch = [];
for (const t of byHead(/^key \(v19\)\|add species/)) for (const row of t.rows) flyPatch.push({ key: clean(row[0]), species: speciesCell(row[1]), data: val(row[2]), tags: tagsOf(row[2]), origin: val(row[3]).replace(/\s*\((high|medium|low|unknown)\)\s*$/, ''), originConfidence: confFrom(row[3]), sources: clean(row[4]).split(/,\s*/).filter(Boolean) });

// ── Tackle (13.35, 15.2, 15.3) ──
const tackle = [];
for (const t of byHead(/^id\|species\|context\|rod\|line/)) for (const row of t.rows) { const [id, sp, ctx, rod, line, leader, tip, hooks, notes, src] = row; tackle.push({ id: clean(id), species: speciesCell(sp), context: val(ctx), rod: val(rod), line: val(line), leader: val(leader), tippet: val(tip), wire: '', backing: '', hooks: val(hooks), notes: val(notes), evidence: 'guide-consensus', flags: flagsIn(notes), sources: clean(src).split(/,\s*/).filter(Boolean) }); }
for (const t of byHead(/^id\|species\|rod\|line \/ backing/)) for (const row of t.rows) { const [id, sp, rod, line, leader, hooks, src] = row; tackle.push({ id: clean(id), species: speciesCell(sp), context: 'saltwater', rod: val(rod), line: val(line), leader: val(leader), tippet: '', wire: '', backing: '', hooks: val(hooks), notes: '', evidence: 'guide-consensus', flags: [], sources: clean(src).split(/,\s*/).filter(Boolean) }); }
// 13.35 rows are "tackle_gt · flats_yd" (species from the base key, or the listed keys in brackets)
const TACKLE_BASE = { triggerfish: ['trigger_titan', 'trigger_yellowmargin'], kob: ['dusky_kob'], jacks: ['jack_crevalle', 'longfin_jack'] };
for (const t of byHead(/^tackleid · variant\|rod/)) for (const row of t.rows) {
  const [id, rod, line, leader, bite, hooks, fl, src] = row;
  const raw = clean(id), m = /^tackle_([a-z_]+)\s*·\s*(.*)$/.exec(raw) || [null, raw.replace(/^tackle_/, ''), ''];
  const paren = /\(([^)]*)\)/.exec(m[2]);
  const keys = paren && /_/.test(paren[1]) ? paren[1].split(/,\s*/).map((x) => x.trim()) : (TACKLE_BASE[m[1]] || [m[1]]);
  const variant = m[2].replace(/\([^)]*\)/, '').replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').toLowerCase() || 'general';
  tackle.push({ id: `tackle_${m[1]}__${variant}`, species: keys, context: (m[2].replace(/\([^)]*\)/, '').trim() || 'general') + (paren && !/_/.test(paren[1]) ? ' (' + paren[1] + ')' : ''), rod: val(rod), line: val(line), leader: val(leader), tippet: val(bite), wire: '', backing: '', hooks: val(hooks), notes: val(fl) ? 'Flies: ' + clean(fl) : '', evidence: 'guide-consensus', flags: [], sources: sourcesCell(src) });
}
const tigerBox = tables.find((t) => sig(t) === 'item|value' && /tackle_tiger/.test(t.label));
if (tigerBox && !tackle.some((t) => t.id === 'tackle_tiger')) { const v = Object.fromEntries(tigerBox.rows.map((r2) => [clean(r2[0]).toLowerCase(), r2[1]])); tackle.push({ id: 'tackle_tiger', species: ['tigerfish'], context: 'big rivers', rod: clean(v.rod), line: clean(v.lines), leader: '', tippet: '', wire: clean(v['bite tippet']), backing: '', hooks: '', notes: 'Flies: ' + clean(v.flies), evidence: 'inferred', flags: ['inferred'], sources: sourcesCell(v.source) }); }
const knots = [];
for (const t of byHead(/^id\|material\|connection\|knot/)) for (const row of t.rows) knots.push({ id: clean(row[0]), material: val(row[1]), connection: val(row[2]), knot: val(row[3]), notes: val(row[4]), evidence: clean(row[5]), source: clean(row[6]) });
const techniques = [];
for (const t of byHead(/^species\|note\|source/)) for (const row of t.rows) techniques.push({ species: clean(row[0]), note: clean(row[1]), source: clean(row[2]) });

// ── Hatch and food calendars (14.3) ──
const hatch = [];
for (const t of tables.filter((t) => /^14\.3/.test(t.h4))) hatch.push({ section: t.h4, header: t.header.map(clean), rows: t.rows.map((row) => row.map(clean)) });
// 14.3c is a bullet list, not a table
{
  const i = MD.findIndex((l) => /^#### 14\.3c/.test(l)), items = [];
  for (let j = i + 1; j < MD.length && !/^#/.test(MD[j]); j++) if (/^- /.test(MD[j])) items.push(clean(MD[j].slice(2)));
  if (i > -1) hatch.push({ section: clean(MD[i].slice(5)), header: ['note'], rows: items.map((x) => [x]), bullets: true });
}
const tigerCalendars = (byHead(/^system\|poor \/ flood\|best/)[0] || { rows: [] }).rows.map((row) => ({ system: clean(row[0]), poor: clean(row[1]), best: clean(row[2]), notes: val(row[3]), sources: clean(row[4]).split(/,\s*/) }));

// ── Rollout (§21) and market figures ──
const rollout = (byHead(/^wave\|scope/)[0] || { rows: [] }).rows.map((row) => ({ wave: clean(row[0]), scope: clean(row[1]), build: clean(row[2]), gating: clean(row[3]), partners: clean(row[4]) }));
const dataSources = (byHead(/^data\|source\|licence/)[0] || { rows: [] }).rows.map((row) => ({ data: clean(row[0]), source: clean(row[1]), licence: clean(row[2]), cost: clean(row[3]), use: clean(row[4]), risk: clean(row[5]) }));

// ── Derived links ──
const LEGACY_VENUES = {
  dullstroom: [['laverpa', 'Laverpa Dam'], ['rainbow_valley', 'Valley of the Rainbow'], ['dullstroom_dam', 'Dullstroom Dam'], ['spekboom', 'Spekboom River']],
  kzn: [['bushmans', 'Bushmans River'], ['mooi', 'Mooi River'], ['mkhomazi', 'Mkhomazi River'], ['stillwater', 'Midlands Stillwaters']],
  ec: [['sterkspruit', 'Sterkspruit River'], ['bell_kraai', 'Kraai River System'], ['langkloof', 'Langkloof River'], ['bokspruit', 'Bokspruit / Upper streams']],
  cape: [['smalblaar', 'Smalblaar River'], ['holsloot', 'Holsloot River'], ['elandspad', 'Elandspad River'], ['witte', 'Witte River']]
};
for (const g of regulations) {
  // a regulation applies to every water that names it
  g.appliesTo.waterIds = waters.filter((w) => w.regulationIds.includes(g.id)).map((w) => w.id);
}
for (const g of regulations) {
  if (g.sourceUrl || !/operator|lodge|package/i.test(g.text)) continue;
  const w = waters.find((x) => x.regulationIds.includes(g.id) && x.sources.some((u) => /^https?:/.test(u)));
  if (w) { g.sourceUrl = w.sources.find((u) => /^https?:/.test(u)); g.sources = [g.sourceUrl]; g.flags.push('operator-source'); log.notes.push(`Regulation ${g.id}: source taken from its water ${w.id} (operator source)`); }
}
for (const h of hazards) {
  for (const w of waters) if (w.hazardIds.includes(h.id) && !h.scope.waterIds.includes(w.id)) h.scope.waterIds.push(w.id);
  for (const id of h.scope.waterIds) if (W[id] && !W[id].hazardIds.includes(h.id)) W[id].hazardIds.push(h.id);
  for (const k of h.scope.regionKeys) if (R[k]) (R[k].hazardIds || (R[k].hazardIds = [])).push(h.id);
  for (const iso of h.scope.countries) if (C[iso]) C[iso].hazardIds.push(h.id);
}
for (const rg of regions) {
  const sp = new Set();
  for (const id of rg.waterIds) for (const s of W[id].species) sp.add(s);
  rg.speciesKeys = [...sp];
  rg.hazardIds = rg.hazardIds || [];
}

// ── Write ──
const OUT = r('src/data/africa');
fs.mkdirSync(OUT, { recursive: true });
const write = (file, name, value) => fs.writeFileSync(path.join(OUT, file), `// Generated by scripts/import-brief.mjs from BUILD_FLYGUIDE_AFRICA.md. Do not edit by hand.\nvar ${name} = ${JSON.stringify(value, null, 1)};\n`);
write('countries.js', 'AFRICA_COUNTRIES', countries);
write('regions.js', 'AFRICA_REGIONS', regions);
write('waters.js', 'AFRICA_WATERS', waters);
write('species.js', 'AFRICA_SPECIES', { species, groups: SPECIES_GROUPS, aliases: SPECIES_ALIAS });
write('rules.js', 'AFRICA_RULES_META', rules);
write('flies.js', 'AFRICA_FLIES', { flies, v19Additions: flyPatch });
write('tackle.js', 'AFRICA_TACKLE', { tackle, knots, techniques });
write('regulations.js', 'AFRICA_REGULATIONS', regulations);
write('operators.js', 'AFRICA_OPERATORS', operators);
write('hazards.js', 'AFRICA_HAZARDS', hazards);
write('sources.js', 'AFRICA_SOURCES', { sources, dataSources });
write('hatch.js', 'AFRICA_HATCH', { calendars: hatch, tigerSystems: tigerCalendars });
write('rollout.js', 'AFRICA_ROLLOUT', rollout);
fs.writeFileSync(r('src/data/africa/import-log.json'), JSON.stringify({ legacyVenues: LEGACY_VENUES, ...log }, null, 1) + '\n');
console.log(`Imported ${countries.length} countries, ${regions.length} regions, ${waters.length} waters, ${species.length} species, ${rules.length} rules, ${flies.length} flies (+${flyPatch.length} v19 additions), ${tackle.length} tackle, ${regulations.length} regulations, ${operators.length} operators, ${hazards.length} hazards, ${sources.length} sources.`);
console.log(`Not yet covered: ${log.unsourced.length}; merges: ${log.merges.length}; notes: ${log.notes.length}`);
for (const n of log.notes) console.log('  note:', n);
