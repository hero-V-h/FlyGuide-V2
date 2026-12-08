// Africa catalogue: indexes the data files and joins the new regions to the v19 app.
//
// Every non-legacy region gets a REGIONS entry in the v19 shape (name, tag, sub,
// bestMonths, venues, venueVals, flies, venueInfo, hatch, scoreRules) and a
// REGION_META entry (short, sub, c, venues with pins, towns), so the existing
// hero, fly box, hatch calendar, catch log and region switching work unchanged.
// Legacy regions keep their v19 data; their waters are joined as Water records
// (legacyKey set) so gates and the generic rules can read them.

var AF = { countries: {}, regions: {}, waters: {}, species: {}, regs: {}, hazards: {}, ops: {}, flies: {}, rules: [], tackle: {}, sources: {} };
var RATING_OF = { P: 'prime', G: 'good', T: 'tech', W: 'wd', X: 'closed', U: 'unknown' };
var CODE_OF = { prime: 'P', good: 'G', tech: 'T', wd: 'W', closed: 'X', unknown: 'U' };
var RATING_LABEL = { prime: 'Prime', good: 'Good', tech: 'Technical', wd: 'Weather dependent', closed: 'Closed', unknown: 'No data' };
var LEGACY_KEYS = ['dullstroom', 'kzn', 'ec', 'cape'];
var ALL_REGION_KEYS = LEGACY_KEYS.slice();
// Species carried by each legacy venue (v19 waters are trout waters; KZN rivers hold scalies,
// the Kraai system smallmouth yellowfish), used only by the regulation gate and the open-species fallback
var LEGACY_SPECIES = {
  dullstroom: { _: ['rainbow_trout', 'brown_trout'] },
  kzn: { _: ['rainbow_trout', 'brown_trout', 'yf_natal'], stillwater: ['rainbow_trout', 'brown_trout'] },
  ec: { _: ['rainbow_trout', 'brown_trout'], bell_kraai: ['rainbow_trout', 'brown_trout', 'yf_smallmouth'], barkly: ['rainbow_trout', 'brown_trout', 'yf_smallmouth'] },
  cape: { _: ['rainbow_trout', 'brown_trout'] }
};
var LEGACY_TYPE = { stillwater: 'stillwater', laverpa: 'stillwater', rainbow_valley: 'stillwater', dullstroom_dam: 'stillwater', lakenvlei: 'stillwater' };
var V19_SPECIES_VALUE = { rainbow: ['rainbow_trout'], brown: ['brown_trout'], both: ['rainbow_trout', 'brown_trout'] };

function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function speciesName(k){ var s = AF.species[k]; return s ? s.common : String(k).replace(/_/g, ' '); }
function speciesMembers(k){ var s = AF.species[k]; return s && s.group && s.group.length ? s.group : [k]; }
function countryName(iso){ var c = AF.countries[iso]; return c ? c.name : iso; }
function sourceUrl(id){ var s = AF.sources[id]; return s ? s.url : (/^https?:/.test(id) ? id : ''); }
function monthsToHatch(code){ return String(code || 'UUUUUUUUUUUU').split('').map(function(c){ return RATING_OF[c] || 'unknown'; }); }

// ── Rollout and phase visibility ──
// Sentences that name a country this build does not show are left out of visible text (§23.17).
// Eswatini stays: Royal Jozini is listed under za_jozini with the tag SZ (§21 wave 1).
var HIDDEN_NAME_RE = null;
function hiddenNameRe(){
  if (HIDDEN_NAME_RE !== null) return HIDDEN_NAME_RE;
  var names = [];
  COUNTRY_NAMES.forEach(function(c){ if (c.iso === 'SZ' || c.iso === 'ZA') return; if (c.phase > PHASE || ROLLOUT.show.indexOf(c.iso) < 0) c.names.forEach(function(n){ names.push(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); }); });
  HIDDEN_NAME_RE = names.length ? new RegExp('\\b(' + names.join('|') + ')\\b') : false;
  return HIDDEN_NAME_RE;
}
function phaseText(t){
  var re = hiddenNameRe(); t = String(t == null ? '' : t);
  if (!re || !re.test(t)) return t;
  return t.split(/(?<=[.;])\s+/).filter(function(x){ return !re.test(x); }).join(' ');
}
function countryVisible(iso){ return !!AF.countries[iso] && ROLLOUT.show.indexOf(iso) > -1; }
function regionVisible(k){ var r = AF.regions[k]; return !!r && countryVisible(r.country); }

(function buildCatalog(){
  AFRICA_COUNTRIES.forEach(function(c){ AF.countries[c.iso2] = c; });
  AFRICA_SPECIES.species.forEach(function(s){ AF.species[s.key] = s; });
  AFRICA_REGULATIONS.forEach(function(g){ AF.regs[g.id] = g; });
  AFRICA_HAZARDS.forEach(function(h){ AF.hazards[h.id] = h; });
  AFRICA_OPERATORS.forEach(function(o){ AF.ops[o.id] = o; });
  AFRICA_TACKLE.tackle.forEach(function(t){ AF.tackle[t.id] = t; });
  AFRICA_SOURCES.sources.forEach(function(s){ AF.sources[s.id] = s; });
  AFRICA_WATERS.forEach(function(w){ AF.waters[w.id] = w; if (w.legacyExtra) w.legacyKey = w.region; });
  // Regulation closures (closures.js) → season.closedMonths on the regulation record
  AFRICA_CLOSURES.forEach(function(c){ var g = AF.regs[c.regulationId]; if (g) { g.season.closedMonths = c.mask; g.closure = c; } });
  // Build-date expiry (§16: validTo before the build date adds `expired`)
  AFRICA_REGULATIONS.forEach(function(g){ if (g.validTo && g.validTo < BUILD_DATE && g.flags.indexOf('expired') < 0) g.flags.push('expired'); });
  // Rules: brief metadata + condition logic
  AFRICA_RULES_META.forEach(function(m){
    var L = RULE_LOGIC[m.id]; if (!L) return;
    var sp = [];
    L.species.forEach(function(s){ if (s === '*') sp.push('*'); else speciesMembers(s).forEach(function(x){ sp.push(x); }); });
    AF.rules.push({ id: m.id, species: sp, when: L.when, inputs: L.inputs || [], effect: L.effect || {}, system: L.system || null, perSpecies: !!L.perSpecies, prior: !!L.prior,
      gateText: L.gateText || '', evidence: m.evidence, legacySafe: m.legacy === 'Y' || m.legacy === 'W', warnOnly: m.legacy === 'W' || !!(L.effect && L.effect.warnOnly), note: m.note, source: m.source });
  });

  // Flies: new patterns plus shared entries for v19 keys (v19 text, §15.1b fields added)
  AFRICA_FLIES.flies.forEach(function(f){ AF.flies[f.key] = f; });
  AFRICA_FLIES.v19Additions.forEach(function(a){
    a.key.split(/,\s*/).forEach(function(key){
      var src = null;
      for (var i = 0; i < LEGACY_KEYS.length && !src; i++) src = REGIONS[LEGACY_KEYS[i]].flies[key] || null;
      if (!src) return;
      AF.flies[key] = { key: key, name: src.name, sz: src.sz, type: src.type, why: src.why, tip: src.tip, when: src.when, species: a.species, tags: a.tags, origin: a.origin, originConfidence: a.originConfidence, sources: a.sources, flags: [], v19: true };
    });
  });

  // Legacy waters: the numbered pins and the dropdown values, as Water records
  LEGACY_KEYS.forEach(function(k){
    var R = REGIONS[k], meta = REGION_META[k];
    R.venueVals.forEach(function(val, i){
      var pin = meta.venues.filter(function(v){ return v.val === val; })[0];
      var sp = LEGACY_SPECIES[k][val] || LEGACY_SPECIES[k]._;
      var scoreAs = R.scoreAs && R.scoreAs[val] ? R.scoreAs[val] : val;
      AF.waters[k + ':' + val] = { id: k + ':' + val, val: val, name: R.venues[i], region: k, country: 'ZA', legacyKey: k, scoreAs: scoreAs, type: LEGACY_TYPE[val] || (/stillwater/i.test(R.venues[i]) ? 'stillwater' : 'river'),
        species: sp, months: R.hatch.map(function(h){ return CODE_OF[h.r] || 'U'; }).join(''), monthsEvidence: 'sourced', p: pin ? pin.p : null, pPrecision: pin ? pin.pPrecision : 'tbd',
        regulationIds: [], hazardIds: [], operatorIds: [], flags: [], sources: [], legacyVenue: true };
    });
  });
  // Hazards and regulations that name a legacy region attach to its waters
  AFRICA_HAZARDS.forEach(function(h){ (h.scope.regionKeys || []).forEach(function(k){ if (LEGACY_KEYS.indexOf(k) > -1) for (var id in AF.waters) if (AF.waters[id].legacyVenue && AF.waters[id].region === k && AF.waters[id].hazardIds.indexOf(h.id) < 0) AF.waters[id].hazardIds.push(h.id); }); });

  // Regions
  AFRICA_REGIONS.forEach(function(r){
    AF.regions[r.key] = r;
    r.speciesKeys = r.speciesKeys || [];
    if (r.legacyKey){ r.short = REGION_META[r.key].short; return; }
    ALL_REGION_KEYS.push(r.key);
    if (PREMIUM_REGIONS.indexOf(r.key) < 0) PREMIUM_REGIONS.push(r.key);
    var waters = r.waterIds.map(function(id){ return AF.waters[id]; }).filter(function(w){ return w && w.status !== 'conservation-only'; });
    var pinned = waters.filter(function(w){ return w.p && w.pPrecision !== 'tbd' && !w.noPin; });
    var short = r.name.replace(/ \(.*$/, '');
    var kindLabel = r.kind === 'saltwater' ? 'Saltwater' : r.kind === 'mixed' ? 'Fresh and saltwater' : 'Freshwater';
    var iso = r.country;
    REGION_META[r.key] = { short: short.length > 26 ? short.split(/ and |, /)[0] : short, sub: kindLabel + (iso === 'ZA' ? '' : ' · ' + countryName(iso)), c: r.c, dir: null, country: iso,
      venues: pinned.map(function(w){ return { name: w.name, val: w.id, p: w.p, pPrecision: w.pPrecision, water: w.id }; }), towns: r.towns || [], generic: true };
    var hatchCodes = monthsToHatch(r.months);
    var srcNames = {};
    waters.forEach(function(w){ (w.sources || []).forEach(function(s){ if (Object.keys(srcNames).length < 4) srcNames[s] = 1; }); });
    REGIONS[r.key] = {
      name: r.name, tag: kindLabel + ' · ' + countryName(iso), sub: r.notes || '', bestMonths: bestMonthsText(r), generic: true, country: iso,
      venues: waters.map(function(w){ return w.name; }), venueVals: waters.map(function(w){ return w.id; }),
      hatchSources: Object.keys(srcNames),
      scoreRules: function(flyKey, ctx){ var w = AF.waters[ctx.venue]; var res = w ? scoreAny(this.flies[flyKey], ctx, w) : null; return res && res.score != null ? res.score : 0; }
    };
    REGIONS[r.key].scoreRules = REGIONS[r.key].scoreRules.bind(REGIONS[r.key]);
    // The fly box, water notes and hatch rows are built the first time something reads them
    lazyProp(REGIONS[r.key], 'flies', function(){ return regionFlies(r, waters); });
    lazyProp(REGIONS[r.key], 'venueInfo', function(){ return waters.map(waterInfo); });
    lazyProp(REGIONS[r.key], 'hatch', function(){ var R = REGIONS[r.key]; return hatchCodes.map(function(rt, i){ return { m: MONTHS[i], r: rt, flies: hatchFlies(R.flies, rt), note: i === 0 && r.notes ? r.notes : '', evidence: r.monthsEvidence === 'sourced' ? 'sourced' : 'inferred' }; }); });
  });
})();

// A property computed on first read, then kept
function lazyProp(o, name, make){
  Object.defineProperty(o, name, { configurable: true, enumerable: true, get: function(){ var v = make(); Object.defineProperty(o, name, { value: v, writable: true, enumerable: true, configurable: true }); return v; } });
}
function bestMonthsText(r){
  var h = monthsToHatch(r.months), prime = [], good = [];
  h.forEach(function(x, i){ if (x === 'prime') prime.push(i); if (x === 'good') good.push(i); });
  var run = function(list){ if (!list.length) return ''; var out = [], s = list[0], p = list[0]; for (var i = 1; i <= list.length; i++){ if (list[i] === p + 1){ p = list[i]; continue; } out.push(s === p ? MON3[s] : MON3[s] + '–' + MON3[p]); s = p = list[i]; } return out.join(', '); };
  var t = prime.length ? 'Prime: ' + run(prime) : good.length ? 'Good: ' + run(good) : 'Season not documented';
  return t + (r.monthsEvidence === 'inferred' ? ' (inferred)' : '');
}
function hatchFlies(flies, rating){
  if (rating === 'closed') return 'Closed';
  if (rating === 'unknown') return 'Not documented';
  var keys = Object.keys(flies).slice(0, 3);
  return keys.map(function(k){ return flies[k].name; }).join(', ') || 'Not documented';
}
function waterInfo(w){
  var top = (w.topFliesText || w.flies || '').replace(/^Sourced:\s*/, '');
  return { name: phaseText(w.name), type: w.type.replace(/^./, function(c){ return c.toUpperCase(); }), access: phaseText(w.access) || 'Not documented', best: phaseText(w.best || w.season || monthsBest(w.months)), desc: phaseText(w.desc || w.monthsNote || ''), flies: phaseText(top) || 'Not documented', water: w.id };
}
function monthsBest(code){ var h = monthsToHatch(code), on = []; h.forEach(function(x, i){ if (x === 'prime') on.push(MON3[i]); }); return on.length ? on.join(', ') : 'Not documented'; }

// A fly's affinity for a species: direct, or through a group key (trout, bass, yellowfish)
function flyFits(f, s){
  if (!f || !f.species) return false;
  if (f.species.indexOf(s) > -1) return true;
  for (var i = 0; i < f.species.length; i++){ var g = AF.species[f.species[i]]; if (g && g.group && g.group.indexOf(s) > -1) return true; }
  var sg = AF.species[s]; if (sg && sg.group) for (i = 0; i < sg.group.length; i++) if (f.species.indexOf(sg.group[i]) > -1) return true;
  return false;
}
// Fly pool for a region: patterns for its species; topped up by type when a species has no patterns
function regionFlies(r, waters){
  var sp = {}; waters.forEach(function(w){ w.species.forEach(function(s){ sp[s] = 1; }); });
  var keys = Object.keys(AF.flies).filter(function(k){ var f = AF.flies[k]; return Object.keys(sp).some(function(s){ return flyFits(f, s); }); });
  if (keys.length < 6){
    var salt = r.kind !== 'freshwater', want = salt ? ['baitfish', 'shrimp', 'crab', 'popper'] : ['streamer', 'nymph', 'baitfish'];
    Object.keys(AF.flies).forEach(function(k){ if (keys.length < 8 && keys.indexOf(k) < 0 && want.indexOf(AF.flies[k].type) > -1 && !AF.flies[k].v19) keys.push(k); });
  }
  var out = {};
  keys.sort(function(a, b){ return a < b ? -1 : 1; }).forEach(function(k){ var f = AF.flies[k]; out[k] = { key: k, name: f.name, sz: f.sz, type: f.type, why: f.why, tip: f.tip, when: f.when || (f.species || []).map(speciesName).join(', '), species: f.species, tags: f.tags, origin: f.origin, originConfidence: f.originConfidence, flags: f.flags }; });
  return out;
}

// Water records for a region, legacy or new, in side-panel order
function regionWaters(k){
  var out = [];
  if (LEGACY_KEYS.indexOf(k) > -1){
    REGION_META[k].venues.forEach(function(v, i){ var w = AF.waters[k + ':' + v.val]; if (w){ w.pinNum = i + 1; out.push(w); } });
    AFRICA_WATERS.forEach(function(w){ if (w.region === k) out.push(w); });
  } else (AF.regions[k] ? AF.regions[k].waterIds : []).forEach(function(id){ if (AF.waters[id]) out.push(AF.waters[id]); });
  return out;
}
// The Water record behind a Recommend venue value
function venueWater(k, val){
  if (LEGACY_KEYS.indexOf(k) > -1) return AF.waters[k + ':' + val] || AF.waters[val] || null;
  return AF.waters[val] || null;
}
function regionCountry(k){ return LEGACY_KEYS.indexOf(k) > -1 ? 'ZA' : (AF.regions[k] ? AF.regions[k].country : 'ZA'); }
