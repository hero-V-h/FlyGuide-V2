// Recommendation: conditions form, scoring, results and print card. Scoring rules live in data/regions.js.

function getCtx() {
 return {
 season: document.getElementById('season').value,
 month: parseInt(document.getElementById('month').value),
 tod: document.getElementById('tod').value,
 weather: document.getElementById('weather').value,
 clarity: document.getElementById('clarity').value,
 level: document.getElementById('level').value,
 temp: document.getElementById('temp').value,
 pressure: pressureVal,
 surface: document.getElementById('surface').value,
 species: document.getElementById('species').value,
 venue: document.getElementById('venue').value,
 wind: document.getElementById('wind').value,
 };
}

function setPress(v, el) {
 pressureVal = v;
 var pBtns = document.querySelectorAll('#pressureRow .press-btn');
 for (var i = 0; i < pBtns.length; i++) { pBtns[i].classList.remove('active'); }
 el.classList.add('active');
}

function getMoonPhase(date) {
 var d = date || new Date();
 var known = new Date(2000, 0, 6);
 var diff = (d - known) / (1000 * 60 * 60 * 24);
 var cycle = ((diff % 29.53) + 29.53) % 29.53;
 var phases = ['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
 var notes = ['Fish deep','Activity building','Good surface feeding','Excellent window','Peak feeding!','Good window','Slowing','Fish early/late'];
 var idx = Math.floor((cycle / 29.53) * 8) % 8;
 return { phase: phases[idx], note: notes[idx] };
}

function resetResults(){
  document.getElementById('results').innerHTML = '<div class="placeholder">' + ic('target') + '<b>Your top four flies appear here</b>Set the conditions and tap Get recommendation. Live weather can fill most of the form for you.</div>';
  var pa = document.getElementById('print-card-area'); pa.style.display = 'none'; pa.innerHTML = '';
  lastRec = null;
}

function hookSize(sz){ sz = String(sz || ''); return /^(#|Not )/.test(sz) || /\//.test(sz) ? sz : '#' + sz; }

function flyCard(key, f, i, item, isRec){
  var h = '<article class="fly' + (isRec ? ' enter' : '') + (isRec && i === 0 ? ' lead' : '') + '"' + (isRec ? ' style="--d:' + [0,60,110,150][i] + 'ms"' : '') + '>';
  h += '<div class="fly-header"><div style="flex:1;min-width:0">' + (isRec ? '<span class="fly-rank">' + ['Primary pick','Second choice','Third choice','Fourth choice'][i] + '</span>' : '') + '<div class="fly-name">' + f.name + '</div></div><span class="badge ' + f.type + '">' + f.type + '</span></div>';
  h += makeFlyImg(key, f.name, f.type, isRec ? 140 : 110);
  h += '<div class="fly-meta"><span>Hook size <b>' + hookSize(f.sz) + '</b></span>' + (isRec ? '<span class="mono">' + item.score + ' pts</span>' : '') + '</div>';
  if (isRec){ var pct = Math.min(100, Math.round(item.score * 1.4)); h += '<div class="score-wrap"><div class="score-track"><div class="score-fill" data-p="' + (pct/100) + '"></div></div></div>'; }
  h += '<div class="fly-why">' + f.why + '</div>';
  if (isRec) h += '<div class="fly-tip"><strong>Guide tip:</strong> ' + f.tip + '</div>';
  h += '<div class="fly-when">' + (f.when || '') + '</div>';
  if (f.origin) h += '<div class="fly-origin">Origin: ' + esc(f.origin) + (f.originConfidence && f.originConfidence !== 'unknown' ? ' <span class="ev-pill">' + f.originConfidence + ' confidence</span>' : '') + '</div>';
  h += '</article>';
  return h;
}

// v21 Recommend: regulation gate → advisory gate → scoring (legacy scoreRules or the generic engine)
function readNewInputs(){
  var v = function(id){ var el = document.getElementById(id); return el && el.closest('.field, .press-group') && !el.closest('[hidden]') ? el.value : ''; };
  var seg = function(id){ var row = document.getElementById(id); if (!row || row.closest('[hidden]')) return null; var on = row.querySelector('.press-btn.active'); return on ? on.getAttribute('data-v') : null; };
  var num = function(id){ var x = v(id); return x === '' ? null : Number(x); };
  var o = { tide: seg('tide-row'), tideRange: seg('tiderange-row'), flowTrend: seg('trend-row'), clarityCm: num('vis-cm'), waterTemp: num('water-temp') };
  if (o.tide === 'unknown') o.tide = null; if (o.flowTrend === 'unknown') o.flowTrend = null; if (o.tideRange === 'auto') o.tideRange = tideFromMoon(moonAge()).range;
  // §5.3 ctx names alongside the §14 rule input names
  o.tideStage = o.tide; o.waterTrend = o.flowTrend; o.visibilityCm = o.clarityCm; o.waterTempC = o.waterTemp;
  return o;
}
function setSeg(row, el){ document.querySelectorAll('#' + row + ' .press-btn').forEach(function(b){ b.classList.toggle('active', b === el); }); }

function recommend(){
  var k = currentRegion, R = REGIONS[k], ctx = getCtx(), extra = readNewInputs();
  for (var x in extra) ctx[x] = extra[x];
  var w = venueWater(k, ctx.venue) || venueWater(k, R.venueVals[0]);
  ctx.waterType = w.type; ctx.region = k; ctx.country = regionCountry(k);
  var month = ctx.month, banners = '', forLabel = '';
  var want = w.legacyVenue || w.legacyKey ? (V19_SPECIES_VALUE[ctx.species] || V19_SPECIES_VALUE.both).filter(function(s){ return (w.species || []).indexOf(s) > -1; }) : (ctx.species === 'any' || !ctx.species ? w.species : [ctx.species]);
  // Regulation gate (§5.3): closed species get a banner; score only what is open here
  var closed = want.filter(function(s){ return !isOpen(s, w, month); });
  if (closed.length){
    var st = seasonState(closed[0], w, month);
    banners += closedBanner(closed.map(speciesName).join(' and '), w.name, st.reason);
  }
  var open = openSpecies(w, month), scoreWater = w, pool = R.flies, sctx = ctx;
  if (closed.length && open.length){
    // e.g. KZN trout rivers in winter: score the scalies instead
    scoreWater = genericView(w); sctx = copyCtx(ctx, { species: 'any' });
    pool = poolFor(k, open); forLabel = 'For ' + open.map(speciesName).join(' and ');
  } else if (!open.length){
    var alt = nearestOpenWater(k, w, month);
    if (alt){ scoreWater = alt.legacyKey ? alt : alt; sctx = copyCtx(ctx, { species: alt.legacyKey ? ctx.species : 'any', venue: alt.val }); pool = alt.legacyKey ? REGIONS[alt.legacyKey].flies : poolFor(k, openSpecies(alt, month)); forLabel = 'For ' + alt.name; }
    else { scoreWater = genericView(w, true); sctx = copyCtx(ctx, { species: 'any' }); forLabel = 'No water in ' + R.name + ' is open this month. Flies for when ' + w.name + ' reopens'; }
  }
  pool = topUpPool(pool, k, scoreWater);
  var ranked = rankFlies(pool, sctx, scoreWater);
  var all = ranked.list;
  if (all.length < 4) all = all.concat(fallbackRank(pool, sctx, scoreWater, all));
  var top = all.slice(0, 4), also = all.slice(4, 10).filter(function(s){ return s.score > 10; });
  // Advisory gate (§5.3, §17.3)
  var hz = hazardsFor(w), block = hz.filter(function(h){ return h.severity === 'block'; })[0];
  if (block) banners = advisoryBanner(block) + banners;
  document.getElementById('panel-recommend').classList.toggle('advisory-locked', !!block);
  hz.filter(function(h){ return h.severity === 'warn'; }).slice(0, 1).forEach(function(h){ banners += advisoryBanner(h, true); });
  (ranked.notes || []).filter(function(n){ return n.kind === 'gate'; }).forEach(function(n){ banners += '<div class="status-banner closed" role="status">' + ic('info') + '<div>' + esc(n.text) + ' <span class="ev-pill">' + EV_LABEL[n.evidence] + '</span></div></div>'; });
  (ranked.notes || []).filter(function(n){ return n.kind === 'banner'; }).forEach(function(n){ banners += '<div class="status-banner advisory" role="status">' + ic('info') + '<div>' + esc(n.banner) + ' <span class="ev-pill">' + EV_LABEL[n.evidence] + '</span></div></div>'; });
  var moon = getMoonPhase(new Date()), ts = top.length ? top[0].score : 0;
  var conf = ts >= 60 ? {lv:5,txt:'Very high confidence'} : ts >= 40 ? {lv:4,txt:'High confidence'} : ts >= 25 ? {lv:3,txt:'Moderate confidence'} : {lv:2,txt:'Mixed conditions'};
  var sL = {summer:'Summer',autumn:'Autumn',winter:'Winter',spring:'Spring'}, wL = {sunny:'Sunny',overcast:'Overcast',rain:'Light rain',windy:'Windy',coldfront:'Cold front',stormgap:'Storm gap'}, cL = {crystal:'Crystal clear',clear:'Clear',offcolour:'Off colour',murky:'Murky'};
  var vs = document.getElementById('venue'), venueName = vs.options[vs.selectedIndex] ? vs.options[vs.selectedIndex].text : w.name;
  var h = banners + '<div class="conditions-bar"><span class="chip">' + ic('pin').replace('<svg','<svg style="width:14px;height:14px"') + esc(venueName) + '</span><span class="chip">' + sL[ctx.season] + '</span><span class="chip">' + wL[ctx.weather] + '</span><span class="chip">' + cL[ctx.clarity] + '</span><span class="chip mono">' + ctx.temp + '°C</span>';
  if (ctx.tide) h += '<span class="chip">Tide ' + ctx.tide + '</span>';
  if (ctx.tideRange) h += '<span class="chip">' + ctx.tideRange.replace(/^./, function(c){ return c.toUpperCase(); }) + ' tides (approx.)</span>';
  if (ctx.clarityCm != null) h += '<span class="chip mono">' + ctx.clarityCm + ' cm visibility</span>';
  h += '</div>';
  var dots = ''; for (var d = 0; d < 5; d++) dots += '<span class="dot' + (d < conf.lv ? ' filled' : '') + '"></span>';
  h += '<div class="confidence-bar"><span class="conf-label">Confidence</span><span class="conf-dots">' + dots + '</span><span class="conf-text">' + conf.txt + '</span><span class="moon-badge">' + ic('moon') + moon.phase + ' <small>' + moon.note.replace(/!$/,'') + '</small></span></div>';
  h += whyLine(ranked.notes, w, scoreWater);
  if (forLabel) h += '<div class="for-label">' + esc(forLabel) + '</div>';
  h += '<div class="fly-list">';
  top.forEach(function(item, i){ var f = pool[item.key]; if (f) h += flyCard(item.key, f, i, item, true); });
  h += '</div>';
  if (also.length) h += '<div class="also"><strong>Also worth trying:</strong> ' + also.map(function(s){ return pool[s.key] ? pool[s.key].name : ''; }).filter(Boolean).join(', ') + '</div>';
  var res = document.getElementById('results'); res.innerHTML = h;
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ res.querySelectorAll('.score-fill').forEach(function(el){ el.style.setProperty('--p', el.getAttribute('data-p')); }); }); });
  document.getElementById('print-card-area').style.display = 'none';
  lastRec = {top:top, ctx:ctx, pool:pool, blocked:!!block};
  if (window.innerWidth < 960) res.scrollIntoView({behavior: REDUCE ? 'auto' : 'smooth', block:'start'});
}
// Four cards always render: a pool with fewer than four patterns is topped up from the region's
// fly box, then from library patterns of the same water kind
function topUpPool(pool, k, w){
  if (Object.keys(pool).length >= 4) return pool;
  var out = {}; for (var x in pool) out[x] = pool[x];
  var R = REGIONS[k];
  Object.keys(R.flies).forEach(function(key){ if (!out[key]) out[key] = withMeta(key, R.flies[key]); });
  if (Object.keys(out).length < 4){
    var salt = /estuary|lagoon|flats|surf|reef|bluewater|channel/.test(w.type || ''), want = salt ? ['baitfish', 'shrimp', 'crab', 'popper'] : ['streamer', 'nymph', 'baitfish'];
    Object.keys(AF.flies).sort().forEach(function(key){ if (Object.keys(out).length < 8 && !out[key] && want.indexOf(AF.flies[key].type) > -1) out[key] = withMeta(key, AF.flies[key]); });
  }
  return out;
}
function copyCtx(ctx, o){ var c = {}; for (var k in ctx) c[k] = ctx[k]; for (k in o) c[k] = o[k]; return c; }
// A legacy water scored by the generic formula (only when the gate removed its trout)
function genericView(w, ignoreClosure){
  var v = {}; for (var k in w) v[k] = w[k];
  v.legacyKey = null; v.legacyVenue = false;
  v.months = String(w.months || 'GGGGGGGGGGGG').replace(/X/g, ignoreClosure ? 'G' : 'T');
  if (ignoreClosure) v.species = w.species.slice();
  return v;
}
// Flies for the open species: the region's own patterns plus library patterns for those species
function poolFor(k, species){
  var out = {}, R = REGIONS[k];
  Object.keys(R.flies).forEach(function(key){ var f = AF.flies[key] || {}; if (species.some(function(s){ return flyFits(f, s); })) out[key] = withMeta(key, R.flies[key]); });
  Object.keys(AF.flies).forEach(function(key){ if (!out[key] && species.some(function(s){ return flyFits(AF.flies[key], s); })) out[key] = withMeta(key, AF.flies[key]); });
  return out;
}
function withMeta(key, f){ var a = AF.flies[key] || {}; return { key: key, name: f.name, sz: f.sz, type: f.type, why: f.why, tip: f.tip, when: f.when || '', species: f.species || a.species || [], tags: f.tags || a.tags || [], origin: f.origin || a.origin, originConfidence: f.originConfidence || a.originConfidence }; }
function nearestOpenWater(k, w, month){
  var list = regionWaters(k).filter(function(x){ return x.id !== w.id && openSpecies(x, month).length && x.status !== 'conservation-only'; });
  if (!list.length) return null;
  var d = function(x){ return w.p && x.p ? Math.hypot(w.p[0] - x.p[0], w.p[1] - x.p[1]) : 99; };
  list.sort(function(a, b){ return d(a) - d(b) || (a.id < b.id ? -1 : 1); });
  return list[0];
}
// Four cards always render: when gates leave fewer, rank the rest of the pool by the base formula alone
function fallbackRank(pool, ctx, w, have){
  var seen = {}; have.forEach(function(x){ seen[x.key] = 1; });
  var v = genericView(w, true), sp = v.species.length ? v.species : ['trout'];
  return Object.keys(pool).filter(function(k){ return !seen[k]; }).map(function(k){ var f = pool[k]; return { key: k, score: Math.round(genericBase({ key: k, tags: f.tags || [], species: f.species || [] }, withDerived(ctx, false), v, sp) * 10) / 10, notes: [] }; })
    .sort(function(a, b){ return b.score - a.score || (a.key < b.key ? -1 : 1); });
}
// "Why" line: the top rule that fired, with its evidence tag (§5.3, §14.2.3)
function whyLine(notes, w, sw){
  var fired = (notes || []).filter(function(n){ return n.kind === 'rule' && n.d; }).sort(function(a, b){ return Math.abs(b.d) - Math.abs(a.d) || (a.id < b.id ? -1 : 1); });
  var info = (notes || []).filter(function(n){ return n.kind === 'rule' && !n.d && n.text; });
  var text, ev;
  if (fired.length){ text = fired[0].text || ruleLabel(fired[0].id); ev = fired[0].evidence; }
  else if (sw.legacyKey){ text = 'Local guide knowledge for this water and today\'s conditions'; ev = 'guide-consensus'; }
  else { text = 'Species, season and the fly\'s fit for today\'s conditions'; ev = sw.monthsEvidence === 'sourced' ? 'guide-consensus' : 'inferred'; }
  var h = '<div class="why-line"><b>Why</b> ' + esc(text) + ' · <span class="ev-pill">' + EV_LABEL[ev] + '</span></div>';
  if (info.length) h += '<ul class="advice-list">' + info.slice(0, 3).map(function(n){ return '<li>' + esc(n.text) + ' <span class="ev-pill">' + EV_LABEL[n.evidence] + '</span></li>'; }).join('') + '</ul>';
  return h;
}
// A plain-language label for a rule that has no advice line: its species and condition
function ruleLabel(id){
  var m = AFRICA_RULES_META.filter(function(r){ return r.id === id; })[0]; if (!m) return id;
  var c = String(m.condition || '').replace(/`/g, '').replace(/===?/g, ' is ').replace(/'/g, '').replace(/waterTempDrop24h/g, 'water temperature drop').replace(/waterTemp/g, 'water temperature').replace(/clarityCm/g, 'visibility (cm)').replace(/flowTrend/g, 'flow').replace(/tideRange/g, 'tide range').replace(/daysAfterNeap/g, 'days after neap').replace(/daysFromSpring/g, 'days from spring tide').replace(/windClass|wind/g, 'wind').replace(/lowLight/g, 'low light').replace(/coldFrontDaysAgo/g, 'days since a cold front').replace(/water\.type/g, 'water type').replace(/\s+/g, ' ').trim();
  var who = (m.speciesText || '').split(/,\s*/).map(function(k){ k = k.trim(); return k === 'yf_*' ? 'yellowfish' : AF.species[k] ? speciesName(k) : k.replace(/_/g, ' '); }).join(', ');
  return (who && who !== '*' ? who.charAt(0).toUpperCase() + who.slice(1) + ': ' : '') + (c || 'conditions match');
}
function closedBanner(speciesText, waterName, reason){
  reason = reason || {};
  var src = reason.sourceUrl ? ' <a href="' + esc(reason.sourceUrl) + '" target="_blank" rel="noopener">Source</a>' : ' Source: ' + esc(reason.source || 'see Rules and permits');
  var date = reason.lastVerified ? ', verified ' + fmtDate(reason.lastVerified) : '';
  return '<div class="status-banner closed" role="status">' + ic('info') + '<div><b>Closed season for ' + esc(speciesText) + ' on ' + esc(waterName) + '.</b> ' + esc(reason.text || '') + (reason.datesUnknown && !/Exact dates/.test(reason.text || '') ? ' Exact dates not published; confirm with the club or Ezemvelo.' : '') + src + date + '.</div></div>';
}
function fmtDate(iso){ var p = String(iso).split('-'); return p.length === 3 ? (+p[2]) + ' ' + MON3[+p[1] - 1] + ' ' + p[0] : iso; }

function printCard(){
  if (!lastRec){ showToast('Get a recommendation first'); return; }
  if (lastRec.blocked){ showToast('Printing is off for waters under a travel advisory'); return; }
  var R = REGIONS[currentRegion], flies = lastRec.pool || R.flies, vs = document.getElementById('venue');
  var h = '<div class="print-card"><div class="title-2">' + R.name + ' fly card</div><div class="caption-5 muted">' + vs.options[vs.selectedIndex].text + ' · ' + lastRec.ctx.season + ' · ' + lastRec.ctx.temp + '°C · ' + new Date().toLocaleDateString('en-ZA') + '</div>';
  lastRec.top.forEach(function(item, i){ var f = flies[item.key]; if (f) h += '<div class="top-fly-row"><span class="top-fly-rank">' + (i+1) + '</span><span class="top-fly-name">' + f.name + '</span><span class="top-fly-count">' + hookSize(f.sz) + '</span><span class="badge ' + f.type + '">' + f.type + '</span></div>'; });
  h += '<div class="caption-5 muted">Weather ' + lastRec.ctx.weather + ' · Wind ' + lastRec.ctx.wind + ' · Pressure ' + pressureVal + ' · Moon ' + getMoonPhase(new Date()).phase + '</div></div>';
  var pa = document.getElementById('print-card-area'); pa.innerHTML = h; pa.style.display = 'block';
  setTimeout(function(){ try { window.print(); } catch(e) {} }, 300);
}
