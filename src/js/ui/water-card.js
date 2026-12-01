// Water cards (§5.2 featured waters) and the map detail card (§4.5).
function waterChips(w){
  var month = new Date().getMonth() + 1, rc = rulesChip(w, month);
  var acc = phaseText(w.access);
  var h = '<span class="chip"><b>Access</b> ' + esc(acc ? acc.slice(0, 90) + (acc.length > 90 ? '…' : '') : 'Not documented') + '</span>';
  h += '<span class="chip"><b>Best</b> ' + esc(phaseText(w.best || w.season) || monthsBest(w.months)) + '</span>';
  h += '<span class="chip rules-' + rc.cls + '"><b>Rules</b> ' + rc.label + '</span>';
  var permit = (w.regulationIds || []).map(function(id){ return AF.regs[id]; }).filter(Boolean)[0];
  if (permit) h += '<span class="chip"><b>Permit</b> ' + esc((permit.issuer || permit.id).split(/[(;·]/)[0].trim()) + '</span>';
  if (cnrRequired(w)) h += '<span class="chip"><b>C&amp;R</b> required</span>';
  h += hazardChips(w, 3);
  if (w.pPrecision === 'estimate') h += '<span class="chip chip-approx">Approximate location</span>';
  return h;
}
function waterCard(w, i, k){
  var blocked = isBlocked(w), info = waterInfo(w);
  var h = '<article class="venue-card water-card"><div class="venue-head"><span class="num">' + (w.pinNum || i + 1) + '</span><div><div class="venue-name">' + esc(info.name) + '</div><div class="venue-type">' + esc(info.type) + '</div></div></div>';
  h += '<div class="venue-body"><div class="chips">' + waterChips(w) + '</div>';
  if (info.desc) h += '<div class="venue-desc">' + esc(info.desc) + '</div>';
  h += '<div class="venue-flies"><strong>Top flies:</strong> ' + esc(info.flies) + '</div>';
  h += '<div class="venue-actions">' + (blocked ? '' : '<button class="btn btn-forest btn-sm" onclick="fishHereWater(\'' + k + '\',\'' + w.id + '\')">' + ic('target') + 'Fish here</button>') + (w.p && w.pPrecision !== 'tbd' && !w.noPin ? '<button class="btn btn-secondary btn-sm" onclick="selectWater(\'' + k + '\',\'' + w.id + '\',{scroll:true})">' + ic('pin') + 'Show on map</button>' : '<span class="caption-5 muted">Location to be confirmed</span>') + '</div></div></article>';
  return h;
}
// Fish here for any water: switch region, set the venue, open Recommend
function fishHereWater(k, id){
  var w = AF.waters[id] || AF.waters[k + ':' + id];
  if (!w) return;
  if (isBlocked(w)){ showToast('Fish here is off for waters under a travel advisory'); return; }
  if (!setRegionIfAllowed(k)) return;
  var sel = document.getElementById('venue'), val = w.legacyVenue ? w.val : w.id;
  for (var j = 0; j < sel.options.length; j++){ if (sel.options[j].value === val){ sel.selectedIndex = j; break; } }
  onVenueChange();
  go('recommend');
  showToast('Venue set to ' + w.name);
}
