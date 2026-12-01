// Account → My data (POPIA s23–25, GDPR access and erasure; §19.1 element 8, §19.3):
// view what this browser holds, correct your name, delete everything.
function myDataRows(){
  var u = currentUser || {}, n = function(k){ try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.length : 0; } catch(e) { return 0; } };
  var consent = null; try { consent = JSON.parse(localStorage.getItem('fg_consent') || 'null'); } catch(e) {}
  return [
    ['Name', u.name || '—'], ['Email', u.email || '—'], ['Plan', { owner: 'Owner (full access)', trial: 'Pro trial', pro_m: 'FlyGuide Pro, monthly', pro_y: 'FlyGuide Pro, annual', free: 'Free plan' }[u.plan || 'free'] || u.plan],
    ['Trial started', u.trialStart ? fmtDate(u.trialStart.slice(0, 10)) : '—'],
    ['Catch log sessions', String(n('flyguide_log'))], ['Saved permits', String(n('fg_permits'))],
    ['Privacy notice read', consent ? fmtDate(String(consent.acceptedAt).slice(0, 10)) : 'Not yet'],
    ['Last region and country', [REGIONS[localStorageGet('fg_region')] ? REGIONS[localStorageGet('fg_region')].name : '', localStorageGet('fg_country') ? countryName(localStorageGet('fg_country')) : ''].filter(Boolean).join(' · ') || '—']
  ];
}
function localStorageGet(k){ try { return localStorage.getItem(k) || ''; } catch(e) { return ''; } }
function showMyData(){
  if (!currentUser || currentUser.guest){ accountButton(); return; }
  var h = '<h2 class="heading-6 sheet-title">My data</h2><p class="body-6">Everything FlyGuide keeps about you is stored in this browser only.</p><dl class="rc-grid my-data">' + myDataRows().map(function(r){ return '<div class="rc-row"><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>';
  h += '<div class="field" data-enter="saveMyName"><label for="my-name">Correct your name</label><input id="my-name" type="text" value="' + esc(currentUser.name || '') + '" autocomplete="name"/></div>';
  h += '<button type="button" class="acct-action-btn" onclick="saveMyName()">Save name</button>';
  h += '<button type="button" class="acct-action-btn danger" onclick="deleteMyData()">Delete my data</button><button type="button" class="acct-action-btn ghost" onclick="closeSheets()">Close</button>';
  document.getElementById('acct-sheet-body').innerHTML = h;
  var box = document.querySelector('#acct-sheet-body [data-enter]');
  if (box) box.addEventListener('keydown', function(e){ if (e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); saveMyName(); } });
  openSheet('acct-sheet-overlay');
}
function saveMyName(){
  var v = document.getElementById('my-name').value.trim();
  if (!v){ showToast('Enter a name, then save'); return; }
  currentUser.name = v; saveUser(); persistUserRecord(); updateAppForUser(); showToast('Name updated');
}
// Delete: the account record, the catch log, permits, consent and preferences. Then sign out.
function deleteMyData(){
  confirmSheet('Delete your data?', 'This removes your account, catch log, saved permits and preferences from this browser. It cannot be undone.', 'Delete my data', function(){
    try {
      var users = JSON.parse(localStorage.getItem('fg_users') || '{}'); if (currentUser && currentUser.email) delete users[currentUser.email];
      localStorage.setItem('fg_users', JSON.stringify(users));
      ['fg_user', 'fg_last_email', 'fg_permits', 'fg_consent', 'fg_region', 'fg_country', 'fg_notif_seen', 'fg_phase_seen', 'flyguide_log'].forEach(function(k){ localStorage.removeItem(k); });
      sessionStorage.removeItem('fg_session');
    } catch(e) {}
    catchEntries = [];
    doLogout();
    try { document.getElementById('login-email').value = ''; } catch(e) {}
    showToast('Your data was deleted from this browser');
  });
}
