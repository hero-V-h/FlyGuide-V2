// Rules and permits panel (#rules, free for everyone, §5.14).
var rulesCountry = null, rulesArea = 'all';
function openRules(iso){ if (iso) rulesCountry = iso; rulesArea = 'all'; go('rules'); }
var ZA_PROVINCES = { WC: 'Western Cape', KZN: 'KwaZulu-Natal', MP: 'Mpumalanga', EC: 'Eastern Cape', FS: 'Free State', GP: 'Other provinces', LP: 'Other provinces', NC: 'Other provinces', NW: 'Other provinces' };
// Group cards by province, park or club rather than by the raw jurisdiction string
function areaOf(g){
  var t = String(g.jurisdiction.text || ''), m = /^[A-Z]{2}\/([A-Z]+)/.exec(t);
  if (m) return ZA_PROVINCES[m[1]] || m[1];
  if (/park:\s*SANParks/i.test(t)) return 'SANParks';
  t = t.replace(/^[A-Z]{2}\b[\s,]*/, '').replace(/\s*\(.*$/, '').trim();
  if (!t || /^national/i.test(t) || /^(inland|marine|coast)/i.test(t)) return 'National';
  return t.length > 28 ? t.slice(0, 26) + '…' : t;
}
// The panel is rebuilt only when what it shows changes (country, area, Pro state)
var rulesKey = null;
function buildRules(){
  var key = (rulesCountry || '') + '|' + rulesArea + '|' + isProUser();
  if (key === rulesKey && document.getElementById('rules-content').firstChild) return;
  rulesKey = key;
  var list = visibleCountries().filter(function(c){ return AFRICA_REGULATIONS.some(function(g){ return g.jurisdiction.country === c.iso2; }); });
  if (!rulesCountry || !list.some(function(c){ return c.iso2 === rulesCountry; })) rulesCountry = list.some(function(c){ return c.iso2 === 'ZA'; }) ? 'ZA' : (list[0] || {}).iso2;
  var iso = rulesCountry;
  var h = '<div class="field rules-country"><label for="rules-country">Country</label><select id="rules-country" onchange="rulesCountry=this.value;rulesArea=\'all\';buildRules()">' + list.map(function(c){ return '<option value="' + c.iso2 + '"' + (c.iso2 === iso ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>';
  h += countryAdvisoryLine(iso);
  var regs = AFRICA_REGULATIONS.filter(function(g){ return g.jurisdiction.country === iso; });
  var areas = []; regs.forEach(function(g){ var a = areaOf(g); if (areas.indexOf(a) < 0) areas.push(a); });
  if (areas.length > 1) h += '<div class="press-row seg rules-areas" role="group" aria-label="Province, park or club">' + ['all'].concat(areas).map(function(a){ return '<button type="button" class="press-btn' + (rulesArea === a ? ' active' : '') + '" aria-pressed="' + (rulesArea === a) + '" onclick="rulesArea=this.getAttribute(\'data-a\');buildRules()" data-a="' + esc(a) + '">' + esc(a === 'all' ? 'All' : a.length > 34 ? a.slice(0, 32) + '…' : a) + '</button>'; }).join('') + '</div>';
  if (iso === 'ZA') h += '<div class="dffe-box">' + ic('link') + '<div><a class="btn btn-primary btn-sm" href="https://fishing.dffe.gov.za" target="_blank" rel="noopener">Buy your DFFE permit</a> <span class="body-6">or at any Post Office. The portal may not download permits on iPhone or iPad; use Chrome on Android or Windows. <a href="https://www.theatlanticdrift.co.za/guides/fishing-permit" target="_blank" rel="noopener">Source</a></span></div></div>';
  h += '<div class="rules-grid">' + regs.filter(function(g){ return rulesArea === 'all' || areaOf(g) === rulesArea; }).map(rulesCard).join('') + '</div>';
  var ops = operatorsFor({ country: iso }).sort(function(a, b){ return (a.url ? 0 : 1) - (b.url ? 0 : 1) || (a.name < b.name ? -1 : 1); });
  var blockedCountry = !!countryBlock(iso);
  if (ops.length){
    h += '<div class="sec-head"><span class="sec-label">Clubs, operators and authorities · ' + ops.length + '</span></div><div class="rules-grid">';
    h += ops.map(function(o){ return operatorCard(o, blockedCountry); }).join('');
    h += '</div>';
  }
  document.getElementById('rules-content').innerHTML = h;
  rulesKey = rulesCountry + '|' + rulesArea + '|' + isProUser();
  buildPermitWallet();
}
