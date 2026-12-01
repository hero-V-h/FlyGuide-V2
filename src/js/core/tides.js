// Spring and neap estimate from the local moon phase (§14.2.2). No tide API in phase 1.
// [gk] astronomical approximation: springs near new and full moon, neaps near the
// quarters. Real tidal lag varies by coast, so the UI labels it "approx." and the user
// can override it.
var SYNODIC = 29.53;
function moonAge(date){
  var d = date || new Date(), known = new Date(2000, 0, 6);
  var diff = (d - known) / 86400000;
  return ((diff % SYNODIC) + SYNODIC) % SYNODIC;
}
function tideFromMoon(age){
  var half = SYNODIC / 2;   // 14.77 days between springs
  var daysAfterNeap = (age - 7.38 + SYNODIC) % half;
  var m = age % half, daysFromSpring = Math.min(m, half - m);
  var range = daysFromSpring <= 3 ? 'spring' : daysFromSpring >= 5.5 ? 'neap' : 'mid';
  var fullDays = Math.abs(age - half);
  return { range: range, daysAfterNeap: Math.round(daysAfterNeap * 10) / 10, daysFromSpring: Math.round(daysFromSpring * 10) / 10, moonFullDays: Math.round(fullDays * 10) / 10 };
}
