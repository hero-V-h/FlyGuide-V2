// Operator cards (§18): name, kind, waters, season, booking model, price with its date, link,
// Last verified, and "Prices and seasons change. Confirm with the operator."
// Contact details are plain text (never mailto: or tel:). Inside a block advisory they hide
// behind "Show contact details anyway". Name-only listings show as text, never as a bookable card.
var OP_KIND = { club: 'Club', association: 'Association', lodge: 'Lodge', camp: 'Camp', guide: 'Guide', agent: 'Agent', shop: 'Shop', authority: 'Authority', research: 'Research' };
function operatorsFor(o){
  o = o || {};
  return AFRICA_OPERATORS.filter(function(x){
    if (o.waterIds && x.waterIds.some(function(w){ return o.waterIds.indexOf(w) > -1; })) return true;
    if (o.region && x.regionIds.indexOf(o.region) > -1) return true;
    if (o.ids && o.ids.indexOf(x.id) > -1) return true;
    if (o.country && x.countries.indexOf(o.country) > -1 && !o.waterIds && !o.region && !o.ids) return true;
    return false;
  }).filter(function(x){ return x.kind !== 'research' && (!x.countries.length || x.countries.some(countryVisible)); });
}
function operatorCard(x, blocked){
  var nameOnly = (x.flags || []).indexOf('no-site') > -1 && !x.url;
  var waters = x.waterIds.map(function(id){ return AF.waters[id] ? phaseText(AF.waters[id].name) : ''; }).filter(Boolean).concat(x.regionIds.map(function(k){ return REGIONS[k] ? REGIONS[k].name : ''; }).filter(Boolean));
  var tags = '<span class="ev-pill">' + (OP_KIND[x.kind] || x.kind) + '</span>' + (x.status !== 'active' ? '<span class="ev-pill">' + esc(x.status === 'closed' ? 'Closed' : 'Unverified') + '</span>' : '') + ((x.flags || []).indexOf('no-fly') > -1 || x.fly === false ? '<span class="ev-pill">Conventional tackle</span>' : '');
  if (nameOnly) return '<div class="op-row"><div><b>' + esc(x.name) + '</b> ' + tags + '</div>' + (waters.length ? '<div class="caption-5 muted">' + esc(waters.slice(0, 3).join(', ')) + '</div>' : '') + (x.sourceUrl ? '<a class="caption-5" href="' + esc(x.sourceUrl) + '" target="_blank" rel="noopener">Listed in this source</a>' : '') + '</div>';
  var row = function(label, v){ return v && !/^not found$/i.test(v) ? '<div class="rc-row"><dt>' + label + '</dt><dd>' + esc(v) + '</dd></div>' : ''; };
  var contact = phaseText([x.contact, x.booking].filter(Boolean).join(' · '));
  var h = '<article class="rules-card op-card"><div class="rc-head"><div><h4 class="title-2">' + esc(x.name) + '</h4></div><div class="rc-pills">' + tags + '</div></div><dl class="rc-grid">';
  h += row('Waters', waters.slice(0, 4).join(', ')) + row('Season', phaseText(x.season)) + row('Price', phaseText(x.price));
  if (blocked) h += '<div class="rc-row"><dt>Contact</dt><dd><button type="button" class="link" onclick="this.parentNode.textContent=this.getAttribute(\'data-c\')" data-c="' + esc(contact || 'Not documented') + '">Show contact details anyway</button></dd></div>';
  else h += row('Booking and contact', contact);
  h += '</dl><div class="rc-foot"><span>Last verified ' + fmtDate(x.lastVerified) + '</span>' + (x.url && !blocked ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + ic('link') + esc(x.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').split('/')[0]) + '</a>' : '') + '</div><p class="rc-confirm">Prices and seasons change. Confirm with the operator.</p></article>';
  return h;
}
