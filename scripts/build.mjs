// Build dist/FlyGuide_v21*.html: one self-contained file per phase.
// Inlines CSS, the icon sprite, all data, the map imagery and hero photos (as
// data: URIs) and the app script. The only external requests are Google Fonts,
// Chart.js on cdnjs and the live runtime APIs (Open-Meteo, Wikipedia, Anthropic).
//
//   npm run build                  the app: all of Africa → dist/FlyGuide_v21.html (+ .artifact.html)
//   npm run build -- --phase=1     South Africa launch build → dist/FlyGuide_v21_phase1.html
//   npm run build -- --phase=2     southern Africa launch build → dist/FlyGuide_v21_phase2.html
//   npm run build -- --all         all three phases
//   npm run build -- --dev         readable output
//   npm run build:proto            Proto-FlyGuide, the decluttered prototype → dist/Proto-FlyGuide.html (src/proto)
// Before bundling it applies the §12 corrections, re-imports the brief and validates the data.
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { contourDataUri } from './contours.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const r = (p) => path.join(ROOT, p);
const read = (p) => fs.readFileSync(r(p), 'utf8');
const DEV = process.argv.includes('--dev');
// One app: the default build carries all of Africa (phase 3). Phases 1 and 2 remain as staged launch builds (§21).
// The prototype is the full app (phase 3 data and engine) in another shell: src/proto
const PROTO = process.argv.includes('--proto');
const phaseArg = (process.argv.find((a) => a.startsWith('--phase=')) || '--phase=3').split('=')[1];
const PHASES = PROTO ? [3] : process.argv.includes('--all') ? [1, 2, 3] : [Number(phaseArg)];
if (!PHASES.every((p) => [1, 2, 3].includes(p))) throw new Error('--phase must be 1, 2 or 3');
const OUT_NAME = (p) => PROTO ? 'dist/Proto-FlyGuide.html' : p === 3 ? 'dist/FlyGuide_v21.html' : `dist/FlyGuide_v21_phase${p}.html`;
const BUILD_DATE = new Date().toISOString().slice(0, 10);

// ── Data pipeline: corrections → brief import → validation (fails the build on any error) ──
if (!process.argv.includes('--skip-data')) {
  for (const s of ['apply-corrections.mjs', 'import-brief.mjs', 'validate-data.mjs']) execFileSync(process.execPath, [r('scripts/' + s)], { stdio: ['ignore', 'pipe', 'inherit'] });
}

// ── Icons: Phosphor (regular) sprite + the custom FlyGuide fly/hook mark ──
const PHOSPHOR = {
  map: 'map-trifold', target: 'target', book: 'book-open', notebook: 'notebook', grid: 'squares-four', bell: 'bell',
  caret: 'caret-down', back: 'arrow-left', arrow: 'arrow-right', plus: 'plus', minus: 'minus', x: 'x', lock: 'lock',
  pin: 'map-pin', cloud: 'cloud-sun', moon: 'moon', water: 'waves', gauge: 'gauge', sun: 'sun', link: 'link',
  ruler: 'ruler', chart: 'chart-bar', chat: 'chat-circle', calendar: 'calendar-blank', info: 'info', bolt: 'lightning',
  scroll: 'scroll', fish: 'fish', print: 'printer', crosshair: 'crosshair', warning: 'warning', globe: 'globe-hemisphere-east', camera: 'camera', trash: 'trash', check: 'check', user: 'user-circle', sidebar: 'sidebar-simple', sparkle: 'sparkle', shield: 'shield-check', search: 'magnifying-glass'
};
function sprite() {
  let s = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>\n';
  for (const [id, name] of Object.entries(PHOSPHOR)) {
    const svg = fs.readFileSync(r(`node_modules/@phosphor-icons/core/assets/regular/${name}.svg`), 'utf8');
    const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    s += `<symbol id="i-${id}" viewBox="0 0 256 256" fill="currentColor">${inner}</symbol>\n`;
  }
  // Brand mark (custom, kept from v19)
  s += '<symbol id="i-fly" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 3.5v9.5a4 4 0 0 1-8 0v-1.5"/><path d="M6.5 11.5 5 13.5"/><path d="M14.5 6.5c2.5-2.5 5.5-2.5 6-1.5s-1.5 3.5-6 4"/><path d="M14.5 9.5c-2-3-5-4-6-3s.5 3.5 6 3"/></g></symbol>\n';
  return s + '</defs></svg>';
}

// ── Generated data: hero photos and map ──
const dataUri = (file, mime) => `data:${mime};base64,` + fs.readFileSync(r(file)).toString('base64');
const HERO = ['dullstroom', 'kzn', 'ec', 'cape'];
// Images travel as inert base64 blocks after the app script (see imgBlocks), never inside the JavaScript:
// the engine only tokenises them, and the app turns each into a Blob URL the first time it is shown.
const heroJs = 'var REGION_HERO_IMAGES = imgStore(' + JSON.stringify(Object.fromEntries(HERO.map((k) => [k, 'hero-' + k]))) + ');\n';
// Fly photos: key → [image, what it shows if not the exact fly]; image → [photographer, licence, source page]
const CREDITS = JSON.parse(read('assets/flies/credits.json'));
const photosJs = `var FLY_PHOTOS = ${JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(read('src/data/fly-photos.json'))).filter(([k]) => k[0] !== '_').map(([k, v]) => [k, ['fly-' + CREDITS[v.file].img, v.shows || '']])))};
var FLY_PHOTO_CREDITS = ${JSON.stringify(Object.fromEntries(Object.values(CREDITS).map((c) => ['fly-' + c.img, [c.by, c.licence, c.page]])))};\n`;
const b64 = (file) => fs.readFileSync(r(file)).toString('base64');

// ── App script, in load order ──
const ORDER = [
  'src/js/core/img-store.js', 'src/data/config.js', '@features', 'src/config/pricing.js', 'src/config/payment.js', 'src/config/rollout.js',
  'src/data/regions.js', 'src/data/rigs.js', 'src/data/weather.js', 'src/data/chat.js',
  '@photos', 'src/data/legal.js', 'src/data/notifications.js', 'src/data/knowledge.js', 'src/data/geo.js',
  '@africa', 'src/data/africa/closures.js', 'src/data/africa/rule-logic.js',
  '@hero', '@map',
  'src/js/core/state.js', 'src/js/core/a11y.js', 'src/js/core/images.js', 'src/js/core/tides.js', 'src/js/core/catalog.js', 'src/js/core/gates.js',
  'src/js/core/scoring-generic.js', 'src/js/core/scoring.js', 'src/js/core/weather.js', 'src/js/core/tools.js',
  'src/js/core/log.js', 'src/js/core/payments/index.js', 'src/js/core/payments/simulate.js', 'src/js/core/payments/paystack.js',
  'src/js/core/payments/payfast.js', 'src/js/core/payments/stripe.js', 'src/js/core/auth.js', 'src/js/core/chat.js', 'src/js/core/knowledge.js',
  'src/js/ui/sheets.js', 'src/js/ui/nav.js', 'src/js/ui/hero.js', 'src/js/ui/advisory-banner.js', 'src/js/ui/rules-card.js',
  'src/js/ui/water-card.js', 'src/js/ui/tackle-card.js', 'src/js/ui/operator-card.js', 'src/js/ui/country-list.js', 'src/js/ui/map.js', 'src/js/ui/find.js', 'src/js/ui/rules.js', 'src/js/ui/permit-wallet.js',
  'src/js/ui/consent.js', 'src/js/ui/my-data.js', 'src/js/ui/whats-new.js', 'src/js/ui/theme.js', 'src/js/ui/init.js'
];
if (PROTO) ORDER.splice(ORDER.indexOf('src/js/ui/init.js'), 0, 'src/proto/proto.js');
// Build-time inputs that are not part of the bundle
const BUILD_ONLY = new Set(['src/data/wiki.js', 'src/data/corrections.js']);
// Every src/js and src/config file must be listed, so nothing is silently left out
const listed = new Set(ORDER.filter((f) => !f.startsWith('@')));
for (const dir of ['src/js/core', 'src/js/core/payments', 'src/js/ui', 'src/data', 'src/config']) for (const f of fs.readdirSync(r(dir))) if (f.endsWith('.js') && !listed.has(`${dir}/${f}`) && !BUILD_ONLY.has(`${dir}/${f}`)) throw new Error('Not in build order: ' + dir + '/' + f);

// Africa data, filtered to the phase (the rollout wave filter runs in the app)
const AFRICA_FILES = ['countries', 'regions', 'waters', 'species', 'rules', 'flies', 'tackle', 'regulations', 'operators', 'hazards', 'sources', 'hatch', 'rollout'];
function africaFor(P) {
  const ctx = vm.createContext({});
  for (const f of AFRICA_FILES) vm.runInContext(read(`src/data/africa/${f}.js`), ctx);
  const C = ctx.AFRICA_COUNTRIES, cPhase = Object.fromEntries(C.map((c) => [c.iso2, c.phase]));
  const inPhase = (iso) => (cPhase[iso] || 9) <= P;
  const regions = ctx.AFRICA_REGIONS.filter((x) => x.phase <= P && inPhase(x.country));
  const rk = new Set(regions.map((x) => x.key));
  const waters = ctx.AFRICA_WATERS.filter((w) => (w.region ? rk.has(w.region) : inPhase(w.country)));
  const wk = new Set(waters.map((w) => w.id));
  for (const x of regions) x.waterIds = x.waterIds.filter((id) => wk.has(id));
  const regulations = ctx.AFRICA_REGULATIONS.filter((g) => inPhase(g.jurisdiction.country));
  const hazards = ctx.AFRICA_HAZARDS.filter((h) => (h.scope.countries.length ? h.scope.countries.some(inPhase) : h.scope.waterIds.some((id) => wk.has(id))));
  const operators = ctx.AFRICA_OPERATORS.filter((o) => o.waterIds.some((id) => wk.has(id)) || o.regionIds.some((k) => rk.has(k)) || (o.countries.length && o.countries.some(inPhase)));
  // phase-1 builds carry only the countries they can show; later phases carry all
  const countries = C.filter((c) => inPhase(c.iso2));
  // Ship only what this phase uses: species named by its waters, flies, rules or regulations
  const used = new Set();
  waters.forEach((w) => w.species.forEach((s) => used.add(s)));
  ctx.AFRICA_FLIES.flies.forEach((f) => f.species.forEach((s) => used.add(s)));
  const groupOf = {}; ctx.AFRICA_SPECIES.species.forEach((s) => (s.group || []).forEach((m) => { groupOf[m] = s.key; }));
  [...used].forEach((s) => { if (groupOf[s]) used.add(groupOf[s]); });
  const held = new Set(); waters.forEach((w) => w.species.forEach((x) => held.add(x)));
  const species = { ...ctx.AFRICA_SPECIES, species: ctx.AFRICA_SPECIES.species.filter((s) => used.has(s.key) || (s.group || []).some((m) => used.has(m)))
    .map((s) => held.has(s.key) || (s.group || []).some((m) => held.has(m)) ? s : { key: s.key, common: s.common, sci: s.sci, status: s.status, legal: [], flags: [...new Set([...(s.flags || []), 'no-profile'])], group: s.group, generic: s.generic, sources: [] }) };
  const rulesMeta = ctx.AFRICA_RULES_META.map((r) => ({ id: r.id, group: r.group, evidence: r.evidence, legacy: r.legacy, source: r.source, note: r.note, speciesText: r.speciesText, condition: r.condition }));
  // tackle for the species this build carries
  const inWaters = new Set(); waters.forEach((w) => w.species.forEach((s) => { inWaters.add(s); (ctx.AFRICA_SPECIES.species.find((x) => x.key === s) || {}).group?.forEach((m) => inWaters.add(m)); }));
  const tackle = { tackle: ctx.AFRICA_TACKLE.tackle.filter((t) => t.species.some((s) => inWaters.has(s))), knots: P === 1 ? [] : ctx.AFRICA_TACKLE.knots, techniques: ctx.AFRICA_TACKLE.techniques.filter((x) => [...inWaters].some((s) => s === x.species || x.species.toLowerCase().includes(s.replace(/_/g, ' ')))) };
  const hatch = { calendars: ctx.AFRICA_HATCH.calendars.filter((t) => /^14\.3[a-d]/.test(t.section)), tigerSystems: P === 1 ? [] : ctx.AFRICA_HATCH.tigerSystems };
  // the source registry: only ids this build cites (species, tackle, rules, flies)
  const cited = new Set();
  [...species.species, ...tackle.tackle, ...ctx.AFRICA_FLIES.flies].forEach((x) => (x.sources || []).forEach((id) => cited.add(id)));
  ctx.AFRICA_RULES_META.forEach((r) => r.source.forEach((id) => cited.add(id)));
  const sources = { sources: ctx.AFRICA_SOURCES.sources.filter((x) => cited.has(x.id)), dataSources: [] };
  const out = {
    AFRICA_COUNTRIES: countries, AFRICA_REGIONS: regions, AFRICA_WATERS: waters, AFRICA_SPECIES: species, AFRICA_RULES_META: rulesMeta,
    AFRICA_FLIES: ctx.AFRICA_FLIES, AFRICA_TACKLE: tackle, AFRICA_REGULATIONS: regulations, AFRICA_OPERATORS: operators, AFRICA_HAZARDS: hazards,
    AFRICA_SOURCES: sources, AFRICA_HATCH: hatch, AFRICA_ROLLOUT: P === 1 ? [] : ctx.AFRICA_ROLLOUT
  };
  const js = Object.entries(out).map(([k, v]) => `var ${k} = JSON.parse(${JSON.stringify(JSON.stringify(v))});`).join('\n') + '\n';
  return { js, bytes: Object.values(out).reduce((a, v) => a + Buffer.byteLength(JSON.stringify(v)), 0) };
}
const ALL_ISO = (() => { const ctx = vm.createContext({}); vm.runInContext(read('src/data/africa/countries.js'), ctx); return ctx.AFRICA_COUNTRIES; })();
// Other spellings that appear in the catalogue text
const ALIASES = { CD: ['DRC', 'Congo'], CG: ['Congo'], CF: ['Central African Republic'], SZ: ['Swaziland'], MU: ['St Brandon'], ST: ['São Tomé', 'Principe', 'Príncipe'], CI: ["Ivory Coast"], GM: ['Gambia'], EH: ['Dakhla'], MZ: ['Moçambique'] };
const ROLLOUT_FOR = {
  1: { wave: 1, show: ['ZA'] },
  2: { wave: 2, show: ['ZA', 'LS', 'NA', 'BW', 'ZW', 'ZM'] },
  // Phase 3 is built and tested with every researched country visible; ship it with the wave-3 list when launching (§21)
  3: { wave: 3, show: ALL_ISO.map((c) => c.iso2), launchShow: ['ZA', 'LS', 'NA', 'BW', 'ZW', 'ZM', 'SC', 'MU', 'KE', 'TZ'] }
};
const manifest = JSON.parse(read('assets/map/manifest.json'));
async function buildPhase(P) {
const OUT = r(OUT_NAME(P));
const images = manifest.images.filter((i) => i.phase <= P);

const borders = JSON.parse(read('assets/map/borders.json'));
const shapesAll = JSON.parse(read('assets/map/country-shapes.json'));
const shapes = Object.fromEntries(Object.entries(shapesAll).filter(([iso]) => ROLLOUT_FOR[P].show.includes(iso)));
const country = manifest.images.find((i) => i.id === 'country');
const W7 = 256 * 128;
const MAP_DATA = {
  origin: { x: Math.round(country.bounds.x0 * W7), y: Math.round(country.bounds.y0 * W7) },
  sea: manifest.ocean,
  attribution: manifest.attribution,
  images: images.map((i) => ({ id: i.id, region: i.region, kind: i.kind, phase: i.phase, z: i.z, bounds: i.bounds, px: i.px, ref: 'map-' + i.id })),
  borders: { saLand: borders.saLand, enclave: borders.enclave, others: borders.others, coast: borders.coast, africa: borders.africa, africaCoast: borders.africaCoast, centroids: borders.centroids, shapes }
};
// Large data reads faster through JSON.parse than as an object literal
const jsonVar = (name, v) => `var ${name} = JSON.parse(${JSON.stringify(JSON.stringify(v))});`;
const mapJs = jsonVar('MAP_DATA', MAP_DATA) + '\n';
const imgBlocks = [
  ...HERO.map((k) => ['hero-' + k, `assets/hero/${k}.webp`]),
  ...Object.values(CREDITS).map((c) => ['fly-' + c.img, `assets/flies/${P === 1 ? 'small/' : ''}${c.img}.webp`]),
  ...images.map((i) => ['map-' + i.id, 'assets/map/' + i.file])
].map(([id, file]) => `<script type="text/plain" data-img="${id}" data-mime="image/${file.split('.').pop()}">${b64(file)}</script>`).join('\n');

const africa = africaFor(P);
const NAMES = ALL_ISO.map((c) => ({ iso: c.iso2, phase: c.phase, names: [c.name.replace(/ \(.*\)$/, '').replace(/ & /, ' and '), ...(ALIASES[c.iso2] || [])] }));
const featuresJs = `var COUNTRY_NAMES = ${JSON.stringify(NAMES)};\nvar PHASE = ${P};\nvar BUILD_DATE = '${BUILD_DATE}';\nvar FEATURE = ${JSON.stringify({ africaView: true, homeLevel: P === 1 ? 'country' : 'africa', saltwater: true, whatsNew: true, permitWallet: true, ...(PROTO ? { proto: true, mapFull: true } : {}) })};\nvar ROLLOUT_DEFAULT = ${JSON.stringify(ROLLOUT_FOR[P])};\n`;
let app = '';
for (const f of ORDER) {
  const code = f === '@hero' ? heroJs : f === '@photos' ? photosJs : f === '@map' ? mapJs : f === '@africa' ? africa.js : f === '@features' ? featuresJs : read(f);
  app += `\n/* ${f} */\n` + code + '\n';
}
const appOut = (await esbuild.transform(app, { loader: 'js', target: 'es2019', minify: !DEV, legalComments: 'none', charset: 'utf8' })).code;
// Top-level names must survive minification: inline onclick handlers call them
for (const name of ['go', 'mapRegion', 'selectVenue', 'handleLogin', 'handleSignup', 'saveEntry', 'sendChat', 'recommend', 'fishHere', 'showLegal']) {
  if (!new RegExp('function ' + name + '\\(').test(appOut)) throw new Error('Minifier renamed global function ' + name);
}
const shim = (await esbuild.transform(read('src/js/storage-shim.js'), { loader: 'js', target: 'es2019', minify: !DEV })).code;
// Topographic contour texture, generated (see scripts/contours.mjs) and used as a CSS mask
// --topo is a larger sheet for the page background, so lines stay fine on wide screens
const contourCss = ':root{--contours:url("' + contourDataUri({ seed: 11 }) + '");--topo:url("' + contourDataUri({ w: 1600, h: 1000, seed: 23, nx: 120, ny: 76, count: 30, hillCount: 28 }) + '")}\n';
const css = (await esbuild.transform(contourCss + read('src/styles.css') + (PROTO ? read('src/proto/proto.css') : ''), { loader: 'css', minify: !DEV, target: ['chrome100', 'safari15', 'firefox100'] })).code;

const safeScript = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const headScripts =
  '<script>' + safeScript(shim.trim()) + '</script>';   // Chart.js loads on demand when Stats opens (log.js)

let html = read('src/index.html');
if (PROTO) {
  // The prototype's shell pulls every unchanged screen from src/index.html by its section
  // comment, so forms, sheets and legal text stay in step with the app.
  const src = html, section = (name) => {
    const from = src.indexOf(`<!-- ═══ ${name} ═══ -->`);
    if (from < 0) throw new Error('Prototype: no section ' + name);
    const next = src.indexOf('<!-- ═══', from + 10), end = next < 0 ? src.indexOf('<!--BUILD:app-script-->') : next;
    return src.slice(from, end).replace(/<footer[\s\S]*?<\/footer>\s*<\/div>\s*<\/main>/, '').trim();
  };
  html = read('src/proto/index.html').replace('<!--FROM:head-->', () => src.slice(src.indexOf('<meta charset'), src.indexOf('</head>')).trim())
    .replace(/<!--FROM:([A-Z ]+)-->/g, (_, name) => section(name));
  const swap = (a, b) => { if (!html.includes(a)) throw new Error('Prototype: text not found: ' + a); html = html.replace(a, b); };
  swap('</svg></span><span>FlyGuide</span></div>', '</svg></span><span>Proto-FlyGuide</span></div>');
  swap('Four regions. One guide in your pocket.', 'Fly fishing across Africa, in one guide.');
  swap("Fly picks weighted to today's water, local venue notes and hatch calendars for Dullstroom, the Drakensberg, the Eastern Cape Highlands and the Cape streams.", 'See the waters, the rules and the right fly for today. Sign in for every region, or look around Dullstroom first.');
  html = html.replace(/content="FlyGuide"\/>/, 'content="Proto-FlyGuide"/>');
}
// Title and meta follow the phase (§10)
const TITLE = PROTO ? 'Proto-FlyGuide' : P === 1 ? 'FlyGuide · South African fly fishing guide' : 'FlyGuide · African fly fishing guide';
const DESC = P === 1 ? 'Condition weighted fly recommendations, venue guides, hatch calendars, rules and a satellite map for South Africa\'s trout, yellowfish, tigerfish and estuary waters.' : 'Condition weighted fly recommendations, rules and a satellite map for fly fishing across Africa: trout, yellowfish, tigerfish and saltwater flats.';
html = html.replace(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>`)
  .replace(/<meta name="description" content="[^"]*"\/>/, `<meta name="description" content="${DESC}"/>`)
  .replace(/<meta property="og:title" content="[^"]*"\/>/, `<meta property="og:title" content="${TITLE}"/>`)
  .replace(/<meta property="og:description" content="[^"]*"\/>/, `<meta property="og:description" content="${P === 1 ? 'Pick the right fly before you reach the water. South Africa\'s fly waters, one guide.' : 'Pick the right fly before you reach the water. Africa\'s fly waters, one guide.'}"/>`);
// Markup that only later phases show
if (P === 1) html = html.replace(/<li data-phase-min="2">[^<]*<\/li>/g, '');
const put = (marker, content) => {
  if (!html.includes(marker)) throw new Error('Missing marker ' + marker);
  html = html.split(marker).join(content);
};
put('<!--BUILD:head-scripts-->', headScripts);
put('<!--BUILD:styles-->', css.trim());
put('<!--BUILD:icons-->', sprite());
// Decorative icons beside visible text are hidden from screen readers
html = html.replace(/<svg>(<use href="#i-[a-z]+"\/>)<\/svg>/g, '<svg aria-hidden="true" focusable="false">$1</svg>');
put('<!--BUILD:app-script-->', '<script>' + safeScript(appOut) + '</script>\n' + imgBlocks);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html);
let ART = null;
{

// claude.ai artifact variant: the platform wraps the page in its own document
// skeleton (doctype, html, head, body and a viewport meta with viewport-fit=cover),
// so this copy leaves those out and names the page by the product.
ART = r(OUT_NAME(P).replace(/\.html$/, '.artifact.html'));
let art = html
  .replace(/^<!DOCTYPE html>\s*/i, '')
  .replace(/<html[^>]*>\s*/i, '').replace(/<\/html>\s*$/i, '')
  .replace(/<head>\s*/i, '').replace(/<\/head>\s*/i, '')
  .replace(/<body[^>]*>\s*/i, '').replace(/<\/body>\s*/i, '')
  .replace(/<meta charset="UTF-8"\/>\s*/i, '')
  .replace(/<meta name="viewport"[^>]*>\s*/i, '')
  .replace(/<title>[^<]*<\/title>/i, '<title>' + (PROTO ? 'Proto-FlyGuide' : P === 3 ? 'FlyGuide' : P === 2 ? 'FlyGuide Southern Africa' : 'FlyGuide South Africa') + '</title>\n'
    + '<meta name="claude:search" content="A fly fishing guide app on a satellite map: pick a country and region, see its waters, and get fly recommendations for the day. Search for a fish or a place to fly the map there. It also has a fly box, hatch calendars, rules and permits, and a catch log. Similar to an angling atlas or trip planner.">\n'
    + '<script>document.documentElement.lang="en-ZA"' + (PROTO ? ';document.body&&document.body.classList.add("proto")' : '') + '</script>');
for (const t of ['<html', '<head>', '<body', 'name="viewport"']) if (art.toLowerCase().includes(t.toLowerCase())) throw new Error('Artifact variant still contains ' + t);
fs.writeFileSync(ART, art);
}

// ── Budget (§3) ──
const size = Buffer.byteLength(html);
const imagery = images.reduce((a, i) => a + i.bytes, 0);
const limits = P === 1 ? { htmlBytes: 4.3 * 1024 * 1024, mapImageryRawBytes: 2.8 * 1024 * 1024, dataBytes: 250 * 1024 } : { htmlBytes: 6 * 1024 * 1024, mapImageryRawBytes: 4.2 * 1024 * 1024, dataBytes: Infinity };
const report = {
  phase: P, file: path.relative(ROOT, OUT), artifact: ART ? path.relative(ROOT, ART) : null, htmlBytes: size, mapImageryRawBytes: imagery, dataBytes: africa.bytes,
  heroPhotoRawBytes: HERO.reduce((a, k) => a + fs.statSync(r(`assets/hero/${k}.webp`)).size, 0),
  scriptBytes: Buffer.byteLength(appOut), cssBytes: Buffer.byteLength(css), rollout: ROLLOUT_FOR[P], limits: { ...limits, dataBytes: P === 1 ? limits.dataBytes : null }
};
const mb = (b) => (b / 1024 / 1024).toFixed(2) + ' MB';
console.log(`Phase ${P}: ${report.file} ${mb(size)} (limit ${mb(limits.htmlBytes)}). Imagery ${mb(imagery)} raw (limit ${mb(limits.mapImageryRawBytes)}). Data ${(africa.bytes / 1024).toFixed(0)} KB${P === 1 ? ' (limit 250 KB)' : ''}. Script ${mb(report.scriptBytes)}, CSS ${(report.cssBytes / 1024).toFixed(0)} KB.`);
report.overBudget = size > limits.htmlBytes || imagery > limits.mapImageryRawBytes || africa.bytes > limits.dataBytes;
return report;
}

const reports = [];
for (const P of PHASES) reports.push(await buildPhase(P));
const prev = fs.existsSync(r('dist/build-report.json')) ? JSON.parse(read('dist/build-report.json')) : {};
const all = Array.isArray(prev.phases) ? prev.phases.filter((x) => !PHASES.includes(x.phase)) : [];
if (!PROTO) fs.writeFileSync(r('dist/build-report.json'), JSON.stringify({ built: BUILD_DATE, phases: [...all, ...reports].sort((a, b) => a.phase - b.phase) }, null, 2));
if (reports.some((x) => x.overBudget)) { console.error('Over budget (§3). STOP §24: propose options.'); process.exit(1); }
