// Country shapes for the Africa view: one simplified outline per country (the tap target)
// and a label anchor inside it (pole of inaccessibility of its largest polygon), with the
// inscribed radius and the horizontal span through the anchor, so the app can size each
// name to fit across its country.
//   node scripts/country-shapes.mjs   → assets/map/country-shapes.json
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import * as topojson from 'topojson-client';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/data/africa/countries.js'), 'utf8'), ctx);
const COUNTRIES = vm.runInContext('AFRICA_COUNTRIES', ctx);

const W = 256 * 128; // z7 pixels per world width, the unit of the map's border paths
const px = ([lon, lat]) => { const p = (lat * Math.PI) / 180; return [((lon + 180) / 360) * W, ((1 - Math.log(Math.tan(p) + 1 / Math.cos(p)) / Math.PI) / 2) * W]; };

// Signed distance from a point to a polygon (rings in pixels): positive inside
function pointDist(x, y, rings) {
  let inside = false, min = Infinity;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    let dx = b[0] - a[0], dy = b[1] - a[1], t = dx || dy ? ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy) : 0;
    t = Math.max(0, Math.min(1, t));
    min = Math.min(min, Math.hypot(x - (a[0] + t * dx), y - (a[1] + t * dy)));
  }
  return (inside ? 1 : -1) * min;
}
// Pole of inaccessibility (the polylabel method: cell subdivision with a best-first queue)
function polylabel(rings, precision) {
  const xs = rings[0].map((p) => p[0]), ys = rings[0].map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const cell = (x, y, s) => { const d = pointDist(x, y, rings); return { x, y, s, d, max: d + s * Math.SQRT2 }; };
  let size = Math.min(w, h) / 2, q = [];
  for (let x = x0; x < x0 + w; x += size * 2) for (let y = y0; y < y0 + h; y += size * 2) q.push(cell(x + size, y + size, size));
  let best = cell(x0 + w / 2, y0 + h / 2, 0);
  while (q.length) {
    q.sort((a, b) => b.max - a.max);
    const c = q.shift();
    if (c.d > best.d) best = c;
    if (c.max - best.d <= precision) continue;
    const s = c.s / 2;
    q.push(cell(c.x - s, c.y - s, s), cell(c.x + s, c.y - s, s), cell(c.x - s, c.y + s, s), cell(c.x + s, c.y + s, s));
  }
  return best;
}
// Interior run of the horizontal line through (x, y) that contains x
function span(x, y, rings) {
  const hits = [];
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > y) !== (b[1] > y)) hits.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
  }
  hits.sort((p, q) => p - q);
  for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i] <= x && x <= hits[i + 1]) return [hits[i], hits[i + 1]];
  return [x, x];
}
function ringPath(ring, minStep) {
  let s = '', last = null;
  ring.forEach((p, i) => {
    if (last && i < ring.length - 1 && Math.hypot(p[0] - last[0], p[1] - last[1]) < minStep) return;
    s += (last ? 'L' : 'M') + p[0].toFixed(0) + ',' + p[1].toFixed(0);
    last = p;
  });
  return s + 'Z';
}

const topo = require('world-atlas/countries-10m.json');
const byNum = Object.fromEntries(COUNTRIES.map((c) => [c.isoNum, c.iso2]));
const out = {};
for (const f of topojson.feature(topo, topo.objects.countries).features) {
  const iso = byNum[String(f.id)]; if (!iso) continue;
  const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((poly) => poly.map((ring) => ring.map(px)));
  let d = '', main = null, mainA = 0;
  for (const poly of polys) {
    const ring = poly[0];
    let A = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) A += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    A = Math.abs(A / 2);
    if (A > mainA) { mainA = A; main = poly; }
    // islands smaller than about 4 screen pixels across at the Africa view are left out of the tap shape
    if (A > 40 * 40) d += ringPath(ring, 30);
  }
  if (!d && main) d = ringPath(main[0], 6);
  const pole = polylabel(main, 2), sp = span(pole.x, pole.y, main);
  out[iso] = { d, lp: [Math.round(pole.x), Math.round(pole.y)], r: Math.round(pole.d), span: sp.map(Math.round) };
}
fs.writeFileSync(path.join(ROOT, 'assets/map/country-shapes.json'), JSON.stringify(out));
console.log(`Country shapes: ${Object.keys(out).length} countries, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
