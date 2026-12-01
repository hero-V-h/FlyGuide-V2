// Permit wallet (Pro, §5.15): a photo of a permit or licence, kept on this device only in
// fg_permits (metadata + a data-URL thumbnail, 1 MB cap). Never uploaded.
var PERMIT_CAP = 1024 * 1024, permitThumb = null;
function loadPermits(){ try { return JSON.parse(localStorage.getItem('fg_permits') || '[]'); } catch(e) { return []; } }
function savePermits(list){ var s = JSON.stringify(list); if (s.length > PERMIT_CAP) return false; try { localStorage.setItem('fg_permits', s); return true; } catch(e) { return false; } }
function buildPermitWallet(){
  var el = document.getElementById('permit-wallet'); if (!el) return;
  var pro = isProUser(), list = loadPermits();
  var h = '<div class="sec-head"><span class="sec-label">Permit wallet</span></div>';
  if (!pro) h += '<div class="pw pw-inline">' + ic('lock') + '<span>The permit wallet is part of FlyGuide Pro.</span><button type="button" class="btn btn-primary btn-sm" onclick="showPlanScreen()">Unlock</button></div>';
  h += '<div class="wallet' + (pro ? '' : ' locked-content') + '"><p class="body-6">Keep a photo of your permit or licence on this device. It is never uploaded.</p>';
  h += '<div class="wallet-form" data-enter="savePermit"><div class="field"><label for="permit-name">Permit or licence</label><input id="permit-name" type="text" placeholder="DFFE recreational permit"/></div><div class="field"><label for="permit-issuer">Issuer</label><input id="permit-issuer" type="text" placeholder="DFFE"/></div><div class="field"><label for="permit-expiry">Expiry date</label><input id="permit-expiry" type="date"/></div><div class="field"><label for="permit-photo">Photo</label><input id="permit-photo" type="file" accept="image/*" onchange="readPermitPhoto(this)"/></div>';
  h += '<div class="wallet-err" id="permit-err" role="alert"></div><button type="button" class="btn btn-primary btn-sm" onclick="savePermit()">' + ic('plus') + 'Save permit</button></div>';
  h += '<div class="wallet-list">' + (list.length ? list.map(function(p){ var days = p.expiry ? Math.ceil((new Date(p.expiry) - new Date()) / 86400000) : null; return '<div class="permit"><span class="permit-thumb">' + (p.thumb ? '<img alt="" src="' + p.thumb + '"/>' : ic('scroll')) + '</span><div class="t"><b>' + esc(p.name) + '</b><span>' + esc(p.issuer || '') + (p.expiry ? ' · expires ' + fmtDate(p.expiry) + (days != null && days < 0 ? ' (expired)' : days != null && days <= 7 ? ' (soon)' : '') : '') + '</span></div><button type="button" class="btn btn-ghost btn-sm" onclick="deletePermit(\'' + p.id + '\')" aria-label="Delete ' + esc(p.name) + '">' + ic('trash') + '</button></div>'; }).join('') : '<p class="caption-5 muted">No permits saved yet.</p>') + '</div></div>';
  el.innerHTML = h;
  var box = el.querySelector('[data-enter]');
  if (box) box.addEventListener('keydown', function(e){ if (e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); savePermit(); } });
}
// Shrink the photo to a small JPEG thumbnail before storing it
function readPermitPhoto(input){
  permitThumb = null;
  var file = input.files && input.files[0]; if (!file) return;
  var reader = new FileReader();
  reader.onload = function(){
    var img = new Image();
    img.onload = function(){
      var max = 480, s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      try { permitThumb = c.toDataURL('image/jpeg', 0.72); } catch(e) { permitThumb = null; }
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}
function savePermit(){
  if (!isProUser()){ showPlanScreen(); return; }
  var err = document.getElementById('permit-err'), name = document.getElementById('permit-name').value.trim();
  if (!name){ err.textContent = 'Add the permit name, then save.'; return; }
  var list = loadPermits();
  list.unshift({ id: 'p' + Date.now(), name: name, issuer: document.getElementById('permit-issuer').value.trim(), expiry: document.getElementById('permit-expiry').value, thumb: permitThumb, saved: new Date().toISOString() });
  if (!savePermits(list)){ err.textContent = 'This would pass the 1 MB wallet limit on this device. Delete an old permit or use a smaller photo.'; return; }
  err.textContent = ''; permitThumb = null;
  buildPermitWallet(); showToast('Permit saved on this device');
}
function deletePermit(id){ confirmSheet('Delete this permit?', 'The photo and details are removed from this device.', 'Delete', function(){ savePermits(loadPermits().filter(function(p){ return p.id !== id; })); buildPermitWallet(); showToast('Permit deleted'); }); }
// On open: a reminder when a permit expires within 7 days
function permitReminder(){
  var soon = loadPermits().filter(function(p){ if (!p.expiry) return false; var d = (new Date(p.expiry) - new Date()) / 86400000; return d >= -1 && d <= 7; });
  if (soon.length) setTimeout(function(){ showToast(soon[0].name + ' expires on ' + fmtDate(soon[0].expiry)); }, 3200);
}
