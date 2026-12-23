// ── Proto-FlyGuide: the decluttered shell ────────────────────────────────────
// Same data, engine and features as the app. This file only rearranges: one header with
// search, five tabs instead of a More menu, a full-screen map with one panel about the place,
// and long lists that show a line each until opened. Loaded just before init.js, so it can
// extend the shared functions before the app starts.

var GROUPS = {
  map: ['explore'], pick: ['recommend'], flies: ['flybox', 'hatch', 'rig', 'tippet'],
  guide: ['knowledge', 'rules', 'chat'], log: ['log', 'stats']
};
var SUB_LABEL = { flybox: 'Fly box', hatch: 'Hatches', rig: 'Rigs', tippet: 'Tippet', knowledge: 'Learn', rules: 'Rules', chat: 'Ask', log: 'Sessions', stats: 'Stats' };
var PRO_SUBS = { rig: 1, tippet: 1, chat: 1, log: 1, stats: 1 };
var groupLast = {}, placeTabNow = 'waters', sheetAt = 'half', PLACE = { key: '' };
function $id(x){ return document.getElementById(x); }
function groupOf(id){ for (var g in GROUPS) if (GROUPS[g].indexOf(id) > -1) return g; return 'map'; }
function wide(){ return window.innerWidth >= 960; }

WHATS_NEW[3] = [
  'The map fills the screen, with one panel about the place you are looking at.',
  'Every feature is one tap away in the sidebar, or in the five tabs on a phone. There is no More menu.',
  'Search is on every screen. It finds fish, places and tools, such as "knots" or "permits".',
  'Pick a fly shows results straight away and updates as you change the conditions.',
  'Rules, species and flies show one line each. Tap a line to open it.'
];

// ── Fold: a card that shows only its heading until it is opened ──
function fold(card, headSel, note){
  if (!card || card.classList.contains('fold')) return;
  var head = card.querySelector(headSel); if (!head) return;
  card.classList.add('fold'); head.classList.add('fold-head');
  head.setAttribute('role', 'button'); head.setAttribute('tabindex', '0'); head.setAttribute('aria-expanded', 'false');
  if (note){ var n = document.createElement('span'); n.className = 'fold-note'; n.textContent = note; head.appendChild(n); }
}
function foldAll(root, cardSel, headSel, note){ if (root) root.querySelectorAll(cardSel).forEach(function(c){ fold(c, headSel, note && note(c)); }); }
function toggleFold(head){
  var card = head.closest('.fold'), open = !card.classList.contains('open');
  card.classList.toggle('open', open); head.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', function(e){
  var head = e.target.closest && e.target.closest('.fold-head');
  if (head && !e.target.closest('a,button,input,select')) toggleFold(head);
});
document.addEventListener('keydown', function(e){
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('fold-head')){ e.preventDefault(); toggleFold(e.target); }
});

// ── Rearrange the shared screens once, before the app starts ──
(function layout(){
  // Pick a fly: four quick conditions first, the rest under "More conditions"
  var form = document.querySelector('#panel-recommend .rec-form'), card = document.createElement('div');
  $id('rec-h').textContent = 'Pick a fly';
  card.className = 'cond';
  var fieldOf = function(id){ return $id(id).closest('.field'); };
  var grid = function(cls, ids){ var g = document.createElement('div'); g.className = cls; ids.forEach(function(id){ g.appendChild(fieldOf(id)); }); return g; };
  var press = $id('pressureRow'), newIn = $id('new-inputs'), row = form.querySelector('.btn-row');
  card.appendChild(grid('cond-one', ['venue']));
  card.appendChild(grid('cond-two', ['weather', 'clarity', 'surface', 'tod']));
  var more = document.createElement('details'); more.className = 'cond-more';
  more.innerHTML = '<summary><span>More conditions</span><small id="cond-now"></small></summary><div class="cond-body"></div>';
  var body = more.querySelector('.cond-body');
  body.appendChild(grid('cond-two', ['species', 'level', 'temp', 'wind', 'season', 'month']));
  var pf = document.createElement('div'); pf.className = 'seg-field';
  pf.innerHTML = '<span class="seg-label">Barometric pressure</span>'; pf.appendChild(press); body.appendChild(pf);
  body.appendChild(newIn);
  card.appendChild(more);
  form.querySelectorAll('.input-group:not(#new-inputs)').forEach(function(g){ g.remove(); });
  form.insertBefore(card, row);
  // live weather sits under the water it fills in for
  ['weather-prompt', 'weather-loading', 'weather-error', 'weather-card'].forEach(function(id){ card.insertBefore($id(id), card.children[card.children.length - 2]); });
  row.querySelector('.btn-primary').lastChild.textContent = 'Show my flies';
  var head = document.querySelector('#panel-recommend .rec-results .sec-head');
  head.removeAttribute('style'); head.appendChild(row.querySelector('.btn-secondary'));
  $id('panel-recommend').querySelector('.rec-results').insertAdjacentHTML('afterbegin', '<p class="sr-only" id="rec-live" role="status"></p>');

  // Region choice on the screens that depend on it
  [['recommend', 'rec'], ['flybox', 'fb'], ['hatch', 'ha'], ['rig', 'rig']].forEach(function(x){
    $id('panel-' + x[0]).querySelector('.page-head').insertAdjacentHTML('beforeend', '<div class="for-region"><label for="region-' + x[1] + '">Region</label><select id="region-' + x[1] + '" data-region-select onchange="chooseRegion(this)"></select></div>');
  });

  // Catch log: history first; the form opens from one button
  var form2 = document.querySelector('#log-content .log-form'), label = form2.previousElementSibling, acts = form2.querySelector('.log-actions');
  var hist = $id('entries-list').parentNode, hh = hist.querySelector('.sec-head');
  var tools = document.createElement('div'); tools.className = 'hist-tools';
  acts.querySelectorAll('.btn-secondary').forEach(function(b){ b.classList.add('btn-sm'); tools.appendChild(b); });
  hh.appendChild(tools);
  label.remove(); form2.id = 'log-form'; form2.hidden = true;
  acts.insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-secondary" onclick="openLogForm(false)">Cancel</button>');
  $id('log-content').insertAdjacentHTML('afterbegin', '<button type="button" class="btn btn-primary" id="log-open" aria-expanded="false" aria-controls="log-form" onclick="openLogForm(true)">' + ic('plus') + 'Log a session</button>');
  $id('log-open').after(form2);

  // Rules: your own permits come before the reference list
  var rules = $id('rules-content'), wallet = document.createElement('details');
  wallet.className = 'wallet-box'; wallet.innerHTML = '<summary>' + ic('shield') + '<span>My permits</span></summary>';
  wallet.appendChild($id('permit-wallet')); rules.parentNode.insertBefore(wallet, rules);

  // Rigs and tippet answer as you choose: no button to press
  $id('rig-season').value = getTempSeason(new Date().getMonth() + 1);
  $id('rig-result').insertAdjacentHTML('beforebegin', '<p class="caption-5 muted rig-scope" id="rig-scope" hidden>This is a general trout setup. For other fish, open a water on the map and look under Tackle.</p>');
  [['rig', buildRigLive], ['tippet', calcTippetLive]].forEach(function(x){
    var p = $id('panel-' + x[0]); p.querySelector('.btn-row').remove(); p.addEventListener('change', x[1]);
  });

  // The old More sheet is not needed
  $id('more-sheet').remove();

  // Every region can be logged, not only the first four
  var sel = $id('log-region');
  ALL_REGION_KEYS.forEach(function(k){ if (LEGACY_KEYS.indexOf(k) < 0 && regionVisible(k)){ var o = document.createElement('option'); o.value = o.textContent = REGIONS[k].name; sel.appendChild(o); } });
  movePlaceHead();
})();

// The place name leads the panel on wide screens and sits top left on the map on phones
function movePlaceHead(){
  var slot = $id(wide() ? 'place-slot-panel' : 'place-slot-map'), h = $id('place-head');
  if (h.parentNode !== slot) slot.appendChild(h);
}

function buildRigLive(){ $id('rig-scope').hidden = LEGACY_KEYS.indexOf(currentRegion) > -1; if (isProUser()) buildRig(); }
function calcTippetLive(){ if (isProUser()) calcTippet(); }

// ── Regions ──────────────────────────────────────────────────
function regionOptions(){
  var by = {}, order = [];
  ALL_REGION_KEYS.forEach(function(k){
    if (LEGACY_KEYS.indexOf(k) < 0 && !regionVisible(k)) return;
    var iso = regionCountry(k); if (!by[iso]){ by[iso] = []; order.push(iso); } by[iso].push(k);
  });
  order.sort(function(a, b){ return a === 'ZA' ? -1 : b === 'ZA' ? 1 : countryName(a) < countryName(b) ? -1 : 1; });
  return order.map(function(iso){ return '<optgroup label="' + esc(countryName(iso)) + '">' + by[iso].map(function(k){ return '<option value="' + k + '">' + esc(REGIONS[k].name) + (canUseRegion(k) ? '' : ' (Pro)') + '</option>'; }).join('') + '</optgroup>'; }).join('');
}
var regionSelPro = null;
function syncRegionSelects(){
  var pro = isProUser(), fill = regionSelPro !== pro, html = fill ? regionOptions() : ''; regionSelPro = pro;
  document.querySelectorAll('[data-region-select]').forEach(function(s){ if (fill) s.innerHTML = html; s.value = currentRegion; });
}
// Choosing a region on any screen also takes the map there, so both always agree
function chooseRegion(sel){
  var k = sel.value;
  if (!setRegion(k, { silent: true })){ syncRegionSelects(); return; }
  if (MAP.mode !== k) mapRegion(k);
}
var baseSetRegion = setRegion;
setRegion = function(k, opts){
  var ok = baseSetRegion(k, { silent: true });   // the place box already says so
  if (ok){
    syncRegionSelects();
    if (currentPanel === 'recommend') quietRecommend();
    if (currentPanel === 'rig') buildRigLive();
    if (MAP.markers.length) placeChrome();
  }
  return ok;
};
// The panel's list and card already show every water: no second list to build
buildVenues = function(){};

// ── Navigation ───────────────────────────────────────────────
function goGroup(g){ go(groupLast[g] || GROUPS[g][0]); }
var baseGo = go;
go = function(id, opts){
  baseGo(id, opts); id = currentPanel;
  var g = groupOf(id), subs = $id('subtabs'); groupLast[g] = id;
  document.body.setAttribute('data-panel', id);
  document.querySelectorAll('.tabbar .tab').forEach(function(b){ if (b.getAttribute('data-group') === g) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  subs.hidden = GROUPS[g].length < 2;
  subs.innerHTML = subs.hidden ? '' : GROUPS[g].map(function(p){ return '<button type="button" onclick="go(\'' + p + '\')"' + (p === id ? ' aria-current="page"' : '') + '>' + SUB_LABEL[p] + (PRO_SUBS[p] ? '<span class="pro-tag">Pro</span>' : '') + '</button>'; }).join('');
  if (id === 'explore') setSheet(sheetAt);
  if (id === 'recommend') quietRecommend();
  if (id === 'rig') buildRigLive();
  if (id === 'tippet') calcTippetLive();
  if (id === 'knowledge') foldLearn();
  if (id === 'rules') foldRules();
};

// ── Map panel ────────────────────────────────────────────────
var placeActKey = '';
function levelOf(){ return MAP.mode === 'africa' ? 'africa' : MAP.mode === 'country' ? 'country' : 'region'; }
function placeChrome(){
  var lvl = levelOf(), box = $id('place'), open = lvl === 'region' && canUseRegion(MAP.mode), acts = '';
  box.setAttribute('data-level', lvl); box.classList.toggle('has-sel', lvl === 'region' && !!MAP.sel);
  if (lvl === 'region' && !MAP.sel) acts = [['recommend', 'target', 'Pick a fly'], ['flybox', 'fly', 'Fly box'], ['hatch', 'calendar', 'Hatches'], ['rules', 'scroll', 'Rules']]
    .map(function(a){ return '<button type="button" onclick="placeGo(\'' + a[0] + '\')">' + ic(a[1]) + '<span>' + a[2] + '</span></button>'; }).join('');
  var key = lvl + (acts ? 1 : 0);
  if (placeActKey !== key){ placeActKey = key; $id('place-acts').innerHTML = acts; $id('place-acts').hidden = !acts; }
  $id('place-tabs').hidden = !open || !!MAP.sel;
  var season = open && !MAP.sel && placeTabNow === 'season' && currentRegion === MAP.mode;
  $id('place-season').hidden = !season; $id('map-side').hidden = season;
  $id('tab-waters').setAttribute('aria-selected', String(!season)); $id('tab-season').setAttribute('aria-selected', String(season));
}
function placeTab(t){ placeTabNow = t; placeChrome(); $id('place-scroll').scrollTop = 0; }
// A feature for the region on the map
function placeGo(panel){
  var k = MAP.mode;
  if (panel === 'rules') return openRules(regionCountry(k));
  if (setRegionIfAllowed(k)) go(panel);
}
var baseRenderMapSide = renderMapSide;
renderMapSide = function(initial){
  baseRenderMapSide(initial);
  var key = MAP.mode + '|' + (MAP.mode === 'country' ? MAP.country : '') + '|' + (MAP.sel || '');
  if (MAP.sel && levelOf() === 'region'){
    $id('map-side').insertAdjacentHTML('afterbegin', '<button type="button" class="all-waters" onclick="clearWater()">' + ic('back') + 'All waters in ' + esc(REGION_META[MAP.mode].short) + '</button>');
  } else if (MAP.mode === 'country' && MAP.country === 'ZA'){
    $id('map-side').querySelector('.side-body').insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-secondary btn-sm za-rules" onclick="openRules(\'ZA\')">' + ic('scroll') + 'Rules and permits for South Africa</button>');
  }
  plainHeads($id('map-side'));
  if (levelOf() === 'region') shortList($id('map-side'));
  foldAll($id('map-side'), '.tackle-list > .rules-card, .side-body > .rules-card', '.rc-head');
  // no filter that would list nothing
  if (MAP.mode === 'africa') $id('map-side').querySelectorAll('.seg .press-btn').forEach(function(b){
    var f = (/'(\w+)'/.exec(b.getAttribute('onclick')) || [])[1]; b.hidden = f !== 'all' && !visibleCountries().some(function(c){ return countryGroup(c) === f; });
  });
  if (PLACE.key !== key){
    var lvlKey = key.split('|')[0] + key.split('|')[1];
    if (PLACE.lvl !== lvlKey) placeTabNow = 'waters';
    PLACE.key = key; PLACE.lvl = lvlKey; $id('place-scroll').scrollTop = 0;
    if (sheetAt !== 'half' && !initial) setSheet('half');
  }
  placeChrome();
};
// Leave one water, back to the region's list
function clearWater(){
  var was = MAP.sel; MAP.sel = null;
  document.querySelectorAll('.mk-venue.sel').forEach(function(el){ el.classList.remove('sel'); });
  renderMapSide(); requestRender();
  var btn = [].slice.call(document.querySelectorAll('#map-side .list-btn')).filter(function(b){ return (b.getAttribute('onclick') || '').indexOf("'" + was + "'") > -1; })[0];
  if (btn && fromKeyboard()) btn.focus();
}
var baseMapUp = mapUp;
mapUp = function(){ if (MAP.sel && levelOf() === 'region') return clearWater(); baseMapUp(); };
var baseSetCrumb = setCrumb;
setCrumb = function(){
  baseSetCrumb();
  $id('crumb-home').hidden = MAP.mode === 'africa';
  document.querySelector('.region-pill').title = 'Search for another place';
};

// Lists and pins use a water's short name; its card keeps the full one. "Upper Zambezi at Katima
// Mulilo (incl. Mambova Rapids, …)" loses the bracket, unless two waters would then read the same.
function shortName(n){ return String(n).replace(/\s*\([^()]*\)/g, '').trim() || n; }
var baseRegionPins = regionPins;
regionPins = function(k){
  var pins = baseRegionPins(k), seen = {};
  pins.forEach(function(p){ var s = shortName(p.name); seen[s] = (seen[s] || 0) + 1; });
  pins.forEach(function(p){ var s = shortName(p.name); if (seen[s] === 1) p.name = s; });
  return pins;
};
function shortList(root){
  var names = [].slice.call(root.querySelectorAll('.side-body .list-btn .t b')), seen = {};
  names.forEach(function(b){ var s = shortName(b.textContent); seen[s] = (seen[s] || 0) + 1; });
  names.forEach(function(b){ var s = shortName(b.textContent); if (seen[s] === 1 && s !== b.textContent) b.textContent = s; });
}

// Camera and labels keep clear of the chrome this shell draws over the map
var baseCamFor = camFor;
camFor = function(x0, y0, x1, y1, pad){
  var P = typeof pad === 'number' ? { t: pad, r: pad, b: pad, l: pad } : { t: pad.t, r: pad.r, b: pad.b, l: pad.l };
  if (!wide()){ P.t = Math.max(P.t, 60); P.r = Math.max(P.r, MAP.mode === 'africa' ? 0 : 60); P.b = Math.max(P.b, 44) + sheetPx('half'); }
  else if (levelOf() === 'region'){ P.l = Math.max(P.l, 150); P.r = Math.max(P.r, 150); }
  return baseCamFor(x0, y0, x1, y1, P);
};
measureChips = function(){
  var st = $id('map-stage'), r = st.getBoundingClientRect(), z = st.querySelector('.zoom-ctl').getBoundingClientRect(), c = $id('place-head').getBoundingClientRect(), on = !wide();
  chipCache = { _zoom: { w: z.width, h: z.bottom - r.top - 16 }, _crumb: { w: on ? c.width : 0, h: on ? c.height : 0 } };
};

// ── Phone sheet: three heights, by drag, tap or keyboard ─────
function sheetPx(at){ var H = $id('map-card').clientHeight || window.innerHeight - 120; return at === 'peek' ? 92 : at === 'full' ? H - 68 : Math.round(H * 0.42); }
function setSheet(at){
  sheetAt = at;
  var card = $id('map-card'), H = card.clientHeight; if (!H) return;
  card.style.setProperty('--sheet', sheetPx(at) + 'px'); card.style.setProperty('--sheet-full', sheetPx('full') + 'px');
  card.setAttribute('data-sheet', at);
  $id('grab').setAttribute('aria-label', at === 'full' ? 'Show more of the map' : 'Show more of the list');
}
function sheetStep(){ setSheet(sheetAt === 'peek' ? 'half' : sheetAt === 'half' ? 'full' : 'half'); }
(function sheetDrag(){
  var box = $id('place'), grab = $id('grab'), d = null, swallow = false;
  grab.addEventListener('click', function(e){ if (swallow){ swallow = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  grab.addEventListener('pointerdown', function(e){ if (wide()) return; d = { y: e.clientY, h: sheetPx(sheetAt), t: performance.now(), moved: false }; swallow = false; try { grab.setPointerCapture(e.pointerId); } catch(err) {} });
  grab.addEventListener('pointermove', function(e){
    if (!d) return; var dy = d.y - e.clientY;
    if (!d.moved && Math.abs(dy) < 5) return;
    d.moved = true; box.classList.add('drag');
    $id('map-card').style.setProperty('--sheet', Math.max(sheetPx('peek'), Math.min(sheetPx('full'), d.h + dy)) + 'px');
  });
  var end = function(e){
    if (!d) return; var s = d; d = null; box.classList.remove('drag');
    if (!s.moved) return;
    swallow = true;
    var dy = s.y - e.clientY, v = dy / Math.max(1, performance.now() - s.t), order = ['peek', 'half', 'full'], i = order.indexOf(sheetAt), h = s.h + dy;
    // a flick moves one step; otherwise the nearest height wins
    if (Math.abs(v) > 0.5) return setSheet(order[Math.max(0, Math.min(2, i + (v > 0 ? 1 : -1)))]);
    setSheet(order.slice().sort(function(a, b){ return Math.abs(sheetPx(a) - h) - Math.abs(sheetPx(b) - h); })[0]);
  };
  grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
})();
window.addEventListener('resize', function(){ movePlaceHead(); if (!wide()) setSheet(sheetAt); });

// ── Pick a fly: results on arrival, then live ────────────────
function quietRecommend(){
  var res = $id('results');
  res.scrollIntoView = function(){}; res.classList.add('quiet');   // no scroll and no re-dealing while the form changes
  try { recommend(); } finally { delete res.scrollIntoView; }
}
var baseRecommend = recommend;
recommend = function(){
  var res = $id('results'), quiet = Object.prototype.hasOwnProperty.call(res, 'scrollIntoView');
  if (!quiet) res.classList.remove('quiet');
  baseRecommend();
  foldAll(res, '.fly:not(.lead)', '.fly-header', flySize);
  condSummary();
  var top = res.querySelector('.fly.lead .fly-name'); $id('rec-live').textContent = top ? 'Top pick: ' + top.textContent : '';
};
function flySize(c){ var b = c.querySelector('.fly-meta b'); return b ? b.textContent : ''; }
function condSummary(){
  var txt = function(id){ var s = $id(id); return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : ''; };
  var p = document.querySelector('#pressureRow .active');
  $id('cond-now').textContent = [$id('temp').value + ' °C', txt('wind').toLowerCase() + ' wind', (p ? p.textContent.toLowerCase() : '') + ' pressure', txt('month')].join(' · ');
}
(function liveConditions(){
  var form = document.querySelector('#panel-recommend .rec-form'), t = 0;
  var later = function(){ clearTimeout(t); t = setTimeout(quietRecommend, 60); };
  form.addEventListener('change', later);
  form.addEventListener('click', function(e){ if (e.target.closest('.press-btn')) later(); });
})();
var baseFishDone = applyWeather;
applyWeather = function(){ baseFishDone(); quietRecommend(); };

// ── Fly box, rules, log ──────────────────────────────────────
var baseBuildFlybox = buildFlybox;
buildFlybox = function(){ baseBuildFlybox(); foldAll($id('flybox-list'), '.fly', '.fly-header', flySize); };

// Species: the main profiles a line each, and the long list of other species in one group
function foldLearn(){
  var sp = $id('know-species'); if (!sp || sp.querySelector('.ops-box')) return;
  foldAll(sp, '.species-card', '.species-header');
  var h = sp.querySelector('[data-tokens] > .sec-head'); if (!h) return;
  var d = document.createElement('details'), s = document.createElement('summary'), box = h.parentNode; d.className = 'ops-box';
  s.textContent = h.textContent; h.remove(); d.appendChild(s);
  while (box.firstChild) d.appendChild(box.firstChild);
  box.appendChild(d);
}
// "ZA/WC club:CPS (Smalblaar, …)" reads "Western Cape · CPS (Smalblaar, …)"
function plainPlace(t){
  return String(t).replace(/^ZA\/([A-Z]+)/, function(m, p){ return ({ GP: 'Gauteng', LP: 'Limpopo', NC: 'Northern Cape', NW: 'North West' })[p] || ZA_PROVINCES[p] || p; })
    .replace(/^([A-Z]{2})\b/, function(m){ return AF.countries[m] ? countryName(m) : m; }).replace(/[,\s]*\b(?:club|park|reserve|estate|region):\s*/g, ' · ');
}
function plainHeads(root){ root.querySelectorAll('.rules-card[data-reg] .rc-head .eyebrow').forEach(function(e){ var t = plainPlace(e.textContent); if (t !== e.textContent) e.textContent = t; }); }
function foldRules(){
  var root = $id('rules-content');
  plainHeads(root);
  // the country is already chosen above
  root.querySelectorAll('.rules-card[data-reg] .rc-head .eyebrow').forEach(function(e){
    var c = countryName(rulesCountry), t = e.textContent;
    if (t.indexOf(c + ' ') === 0){ t = t.slice(c.length).replace(/^[\s,·]+/, ''); e.textContent = t.charAt(0).toUpperCase() + t.slice(1); }
  });
  foldAll(root, '.rules-grid > .rules-card', '.rc-head');
  // clubs and operators: one closed group
  var h = root.querySelector('.sec-head');
  if (h && !h.closest('.ops-box')){
    var d = document.createElement('details'), s = document.createElement('summary'); d.className = 'ops-box';
    s.textContent = h.textContent; d.appendChild(s); h.parentNode.insertBefore(d, h); d.appendChild(h.nextElementSibling); h.remove();
  }
}
var baseBuildRules = buildRules;
buildRules = function(){ baseBuildRules(); foldRules(); };

function openLogForm(on){
  $id('log-form').hidden = !on; $id('log-open').hidden = on; $id('log-open').setAttribute('aria-expanded', String(on));
  (on ? $id('log-date') : $id('log-open')).focus({ preventScroll: !on });
}
var baseSaveEntry = saveEntry;
saveEntry = function(){ var n = catchEntries.length; baseSaveEntry(); if (catchEntries.length > n) openLogForm(false); };
var baseRenderLog = renderLog;
renderLog = function(){
  baseRenderLog();
  var none = !catchEntries.length;
  $id('log-content').classList.toggle('is-empty', none);
  if (none) $id('entries-list').innerHTML = '<div class="empty-log"><b>No sessions yet</b>Log your first trip and it appears here.</div>';
};

// ── Account, alerts and settings ─────────────────────────────
function openMenu(){ openSheet('menu-sheet'); }
function showWhatsNew(){
  var seen = null; try { seen = localStorage.getItem('fg_phase_seen'); localStorage.removeItem('fg_phase_seen'); } catch(e) {}
  maybeShowWhatsNew();
  try { if (seen) localStorage.setItem('fg_phase_seen', seen); } catch(e) {}
}
var baseUpdateApp = updateAppForUser;
updateAppForUser = function(){
  baseUpdateApp();
  var u = currentUser, guest = !u || u.guest, name = guest ? 'Guest' : (u.name || 'Angler'), plan = guest ? 'Sign in or create an account' : $id('trial-chip').textContent;
  document.body.classList.toggle('is-pro', isProUser());
  $id('you-name').textContent = $id('menu-name').textContent = name;
  $id('menu-plan').textContent = plan; $id('you-plan').textContent = guest ? 'Account and settings' : plan;
  syncRegionSelects();
  if (MAP.markers.length) placeChrome();
};
var baseSyncTheme = syncThemeButton;
syncThemeButton = function(){ baseSyncTheme(); $id('theme-btn').insertAdjacentText('beforeend', currentTheme() === 'dark' ? 'Light mode' : 'Dark mode'); };

// ── Search: tools as well as fish and places, from any screen ─
FIND_KIND.page = 'Tool';
var FIND_PAGES = [
  ['recommend', 'Pick a fly', 'The best flies for today', 'recommend recommendation conditions weather suggestion which'],
  ['flybox', 'Fly box', 'Every pattern for your region', 'flies patterns dry nymph streamer emerger popper'],
  ['hatch', 'Hatch calendar', 'Month by month', 'hatches season insects months when'],
  ['rig', 'Rig builder', 'Two fly rigs', 'dropper leader setup'],
  ['tippet', 'Tippet guide', 'Strength, diameter and leader length', 'line leader calculator'],
  ['rules', 'Rules and permits', 'Licences, seasons and limits', 'regulations permit licence license bag limit legal wallet dffe'],
  ['chat', 'Ask FlyGuide', 'Ask a question', 'chat assistant help ai'],
  ['log', 'Catch log', 'Log a session', 'catches sessions diary record export csv'],
  ['stats', 'Stats', 'Your sessions in charts', 'charts graphs best'],
  ['knowledge:species', 'Species profiles', 'Learn', 'identify identification fish'],
  ['knowledge:entomology', 'Insects', 'Learn', 'entomology bugs mayfly caddis midge'],
  ['knowledge:water', 'Reading water', 'Learn', 'river pools runs seams'],
  ['knowledge:casting', 'Casting', 'Learn', 'cast roll double haul'],
  ['knowledge:knots', 'Knots', 'Learn', 'knot tie wire bite'],
  ['knowledge:temp', 'Water temperature', 'Learn', 'temperature warm cold'],
  ['knowledge:regs', 'Regulations guide', 'Learn', 'regulations']
];
var baseBuildFindIndex = buildFindIndex;
buildFindIndex = function(){
  baseBuildFindIndex();
  FIND_PAGES.forEach(function(p){ FIND.index.push({ kind: 'page', key: p[0], label: p[1], sub: p[2], n: findNorm(p[1]), t: ' ' + findNorm(p[1] + ' ' + p[3]) + ' ', x: 1.5 }); });
};
var baseFindPick = findPick;
findPick = function(i){
  var e = FIND.items[i];
  if (!e || e.kind !== 'page'){ baseFindPick(i); return; }
  findReset(); $id('find-input').blur();
  var at = e.key.split(':'); go(at[0]);
  if (at[1]) document.querySelectorAll('.know-nav-btn').forEach(function(b){ if ((b.getAttribute('onclick') || '').indexOf("'" + at[1] + "'") > -1) b.click(); });
};
openFind = function(){ var i = $id('find-input'); i.focus({ preventScroll: true }); i.select(); };

// ── Sidebar: full, or a strip of icons (wide screens; remembered on this device) ──
function setSide(slim){
  document.body.classList.toggle('side-slim', slim);
  var b = $id('side-toggle'), t = slim ? 'Expand the sidebar' : 'Collapse the sidebar';
  b.setAttribute('aria-expanded', String(!slim)); b.setAttribute('aria-label', t); b.title = t;
  document.querySelectorAll('.side-nav button').forEach(function(n){
    if (!n._name) n._name = n.textContent.replace(/Pro$/, '').trim();
    if (slim) n.title = n._name; else n.removeAttribute('title');
  });
}
function toggleSide(){
  var slim = !document.body.classList.contains('side-slim'), c = MAP.cam, home = levelCam(), s = c.s;
  var moved = Math.abs(Math.log(c.s / home.s)) > 0.01 || Math.hypot(c.x - home.x, c.y - home.y) * c.s > 4;
  setSide(slim);
  try { localStorage.setItem('fg_side', slim ? 'slim' : 'full'); } catch(e) {}
  // the map refits itself when its size changes: put back a view the user had moved to
  if (moved && currentPanel === 'explore') requestAnimationFrame(function(){ requestAnimationFrame(function(){ MAP.cam = { x: c.x, y: c.y, s: s }; renderMap(); placeLabels(); }); });
}
// the whole search box is the target, not just the text field inside it
$id('find').querySelector('.find-box').addEventListener('click', function(e){ if (!e.target.closest('button')) $id('find-input').focus(); });
(function(){ var v = null; try { v = localStorage.getItem('fg_side'); } catch(e) {} setSide(v === 'slim'); })();
