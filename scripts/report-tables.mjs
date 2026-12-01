// Generate the data tables for REPORT.md (§26) from the data files, so they never drift.
//   node scripts/report-tables.mjs > docs/v21-tables.md
import { loadData } from './validate-data.mjs';
const D = loadData();
const out = [];
const esc = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const short = (s, n = 90) => { s = esc(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const CONF = { 'exact-reach': 'high', feature: 'medium', village: 'medium', town: 'low', estimate: 'low', tbd: '—' };

out.push('## Coordinate table: every water (§4.6, §26)\n');
out.push('Pins mark the general area of each water, not access points. Legacy venues use the §12 D6 values (estimate rows keep the v20 OpenStreetMap check); every other point is the §13 value. `estimate` pins draw a dashed ring; `tbd` waters have no pin.\n');
out.push('| Region | Water (id) | `p:[lon,lat]` | Precision | Confidence | Source |');
out.push('|---|---|---|---|---|---|');
for (const k of ['dullstroom', 'kzn', 'ec', 'cape']) for (const v of D.REGION_META[k].venues) out.push(`| ${k} | ${esc(v.name)} (\`${v.val}\`) | [${v.p.join(', ')}] | ${v.pPrecision} | ${v.pConfidence} | ${short(v.pSource, 70)} |`);
for (const w of D.AFRICA_WATERS) out.push(`| ${w.region || w.country + ' (card only)'} | ${short(w.name, 60)} (\`${w.id}\`) | ${w.p ? '[' + w.p.join(', ') + ']' : '—'} | ${w.pPrecision} | ${w.pPrecision === 'tbd' ? '—' : w.pConfidence || CONF[w.pPrecision]} | ${short(w.pSource || (w.sources || [])[0] || '', 70)} |`);

out.push('\n## Flagged catalogue records (§26)\n');
const flagged = (list, idk, name) => list.filter((x) => (x.flags || []).some((f) => ['estimate', 'tbd', 'unverified', 'conflict', 'expired'].includes(f)) || x.status === 'unverified').map((x) => `\`${x[idk]}\` (${[...new Set([...(x.flags || []).filter((f) => ['estimate', 'tbd', 'unverified', 'conflict', 'expired'].includes(f)), ...(x.status === 'unverified' ? ['unverified'] : [])])].join(', ')})`);
out.push(`**Waters** (${flagged(D.AFRICA_WATERS, 'id').length}): ` + flagged(D.AFRICA_WATERS, 'id').join(' · ') + '\n');
out.push(`**Regulations** (${flagged(D.AFRICA_REGULATIONS, 'id').length}): ` + flagged(D.AFRICA_REGULATIONS, 'id').join(' · ') + '\n');
out.push(`**Operators** (${flagged(D.AFRICA_OPERATORS, 'id').length}): ` + flagged(D.AFRICA_OPERATORS, 'id').join(' · ') + '\n');

out.push('\n## Rules to re-verify (§16.2 rule 10)\n');
out.push('| Regulation | Flags | Source |');
out.push('|---|---|---|');
for (const g of D.AFRICA_REGULATIONS.filter((g) => g.flags.some((f) => ['expired', 'draft', 'conflict', 'nodata'].includes(f)))) out.push(`| \`${g.id}\` | ${g.flags.filter((f) => ['expired', 'draft', 'conflict', 'nodata'].includes(f)).join(', ')} | ${short(g.sourceUrl || (g.sources || [])[0] || 'research gap', 80)} |`);

out.push('\n## Advisories to re-check before release (§17.3 rule 10)\n');
out.push('| Hazard | Severity | Scope | Source date | Source |');
out.push('|---|---|---|---|---|');
for (const h of D.AFRICA_HAZARDS.filter((h) => h.kind === 'advisory')) out.push(`| \`${h.id}\`${(h.flags || []).includes('aggregator') || (h.flags || []).includes('secondary') ? ' (verify on gov.uk)' : ''} | ${h.severity} | ${short([h.scope.countries.join(', '), ...(h.scope.regionKeys || [])].filter(Boolean).join(' · '), 50)} | ${esc(h.sourceDate || '—')} | ${short(h.source || '—', 70)} |`);
console.log(out.join('\n'));
