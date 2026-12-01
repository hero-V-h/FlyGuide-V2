// Regulation cards (§16.2). Every card shows issuer, licence and price with its date, how to
// buy, season, limits, C&R and gear, legal basis, Last verified, a Source link and the footer
// "Confirm with the authority before you fish." Aggregator or nodata rows hide their figures.
var CONF_LABEL = { high: 'High', medium: 'Medium', low: 'Low', none: 'None' };
function rulesCard(g){
  if (!g) return '';
  var f = g.flags || [], hide = (f.indexOf('aggregator') > -1 || f.indexOf('nodata') > -1 || g.confidence === 'none' || !g.sourceUrl) && !g.structured;
  hide = hide || (f.indexOf('nodata') > -1);
  var pills = '<span class="pill pill-conf">' + CONF_LABEL[g.confidence] + ' confidence</span>';
  if (f.indexOf('expired') > -1) pills += '<span class="pill pill-expired">Expired</span>';
  if (f.indexOf('draft') > -1) pills += '<span class="pill pill-draft">Draft</span>';
  if (f.indexOf('conflict') > -1) pills += '<span class="pill pill-conflict">Sources differ</span>';
  if (f.indexOf('unverified') > -1) pills += '<span class="pill pill-unverified">Unverified</span>';
  var title = g.issuer || g.jurisdiction.text || g.id;
  var h = '<article class="rules-card' + (f.indexOf('expired') > -1 ? ' is-expired' : '') + '" data-reg="' + esc(g.id) + '"><div class="rc-head"><div><div class="eyebrow">' + esc(g.jurisdiction.text || countryName(g.jurisdiction.country)) + '</div><h4 class="title-2">' + esc(title) + '</h4></div><div class="rc-pills">' + pills + '</div></div>';
  if (hide){
    h += '<p class="rc-hidden">Rules not yet verified. Contact the local authority or lodge.</p>';
  } else {
    var row = function(label, v){ return v ? '<div class="rc-row"><dt>' + label + '</dt><dd>' + esc(v) + '</dd></div>' : ''; };
    h += '<dl class="rc-grid">';
    h += row('Licence and price', g.licence.costText);
    h += row('How to buy', g.licence.buy);
    h += row('Season', g.season.rule);
    h += row('Limits', [g.limits.bag, g.limits.size].filter(Boolean).join(' · '));
    h += row('Catch and release, gear', g.limits.cnr);
    h += row('Protected areas', g.protectedAreas);
    h += row('Rule', g.text);
    h += row('Legal basis', g.legalBasis);
    h += '</dl>';
    if (g.limits.table && g.limits.table.length) h += '<div class="table-wrap"><table class="rc-table"><tr><th>Species</th><th>Min size</th><th>Bag per day</th></tr>' + g.limits.table.map(function(t){ return '<tr><td>' + esc(t.name) + '</td><td class="mono">' + esc(t.size || '—') + '</td><td class="mono">' + esc(t.bag || '—') + '</td></tr>'; }).join('') + '</table></div>';
    if (f.indexOf('expired') > -1) h += '<p class="rc-note">This tariff ran to ' + esc(g.validTo || 'its stated end date') + '. A newer one was not found.</p>';
    if (f.indexOf('draft') > -1) h += '<p class="rc-note">Draft gazette figures; may differ in the portal.</p>';
    if (f.indexOf('old') > -1 || f.indexOf('old-source') > -1) h += '<p class="rc-note">Source dated before 2023.</p>';
  }
  h += '<div class="rc-foot"><span>Last verified ' + fmtDate(g.lastVerified) + '</span>' + (g.sourceUrl ? '<a href="' + esc(g.sourceUrl) + '" target="_blank" rel="noopener">' + ic('link') + 'Source</a>' : '<span>Source: ' + esc((g.sources || [])[0] || 'research gap') + '</span>') + '</div>';
  h += '<p class="rc-confirm">Confirm with the authority before you fish.</p></article>';
  return h;
}
// The country summary card (§4.5): the strongest national rule plus its date
function countryRulesCard(iso){
  var list = AFRICA_REGULATIONS.filter(function(g){ return g.jurisdiction.country === iso; });
  if (!list.length) return '<div class="rules-card"><p class="rc-hidden">Rules not yet verified. Contact the local authority or lodge.</p></div>';
  var order = { high: 0, medium: 1, low: 2, none: 3 };
  list.sort(function(a, b){ return (b.structured ? 1 : 0) - (a.structured ? 1 : 0) || order[a.confidence] - order[b.confidence]; });
  return rulesCard(list[0]) + (list.length > 1 ? '<button type="button" class="btn btn-secondary btn-sm" onclick="openRules(\'' + iso + '\')">' + ic('scroll') + 'All ' + list.length + ' rules for ' + esc(countryName(iso)) + '</button>' : '');
}
