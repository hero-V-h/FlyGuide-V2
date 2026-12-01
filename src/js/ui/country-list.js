// Africa view side panel: filter and country list (§4.5).
var countryFilter = 'all';
var COUNTRY_STATUS_TEXT = { live: 'Live', phase2: 'Coming soon', phase3: 'Coming soon', info: 'Info only', excluded: 'Not listed', 'not-researched': 'No information yet' };
// A country is live in the build that ships it (phase 2 countries are live in the phase-2 build)
function liveStatus(c){ return (c.status === 'phase2' || c.status === 'phase3') && c.phase <= PHASE ? 'live' : c.status; }
function countryGroup(c){ var s = liveStatus(c); return s === 'live' ? 'live' : (s === 'info' || s === 'not-researched') ? 'info' : 'soon'; }
function visibleCountries(){ return AFRICA_COUNTRIES.filter(function(c){ return countryVisible(c.iso2) && c.status !== 'excluded'; }); }
function countryLine(c){
  if (countryBlock(c.iso2)) return 'Travel advisory';
  if (c.status === 'not-researched') return 'No information yet';
  if (c.status === 'info') return 'Info only';
  var n = c.regionKeys.filter(regionVisible).length;
  return (liveStatus(c) === 'live' ? '' : 'Coming soon · ') + n + ' region' + (n === 1 ? '' : 's');
}
function countryListHtml(){
  var list = visibleCountries().filter(function(c){ return countryFilter === 'all' || countryGroup(c) === countryFilter; });
  var order = { live: 0, phase2: 1, phase3: 2, info: 3, 'not-researched': 4 };
  list.sort(function(a, b){ return (order[a.status] - order[b.status]) || (a.name < b.name ? -1 : 1); });
  var f = '<div class="press-row seg" role="group" aria-label="Filter countries">' + [['all', 'All'], ['live', 'Live'], ['soon', 'Coming soon'], ['info', 'Info only']].map(function(x){ return '<button type="button" class="press-btn' + (countryFilter === x[0] ? ' active' : '') + '" aria-pressed="' + (countryFilter === x[0]) + '" onclick="setCountryFilter(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
  var h = list.map(function(c){
    var initials = c.iso2;
    return '<button type="button" class="list-btn" onclick="mapCountry(\'' + c.iso2 + '\')"><span class="badge-init' + (c.status === 'info' || c.status === 'not-researched' ? ' hollow' : '') + '" aria-hidden="true">' + initials + '</span><span class="t"><b>' + esc(c.name) + '</b><span>' + esc(countryLine(c)) + '</span></span>' + ic('arrow') + '</button>';
  }).join('');
  return f + '<div class="country-list">' + (h || '<p class="body-6 muted">No countries in this group yet.</p>') + '</div>';
}
function setCountryFilter(f){ countryFilter = f; renderMapSide(); }
