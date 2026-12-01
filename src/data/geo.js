// Map geography for the satellite map (lon, lat, WGS84).
// Venue pins mark the general area of each water, not access points.
// Positions were checked against OpenStreetMap river geometry (via Nominatim)
// and the Sentinel-2 imagery; see REPORT.md for sources and confidence.
// Venue order matches each region's venueInfo order (pin number = index + 1).
// v21: coordinates follow the brief's §12 D6 table. Rows D6 marks as estimates keep the
// positions verified against OpenStreetMap in v20 (closer than the D6 estimates).

var REGION_META = {
  dullstroom: { short: 'Dullstroom', sub: 'Mpumalanga Highlands', c: [30.10, -25.42], dir: 'up',
    venues: [
      { name: 'Laverpa Dam', val: 'laverpa', p: [30.050, -25.368], pPrecision: 'estimate', pSource: 'OpenStreetMap dam outline (v20 check); 7 km from town per https://flyfishing.co.za/pages/laverpa-car', pConfidence: 'medium' },
      { name: 'Valley of the Rainbow', val: 'rainbow_valley', p: [29.9329, -25.4083], pPrecision: 'village', pSource: 'https://sa-venues.com/visit/valleyoftherainbow/map.php', pConfidence: 'high' },
      { name: 'Dullstroom Dam', val: 'dullstroom_dam', p: [30.1085, -25.4040], pPrecision: 'feature', pSource: 'OpenStreetMap reservoir (v20 check); https://www.geonames.org/search.html?q=Dullstroom&country=ZA', pConfidence: 'medium' },
      { name: 'Spekboom River', val: 'spekboom', p: [30.4586, -24.9930], pPrecision: 'estimate', pSource: 'OpenStreetMap river (v20 check); Highland Run per https://www.sa-venues.com/visit/highlandrun', pConfidence: 'low' }],
    towns: [{ n: 'Dullstroom', p: [30.1061, -25.4167] }, { n: 'Mashishing', p: [30.459, -25.099] }, { n: 'Belfast', p: [30.033, -25.688] }] },
  kzn: { short: 'KZN Drakensberg', sub: 'KwaZulu-Natal Midlands', c: [29.80, -29.30], dir: 'up',
    venues: [
      { name: 'Bushmans River', val: 'bushmans', p: [29.6830, -29.1645], pPrecision: 'estimate', pSource: 'OpenStreetMap river (v20 check, farm reach)', pConfidence: 'low' },
      { name: 'Mooi River', val: 'mooi', p: [29.6681, -29.3880], pPrecision: 'village', pSource: 'https://www.thesaunter.co.za/listing/nature-reserves-central-drakensberg-1/', pConfidence: 'medium' },
      { name: 'Mkhomazi River', val: 'mkhomazi', p: [29.6917, -29.6019], pPrecision: 'estimate', pSource: 'OpenStreetMap river (v20 check); Lotheni point nearby per GeoNames', pConfidence: 'low' },
      { name: 'Midlands Stillwaters', val: 'stillwater', p: [29.9953, -29.3572], pPrecision: 'town', pSource: 'https://www.geonames.org/search.html?q=Nottingham+Road&country=ZA', pConfidence: 'medium' }],
    towns: [{ n: 'Estcourt', p: [29.869, -29.010] }, { n: 'Underberg', p: [29.494, -29.792] }, { n: 'Mooi River', p: [29.996, -29.206] }] },
  ec: { short: 'Eastern Cape', sub: 'Rhodes and Barkly East', c: [27.80, -30.85], dir: 'down',
    venues: [
      { name: 'Sterkspruit River', val: 'sterkspruit', p: [27.7925, -30.8728], pPrecision: 'feature', pSource: 'https://www.geonames.org/search.html?q=Sterkspruit&country=ZA', pConfidence: 'medium' },
      { name: 'Kraai River System', val: 'bell_kraai', p: [27.7778, -30.8525], pPrecision: 'feature', pSource: 'https://en.wikipedia.org/wiki/Kraai_River', pConfidence: 'high' },
      { name: 'Langkloof River', val: 'langkloof', p: [27.5725, -30.9072], pPrecision: 'feature', pSource: 'https://www.geonames.org/search.html?q=Langkloof&country=ZA', pConfidence: 'medium' },
      { name: 'Bokspruit / Upper streams', val: 'bokspruit', p: [27.8604, -30.8801], pPrecision: 'estimate', pSource: 'OpenStreetMap river (v20 check); https://www.geonames.org/search.html?q=Bokspruit&country=ZA', pConfidence: 'low' }],
    towns: [{ n: 'Rhodes', p: [27.9647, -30.7953] }, { n: 'Barkly East', p: [27.5957, -30.9683] }, { n: 'Lady Grey', p: [27.2156, -30.7119] }] },
  cape: { short: 'Cape Streams', sub: 'Western Cape', c: [19.20, -33.70], dir: 'right', dirSm: 'up', // up under 640 px, clear of the Eastern Cape label
    venues: [
      { name: 'Smalblaar River', val: 'smalblaar', p: [19.1821, -33.7223], pPrecision: 'exact-reach', pSource: 'https://www.piscator.co.za/CPS2/streams/smalblaar/', pConfidence: 'high' },
      { name: 'Holsloot River', val: 'holsloot', p: [19.3064, -33.8081], pPrecision: 'feature', pSource: 'https://www.geonames.org/search.html?q=Stettynskloof&country=ZA', pConfidence: 'medium' },
      { name: 'Elandspad River', val: 'elandspad', p: [19.1131, -33.7387], pPrecision: 'exact-reach', pSource: 'https://www.piscator.co.za/CPS2/streams/elandspad/', pConfidence: 'high' },
      { name: 'Witte River', val: 'witte', p: [19.1033, -33.6188], pPrecision: 'exact-reach', pSource: 'https://www.piscator.co.za/CPS2/streams/witte/', pConfidence: 'high' }],
    towns: [{ n: 'Rawsonville', p: [19.315, -33.685] }, { n: 'Wellington', p: [19.011, -33.643] }, { n: 'Worcester', p: [19.446, -33.646] }] }
};
var REGION_ORDER = ['dullstroom', 'kzn', 'ec', 'cape'];
// m: hidden under 640 px, where they would collide with the region labels
var CITIES = [
  { n: 'Johannesburg', p: [28.05, -26.20] }, { n: 'Durban', p: [31.02, -29.86] }, { n: 'Gqeberha', p: [25.60, -33.96], m: 1 },
  { n: 'Bloemfontein', p: [26.21, -29.12], m: 1 }, { n: 'Upington', p: [21.25, -28.45] }];
// a: shows at every zoom; w: water label; m: hidden under 640 px (they collide on a phone)
var MAP_LABELS = [
  { n: 'Lesotho', p: [27.85, -29.62], a: 1 }, { n: 'Botswana', p: [23.6, -23.4] }, { n: 'Namibia', p: [17.6, -25.2] },
  { n: 'Mozambique', p: [33.4, -23.4], m: 1 }, { n: 'Indian Ocean', p: [31.4, -33.4], w: 1 }, { n: 'Atlantic Ocean', p: [16.7, -32.9], w: 1 }];
// Country view framing and imagery extent
var COUNTRY_FIT = { lon0: 16.3, lat0: -22.0, lon1: 33.0, lat1: -35.0 };
var IMAGERY_BOUNDS = { lon0: 15.5, lat0: -18.0, lon1: 33.5, lat1: -38.0 }; // wider than the country fit so a 4:5 phone frame never runs off the imagery
