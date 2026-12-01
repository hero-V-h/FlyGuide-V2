// What's new sheet (§5.12): once per phase build; dismissal writes fg_phase_seen.
var WHATS_NEW = {
  1: ['Ten new South African regions: Clarens and the Free State, Sabie and Magoebaskloof, Vaal and Orange yellowfish, the Cederberg, Jozini tigerfish, Amatola, and estuaries from Maputaland to the West Coast.', 'Rules and permits for South Africa, with the source and the date each rule was last checked.', 'Season gates: Recommend warns you when a species is closed and suggests what is open.', 'A permit wallet that keeps a photo of your licence on this device.'],
  2: ['Lesotho, Namibia, Botswana, Zimbabwe and Zambia join the map, with tigerfish rivers and highland yellowfish.', 'Closed seasons for the Zambezi, Chobe and Okavango are built into Recommend.', 'Wildlife and health notes on every water.'],
  3: ['Every African country now has a card: live destinations, coming soon, or what is known so far.', 'Travel advisories from the UK FCDO, dated, on the countries and waters they cover.', 'Saltwater flats and estuary recommendations with tide and moon estimates.']
};
function maybeShowWhatsNew(){
  var seen = null; try { seen = localStorage.getItem('fg_phase_seen'); } catch(e) {}
  if (seen === String(PHASE)) return;
  if (document.getElementById('auth-overlay').style.display === 'block') return;
  document.getElementById('whatsnew-body').innerHTML = '<ul class="consent-list">' + WHATS_NEW[PHASE].map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
  openSheet('whatsnew-sheet');
}
function dismissWhatsNew(){ try { localStorage.setItem('fg_phase_seen', String(PHASE)); } catch(e) {} closeSheets(); }
