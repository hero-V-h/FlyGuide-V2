// Regulation, advisory and hazard gating (§5.3, §16.2, §17.3). Runs before scoring.
//
// isOpen(species, water, month) reads the closure mask of every regulation that applies
// to the water (its own regulationIds, its region, its country) plus the water's own month
// code. Any closure wins. A closure that only comes from a `conflict` row (mask C) rates
// the month W with a "check" chip instead of closing it.

function closuresFor(w){
  var out = [];
  AFRICA_CLOSURES.forEach(function(c){
    var s = c.scope || {};
    if (s.exceptWaterIds && s.exceptWaterIds.indexOf(w.id) > -1) return;
    if (s.waterIds && s.waterIds.indexOf(w.id) < 0) return;
    if (s.regions && s.regions.indexOf(w.region) < 0) return;
    if (s.countries && s.countries.indexOf(w.countryTag === 'SZ' ? 'ZA' : w.country) < 0) return;
    if (s.waterTypes && !s.waterTypes.some(function(t){ return String(w.type).indexOf(t) > -1; })) return;
    out.push(c);
  });
  return out;
}
function closureCovers(c, species){
  return c.species.some(function(s){ return s === '*' || s === species || speciesMembers(s).indexOf(species) > -1; });
}
// → { open, check, reason: {text, regulationId, sourceUrl, lastVerified, source}|null }
function seasonState(species, w, month){
  var mi = month - 1, cl = closuresFor(w), check = null;
  for (var i = 0; i < cl.length; i++){
    var c = cl[i]; if (!closureCovers(c, species)) continue;
    var code = c.mask[mi], g = AF.regs[c.regulationId] || {};
    var why = { text: c.text, regulationId: c.regulationId, sourceUrl: g.sourceUrl || '', lastVerified: g.lastVerified || '', source: g.issuer || '', datesUnknown: !!c.datesUnknown };
    if (code === 'X' && !c.conflict) return { open: false, check: false, reason: why };
    if (code === 'X' || code === 'C') check = why;
  }
  // the water's own month code: X is a legal, operator or ethical closure for the whole water
  if (!w.legacyVenue && w.months && w.months[mi] === 'X') return { open: false, check: false, reason: { text: w.monthsNote || 'Closed this month (' + (w.access || 'see access notes').slice(0, 140) + ')', regulationId: (w.regulationIds || [])[0] || '', sourceUrl: (w.sources || []).filter(function(u){ return /^https?:/.test(u); })[0] || '', lastVerified: w.lastVerified || '', source: '' } };
  return { open: true, check: !!check, reason: check };
}
function isOpen(species, w, month){ return seasonState(species, w, month).open; }
function openSpecies(w, month){ return (w.species || []).filter(function(s){ return isOpen(s, w, month); }); }

// Hazards that apply to a water, most severe first (ties by kind, §17.3 rule 5)
var SEV_RANK = { block: 0, warn: 1, info: 2 }, KIND_RANK = { advisory: 0, health: 1, wildlife: 2, biosecurity: 3, access: 4, water: 5, security: 6 };
function hazardsFor(w){
  var ids = {};
  (w.hazardIds || []).forEach(function(id){ ids[id] = 1; });
  AFRICA_HAZARDS.forEach(function(h){
    var s = h.scope || {};
    if ((s.waterIds || []).indexOf(w.id) > -1 || (s.regionKeys || []).indexOf(w.region) > -1) ids[h.id] = 1;
    // a whole-country advisory (no named areas) covers every water in the country
    if (h.kind === 'advisory' && !(s.regionKeys || []).length && !(s.waterIds || []).length && (s.countries || []).indexOf(w.country) > -1 && h.severity !== 'info' && !/:/.test((s.areas || [''])[0] || '')) ids[h.id] = 1;
  });
  return Object.keys(ids).map(function(id){ return AF.hazards[id]; }).filter(function(h){ return h && countryVisible((h.scope && h.scope.country) || w.country); })
    .sort(function(a, b){ return (SEV_RANK[a.severity] - SEV_RANK[b.severity]) || ((KIND_RANK[a.kind] || 9) - (KIND_RANK[b.kind] || 9)); });
}
function isBlocked(w){ return hazardsFor(w).some(function(h){ return h.severity === 'block'; }); }
function regionBlocked(k){ return AFRICA_HAZARDS.some(function(h){ return h.severity === 'block' && (h.scope.regionKeys || []).indexOf(k) > -1; }); }
function countryBlock(iso){ return AFRICA_HAZARDS.filter(function(h){ return h.kind === 'advisory' && h.severity === 'block' && (h.scope.countries || [])[0] === iso && /whole country|all travel/i.test((h.scope.areas || []).join(' ') + ' ' + h.text) && !/except|parts? of|areas?:/i.test((h.scope.areas || []).join(' ')); })[0] || null; }
function countryAdvisories(iso){ return AFRICA_HAZARDS.filter(function(h){ return h.kind === 'advisory' && (h.scope.countries || []).indexOf(iso) > -1; }); }

// Rules chip state for a water this month: Closed now / Open / Check
function rulesChip(w, month){
  var sp = w.species || [];
  if (!sp.length) return { label: 'Check', cls: 'check' };
  var states = sp.map(function(s){ return seasonState(s, w, month); });
  if (states.every(function(x){ return !x.open; })) return { label: 'Closed now', cls: 'closed', reason: states[0].reason };
  if (states.some(function(x){ return !x.open || x.check; })) return { label: 'Check', cls: 'check', reason: (states.filter(function(x){ return x.reason; })[0] || {}).reason };
  return { label: 'Open', cls: 'open' };
}
// Statutory catch and release (§16.2 rule 4)
function cnrRequired(w){
  var t = ((w.access || '') + ' ' + (w.desc || '')).toLowerCase();
  return /mandatory c&r|strict c&r|catch and release only|c&r only|statutory c&r|barbless, catch and release/.test(t) || w.country === 'BW' || (w.species || []).some(function(s){ return ['yf_clanwilliam', 'sawfin', 'whitefish'].indexOf(s) > -1; }) || w.region === 'cape' || w.id === 'dullstroom:laverpa';
}
