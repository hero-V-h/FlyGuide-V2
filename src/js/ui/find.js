// ── Find: type a fish, a country, a region, a water or a town, and the map goes there ──
// A fish opens the map on every visible region that holds it (one region: straight in;
// one country: that country; several: Africa) and marks those regions and countries.
// Places go straight to their level. Countries and regions outside the rollout are never found.

var FIND = { index: null, items: [], active: -1, q: '' };
var FIND_STOP = { where: 1, can: 1, i: 1, to: 1, catch: 1, find: 1, fish: 1, fishing: 1, for: 1, in: 1, the: 1, a: 1, an: 1, of: 1, go: 1, want: 1, near: 1, at: 1, on: 1, best: 1, fly: 1, me: 1, show: 1, take: 1, places: 1, place: 1, spots: 1, spot: 1 };
var FIND_KIND = { species: 'Fish', country: 'Country', region: 'Region', water: 'Water', town: 'Town' };

function findNorm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function findRegionVisible(k){ return LEGACY_KEYS.indexOf(k) > -1 || regionVisible(k); }
function findRegionWaters(k){
  if (LEGACY_KEYS.indexOf(k) < 0) return regionWaters(k).filter(function(w){ return w.status !== 'conservation-only'; });
  var out = [];
  for (var id in AF.waters){ var w = AF.waters[id]; if (w.region === k && w.status !== 'conservation-only' && (w.legacyVenue || w.legacyExtra)) out.push(w); }
  return out;
}
// Does a water hold this species? A group (yellowfish) is held by a water that lists any of its
// members; a water that lists only the group does not count for each member.
function waterHolds(w, s){
  var want = speciesMembers(s).concat([s]);
  return (w.species || []).some(function(x){ return want.indexOf(x) > -1; });
}
// Visible regions that hold a species, each with the waters that do
function regionsForSpecies(s){
  var out = [];
  ALL_REGION_KEYS.forEach(function(k){
    if (!findRegionVisible(k)) return;
    var ws = findRegionWaters(k).filter(function(w){ return waterHolds(w, s); });
    var r = AF.regions[k];
    if (ws.length || (r && (r.speciesKeys || []).some(function(x){ return x === s || speciesMembers(s).indexOf(x) > -1; }))) out.push({ k: k, waters: ws.map(function(w){ return w.id; }) });
  });
  return out;
}

function buildFindIndex(){
  var ix = [];
  var add = function(kind, key, label, sub, terms, extra){ ix.push({ kind: kind, key: key, label: label, sub: sub, n: findNorm(label), t: ' ' + findNorm(terms.join(' ')) + ' ', x: extra || 0 }); };
  // countries
  visibleCountries().forEach(function(c){
    var alt = (COUNTRY_NAMES.filter(function(x){ return x.iso === c.iso2; })[0] || { names: [] }).names;
    add('country', c.iso2, c.name, countryBlock(c.iso2) ? 'Travel advisory' : countryLine(c), [c.name, c.iso2].concat(alt));
  });
  // regions and their towns
  ALL_REGION_KEYS.forEach(function(k){
    if (!findRegionVisible(k)) return;
    var m = REGION_META[k], R = REGIONS[k], iso = regionCountry(k), cn = countryName(iso);
    add('region', k, R.name, (LEGACY_KEYS.indexOf(k) > -1 ? m.sub + ' · ' : '') + cn, [R.name, m.short, m.sub, R.tag || '', cn], 1);
    (m.towns || []).forEach(function(t){ add('town', k + '|' + t.n, t.n, 'Town · ' + R.name, [t.n]); });
    findRegionWaters(k).forEach(function(w){ add('water', w.id, w.name, R.name + ' · ' + cn, [w.name], 0.5); });
  });
  // fish that live in at least one visible region
  for (var s in AF.species){
    var sp = AF.species[s], rs = regionsForSpecies(s);
    if (!rs.length) continue;
    var cs = {}; rs.forEach(function(r){ cs[regionCountry(r.k)] = 1; });
    var nC = Object.keys(cs).length;
    add('species', s, sp.common, rs.length + (rs.length === 1 ? ' region' : ' regions') + (nC > 1 ? ' in ' + nC + ' countries' : ' · ' + countryName(Object.keys(cs)[0])), [sp.common, sp.sci || '', s.replace(/_/g, ' ')].concat((sp.group || []).filter(function(g){ return regionsForSpecies(g).length; }).map(speciesName)), 2);
  }
  FIND.index = ix;
}

// One-letter slips are forgiven on words of five letters or more
function nearWord(a, b){
  if (Math.abs(a.length - b.length) > 1) return false;
  var i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length){
    if (a[i] === b[j]){ i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
function findSearch(q){
  if (!FIND.index) buildFindIndex();
  var all = findNorm(q).split(' ').filter(Boolean), toks = all.filter(function(t){ return !FIND_STOP[t]; });
  if (!toks.length) toks = all;
  if (!toks.length) return [];
  var qn = toks.join(' ');
  var res = [];
  FIND.index.forEach(function(e){
    var score = 0;
    for (var i = 0; i < toks.length; i++){
      var t = toks[i];
      if (e.t.indexOf(' ' + t) > -1) score += 3;
      else if (t.length >= 3 && e.t.indexOf(t) > -1) score += 1;
      else if (t.length >= 5 && e.t.split(' ').some(function(w){ return w.length >= 4 && (nearWord(t, w) || nearWord(t, w.slice(0, t.length))); })) score += 1;
      else return;
    }
    if (e.n === qn) score += 8; else if (e.n.indexOf(qn) === 0) score += 4;
    res.push({ e: e, s: score + e.x });
  });
  res.sort(function(a, b){ return (b.s - a.s) || (a.e.label.length - b.e.label.length); });
  // keep the list short and varied: at most four waters and four towns
  var out = [], per = { water: 0, town: 0 };
  for (var i = 0; i < res.length && out.length < 8; i++){
    var k = res[i].e.kind;
    if (per[k] !== undefined && ++per[k] > 4) continue;
    out.push(res[i].e);
  }
  return out;
}

// ── The box ──────────────────────────────────────────────────
function findInput(){
  var inp = document.getElementById('find-input'), q = inp.value;
  FIND.q = q;
  document.getElementById('find-clear').hidden = !q;
  FIND.items = q.trim() ? findSearch(q) : [];
  FIND.active = FIND.items.length ? 0 : -1;
  renderFindList();
}
function renderFindList(){
  var list = document.getElementById('find-list'), inp = document.getElementById('find-input');
  var q = FIND.q.trim();
  if (!q){ list.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); return; }
  var icon = { species: 'fish', country: 'globe', region: 'map', water: 'water', town: 'pin', page: 'grid' };
  list.innerHTML = FIND.items.length ? FIND.items.map(function(e, i){
    return '<li role="option" id="find-opt-' + i + '" class="find-opt' + (i === FIND.active ? ' active' : '') + '" aria-selected="' + (i === FIND.active) + '" onpointerdown="event.preventDefault()" onclick="findPick(' + i + ')">' + ic(icon[e.kind]) + '<span class="t"><b>' + esc(e.label) + '</b><span>' + esc(e.sub) + '</span></span><span class="find-kind">' + FIND_KIND[e.kind] + '</span></li>';
  }).join('') : '<li class="find-none" role="presentation">Nothing found for “' + esc(q) + '”. Try a fish (tigerfish, trout), a country, a region or a water.</li>';
  list.hidden = false;
  inp.setAttribute('aria-expanded', 'true');
  if (FIND.active > -1) inp.setAttribute('aria-activedescendant', 'find-opt-' + FIND.active); else inp.removeAttribute('aria-activedescendant');
}
function findKey(e){
  var n = FIND.items.length;
  if (e.key === 'ArrowDown' && n){ e.preventDefault(); FIND.active = (FIND.active + 1) % n; renderFindList(); }
  else if (e.key === 'ArrowUp' && n){ e.preventDefault(); FIND.active = (FIND.active - 1 + n) % n; renderFindList(); }
  else if (e.key === 'Enter'){ e.preventDefault(); if (FIND.active > -1) findPick(FIND.active); }
  else if (e.key === 'Escape'){ e.stopPropagation(); if (FIND.q) findReset(); else e.target.blur(); }
}
function findReset(){
  var inp = document.getElementById('find-input'); inp.value = ''; FIND.q = ''; FIND.items = [];
  document.getElementById('find-clear').hidden = true;
  renderFindList(); inp.focus();
}
function findBlur(){ setTimeout(function(){ if (document.activeElement !== document.getElementById('find-input')){ var l = document.getElementById('find-list'); l.hidden = true; document.getElementById('find-input').setAttribute('aria-expanded', 'false'); } }, 120); }
function findFocus(){ if (!FIND.index) setTimeout(function(){ if (!FIND.index) buildFindIndex(); }, 0); if (FIND.q.trim()) renderFindList(); }
// From the header: open Explore and put the cursor in the box
function openFind(){
  if (currentPanel !== 'explore') go('explore');
  setTimeout(function(){
    document.getElementById('map-section').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
    document.getElementById('find-input').focus({ preventScroll: true });
  }, 60);
}

function findPick(i){
  var e = FIND.items[i]; if (!e) return;
  var inp = document.getElementById('find-input');
  inp.value = e.label; FIND.q = e.label; FIND.items = [];
  document.getElementById('find-list').hidden = true; inp.setAttribute('aria-expanded', 'false');
  inp.blur();
  if (currentPanel !== 'explore') go('explore');
  document.getElementById('map-card').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
  if (e.kind !== 'species') MAP.find = null;
  if (e.kind === 'country') mapCountry(e.key);
  else if (e.kind === 'region') mapRegion(e.key);
  else if (e.kind === 'town') mapRegion(e.key.split('|')[0]);
  else if (e.kind === 'water') selectWater(AF.waters[e.key].region, e.key);
  else findSpecies(e.key);
  applyFindMarks();
}

// ── A fish: where it lives ───────────────────────────────────
function findSpecies(s){
  var rs = regionsForSpecies(s);
  if (!rs.length) return;
  var cs = []; rs.forEach(function(r){ var c = regionCountry(r.k); if (cs.indexOf(c) < 0) cs.push(c); });
  MAP.find = { species: s, regions: rs, countries: cs };
  if (rs.length === 1) mapRegion(rs[0].k);
  else if (cs.length === 1){ if (MAP.mode === 'country' && MAP.country === cs[0]) renderMapSide(); else mapCountry(cs[0]); }
  else if (MAP.mode === 'africa'){ renderMapSide(); placeLabels(); } else mapAfrica();
}
function clearFind(){
  MAP.find = null;
  var inp = document.getElementById('find-input'); if (inp){ inp.value = ''; FIND.q = ''; document.getElementById('find-clear').hidden = true; }
  applyFindMarks(); renderMapSide();
}
// Mark the countries, regions and waters that hold the fish; the rest step back
function applyFindMarks(){
  var F = MAP.find, rk = F ? F.regions.map(function(r){ return r.k; }) : [], ws = {};
  if (F) F.regions.forEach(function(r){ r.waters.forEach(function(id){ ws[id] = 1; }); });
  document.querySelectorAll('#map-overlay .mk-country').forEach(function(el){ var on = F && F.countries.indexOf(el.getAttribute('data-c')) > -1; el.classList.toggle('match', !!on); el.classList.toggle('dim', !!F && !on); });
  document.querySelectorAll('.cshape').forEach(function(el){ el.classList.toggle('match', !!F && F.countries.indexOf(el.getAttribute('data-c')) > -1); });
  document.querySelectorAll('#map-overlay .mk[data-r]').forEach(function(el){ var on = F && rk.indexOf(el.getAttribute('data-r')) > -1; el.classList.toggle('match', !!on); el.classList.toggle('dim', !!F && !on); });
  document.querySelectorAll('#map-overlay .mk-venue').forEach(function(el){ var on = F && ws[el.getAttribute('data-w')]; el.classList.toggle('match', !!on); el.classList.toggle('dim', !!F && !on && rk.indexOf((el.getAttribute('data-k') || '').replace('venue-', '')) > -1); });
}
// The side panel's block for a fish search, above the level's own content
function findSideHtml(){
  var F = MAP.find; if (!F) return '';
  var sp = AF.species[F.species], name = sp ? sp.common : speciesName(F.species);
  var here = MAP.mode !== 'africa' && MAP.mode !== 'country' ? F.regions.filter(function(r){ return r.k === MAP.mode; })[0] : null;
  var h = '<div class="find-side"><div class="find-side-head"><div><div class="eyebrow">Where to catch</div><h3 class="heading-6">' + esc(name) + '</h3></div><button type="button" class="icon-btn" onclick="clearFind()" aria-label="Clear the fish search">' + ic('x') + '</button></div>';
  if (here){
    h += '<p class="body-6">' + (here.waters.length ? here.waters.length + (here.waters.length === 1 ? ' water' : ' waters') + ' in ' + esc(REGIONS[here.k].name) + ' hold ' + esc(name.toLowerCase()) + ', marked on the map.' : esc(REGIONS[here.k].name) + ' holds ' + esc(name.toLowerCase()) + '.') + '</p>';
    var others = F.regions.length - 1;
    if (others) h += '<button type="button" class="link" onclick="findSpecies(\'' + F.species + '\');applyFindMarks()">See all ' + F.regions.length + ' regions</button>';
    return h + '</div>';
  }
  h += '<p class="body-6">' + F.regions.length + (F.regions.length === 1 ? ' region' : ' regions') + (F.countries.length > 1 ? ' in ' + F.countries.length + ' countries' : '') + ', marked on the map.</p>';
  F.countries.forEach(function(iso){
    var list = F.regions.filter(function(r){ return regionCountry(r.k) === iso; });
    if (F.countries.length > 1) h += '<div class="eyebrow side-sub">' + esc(countryName(iso)) + '</div>';
    h += list.map(function(r){
      var locked = !canUseRegion(r.k);
      return '<button type="button" class="list-btn small" onclick="mapRegion(\'' + r.k + '\')">' + regionThumb(r.k) + '<span class="t"><b>' + esc(REGIONS[r.k].name) + '</b><span>' + (r.waters.length ? r.waters.length + (r.waters.length === 1 ? ' water' : ' waters') : 'In the region') + (locked ? ' · Pro' : '') + '</span></span>' + ic('arrow') + '</button>';
    }).join('');
  });
  return h + '</div>';
}
// "/" opens the search from anywhere outside a text field
document.addEventListener('keydown', function(e){
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
  var t = e.target, tag = t && t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
  if (document.getElementById('scrim').classList.contains('open') || document.getElementById('auth-overlay').style.display === 'block' || document.querySelector('#plan-screen.open, #legal-overlay.open')) return;
  e.preventDefault(); openFind();
});
