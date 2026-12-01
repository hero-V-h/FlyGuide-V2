// Tackle cards (§15.2): read only, on water detail and species cards. Not wired into the
// rig builder. A dash in the brief means not sourced, shown as "Not documented".
function tackleFor(speciesList){
  var out = [], seen = {};
  (speciesList || []).forEach(function(s){
    AFRICA_TACKLE.tackle.forEach(function(t){ if (!seen[t.id] && t.species.indexOf(s) > -1){ seen[t.id] = 1; out.push(t); } });
  });
  return out;
}
function tackleCard(t){
  var row = function(label, v){ v = phaseText(v); return '<div class="rc-row"><dt>' + label + '</dt><dd>' + (v ? esc(v) : 'Not documented') + '</dd></div>'; };
  var who = t.species.map(speciesName).join(', ');
  var h = '<article class="rules-card tackle-card"><div class="rc-head"><div><div class="eyebrow">' + esc(who) + '</div><h4 class="title-2">' + esc(phaseText(t.context).replace(/^./, function(c){ return c.toUpperCase(); })) + '</h4></div><div class="rc-pills"><span class="ev-pill">' + (EV_LABEL[t.evidence] || t.evidence) + '</span></div></div><dl class="rc-grid">';
  h += row('Rod', t.rod) + row('Line and backing', [t.line, t.backing].filter(Boolean).join('; ')) + row('Leader', t.leader) + row('Tippet, bite tippet or wire', [t.tippet, t.wire].filter(Boolean).join('; ')) + row('Hooks', t.hooks);
  if (t.notes) h += row('Notes', t.notes);
  h += '</dl>';
  var tech = AFRICA_TACKLE.techniques.filter(function(x){ return t.species.some(function(s){ return x.species === s || speciesName(s).toLowerCase() === x.species.toLowerCase(); }); });
  if (tech.length && phaseText(tech[0].note)) h += '<p class="rc-note">' + esc(phaseText(tech[0].note)) + '</p>';
  var src = (t.sources || []).map(function(id){ var u = sourceUrl(id); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]) + '</a>' : esc(id); }).join(' · ');
  return h + (src ? '<div class="rc-foot"><span>Source</span><span>' + src + '</span></div>' : '') + '</article>';
}
// A collapsible "Tackle" block: a few cards, so the detail card stays short
function tackleBlock(speciesList, max){
  var list = tackleFor(speciesList).slice(0, max || 2);
  if (!list.length) return '';
  return '<details class="tackle-block"><summary>' + ic('ruler') + 'Tackle for ' + esc(speciesList.slice(0, 2).map(speciesName).join(' and ')) + '</summary><div class="tackle-list">' + list.map(tackleCard).join('') + '</div></details>';
}
