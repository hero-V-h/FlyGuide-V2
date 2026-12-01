// POPIA notice (§5.16, §19.1). Shown before sign-up collects data and from Account.
// "I understand" writes fg_consent {version, acceptedAt}. Guests are never blocked by it.
var CONSENT_VERSION = '2026-11-29-draft';
function hasConsent(){ try { var c = JSON.parse(localStorage.getItem('fg_consent') || 'null'); return !!c && c.version === CONSENT_VERSION; } catch(e) { return false; } }
function consentHtml(){
  return '<p class="body-6"><b>Draft, pending legal review.</b> FlyGuide collects your name, email and password to create your account, and the sessions you log. In this version everything is stored in this browser only.</p>' +
    '<ul class="consent-list"><li><b>Purpose:</b> your account, your plan and the catch log.</li><li><b>Recipients:</b> Open-Meteo (your approximate location, only when you load live weather) and Anthropic (your messages, only when chat is enabled; this is a transfer outside South Africa).</li><li><b>Your rights:</b> you can view, correct or delete your information in Account and object to its use.</li><li><b>Complaints:</b> the Information Regulator (South Africa), inforegulator.org.za. {OWNER: confirm the current contact details.}</li></ul>' +
    '<p class="caption-5 muted">The full notice is in the privacy policy.</p>';
}
function showConsent(fromAccount){
  document.getElementById('consent-body').innerHTML = consentHtml();
  document.getElementById('consent-ok').textContent = fromAccount ? 'Close' : 'I understand';
  openSheet('consent-sheet');
}
function acceptConsent(){
  try { localStorage.setItem('fg_consent', JSON.stringify({ version: CONSENT_VERSION, acceptedAt: new Date().toISOString() })); } catch(e) {}
  closeSheets();
  var note = document.getElementById('signup-consent'); if (note) note.classList.add('done');
  var pending = window._afterConsent; window._afterConsent = null;
  if (typeof pending === 'function') pending();
}
// Create account: the notice comes first, once; then the v19 sign-up runs unchanged
function signupWithConsent(){
  if (hasConsent()) return handleSignup();
  window._afterConsent = handleSignup;
  showConsent();
}
