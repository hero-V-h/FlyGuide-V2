// Condition logic for the §14.2.6 scoring rules (metadata, sources and evidence tags
// are in rules.js, imported from the brief). The brief states each condition in words;
// this file restates it as code, one entry per rule id, with the same species, inputs
// and effect sizes. The validator checks that every rule in rules.js has an entry here.
//
// ctx: v19 keys (season, month 1-12, tod, weather, clarity, temp, pressure, ...) plus the
// §14.2.2 inputs (waterTemp, waterTempDrop24h, clarityCm, flowTrend, flowM3s, rainDaysAgo,
// tide, tideRange, daysAfterNeap, daysFromSpring, windClass, windHours, seaTempTrend,
// coldFrontDaysAgo, sky, lowLight). Unknown inputs are null and silence the rule.
var RL_STILL = /stillwater|lake|reservoir|dam/;
var RL_RIVER = /river|stream|tailwater|channel/;
var RL_SALT = /estuary|lagoon|flats|surf|reef|bluewater|channels|plateaus/;
function rlType(w, re) { return re.test(String((w && w.type) || '')); }
function rlIn(v, a, b) { return v != null && v >= a && v <= b; }
function rlMonth(ctx, list) { return list.indexOf(ctx.month) >= 0; }
function rlZA(w) { return w && (w.country === 'ZA' || w.legacyKey); }

var RULE_LOGIC = {
  // Global
  'R-G1': { species: ['*'], inputs: ['pressure'], when: function () { return true; }, effect: { delta: 0, advice: 'Pressure itself has no proven direct effect on trout. The weather that comes with it does: wind, cloud, rain, temperature.' } },
  'R-G2': { species: ['*'], inputs: ['pressure'], when: function (c) { return c.pressure === 'low' && c.flowTrend == null; }, effect: { advice: 'Storms can wash food in and colour the water. Set flow and visibility for a better pick.' } },
  // Trout
  'R-Tr1a': { species: ['rainbow_trout'], inputs: ['waterTemp'], when: function (c) { return rlIn(c.waterTemp, 13, 16); }, effect: { delta: 8 } },
  'R-Tr1b': { species: ['brown_trout'], inputs: ['waterTemp'], when: function (c) { return rlIn(c.waterTemp, 8, 18); }, effect: { delta: 8 } },
  'R-Tr1c': { species: ['rainbow_trout', 'brown_trout'], inputs: ['waterTemp'], when: function (c, w, f, s) { return s === 'brown_trout' ? rlIn(c.waterTemp, 19, 21) : rlIn(c.waterTemp, 17, 21); }, perSpecies: true, effect: { delta: -4, tagDelta: { deep: 4 }, advice: 'Fish deep, at dawn, or near a cold inlet' } },
  'R-Tr1d': { species: ['rainbow_trout', 'brown_trout'], inputs: ['waterTemp'], when: function (c, w, f, s) { return s === 'brown_trout' ? c.waterTemp >= 21.5 : c.waterTemp >= 22; }, perSpecies: true, effect: { delta: -15, warnOnly: true, banner: 'Close to the critical maximum (rainbow CTM 24–26 °C, brown 23.5–26.7 °C). Avoid targeting trout; if you fish, land and release fast.' } },
  'R-Tr2a': { species: ['trout'], inputs: ['windClass'], when: function (c, w) { return rlType(w, RL_STILL) && c.windClass === 'breeze'; }, effect: { delta: 3, advice: 'A breeze oxygenates and concentrates food on the ripple/flat seam' } },
  'R-Tr2b': { species: ['trout'], inputs: ['windClass', 'windHours'], when: function (c, w) { return rlType(w, RL_STILL) && c.windClass !== 'calm' && c.windHours < 2; }, effect: { advice: 'Wind just started: fish the leeward shore, where terrestrials first touch the water' } },
  'R-Tr2c': { species: ['trout'], inputs: ['windHours'], when: function (c, w) { return rlType(w, RL_STILL) && c.windHours >= 3; }, effect: { advice: 'After hours of wind: fish the windward shore. Cast into the wind along the clear/coloured line (drowned insects collect there)' } },
  'R-Tr2d': { species: ['trout'], inputs: ['windClass'], when: function (c, w) { return rlType(w, RL_STILL) && c.windClass === 'strong'; }, effect: { delta: -5 } },
  'R-Tr3a': { species: ['trout'], inputs: ['sky'], when: function (c) { return c.sky === 'overcast' && !c.lowLight; }, effect: { delta: 4 } },
  'R-Tr3b': { species: ['trout'], inputs: ['sky'], when: function (c) { return c.sky === 'bright'; }, effect: { delta: -3 } },
  'R-Tr4a': { species: ['trout'], inputs: ['season', 'tod'], when: function (c, w) { return rlType(w, RL_STILL) && c.season === 'summer' && (c.tod === 'early' || c.tod === 'midday'); }, effect: { deltaBy: function (c) { return c.tod === 'early' ? 6 : -4; } } },
  'R-Tr4b': { species: ['trout'], inputs: ['season', 'tod'], when: function (c) { return c.season === 'spring' && (c.tod === 'afternoon' || c.tod === 'evening'); }, effect: { tagDelta: { surface: 4 } } },
  'R-Tr4c': { species: ['trout'], inputs: ['season'], when: function (c) { return c.season === 'autumn'; }, effect: { tagDelta: { terrestrial: 4, ant: 2, baitfish: 3 } } },
  'R-Tr4d': { species: ['trout'], inputs: [], when: function (c, w) { return rlType(w, RL_STILL); }, effect: { advice: 'Shallows under 60–70 cm along weed edges and drop-offs' } },
  'R-Tr4e': { species: ['trout'], inputs: ['tod'], when: function (c, w) { return rlType(w, RL_RIVER) && c.tod === 'evening'; }, effect: { advice: 'Pool tail-outs are most active at dusk' } },
  'R-Tr5': { species: ['rainbow_trout'], inputs: ['season'], when: function (c, w) { return rlType(w, RL_STILL) && c.season === 'winter'; }, effect: { flyDelta: { glo_bug: 6 }, advice: 'Ripe fish mill at inlets and gravel' } },
  // Tigerfish
  'R-T1': { species: ['tigerfish'], inputs: ['clarity'], when: function (c) { return c.clarity === 'murky'; }, effect: { deltaBy: function (c, w) { return rlType(w, RL_STILL) ? -6 : -12; } } },
  'R-T2a': { species: ['tigerfish'], inputs: ['flowTrend'], when: function (c) { return c.flowTrend === 'falling'; }, effect: { delta: 8 } },
  'R-T2b': { species: ['tigerfish'], inputs: ['flowTrend'], when: function (c) { return c.flowTrend === 'rising' || c.flowTrend === 'flood'; }, effect: { delta: -12 } },
  'R-T3': { species: ['tigerfish'], system: 'okavango_bw', inputs: [], when: function (c) { return rlMonth(c, [8, 9, 10, 11]); }, effect: { tagDeltaBy: function (c) { return { baitfish: (c.month === 9 || c.month === 10) ? 6 : 3 }; }, advice: 'Main channel and deep floodplain edges; follow the catfish run' } },
  'R-T4': { species: ['tigerfish'], system: 'jozini', inputs: [], when: function (c) { return rlMonth(c, [10, 11]); }, effect: { delta: 6 } },
  'R-T5': { species: ['tigerfish'], inputs: [], when: function () { return true; }, effect: { advice: 'Finish every retrieve and skate the fly at the end. Strikes often come on the 2nd or 3rd attempt. Move on after 15–20 min without action; at floodplain dribbles, pause and return. Strip-strike with the rod low.' } },
  'R-T6a': { species: ['tigerfish'], inputs: ['waterTemp'], when: function (c) { return c.waterTemp >= 24; }, effect: { delta: 6 } },
  'R-T6b': { species: ['tigerfish'], inputs: ['waterTemp'], when: function (c) { return c.waterTemp >= 18 && c.waterTemp < 24; }, effect: { delta: -4, tagDelta: { deep: 3 }, advice: 'Fish slow and deep' } },
  'R-T6c': { species: ['tigerfish'], inputs: ['waterTemp'], when: function (c) { return c.waterTemp < 16; }, effect: { gate: true }, gateText: 'Do not target. Sudden drops below 16 °C have killed tigerfish.' },
  'R-T6d': { species: ['tigerfish'], inputs: ['waterTemp'], when: function (c) { return c.waterTemp >= 16 && c.waterTemp < 18; }, effect: { delta: -8, banner: 'Near the lethal cold range' } },
  'R-T6e': { species: ['tigerfish'], inputs: ['waterTempDrop24h', 'waterTemp'], when: function (c) { return c.waterTempDrop24h >= 5 && c.waterTemp < 20; }, effect: { banner: 'Sudden cold drop: stress risk' } },
  // Yellowfish
  'R-Y1a': { species: ['yellowfish'], inputs: ['clarityCm'], when: function (c) { return c.clarityCm < 15; }, effect: { gate: true }, gateText: 'Unfishable: visibility under 15 cm' },
  'R-Y1b': { species: ['yellowfish'], system: 'vaal', inputs: ['rainDaysAgo'], when: function (c) { return c.rainDaysAgo < 14 && c.clarityCm == null; }, effect: { delta: -8, advice: 'Vaal clarity usually recovers about 14 days after heavy rain' } },
  'R-Y1c': { species: ['yellowfish'], system: 'vaal', inputs: ['flowM3s'], when: function (c) { return c.flowM3s > 30; }, effect: { delta: -10, advice: 'Above ~30 m³/s fishing and wading are difficult' } },
  'R-Y2': { species: ['yellowfish'], inputs: [], when: function () { return true; }, effect: { tagDelta: { deep: 5 }, advice: 'Depth matters more than pattern. Fish close to the bottom.' } },
  'R-Y3': { species: ['yf_smallscale', 'yf_natal'], inputs: [], when: function (c, w, f, s) { return c.waterTemp >= 20 || (s === 'yf_natal' && (c.month >= 10 || c.month <= 3)); }, perSpecies: true, effect: { advice: 'Fish have moved from pools into faster water: riffles and glides' } },
  'R-Y4a': { species: ['yf_smallmouth'], inputs: [], when: function (c) { return rlMonth(c, [10, 4, 5]); }, effect: { delta: 5 } },
  'R-Y4b': { species: ['yf_largemouth'], inputs: [], when: function (c) { return rlMonth(c, [5, 6, 7, 8, 9]); }, effect: { delta: 5 } },
  'R-Y4c': { species: ['yf_natal'], inputs: [], when: function (c) { return rlMonth(c, [3, 4, 5, 6, 7, 8, 9, 10]) || ((c.flowTrend === 'rising' || c.flowTrend === 'flood') && rlMonth(c, [10, 11, 12, 1, 2, 3])); }, effect: { deltaBy: function (c) { return (c.flowTrend === 'rising' || c.flowTrend === 'flood') && rlMonth(c, [10, 11, 12, 1, 2, 3]) ? -6 : 4; } } },
  'R-Y4d': { species: ['yf_clanwilliam', 'sawfin', 'whitefish'], inputs: [], when: function (c) { return c.month === 11; }, effect: { gate: true }, gateText: 'Spawning month: do not fish' },
  'R-Y4e': { species: ['yf_clanwilliam'], inputs: [], when: function (c) { return rlMonth(c, [5, 6, 7, 8]); }, effect: { deltaBy: function (c) { return (c.month === 6 || c.month === 7) ? -8 : -4; } } },
  'R-Y4f': { species: ['yf_clanwilliam'], inputs: ['coldFrontDaysAgo'], when: function (c) { return c.coldFrontDaysAgo <= 3; }, effect: { delta: -8 } },
  'R-Y4g': { species: ['yf_clanwilliam'], inputs: ['flowTrend'], when: function (c) { return (c.season === 'spring' || c.season === 'autumn') && (c.flowTrend === 'stable' || c.flowTrend === 'falling'); }, effect: { delta: 4 } },
  'R-Y4h': { species: ['yf_smallscale'], inputs: [], when: function (c) { return rlMonth(c, [9, 4, 5]); }, effect: { delta: 5 } },
  'R-Y5': { species: ['yf_largescale'], inputs: [], when: function (c) { return c.clarity === 'murky' || c.lowLight === true; }, effect: { deltaBy: function (c) { return c.clarity === 'murky' ? -8 : 0; }, tagDeltaBy: function (c) { return c.lowLight ? { surface: 4 } : {}; } } },
  'R-Y6a': { species: ['yf_largemouth'], inputs: [], when: function (c) { return c.clarity === 'murky' || c.clarity === 'crystal'; }, effect: { tagDeltaBy: function (c) { return c.clarity === 'murky' ? { bulky: 4 } : { dark: 3 }; } } },
  'R-Y6b': { species: ['yf_smallscale'], inputs: [], when: function (c) { return c.lowLight === true || c.season === 'winter'; }, effect: { tagDeltaBy: function (c) { var t = {}; if (c.lowLight) t.flash = 3; if (c.season === 'winter') t.deep = 3; return t; } } },
  'R-Y6c': { species: ['yf_natal'], inputs: [], when: function () { return true; }, effect: { advice: 'Fly size matters more here: #12–16' } },
  // Other freshwater
  'R-B1a': { species: ['largemouth_bass', 'smallmouth_bass'], inputs: ['tod'], when: function (c) { return rlMonth(c, [10, 11, 12, 1, 2, 3]) && (c.lowLight === true || c.tod === 'midday'); }, effect: { deltaBy: function (c) { return c.lowLight ? 6 : -5; } } },
  'R-B1b': { species: ['bass'], inputs: ['season'], when: function (c) { return c.season === 'winter'; }, effect: { tagDelta: { deep: 3 }, advice: 'Fish slowly near the bottom; takes come on the drop' } },
  'R-B2': { species: ['largemouth_bass'], inputs: ['lowLight'], when: function (c) { return c.lowLight === true; }, effect: { tagDelta: { surface: 5 } } },
  'R-B3': { species: ['bass'], inputs: [], when: function (c, w) { return rlType(w, /river/); }, effect: { advice: 'FOSAF: kill bass caught in rivers' } },
  'R-B4': { species: ['smallmouth_bass'], inputs: ['season'], when: function (c) { return c.season === 'summer'; }, effect: { tagDelta: { deep: 3 }, advice: 'Below the thermocline, 2–3 m' } },
  'R-C1': { species: ['carp'], inputs: ['flowTrend'], when: function (c) { return c.flowTrend === 'rising'; }, effect: { delta: 6, advice: 'Fish the margins: carp feed hard and are less wary' } },
  'R-C2': { species: ['carp'], inputs: ['clarity'], when: function (c) { return c.clarity === 'murky'; }, effect: { flyDelta: { carp_fritz: 4 }, advice: 'Drag-drop; add a bright green or black/red Carp Fritz above the point fly' } },
  'R-C3': { species: ['carp'], inputs: ['clarity'], when: function (c) { return c.clarity === 'clear' || c.clarity === 'crystal'; }, effect: { advice: 'Sight fish: cast just behind, or just in front at the edge of the sight-line, or dip within a rod\'s length' } },
  'R-CF1': { species: ['sharptooth_catfish'], inputs: ['tod'], when: function (c) { return c.tod === 'evening'; }, effect: { delta: 4 } },
  'R-V1': { species: ['vundu'], inputs: [], when: function (c, w) { return rlType(w, RL_STILL); }, effect: { delta: -5, advice: 'Fish rivers. Slap the fly on the surface repeatedly where fish hunt.' } },
  'R-NP1': { species: ['nile_perch'], inputs: [], when: function () { return true; }, effect: { tagDelta: { deep: 5 }, advice: 'Fish structure, eddies and slack water. Change sink rate with depth; Di5 was too light at Murchison (lead-core suggested).' } },
  'R-BR1': { species: ['nembwe', 'threespot_tilapia', 'okavango_largemouth'], inputs: [], when: function (c, w) { return /^okavango_/.test(w.system || '') && rlMonth(c, [6, 7, 8]); }, effect: { delta: 5 } },
  'R-MP1': { species: ['mpasa'], inputs: [], when: function () { return true; }, effect: { advice: 'Runs up tributaries in the rainy season, mainly at night' } },
  // Saltwater (silent without tide inputs where the rule names them)
  'R-S1a': { species: ['bonefish'], inputs: ['tide'], when: function (c) { return c.tide === 'rising' || c.tide === 'high' || c.tide === 'falling'; }, effect: { deltaBy: function (c) { return c.tide === 'rising' ? 10 : c.tide === 'high' ? 4 : -6; }, adviceBy: function (c) { return c.tide === 'high' ? 'Schools on the top of the tide; singles in ~6 in of water' : c.tide === 'falling' ? 'Fish leave on the ebb' : ''; } } },
  'R-S1b': { species: ['bonefish'], inputs: [], when: function () { return false; }, effect: {}, prior: true },
  'R-S2': { species: ['milkfish'], inputs: ['tide'], when: function (c) { return c.tide === 'falling'; }, effect: { delta: 10 } },
  'R-S3': { species: ['permit'], inputs: ['tideRange'], when: function (c) { return c.tideRange === 'neap'; }, effect: { delta: 8, advice: 'Look for feeding stingrays' } },
  'R-S4a': { species: ['gt'], inputs: [], when: function (c, w) { return rlZA(w) && rlType(w, /surf/) && (rlMonth(c, [10, 11, 12, 1, 2, 3, 4]) || c.lowLight === true || c.tideRange === 'spring'); }, effect: { deltaBy: function (c) { var d = 0; if (c.month === 2) d += 8; else if (rlMonth(c, [10, 11, 12, 1, 3, 4])) d += 4; if (c.lowLight) d += 5; if (c.tideRange === 'spring') d += 4; return d; } } },
  'R-S4b': { species: ['gt'], inputs: ['seaTempTrend'], when: function (c, w) { return (w.region === 'za_kzn_coast' || w.region === 'mz_coast') && rlType(w, /surf|estuary/) && c.season === 'summer' && c.moonFullDays != null && c.moonFullDays <= 3 && c.seaTempTrend === 'rising'; }, effect: { delta: 6, advice: 'GT aggregate here around the full moon in summer. Researchers recommend one GT per person per day.' } },
  'R-S4c': { species: ['gt'], inputs: ['tide', 'tideRange'], when: function (c, w) { return rlType(w, /flats/) && c.tide === 'rising' && c.tideRange === 'spring'; }, effect: { delta: 2 } },
  'R-S5a': { species: ['brassy_kingfish'], inputs: ['daysFromSpring'], when: function (c) { return c.daysFromSpring <= 3; }, effect: { deltaBy: function (c, w) { return 8 + (rlType(w, /estuary/) && c.tide === 'rising' ? 4 : 0); } } },
  'R-S5b': { species: ['dusky_kob'], inputs: [], when: function (c, w) { return rlType(w, /estuary|lagoon/) && (c.tide === 'rising' || rlIn(c.daysAfterNeap, 2, 3)); }, effect: { deltaBy: function (c) { return (c.tide === 'rising' ? 3 : 0) + (rlIn(c.daysAfterNeap, 2, 3) ? 4 : 0); } } },
  'R-S5c': { species: ['ladyfish'], inputs: ['tide', 'daysAfterNeap'], when: function (c) { return c.night === true && c.tide === 'rising' && rlIn(c.daysAfterNeap, 2, 4); }, effect: { delta: 8 } },
  'R-S5d': { species: ['garrick'], inputs: ['tide'], when: function (c, w) { return (rlType(w, /surf/) && rlMonth(c, [6, 7, 8, 9, 10, 11]) && (c.tide === 'low' || c.tide === 'rising') && c.lowLight === true) || (rlType(w, /estuary|lagoon/) && (c.tide === 'rising' || c.tide === 'falling')); }, effect: { deltaBy: function (c, w) { return rlType(w, /surf/) ? 8 : c.tide === 'falling' ? 3 : 0; }, adviceBy: function (c, w) { return rlType(w, /surf/) ? '' : c.tide === 'rising' ? 'Drop-offs near the mouth' : 'Drains into the channel'; } } },
  'R-S5e': { species: ['elf'], inputs: ['tide'], when: function (c) { return (c.tide === 'low' || c.tide === 'rising') && c.lowLight === true; }, effect: { delta: 6 } },
  'R-S5f': { species: ['queenfish'], inputs: [], when: function (c) { return rlMonth(c, [10, 11, 12, 1, 2, 3, 4]); }, effect: { tagDelta: { surface: 3 } } },
  'R-S6': { species: ['spotted_grunter'], inputs: ['windClass'], when: function () { return true; }, effect: { flyDeltaBy: function (c) { return c.windClass === 'calm' ? { foam_prawn: 5 } : { deerhair_prawn: 5 }; }, advice: 'If fish follow the deerhair and refuse, switch to the foam prawn. If they ignore topwater, use the articulated slow-sinking prawn. Cast beside tailing fish, not on them.' } },
  'R-S7a': { species: ['tarpon'], inputs: [], when: function () { return false; }, effect: {}, prior: true },
  'R-S7b': { species: ['tarpon'], inputs: ['sky'], when: function (c) { return c.sky === 'overcast'; }, effect: { flyDelta: { black_death: 4 } } },
  'R-S7c': { species: ['tarpon'], inputs: [], when: function () { return true; }, effect: { advice: 'Lazy, following fish: Toad on a slow strip' } },
  'R-S8': { species: ['trigger_titan', 'trigger_yellowmargin'], inputs: ['tide'], when: function (c) { return c.tide === 'rising'; }, effect: { delta: 8, advice: 'Wait for the tail, cast ahead of the head. Long slow strip when the tail drops. Short, sharp strip-strike, never a trout strike; keep stripping and set on each new tension.' } },
  'R-S9': { species: ['bumphead'], inputs: [], when: function () { return true; }, effect: { tagDelta: { static: 5 }, advice: 'Land the fly at least 4 ft in front, let it settle, keep it still; strip-set when the fish moves off' } },
  'R-S10': { species: ['sailfish'], inputs: [], when: function () { return true; }, effect: { advice: 'Fish are teased up to the fly' } },
  'R-S11': { species: ['bigeye_trevally'], inputs: ['tod'], when: function (c) { return !c.lowLight; }, effect: { tagDelta: { dark: 3 } } },
  'R-S12': { species: ['bluefin_trevally'], inputs: [], when: function () { return true; }, effect: { advice: 'If fish follow and refuse, go smaller' } },
  // Eastern Cape terrestrials
  'R-E1a': { species: ['trout'], inputs: [], when: function (c, w) { return rlEC(w) && rlMonth(c, [10, 11]); }, effect: { tagDelta: { beetle: 5 } } },
  'R-E1b': { species: ['trout'], inputs: [], when: function (c, w) { return rlEC(w) && rlMonth(c, [2, 3, 4]); }, effect: { tagDelta: { beetle: 3 } } },
  'R-E2': { species: ['trout'], inputs: [], when: function (c, w) { return rlEC(w) && rlMonth(c, [12, 1, 2]); }, effect: { tagDelta: { ant: 5 }, advice: 'Sunken ants are more visible to fish than floating ones' } },
  'R-E3': { species: ['trout'], inputs: ['tod'], when: function (c, w) { return rlEC(w) && rlMonth(c, [4, 5]) && c.tod !== 'early'; }, effect: { tagDelta: { hopper: 5 } } },
  'R-E4': { species: ['trout'], inputs: ['tod'], when: function (c, w) { return rlEC(w) && c.tod === 'evening'; }, effect: { flyDelta: { cdc_and_elk: 4, elk_caddis: 4 }, advice: 'Caddis hatch at twilight and skitter: twitch the dry' } }
};
function rlEC(w) { return w && (w.region === 'ec' || w.legacyKey === 'ec'); }
