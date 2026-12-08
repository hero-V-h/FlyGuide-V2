// Phase-dependent copy (§5.2): phases 2–3 speak for Africa
function applyPhaseCopy(){
  if (PHASE > 1){
    document.getElementById('explore-title').textContent = 'The waters of Africa';
    document.getElementById('hero-sub').textContent = "Fly recommendations weighted to today's conditions, built on local guide knowledge across Africa's trout, yellowfish, tigerfish and saltwater waters.";
  }
  document.querySelectorAll('[data-phase-min]').forEach(function(el){ el.hidden = PHASE < +el.getAttribute('data-phase-min'); });
}

// Start up once the document, including the image blocks after this script, is parsed.
function boot(){
  // Enter submits, without relying on <form> submission (blocked in sandboxed frames)
  document.querySelectorAll('[data-enter]').forEach(function(box){ box.addEventListener('keydown', function(e){ if (e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); var fn = window[box.getAttribute('data-enter')]; if (typeof fn === 'function') fn(); } }); });
  document.querySelectorAll('[data-go]').forEach(function(b){ b.addEventListener('click', function(){ go(b.getAttribute('data-go')); }); });
  document.querySelectorAll('[data-more]').forEach(function(b){ b.addEventListener('click', openMoreSheet); });
  document.querySelectorAll('.press-btn[role="radio"]').forEach(function(b){ b.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); b.click(); } }); });
  document.querySelectorAll('.plan-card').forEach(function(c){ c.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); c.click(); } }); });
  watchAriaState();
  syncThemeButton();
  applyPricing();
  applyPhaseCopy();
  buildHeroMedia();
  var m = new Date().getMonth() + 1;
  document.getElementById('month').value = m;
  document.getElementById('season').value = getTempSeason(m);
  document.getElementById('tod').value = getTimeOfDay();
  setDefaultDate();
  initAuth();
  var saved = null; try { saved = localStorage.getItem('fg_region'); } catch(e) {}
  setRegion(saved && REGIONS[saved] && (LEGACY_KEYS.indexOf(saved) > -1 || regionVisible(saved)) && canUseRegion(saved) ? saved : 'dullstroom', {silent:true});
  buildMap();
  var start = (location.hash || '').replace('#','');
  go(PANELS.indexOf(start) > -1 ? start : 'explore', {keepScroll:true});
  // Not needed for the first paint: run after the browser has drawn the map
  setTimeout(function(){
    renderLog();
    permitReminder();
    // What's new greets returning users on open, not someone who has just signed up
    if (currentUser) setTimeout(maybeShowWhatsNew, 1200);
  }, 0);
  setTimeout(function(){ try { if (!localStorage.getItem('fg_notif_seen')) document.getElementById('notif-dot').style.display = 'block'; } catch(e) {} }, 2500);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

// Offline cache on real hosts. Sandboxed previews block service workers, so every step is guarded.
try {
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    var sw = 'const CACHE="flyguide-v21-p' + PHASE + '";const ASSETS=[location.href];self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));self.addEventListener("fetch",e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>caches.match(e.request)))));';
    var swUrl = URL.createObjectURL(new Blob([sw], {type:'application/javascript'}));
    navigator.serviceWorker.register(swUrl).catch(function(){});
  }
} catch(e) {}
