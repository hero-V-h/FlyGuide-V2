// Learn panel: wraps the v19 knowledge content (data/knowledge.js) with animated accordions.

function buildKnowledge(){
  var el = document.getElementById('knowledge-content');
  if (el.innerHTML.length > 100) return;
  buildKnowledgeBase();
  addAfricaLearn(el);
  el.querySelectorAll('.know-card-body').forEach(function(b){
    var kb = document.createElement('div'), kbi = document.createElement('div'); kb.className = 'kb'; kbi.className = 'kbi';
    while (b.firstChild) kbi.appendChild(b.firstChild);
    kb.appendChild(kbi); b.appendChild(kb);
    var head = b.previousElementSibling;
    if (head && head.classList.contains('know-card-header')){
      head.setAttribute('role','button'); head.setAttribute('tabindex','0'); head.setAttribute('aria-expanded', b.classList.contains('open') ? 'true' : 'false');
      head.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggleKnow(head); } });
    }
    if (b.classList.contains('open')) b.parentNode.classList.add('is-open');
  });
  try { ensureReadable(el); } catch(e) {}
}

function toggleKnow(head){
  var body = head.nextElementSibling, open = !body.classList.contains('open');
  body.classList.toggle('open', open); head.parentNode.classList.toggle('is-open', open); head.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function showKnowSection(id, btn){
  document.querySelectorAll('.know-section').forEach(function(s){ s.classList.toggle('active', s.id === 'know-' + id); });
  document.querySelectorAll('.know-nav-btn').forEach(function(b){ b.classList.toggle('active', b === btn); });
}

// v21 Learn additions: species from species.js, the Eastern Cape terrestrial calendar and
// the "See all rules" link. v19 content above is unchanged.
function addAfricaLearn(el){
  var card = function(title, body){ return '<div class="know-card"><div class="know-card-header" onclick="toggleKnow(this)"><div class="know-card-title">' + title + '</div><div class="know-card-chevron">▼</div></div><div class="know-card-body">' + body + '</div></div>'; };
  // Species with a profile (no-profile species are names only)
  var sp = document.getElementById('know-species');
  if (sp){
    var list = AFRICA_SPECIES.species.filter(function(x){ return (x.flags || []).indexOf('no-profile') < 0 && !x.generic && x.common; });
    var html = '<div class="sec-head"><span class="sec-label">More species · ' + list.length + '</span></div><div class="status-banner advisory" role="status">' + ic('info') + '<div>Rules change. Check local rules.</div></div>';
    list.forEach(function(x){
      var chips = [];
      if (x.status && x.status.iucn) chips.push('IUCN ' + ({ LC: 'Least Concern', NT: 'Near Threatened', VU: 'Vulnerable', EN: 'Endangered', CR: 'Critically Endangered' }[x.status.iucn] || x.status.iucn));
      if (x.status && x.status.sa === 'TOPS') chips.push('TOPS: catch and release');
      (x.legal || []).forEach(function(l){ var t = { 'mandatory-cnr': 'Catch and release required', 'kill-in-rivers': 'Kill in rivers', 'closed-season': 'Closed season', protected: 'Protected', 'do-not-fish-month': 'Do not fish while spawning' }[l.flag]; if (t && chips.indexOf(t) < 0) chips.push(t); });
      if (x.nemba) chips.push('NEMBA: ' + x.nemba.status.split('.')[0]);
      var body = '<div class="know-body-text"><i class="sci">' + esc(x.sci || '') + '</i></div>';
      if (chips.length) body += '<div class="chips">' + chips.map(function(c){ return '<span class="chip">' + esc(c) + '</span>'; }).join('') + '</div>';
      [['Where', x.distribution], ['Water temperature', x.tempText], ['Feeding', x.feeding], ['Spawning and season', x.spawning], ['Handling', x.handling], ['Records', x.records]].forEach(function(r){ var v = phaseText(r[1]); body += '<div class="know-body-text"><b>' + r[0] + ':</b> ' + (v ? esc(v) : 'Not documented') + '</div>'; });
      if (x.nemba && x.nemba.wording) body += '<div class="know-tip">' + esc(x.nemba.wording) + '</div>';
      html += card(esc(x.common), body);
    });
    sp.insertAdjacentHTML('beforeend', html);
  }
  // Eastern Cape terrestrial calendar (R-E1 to R-E4, Herbst) and the "angler's curse" note
  var en = document.getElementById('know-entomology');
  var ec = AFRICA_HATCH.calendars.filter(function(t){ return /^14\.3a/.test(t.section); })[0];
  if (en && ec){
    var m = ec.header.slice(1, 13);
    var t = '<div class="table-wrap"><table class="hatch-table ec-cal"><tr><th>Food</th>' + m.map(function(x){ return '<th class="mono">' + esc(x) + '</th>'; }).join('') + '<th>Flies</th></tr>';
    ec.rows.forEach(function(r){ t += '<tr><td>' + esc(r[0].replace(/\s*\(.*$/, '')) + '</td>' + r.slice(1, 13).map(function(c){ return '<td class="mono" aria-label="' + (c === 'H' ? 'peak' : c === 'M' ? 'present' : 'not stated') + '">' + (c === '·' ? '' : esc(c)) + '</td>'; }).join('') + '<td>' + esc(r[13]) + '</td></tr>'; });
    t += '</table></div><p class="source-note">H peak, M present, blank not stated by the source (not "absent"). Source: Ed Herbst, Wild Trout Association.</p>';
    t += '<div class="know-tip"><b>"Angler\'s curse":</b> clouds of tiny Caenis spinners over dams and slow silty water. Fish a Caenis spinner #18–22. The family is disputed in the sources, so only the common name is given.</div>';
    en.insertAdjacentHTML('beforeend', card('Eastern Cape terrestrial calendar', t));
  }
  // Regulations: the full Rules and permits panel
  var rg = document.getElementById('know-regs');
  if (rg) rg.insertAdjacentHTML('beforeend', '<p class="see-rules"><button type="button" class="btn btn-secondary" onclick="openRules()">' + ic('scroll') + 'See all rules</button></p>');
}
