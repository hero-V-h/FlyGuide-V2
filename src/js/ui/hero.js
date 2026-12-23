// Region switching, hero, season overview and featured waters.

function primeRanges(hatch){
  var on = hatch.map(function(h){ return h.r === 'prime'; }), out = [], i = 0;
  while (i < 12){ if (on[i]){ var j = i; while (j+1 < 12 && on[j+1]) j++; out.push(j > i ? MON3[i] + ' to ' + MON3[j] : MON3[i]); i = j+1; } else i++; }
  return out;
}

function buildHeroMedia(){
  var media = document.getElementById('hero-media'), alts = {dullstroom:'Angler casting across a still dam near Dullstroom', kzn:'Rocky Drakensberg stream below the Amphitheatre in KwaZulu-Natal', ec:'Angler nymphing a grassy Eastern Cape highland stream', cape:'Angler wading a clear mountain river below Western Cape peaks'};
  // photos get their source when first shown (setHero), so start-up decodes one, not four
  media.innerHTML = REGION_ORDER.map(function(k){ return '<img data-k="' + k + '" alt="' + alts[k] + '" decoding="async"/>'; }).join('');
  media.classList.add('snap');
  setTimeout(function(){ media.classList.remove('snap'); }, 600);
}

function setHero(k){
  document.querySelectorAll('#hero-media img').forEach(function(img){
    var on = img.getAttribute('data-k') === k;
    if (on && !img.getAttribute('src')) img.src = REGION_HERO_IMAGES[k];
    img.classList.toggle('on', on);
  });
  // New regions have no photo (hero:null): a typographic plate with the same text layout
  var typo = LEGACY_KEYS.indexOf(k) < 0, plate = document.querySelector('.plate');
  if (plate) plate.classList.toggle('typo', typo);
  var t = document.getElementById('plate-typo');
  if (t) t.innerHTML = typo ? '<span class="pt-mark">' + esc(REGION_META[k].short) + '</span><span class="pt-meta">' + esc(REGIONS[k].tag) + '</span>' : '';
}

function setRegion(regionKey, opts){
  opts = opts || {};
  if (!canUseRegion(regionKey)){ showToast(REGIONS[regionKey].name + ' is part of FlyGuide Pro'); showPlanScreen(); return false; }
  currentRegion = regionKey;
  try { localStorage.setItem('fg_region', regionKey); } catch(e) {}
  var R = REGIONS[regionKey];
  setHero(regionKey);
  document.getElementById('hero-tag').textContent = R.tag;
  document.getElementById('plate-name').textContent = R.name;
  document.getElementById('plate-sub').textContent = REGION_META[regionKey].sub;
  var iso = regionCountry(regionKey);
  // the header names the region and, under it, its area (legacy regions) or its country
  var pillSub = LEGACY_KEYS.indexOf(regionKey) > -1 ? REGION_META[regionKey].sub : countryName(iso);
  document.getElementById('region-pill-label').textContent = REGION_META[regionKey].short;
  document.getElementById('region-pill-sub').textContent = pillSub;
  document.querySelector('.region-pill').setAttribute('aria-label', 'Region: ' + REGION_META[regionKey].short + ', ' + pillSub + '. Change region');
  ['rec-eyebrow','fb-eyebrow','ha-eyebrow'].forEach(function(id){ document.getElementById(id).textContent = R.name; });
  var pr = primeRanges(R.hatch);
  document.getElementById('hp-flies').textContent = Object.keys(R.flies).length;
  document.getElementById('hp-venues').textContent = R.generic ? regionWaters(regionKey).length : R.venueInfo.length;
  document.getElementById('hp-best').textContent = pr[0] || 'Year round';
  var vSel = document.getElementById('venue'); vSel.innerHTML = '';
  for (var v = 0; v < R.venues.length; v++){ var opt = document.createElement('option'); opt.value = R.venueVals[v]; opt.textContent = R.venues[v]; vSel.appendChild(opt); }
  // legacy extras join the legacy dropdown; their scoreAs alias feeds the copied v19 scoreRules
  if (!R.generic) AFRICA_WATERS.forEach(function(w){ if (w.region === regionKey && w.legacyExtra && R.venueVals.indexOf(w.id) < 0 && w.status !== 'conservation-only'){ var o = document.createElement('option'); o.value = w.id; o.textContent = w.name; vSel.appendChild(o); } });
  onVenueChange();
  document.getElementById('log-region').value = R.name;
  resetResults();
  buildOverview(); buildVenues();
  if (currentPanel === 'hatch') buildHatch();   // otherwise go('hatch') builds it when opened
  flyboxFilter = 'all';
  document.querySelectorAll('#flybox-filter .press-btn').forEach(function(b, i){ b.classList.toggle('active', i === 0); });
  if (currentPanel === 'flybox') buildFlybox();
  if (MAP.markers.length) renderMapSide();
  if (!opts.silent) showToast('Switched to ' + R.name);
  return true;
}

function buildOverview(){
  var R = REGIONS[currentRegion], now = new Date().getMonth();
  document.getElementById('ov-title').textContent = R.name + (R.generic ? ' calendar' : ' trout calendar');
  document.getElementById('ov-best').textContent = R.bestMonths;
  document.getElementById('season-bar').innerHTML = R.hatch.map(function(h, i){ return '<div class="m' + (i === now ? ' now' : '') + '" title="' + h.m + ': ' + esc(h.note) + '" role="listitem"><i class="' + h.r + '" aria-hidden="true"></i><span aria-hidden="true">' + MON3[i][0] + '</span><span class="sr-only">' + h.m + ': ' + RATING_LABEL[h.r].toLowerCase() + '</span></div>'; }).join('');
  var h = R.hatch[now];
  document.getElementById('tm-title').textContent = h.m + ' in ' + R.name;
  document.getElementById('tm-flies').innerHTML = '<strong>' + RATING_LABEL[h.r] + '.</strong> ' + esc(h.flies);
  document.getElementById('tm-note').textContent = h.note;
  document.getElementById('tm-rules').innerHTML = monthRulesBanner(currentRegion, now + 1);
}
// "{Water} is closed to {species} this month" + source and date + the open alternatives (§5.2)
function monthRulesBanner(k, month){
  var ws = regionWaters(k).filter(function(w){ return w.status !== 'conservation-only'; }), closed = null, open = [];
  ws.forEach(function(w){ var shut = (w.species || []).filter(function(s){ return !isOpen(s, w, month); }); if (shut.length && !closed) closed = { w: w, sp: shut, st: seasonState(shut[0], w, month) }; if (openSpecies(w, month).length && open.length < 3 && open.indexOf(w.name) < 0) open.push(w.name); });
  if (!closed) return '';
  var r = closed.st.reason || {};
  return '<div class="status-banner closed" role="status">' + ic('info') + '<div><b>' + esc(closed.w.name) + ' is closed to ' + esc(closed.sp.map(speciesName).join(' and ')) + ' this month.</b> ' + esc(r.text || '') + (r.sourceUrl ? ' <a href="' + esc(r.sourceUrl) + '" target="_blank" rel="noopener">Source</a>' : '') + (r.lastVerified ? ', verified ' + fmtDate(r.lastVerified) : '') + '.' + (open.length ? ' Open now: ' + esc(open.join(', ')) + '.' : '') + '</div></div>';
}

function buildVenues(){
  var R = REGIONS[currentRegion], k = currentRegion;
  document.getElementById('venues-title').textContent = R.name + (R.generic ? ' waters' : ' venues');
  var html = '<div class="venue-grid">';
  if (R.generic){
    regionWaters(k).filter(function(w){ return w.status !== 'conservation-only'; }).forEach(function(w, i){ html += waterCard(w, i, k); });
  } else R.venueInfo.forEach(function(v, i){
    var w = AF.waters[k + ':' + REGION_META[k].venues[i].val], month = new Date().getMonth() + 1, rc = w ? rulesChip(w, month) : null;
    html += '<article class="venue-card"><div class="venue-head"><span class="num">' + (i+1) + '</span><div><div class="venue-name">' + v.name + '</div><div class="venue-type">' + v.type + '</div></div></div>';
    html += '<div class="venue-body"><div class="chips"><span class="chip"><b>Access</b> ' + v.access + '</span><span class="chip"><b>Best</b> ' + v.best + '</span>' + (rc ? '<span class="chip rules-' + rc.cls + '"><b>Rules</b> ' + rc.label + '</span>' + hazardChips(w, 3) + (w.pPrecision === 'estimate' ? '<span class="chip chip-approx">Approximate location</span>' : '') : '') + '</div><div class="venue-desc">' + v.desc + '</div><div class="venue-flies"><strong>Top flies:</strong> ' + v.flies + '</div>';
    html += '<div class="venue-actions"><button class="btn btn-forest btn-sm" onclick="fishHere(\'' + k + '\',' + i + ')">' + ic('target') + 'Fish here</button><button class="btn btn-secondary btn-sm" onclick="selectVenue(\'' + k + '\',' + i + ',{scroll:true})">' + ic('pin') + 'Show on map</button></div></div></article>';
  });
  document.getElementById('venues-content').innerHTML = html + '</div>';
}

// Recommend form: species options and the extra inputs follow the selected water (§5.3)
var V19_SPECIES_OPTIONS = null;
function onVenueChange(){
  var k = currentRegion, R = REGIONS[k], sel = document.getElementById('species'), w = venueWater(k, document.getElementById('venue').value);
  if (V19_SPECIES_OPTIONS === null) V19_SPECIES_OPTIONS = sel.innerHTML;
  if (!R.generic){ if (sel.getAttribute('data-mode') !== 'v19'){ sel.innerHTML = V19_SPECIES_OPTIONS; sel.setAttribute('data-mode', 'v19'); } }
  else {
    var cur = sel.value, sp = w ? w.species : [];
    sel.innerHTML = '<option value="any">All species here</option>' + sp.map(function(s){ return '<option value="' + s + '">' + esc(speciesName(s)) + '</option>'; }).join('');
    sel.value = sp.indexOf(cur) > -1 ? cur : 'any'; sel.setAttribute('data-mode', 'generic');
  }
  var extra = document.getElementById('new-inputs'), tidal = !!w && /estuary|lagoon|flats|surf|reef|bluewater|channel|plateau/.test(w.type || '');
  extra.hidden = !R.generic;
  document.getElementById('tide-inputs').hidden = !R.generic || !(tidal || (AF.regions[k] && AF.regions[k].kind !== 'freshwater'));
  if (!document.getElementById('tide-inputs').hidden) document.getElementById('tide-auto').textContent = 'Moon estimate: ' + tideFromMoon(moonAge()).range + ' tides (approx.)';
}

function setRegionIfAllowed(k){ if (!canUseRegion(k)){ showToast(REGIONS[k].name + ' is part of FlyGuide Pro'); showPlanScreen(); return false; } if (k !== currentRegion) setRegion(k); return true; }

function fishHere(k, i){
  if (!setRegionIfAllowed(k)) return;
  var val = REGION_META[k].venues[i].val, sel = document.getElementById('venue');
  for (var j = 0; j < sel.options.length; j++){ if (sel.options[j].value === val){ sel.selectedIndex = j; break; } }
  go('recommend');
  showToast('Venue set to ' + REGION_META[k].venues[i].name);
}
