// Apply the §12 content corrections (src/data/corrections.js) to the v19 extraction.
//
//   node scripts/apply-corrections.mjs
//
// Reads src/data/v19/*.js (exact v19 extraction, never edited), applies every patch
// and writes the corrected src/data/*.js the app is built from, plus
// src/data/corrections.applied.json with each patch's before and after values.
// A patch whose `old` value does not match, or matches more than one place, stops
// the run (brief §24). Consistency scans (mode "scan") log zero hits instead.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ser } from './lib/ser.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const r = (p) => path.join(ROOT, p);
const V19 = r('src/data/v19');

// ── Load the v19 data ──
const files = {}; // file -> { names, ctx, src }
for (const f of fs.readdirSync(V19).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(V19, f), 'utf8');
  const names = [...src.matchAll(/^var ([A-Z_][A-Z0-9_]*) = /gm)].map((m) => m[1]);
  const ctx = vm.createContext({});
  vm.runInContext(src, ctx);
  files[f] = { names, ctx, src };
}
const globals = {};
for (const [f, d] of Object.entries(files)) for (const n of d.names) globals[n] = { file: f, ctx: d.ctx };
let knowledgeSrc = files['knowledge.js'].src;

const C = vm.createContext({});
vm.runInContext(fs.readFileSync(r('src/data/corrections.js'), 'utf8'), C);
const CORRECTIONS = C.CORRECTIONS;

// ── Matching helpers (§12: whitespace normalised; – — - are the same character) ──
const norm = (s) => String(s).replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
const count = (hay, needle) => { let n = 0, i = 0; for (;;) { i = hay.indexOf(needle, i); if (i < 0) return n; n++; i += needle.length || 1; } };
// Find `needle` in `hay` with the normalisation rules; return the exact original substring
function locate(hay, needle) {
  const nh = hay.replace(/[–—]/g, '-'), nn = needle.replace(/[–—]/g, '-');
  const hits = count(nh, nn);
  if (hits !== 1) return { hits };
  const i = nh.indexOf(nn);
  return { hits, start: i, end: i + nn.length };
}

// Resolve a target path to a list of { holder, key, label }
function resolve(target) {
  const m = /^([A-Z_]+)(.*)$/.exec(target);
  const g = globals[m[1]];
  if (!g) throw new Error('Unknown global in ' + target);
  let nodes = [{ holder: g.ctx, key: m[1], label: m[1] }];
  const re = /\.(\*|[A-Za-z_$][\w$]*)|\[(\d+)\]|\{([^}]+)\}/g;
  let t;
  while ((t = re.exec(m[2]))) {
    const next = [];
    for (const n of nodes) {
      const v = n.holder[n.key];
      if (t[1] === '*') { for (const k of Object.keys(v)) next.push({ holder: v, key: k, label: n.label + '.' + k }); }
      else if (t[1]) { if (v && t[1] in v) next.push({ holder: v, key: t[1], label: n.label + '.' + t[1] }); }
      else if (t[2]) { if (v && t[2] in v) next.push({ holder: v, key: Number(t[2]), label: n.label + '[' + t[2] + ']' }); }
      else {
        const hits = v.map((x, i) => [x, i]).filter(([x]) => x && norm(x.name) === norm(t[3]));
        if (hits.length !== 1) throw new Error(`${target}: ${hits.length} elements named "${t[3]}"`);
        next.push({ holder: v, key: hits[0][1], label: n.label + '{' + t[3] + '}' });
      }
    }
    nodes = next;
  }
  return nodes;
}

// ── POPIA notice text, generated from the storage keys the app code uses ──
const STORAGE_PURPOSE = {
  fg_user: ['Your name, email, plan and trial dates for the signed-in account', 'Required to sign in'],
  fg_users: ['Accounts created in this browser (name, email, encoded password, plan)', 'Required to create an account'],
  fg_session: ['Whether you are signed in for this visit', 'Required to stay signed in'],
  fg_last_email: ['The last email used to sign in, to pre-fill the form', 'Optional'],
  fg_notif_seen: ['Which alerts you have read', 'Optional'],
  fg_region: ['Your last region', 'Optional'],
  fg_country: ['Your last country on the map', 'Optional'],
  fg_phase_seen: ['Whether you have read the What\'s new sheet', 'Optional'],
  fg_permits: ['Permit and licence photos, names, issuers and expiry dates you save', 'Optional (Pro)'],
  fg_consent: ['When you read this notice, and its version', 'Required to create an account'],
  fg_theme: ['Your light or dark mode choice', 'Optional'],
  flyguide_log: ['Catch log sessions: dates, waters, fish, flies, weather and notes', 'Optional (Pro)']
};
function popiaText() {
  const used = new Set();
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) return walk(p);
    if (!/\.(js|html)$/.test(p)) return;
    for (const m of fs.readFileSync(p, 'utf8').matchAll(/['"]((?:fg_[a-z_]+)|flyguide_log)['"]/g)) used.add(m[1]);
  });
  for (const d of ['src/js', 'src/config']) if (fs.existsSync(r(d))) walk(r(d));
  const unknown = [...used].filter((k) => !STORAGE_PURPOSE[k]);
  if (unknown.length) throw new Error('Storage keys with no POPIA purpose: ' + unknown.join(', '));
  const list = [...used].sort().map((k) => `<strong>${k}</strong>: ${STORAGE_PURPOSE[k][0]} (${STORAGE_PURPOSE[k][1]})`).join('<br/>');
  return 'Draft, pending legal review. {OWNER: responsible party name} ("we") of {OWNER: address} collects the information listed below directly from you when you create an account or subscribe. In this version everything is stored in this browser only:<br/><br/>' + list +
    '<br/><br/>If you do not supply required information we cannot create your account or process your subscription. We share information only with these service providers, some of which are outside South Africa: Open-Meteo (Switzerland; your approximate location, only when you load live weather); Anthropic (United States; your chat messages, only when chat is enabled); the payment provider when payments go live (Paystack by default; {OWNER: confirm country}). {OWNER: confirm this list.} You can view, correct or delete your information in Account, and you can object to processing. You may complain to the Information Regulator: {OWNER: current contact details}. Our Information Officer is {OWNER: name, email}.';
}

// ── Apply ──
const applied = [];
const stops = [];
const show = (v) => (typeof v === 'string' ? v : JSON.stringify(v));
for (const c of CORRECTIONS) {
  const rec = { id: c.id, target: c.target, field: c.field || null, mode: c.mode, source: c.source, soften: !!c.soften, changes: [] };
  try {
    if (c.target === '@knowledge') {
      const needle = c.old;
      const hits = typeof needle === 'string' ? count(knowledgeSrc.replace(/[–—]/g, '-'), needle.replace(/[–—]/g, '-')) : (knowledgeSrc.match(new RegExp(needle, 'g')) || []).length;
      if (hits) {
        const before = knowledgeSrc;
        if (typeof needle === 'string') {
          let out = '', rest = knowledgeSrc;
          for (;;) { const loc = locate(rest, needle); if (loc.hits === 0) break; if (loc.hits > 1) { const i = rest.replace(/[–—]/g, '-').indexOf(needle.replace(/[–—]/g, '-')); out += rest.slice(0, i) + c.new; rest = rest.slice(i + needle.length); continue; } out += rest.slice(0, loc.start) + c.new; rest = rest.slice(loc.end); }
          knowledgeSrc = out + rest;
        } else knowledgeSrc = knowledgeSrc.replace(new RegExp(needle, 'g'), c.new);
        rec.changes.push({ path: 'buildKnowledgeBase (Learn)', before: show(needle), after: c.new, hits });
        if (before === knowledgeSrc) throw new Error('no change');
      }
      rec.result = hits ? 'applied' : 'no match';
      applied.push(rec);
      continue;
    }
    const nodes = resolve(c.target);
    if (!nodes.length) {
      if (c.mode === 'scan') { rec.result = 'no match'; applied.push(rec); continue; }
      throw new Error('target not found');
    }
    for (const n of nodes) {
      const obj = n.holder[n.key];
      if (c.mode === 'push') {
        let item = c.new;
        if (item && item.t === '@popia') item = { ...item, t: popiaText() };
        obj.push(item);
        rec.changes.push({ path: n.label, before: null, after: show(item) });
        continue;
      }
      if (c.mode === 'set') { obj[c.field] = c.new; rec.changes.push({ path: n.label + '.' + c.field, before: null, after: show(c.new) }); continue; }
      const holder = c.field ? obj : n.holder, key = c.field || n.key;
      const label = c.field ? n.label + '.' + c.field : n.label;
      const cur = holder[key];
      if (typeof cur !== 'string') throw new Error(label + ' is not text');
      let next;
      if (c.mode === 'exact') {
        if (norm(cur) !== norm(c.old)) throw new Error(`${label}: old value does not match.\n    have: ${cur}\n    want: ${c.old}`);
        next = c.new;
      } else if (c.mode === 'match') {
        const loc = locate(cur, c.old);
        if (loc.hits !== 1) throw new Error(`${label}: substring matched ${loc.hits} times: ${c.old}`);
        next = cur.slice(0, loc.start) + c.new + cur.slice(loc.end);
      } else if (c.mode === 'append') {
        if (c.old !== undefined && norm(cur) !== norm(c.old)) throw new Error(`${label}: old value does not match: ${cur}`);
        next = cur + c.new;
      } else if (c.mode === 'prepend') next = c.new + cur;
      else if (c.mode === 'scan') {
        if (c.exactValue) next = norm(cur) === norm(c.old) ? c.new : cur;
        else if (typeof c.old === 'string') next = cur.split(c.old).join(c.new);
        else next = c.old.test(cur) ? cur.replace(c.old, c.new) : cur;
        if (next === cur) continue;
      } else throw new Error('Unknown mode ' + c.mode);
      holder[key] = next;
      rec.changes.push({ path: label, before: cur, after: next });
    }
    if (c.mode === 'scan' && !rec.changes.length) rec.result = 'no match (already corrected or not present)';
    else rec.result = 'applied';
    applied.push(rec);
  } catch (e) {
    stops.push(`${c.id} ${c.target}${c.field ? '.' + c.field : ''}: ${e.message}`);
  }
}
if (stops.length) {
  console.error('STOP (brief §24): these corrections did not match the extracted v19 data:\n' + stops.map((s) => '  - ' + s).join('\n'));
  process.exit(1);
}

// ── Write the corrected data ──
const HEADER = (names) => `// Generated by scripts/apply-corrections.mjs from src/data/v19 (exact v19 extraction) with the §12 corrections applied.\n// Do not edit by hand: change src/data/corrections.js and rerun npm run corrections.\n// Contains: ${names.join(', ')}\n`;
for (const [f, d] of Object.entries(files)) {
  let out;
  if (f === 'knowledge.js') out = knowledgeSrc.replace(/^\/\/ Generated by scripts\/extract-v19\.mjs[^\n]*\n/, '// Generated by scripts/apply-corrections.mjs from src/data/v19/knowledge.js with the §12 corrections applied. Do not edit by hand.\n');
  else { out = HEADER(d.names); for (const n of d.names) out += '\nvar ' + n + ' = ' + ser(d.ctx[n]) + ';\n'; }
  fs.writeFileSync(r('src/data/' + f), out);
}
const summary = {
  generated: 'scripts/apply-corrections.mjs',
  note: 'D5.1 (plan footer "Cancel anytime · Secure card payment") is applied in src/index.html; prices come from src/config/pricing.js (OD-1, OD-3).',
  patches: applied
};
fs.writeFileSync(r('src/data/corrections.applied.json'), JSON.stringify(summary, null, 2) + '\n');
const nChanges = applied.reduce((a, x) => a + x.changes.length, 0);
console.log(`Applied ${applied.length} correction rows (${nChanges} value changes).`);
for (const a of applied.filter((x) => x.result !== 'applied')) console.log(`  ${a.id} ${a.target}${a.field ? '.' + a.field : ''}: ${a.result}`);
