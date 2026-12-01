// Advisory and hazard banners and chips (§17.3).
// block: red banner, not dismissible. warn: amber banner, dismissible for the session
// (memory only). info: neutral chip on the detail card only.
var DISMISSED_WARN = {};
function advisoryBanner(h, dismissible){
  if (!h) return '';
  if (h.severity === 'warn' && DISMISSED_WARN[h.id]) return '';
  var fcdo = /gov\.uk/.test(h.source || '') || /FCDO/.test(h.text);
  var src = h.source ? ' <a href="' + esc(h.source) + '" target="_blank" rel="noopener">Source</a>' : '';
  var line = esc(h.text) + (h.kind === 'advisory' ? ' Source: ' + (fcdo ? 'UK FCDO' : 'travel advice') + (h.sourceDate ? ', updated ' + esc(h.sourceDate) : '') + '. Advice changes; check the current advice before you travel.' + ((h.flags || []).indexOf('secondary') > -1 || (h.flags || []).indexOf('aggregator') > -1 ? ' (summary; check gov.uk)' : '') : (h.sourceDate ? ' (' + esc(h.sourceDate) + ')' : ''));
  var cls = h.severity === 'block' ? 'closed' : 'advisory';
  var x = dismissible && h.severity === 'warn' ? '<button type="button" class="banner-x" aria-label="Dismiss for this visit" onclick="dismissWarn(\'' + h.id + '\',this)">' + ic('x') + '</button>' : '';
  return '<div class="status-banner ' + cls + '" role="status" data-hz="' + esc(h.id) + '">' + ic(h.severity === 'block' ? 'warning' : 'info') + '<div>' + (h.kind === 'advisory' ? '<b>Travel advisory.</b> ' : '') + line + src + '</div>' + x + '</div>';
}
function dismissWarn(id, btn){ DISMISSED_WARN[id] = 1; var b = btn.closest('.status-banner'); if (b) b.remove(); }
var HZ_KIND_LABEL = { advisory: 'Travel advisory', wildlife: 'Wildlife', health: 'Health', biosecurity: 'Biosecurity', water: 'Water', access: 'Access', security: 'Security' };
function hazardChips(w, max){
  return hazardsFor(w).slice(0, max || 3).map(function(h){ return '<span class="chip hz-' + h.severity + '" title="' + esc(h.text) + '">' + (h.severity !== 'info' ? ic('warning') : '') + HZ_KIND_LABEL[h.kind] + '</span>'; }).join('');
}
// "Parts of {country} are under UK travel advice: {areas}."
function countryAdvisoryLine(iso){
  var parts = countryAdvisories(iso).filter(function(h){ return h.severity !== 'info'; });
  var whole = countryBlock(iso);
  if (whole) return advisoryBanner(whole);
  if (!parts.length) return '';
  var areas = parts.map(function(h){ return (h.scope.areas || []).join('; ').replace(/^[A-Z]{2}:\s*/, ''); }).filter(Boolean).join('; ');
  return '<div class="status-banner advisory" role="status">' + ic('info') + '<div>Parts of ' + esc(countryName(iso)) + ' are under UK travel advice: ' + esc(areas.slice(0, 260)) + (areas.length > 260 ? '…' : '') + ' <a href="' + esc(parts[0].source || 'https://www.gov.uk/foreign-travel-advice') + '" target="_blank" rel="noopener">Source</a></div></div>';
}
