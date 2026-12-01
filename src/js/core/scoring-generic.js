// Generic, data-driven recommendation engine (§11 algorithm, §14.2 rules).
// scoreAny(fly, ctx, water) is the only entry point used by Recommend.
//  - Legacy venues: base = the copied v19 scoreRules, then only legacySafe rules (which read
//    new inputs only; with every new input null the v19 score is returned unchanged).
//  - Every other water: base = affinity × month multiplier + tag fit, then all applicable rules.
// Gates (legal closure via gates.js, welfare and fishability rules) remove species first.
var EV_WEIGHT = { 'evidence-based': 1, 'guide-consensus': 0.8, inferred: 0.6, anecdotal: 0.4, opinion: 0 };
var EV_CAP = { 'evidence-based': Infinity, 'guide-consensus': Infinity, inferred: 5, anecdotal: 3, opinion: 0 };
var MONTH_MULT = { P: 1.0, G: 0.8, T: 0.55, W: 0.6, X: 0, U: 0.5 };
var EV_LABEL = { 'evidence-based': 'evidence-based', 'guide-consensus': 'guide consensus', inferred: 'inferred', anecdotal: 'anecdotal', opinion: 'opinion' };
var NEW_INPUTS = ['waterTemp', 'waterTempDrop24h', 'clarityCm', 'flowTrend', 'flowM3s', 'rainDaysAgo', 'tide', 'tideRange', 'daysAfterNeap', 'daysFromSpring', 'moonFullDays', 'windClass', 'windHours', 'seaTempTrend', 'coldFrontDaysAgo', 'sky', 'lowLight', 'night'];
function clampV(v, c){ return Math.max(-c, Math.min(c, v)); }

// Derived inputs. On legacy venues inputs derived from v19 fields stay null, so legacy scores never move.
function withDerived(ctx, legacy){
  var c = {}; for (var k in ctx) c[k] = ctx[k];
  NEW_INPUTS.forEach(function(k){ if (c[k] === undefined || c[k] === '') c[k] = null; });
  if (!legacy){
    if (c.sky == null && c.weather) c.sky = { sunny: 'bright', overcast: 'overcast', rain: 'rain', stormgap: 'overcast', coldfront: 'overcast', windy: null }[c.weather] || null;
    if (c.lowLight == null && c.tod) c.lowLight = c.tod === 'early' || c.tod === 'evening';
    if (c.windClass == null && c.wind) c.windClass = { calm: 'calm', gentle: 'breeze', moderate: 'breeze', strong: 'strong' }[c.wind] || null;
    if (c.night == null) c.night = null;
  }
  if (c.tideRange != null || c.tide != null){
    var t = tideFromMoon(moonAge(c.date ? new Date(c.date) : new Date()));
    if (c.daysAfterNeap == null) c.daysAfterNeap = t.daysAfterNeap;
    if (c.daysFromSpring == null) c.daysFromSpring = t.daysFromSpring;
    if (c.moonFullDays == null) c.moonFullDays = t.moonFullDays;
  }
  return c;
}
function inputsKnown(r, c){ for (var i = 0; i < r.inputs.length; i++) if (c[r.inputs[i]] == null) return false; return true; }

function targetSpecies(w, ctx){
  var open = openSpecies(w, ctx.month);
  var want = ctx.species && ctx.species !== 'any' && ctx.species !== 'both' ? (V19_SPECIES_VALUE[ctx.species] || [ctx.species]) : null;
  if (w.legacyVenue && ctx.species === 'both') want = V19_SPECIES_VALUE.both;
  var t = want ? open.filter(function(s){ return want.indexOf(s) > -1; }) : open;
  return t.length ? t : (want ? [] : open);
}

function genericBase(fly, ctx, w, target){
  var base = 0;
  target.forEach(function(s){ if (flyFits(fly, s)) base += 10; });
  var mult = MONTH_MULT[(w.months || 'UUUUUUUUUUUU')[ctx.month - 1]];
  var tags = fly.tags || [], fit = 0;
  var has = function(t){ return tags.indexOf(t) > -1; };
  if ((ctx.clarity === 'clear' || ctx.clarity === 'crystal') && has('clear')) fit += 4;
  if ((ctx.clarity === 'murky' || ctx.clarity === 'offcolour') && has('murky')) fit += 4;
  if (ctx.lowLight && has('lowlight')) fit += 4;
  if ((ctx.surface === 'active' || ctx.surface === 'sipping' || ctx.surface === 'slashing') && has('surface')) fit += 4;
  if (ctx.surface === 'none' && has('deep')) fit += 4;
  if (ctx.tide === 'rising' && has('tide-rising')) fit += 4;
  if (ctx.tide === 'falling' && has('tide-falling')) fit += 4;
  if (ctx.windClass === 'calm' && has('calm')) fit += 4;
  if (ctx.windClass && ctx.windClass !== 'calm' && has('wind')) fit += 4;
  return base * (mult == null ? 0.5 : mult) + Math.min(12, fit);
}

// → { score: number|null, notes: [{id, d, text, evidence, kind}], target }
function scoreAny(fly, ctx, w){
  var legacy = !!w.legacyKey;
  var c = withDerived(ctx, legacy);
  var target = targetSpecies(w, c), notes = [];
  AF.rules.forEach(function(g){
    if (!g.effect.gate || !inputsKnown(g, c)) return;
    if (g.system && g.system !== w.system) return;
    var hit = target.filter(function(s){ return g.species.indexOf(s) > -1 && g.when(c, w, fly, s); });
    if (!hit.length) return;
    target = target.filter(function(s){ return hit.indexOf(s) < 0; });
    notes.push({ id: g.id, kind: 'gate', text: g.gateText, evidence: g.evidence, species: hit });
  });
  if (!target.length) return { score: null, notes: notes, target: target };
  var score = legacy ? REGIONS[w.legacyKey].scoreRules(fly.key, legacyCtx(ctx, w)) : genericBase(fly, c, w, target);
  AF.rules.forEach(function(r){
    if (r.effect.gate || r.prior || !inputsKnown(r, c)) return;
    if (legacy && !r.legacySafe) return;
    var sp = target.filter(function(s){ return r.species.indexOf('*') > -1 || r.species.indexOf(s) > -1; });
    if (!sp.length) return;
    if (r.system && r.system !== w.system) return;
    var fired = r.perSpecies ? sp.filter(function(s){ return r.when(c, w, fly, s); }) : (r.when(c, w, fly, sp[0]) ? sp : []);
    if (!fired.length) return;
    var e = r.effect, d = e.deltaBy ? e.deltaBy(c, w) : (e.delta || 0);
    var td = e.tagDeltaBy ? e.tagDeltaBy(c, w) : (e.tagDelta || {});
    (fly.tags || []).forEach(function(t){ d += td[t] || 0; });
    var fd = e.flyDeltaBy ? e.flyDeltaBy(c, w) : (e.flyDelta || {});
    d += fd[fly.key] || 0;
    d = clampV(d * EV_WEIGHT[r.evidence], EV_CAP[r.evidence]);
    if (r.warnOnly && legacy) d = 0;
    score += d;
    var text = e.adviceBy ? e.adviceBy(c, w) : (e.advice || e.banner || '');
    if (d || text) notes.push({ id: r.id, d: Math.round(d * 10) / 10, text: text || '', evidence: r.evidence, banner: e.banner || '', kind: e.banner ? 'banner' : 'rule' });
  });
  return { score: Math.round(score * 10) / 10, notes: notes, target: target };
}
// v19 scoreRules receive the v19 venue value (legacy extras pass their scoreAs alias)
function legacyCtx(ctx, w){ var c = {}; for (var k in ctx) c[k] = ctx[k]; c.venue = w.scoreAs || w.val; return c; }

// Rank a fly pool; deterministic (score desc, then fly key)
function rankFlies(flies, ctx, w){
  var out = [], notes = {}, target = null;
  Object.keys(flies).forEach(function(k){
    var f = flies[k], fly = { key: k, name: f.name, type: f.type, tags: f.tags || (AF.flies[k] || {}).tags || [], species: f.species || (AF.flies[k] || {}).species || [] };
    var r = scoreAny(fly, ctx, w);
    if (target === null) target = r.target;
    r.notes.forEach(function(n){ notes[n.id] = n; });
    if (r.score != null) out.push({ key: k, score: r.score, notes: r.notes });
  });
  out.sort(function(a, b){ return b.score - a.score || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); });
  return { list: out, notes: Object.keys(notes).map(function(id){ return notes[id]; }), target: target || [] };
}
