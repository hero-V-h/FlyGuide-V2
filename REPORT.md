# FlyGuide v21 (Africa edition): build report

Built from `BUILD_FLYGUIDE_AFRICA.md`, starting from the finished v20 project as the brief allows (§0). The v20 report is kept at [docs/REPORT_v20.md](docs/REPORT_v20.md). The long data tables (coordinates for every water, flagged records, rules and advisories to re-check) are generated from the data by `scripts/report-tables.mjs`; they are in [docs/v21-tables.md](docs/v21-tables.md).

## Summary

- **One app.** `npm run build` makes `dist/FlyGuide_v21.html`, FlyGuide for all of Africa: 57 countries on the Africa view, every region and water in the catalogue, and the complete feature set. It is one self-contained HTML file that works from disk, on a static host and as a claude.ai artifact. The brief's staged launch builds stay available with a flag:

  | Build | Command | File | HTML | Map imagery (raw) | Data JSON | Limits |
  |---|---|---|---|---|---|---|
  | **The app: all of Africa** | `npm run build` | `dist/FlyGuide_v21.html` (+ `.artifact.html`) | 5.41 MB | 2.70 MB | 689 KB | 6 MB · 4.2 MB |
  | South Africa launch (phase 1) | `npm run build -- --phase=1` | `dist/FlyGuide_v21_phase1.html` | 4.07 MB | 2.03 MB | 249 KB | 4.3 MB · 2.8 MB · 250 KB |
  | Southern Africa launch (phase 2) | `npm run build -- --phase=2` | `dist/FlyGuide_v21_phase2.html` | 5.19 MB | 2.70 MB | 472 KB | 6 MB · 4.2 MB |

  `npm run build:all` makes all three. The core §23.1 tests run on the South Africa launch build, as the brief describes them; the Africa tests run on the app.
- **Published (private claude.ai link):** the app is on https://claude.ai/artifact/BnTckrXYoaiz8fjmQCX5ry. Earlier separate links for phase 2 (https://claude.ai/artifact/2g8MwNubg8QZXqrf77wk1d) and phase 3 (https://claude.ai/artifact/QvxFcKGh7Ngq4QMhbkouTE) still exist and can be deleted.
- **The map now has three levels**: Africa → country → region. Phase 1 opens on South Africa (Africa is one tap up the breadcrumb). Phases 2 and 3 open on Africa.
- **The Africa catalogue is loaded from the brief, not retyped**: 57 countries, 53 regions, 199 waters, 124 species, 86 scoring rules, 87 new fly patterns, 124 regulations, 217 operators and 64 hazards.
  - `scripts/import-brief.mjs` parses the brief's tables by header into `src/data/africa/*.js`.
  - `scripts/validate-data.mjs` checks every record against the §11 schema and the §4.6 coordinate rules. It runs in `npm run build` and `npm test`, and any error fails the run.
- **§12 corrections**: D1–D7 are applied as an audited patch layer (98 rows, 87 value changes) by `scripts/apply-corrections.mjs`, on top of an untouched v19 extraction in `src/data/v19/`. Every change is logged with before and after values in `src/data/corrections.applied.json`. No row needed a STOP.
- **New features**:
  - Recommend runs a regulation gate, then an advisory gate, before scoring.
  - Non-legacy regions use a generic, data-driven engine; the copied v19 `scoreRules` are untouched.
  - New Rules and permits panel (free) and permit wallet (Pro).
  - POPIA notice before sign-up; What's new sheet.
  - Payment-provider adapters: `simulate` by default, Paystack written, PayFast stubbed, Stripe kept.
  - Saltwater inputs with a moon-based spring/neap estimate.
- **Faster on phones**: on a phone-sized screen with the CPU slowed 4×, the page is ready in 1.2 s (was 1.9 s), the longest freeze is 0.35 s (was 1.05 s) and the map flight drops 6 frames (was 28). Nothing visible changed. See [Performance](#performance).
- **The design is unchanged**, as asked: the field-journal look, map-first Explore, light/dark switch and accessibility work from v20. The brief's §6 tokens (Geist, forest/copper) describe the older v20 look. New components use the current tokens instead, with closed = rust and advisory = brass.
- **Tests: 108 passed, 20 skipped.** Every skip is a test meant to run at one viewport only. Screenshots are in `dist/screenshots/` (88 files, both sizes, light and dark).

## What changed

**From v19** (through v20, then v21): satellite map, field-journal redesign, light/dark switch, accessibility pass (see the v20 report), then everything below.

**From v20 to v21:**

| Area | Change |
|---|---|
| Data pipeline | `extract-v19.mjs` now writes `src/data/v19/` (read only). `apply-corrections.mjs` writes the corrected `src/data/*.js`. Then `import-brief.mjs`, then `validate-data.mjs`. `build.mjs` runs all three before bundling. |
| Map | Africa overview layer (z4, 79 KB). Ten new SA regions (z9, 26–111 KB each). Phase-2 bases at z9, plus z11 atoll tiles for the Seychelles and St Brandon. Borders for all of Africa. Country markers sit at polygon centroids. |
| Map labels | Automatic placement (up, right, down, left; first clear side wins). The four legacy regions keep their v20 side when it is clear. New-region pins step 46 px clear of legacy pins so every 44 px tap target is reachable. A label with no room hides, and its pin keeps its full name for screen readers. |
| Map content | Legacy extras appear as small unnumbered pins under "More waters in {Region}" and pass their `scoreAs` alias. `estimate` pins draw a dashed ring and show an "Approximate location" chip. `tbd` waters get no pin. Waters under a `block` advisory are hidden behind "Show advisory areas". |
| Breadcrumb, Escape | "Africa / {Country} / {Region}". Escape goes up one level, region → country → Africa. The scale bar adds 1000 and 2000 km. |
| Explore | New regions get a typographic plate instead of a photo. The season strip adds Closed and No data. The month card shows a closed-season banner with open alternatives. Water cards carry Rules, Permit, C&R, hazard and approximate-location chips. |
| Recommend | Regulation gate → advisory gate → scoring. A KZN river in July closes trout, so it shows the scalies. When nothing is open, it shows "For {nearest open water}". Four cards always render. Adds a "Why" line with an evidence tag, plus advice lines. Saltwater inputs: tide stage, tide range (moon estimate, user can override), water trend, visibility, water temperature. Species options follow the selected water. |
| Fly box | Popper, Crab and shrimp, and Baitfish filters appear when the region has those patterns. Cards show origin and its confidence. |
| Learn | 43 profiled species from `species.js`, with status and legal chips. The Eastern Cape terrestrial calendar and the "angler's curse" note. A "See all rules" button. |
| Hatch | New regions show Sourced or Inferred pills and "Built from: …" source links. Closed and No data ratings added. |
| Rules and permits | New `#rules` panel, free for everyone: country select, area filter, a regulation card for every §16 row, the DFFE permit link with the iPhone note, operators as text, and the permit wallet. |
| Auth and plan | POPIA notice before sign-up; "I understand" writes `fg_consent`. Prices come only from `src/config/pricing.js`. Plan footer reads "Cancel anytime · Secure card payment", plus the ECTA 7-day line. Account → Subscription offers "Cancel and refund" within 7 days of the first payment, then "Cancel at period end". |
| Payments | `src/js/core/payments/` holds `getProvider()` and the simulate, Paystack, PayFast and Stripe adapters. A live provider with no key or backend falls back to simulate and logs one console warning. |
| Weather | Shows the "Weather data by Open-Meteo.com" credit. `OPEN_METEO_API_KEY` hook in `src/config/payment.js` (OD-4). |
| Chat | Africa scope paragraph appended to `CHAT_SYSTEM_PROMPT` (§5.11). The model string is unchanged. |
| What's new | Shown once per phase build to returning users. Dismissal writes `fg_phase_seen`. |

## Corrections log (§12, §26)

All of D1–D4 matched the extracted v19 values exactly (after whitespace and dash normalisation), so no STOP was needed. The full log with before and after values is in `src/data/corrections.applied.json`.

- **D1 Eastern Cape:** 16 rows applied. WTA winter season, June–August hatch rows, Herbst beetle and ant timing, four softened claims, the DDD name, and the WTA permit wording.
- **D2 KwaZulu-Natal:**
  - 11 rows applied. July and August are now rated `closed`, with KZN trout-river notes.
  - Scaly nymph fixes; DDD and RAB origins; Highmoor; the expired Ezemvelo tariff on the Mooi only.
  - New alert D2.11, so `NOTIFICATIONS` is now 11.
- **D3 Western Cape:**
  - 16 rows applied. Witte rewritten; Smalblaar wading and C&R; CPS booking wording; Holsloot and Elandspad additions.
  - June–August rated `closed`.
  - Three new dropdown values with `scoreAs` (`jan_du_toits`→`general`, `molenaars`→`smalblaar`, `lakenvlei`→`general`). `dutoits` relabelled.
- **D4 Dullstroom:** 7 rows applied (Laverpa, Valley of the Rainbow, VR Caddis, Purple Haze, Spekboom, Dullstroom Dam).
- **D5 app-wide:**
  - D5.1 plan footer done in markup.
  - D5.2 POPIA addendum: its field list is generated from the storage keys the code uses.
  - D5.3 ECTA clause appended. Both are marked "Draft, pending legal review".
  - D5.4 consistency scan: **one hit**, the Learn `regs` line "Most WTA waters open September 1 and close May 31", patched with the D1 wording. No hits in `NOTIFICATIONS` for "closed WTA", "Deerhair Dry", Witte "private" or the RAB 1965 date.
  - D5.5: no v19 text calls trout simply "legal" or "invasive", so nothing to patch.
- **D7 flies (§15.1a):**
  - D7.2 Klinkhåmer Special applied in three regions (key and Wikipedia lookup unchanged). D7.1 and D7.6 were already covered by D1.15, D2.7 and D3.11.
  - **No match** for D7.3 (Walker's Killer originator), D7.4 (Papa Roach and carp), D7.5 (Mrs Simpson originator) or D7.7 (*Hepsetus odoe*). No v19 text makes those claims, so nothing to patch (not a STOP).
- **D6 coordinates:** the ten high and medium values from the D6 table are in `src/data/geo.js`, with `pPrecision`, `pSource` and `pConfidence`.
  - The six rows D6 marks as estimates keep the v20 positions, which were checked against OpenStreetMap geometry (§4.6 says re-verify only estimate rows; the earlier check stands).
  - Towns: Dullstroom [30.1061, −25.4167] added; Rhodes [27.9647, −30.7953].
  - The Dullstroom z11 detail box was recomputed, because Valley of the Rainbow moved west to lon 29.93.

## Owner decisions needed

| # | Decision | Built with | Where |
|---|---|---|---|
| OD-1 | Annual price: R749 ("save 30%") or R961.20 (10% off) | R89 / R749, "save 30%". A test switches it to 961.20 / "save 10%" and every price string follows | `src/config/pricing.js` |
| OD-2 | Payment provider | `PAYMENT.provider = 'simulate'`. Paystack adapter written (hosted checkout via the backend). PayFast stubbed. Stripe path kept | `src/config/payment.js`, `src/js/core/payments/` |
| OD-3 | Plan-screen payment line | "Cancel anytime · Secure card payment" | `src/index.html` |
| OD-4 | Open-Meteo paid plan | `OPEN_METEO_API_KEY = ''` uses the free endpoint and shows the credit | `src/config/payment.js` |
| OD-5 | Launch order | **Decided: one app with all of Africa** is the default build (owner request, 1 Dec 2026). The staged launch builds remain: `--phase=1` (South Africa) and `--phase=2` (ZA, LS, NA, BW, ZW, ZM visible; SC, MU and KE in the data but hidden, per §21). In the app every researched country is visible; `ROLLOUT.show` in `src/config/rollout.js` can still hide countries | `scripts/build.mjs` (`ROLLOUT_FOR`), `src/config/rollout.js` |
| OD-6 | Privacy and terms rewrite | POPIA addendum and ECTA clause appended, each marked "Draft, pending legal review". `{OWNER: …}` placeholders mark the responsible party, address, Information Officer, Regulator contact and support email | `LEGAL_CONTENT` via `src/data/corrections.js` |
| Other | Region fit | `mtentu` (Wild Coast) sits about 400 km from `za_sunshine_coast`; consider a new `za_wild_coast` region | §13.23 |
| Other | Held waters | `lake_chivero` (ZW) and `kafue` (ZM) are marked "no E2 region; hold" and are not loaded | §13.8, §13.9 |
| Other | Pressure | None of the four v19 `scoreRules` read `ctx.pressure` (0 reads). The generic engine gives pressure zero weight (R-G1, display only) | §14.2.1 |

## Imagery and data licences

- **EOX licence re-checked for this build.** The 2016 layer is still CC BY 4.0, so no STOP:
  - EOX FAQ: "Yes, the 2016 vintage is published under the CC BY 4.0 license." It permits commercial apps that embed it as a basemap.
  - Non-commercial licence page: "For the year 2016, EOxCloudless is licensed under the Creative Commons Attribution 4.0 International License."
  - WMTS layer `s2cloudless_3857` ("Sentinel-2 cloudless layer for 2016 by EOX"): abstract "… released under" CC BY 4.0.
  - The general licence summary page now describes only the paid and NC products. That is why the 2016 status was confirmed on the three pages above.
- **Attribution as shipped**, copied exactly from the WMTS layer abstract: "EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)".
  - The licence page gives the 2016 text as "… 2016 & 2017". Both are recorded in `assets/map/manifest.json`.
  - The credit is visible on the map at every level: a short form plus a tap for the full text.
- **Tiles**: all 2016 (`s2cloudless_3857`). No other year was fetched.
  - 672 tiles across 42 layers; 304 were new for v21 and the rest came from the cache.
  - At most 4 concurrent requests, with a project User-Agent.
- **Image quality** was tuned to fit the HTML budget, within the brief's 72–80 WebP range. The legacy z9 context layers, which mostly show mid-flight, use q66. No visible loss in review screenshots.
- **Borders**: Natural Earth 1:10m via `world-atlas` (public domain).
  - **Missing ids**: Réunion (638) and Mayotte (175) are absent from `countries-10m.json`. Both get a marker without a border.
  - Every other §13.A id was found.

**Data-source summary (§20):**

| Data | Use in v21 | Risk |
|---|---|---|
| Open-Meteo | Weather auto-fill, with the credit link. Paid plan needed before a subscription launch | High until OD-4 |
| DWS river flows | **Not shown** (academic, research or personal use only) | — |
| Tides | No API. Spring/neap estimated from the moon phase, labelled "approx." | Medium |
| EOX 2016 imagery | All baked imagery, CC BY 4.0 | Low |
| Natural Earth | Borders | Low |
| FishBase, GBIF | Not bundled | — |
| Wikimedia Commons | 21 fly photos, resized and cropped; public domain, CC BY or CC BY-SA. Photographer, licence and source link shown under each photo | Low |
| Operator, club and FOSAF pages | Cited and linked per record; no text or photos copied | Low |
| UK FCDO | Advisory text with source and date | Low |

## Data notes

- **Species defined in section notes**:
  - 81 species keys used in the water tables are defined in the brief's "New species keys" notes and the §14.1 no-profile list, not in the §14.1 tables. They load as `no-profile` stubs: name only, no card. That is how the brief defines them, so no STOP was needed.
  - Merges (§ "Reading the data sections"): `goliath_tigerfish` → `goliath_tiger`, `indo_pacific_permit` → `permit`, `titan_trigger` → `trigger_titan`, `yellowmargin_trigger` → `trigger_yellowmargin`, `ag_sportquest` → `op_sportquest`.
  - Generic groups: `trout`, `bass`, `yellowfish`.
- **Hazards defined inside rules tables** were loaded as hazards: `hz_mz_nampula`, `hz_sd_all_travel`, `hz_ga_health`.
- **Closures as data**: the brief states season closures in prose, so `src/data/africa/closures.js` restates only their dates as 12-month masks, one row per regulation. The validator checks every row's regulation, species and regions.
  - KZN trout rivers close July–August, with "exact dates not published".
  - CPS closes June–August.
  - Elf closes October–November; galjoen mid-October to February.
  - The Zambezi/Chobe (Namibia) and Zambia bans run December–February; Botswana closes January–February.
  - Conflict-only closures (Lesotho, Nyanga, Lake Malawi) rate the month W with a "check" chip.
- **Scoring rule conditions**: `src/data/africa/rule-logic.js` restates each §14.2.6 condition as code, keyed by rule id, with the brief's species, inputs and effect sizes. The validator checks that the rules and their logic match one for one.
- **Regulations without a link in the research**: 8 rows (for example `sl_fisheries`, `mw_highland_trout_rules`) cite a named source with no URL. Their cards hide the figures ("Rules not yet verified…") and show the source name.
  - Three operator-only rows (`ao_licence_via_lodge`, `mu_st_brandon_rules`, `mg_rules_unknown`) take their water's operator page as the source, flagged `operator-source`.
- **Visible text per phase (§23.17)**: sentences that name a country the build does not show are left out of visible text (water notes, species notes).
  - Exceptions: the §4.4 map context labels (Botswana, Namibia, Mozambique) and Royal Jozini's eSwatini tag, which §21 lists under wave 1.

## Map and pins

- Pin verification (§4.6): estimate rows keep their §13 positions; this run did not have new evidence to move them.
  - 113 waters are `estimate` (dashed ring) and 46 are `tbd` (no pin).
  - What3Words for the Rhodes beats: no resolver was available.
- The coordinate check passes for every point. All are inside Africa's bounds; SA points have lon > 16 and lat < −22; northern countries have lat > 0. Kinshasa and Brazzaville have negative latitudes.
- Countries without imagery of their own (all phase-3 countries) are never zoomed past about 3–4× the overview's resolution, so the satellite never turns to mush.
- **The Africa view shows country names, not pins.** Each name is written across its country in atlas lettering, sized to the room inside the outline (10–17 px). Tap a name, or anywhere inside a country's outline, to fly into that country and its regions. The name and outline light up together on hover or focus.
  - Names with fishing regions are placed first, then by country size. A name that would touch another, the map controls or the edge shifts a few pixels within its country; if that doesn't clear it, it fades out. Its outline still opens the country, and the name stays in the tab order and shows when focused.
  - Shown on a phone (390 px): 22 names, including South Africa. On a desktop (1440 px): 38. Zooming or panning re-places them.
  - Names of countries with a travel advisory are rust-coloured with a warning mark. Info-only countries are dimmer.
  - `scripts/country-shapes.mjs` (`npm run country-shapes`) makes `assets/map/country-shapes.json` from Natural Earth: one simplified outline per country (the tap target) and its label point (pole of inaccessibility), inscribed radius and width through that point. 56 KB, all phases. Each build carries only the countries it shows.

## Search and the region pill

- **The header names the selected region and its sub-region**, following the map: in a region, the region in bold ("Dullstroom") with its area under it ("Mpumalanga Highlands"), or its country for regions outside the four legacy ones ("Okavango Panhandle / Botswana"). With no region selected it says **Africa**: "Choose a country" under it on the Africa view, or the country inside one ("Namibia · choose a region"). The Explore eyebrow follows the same way ("Africa · 57 countries", "Namibia · 4 regions", or the region's tag). Recommend, the fly box and the other panels keep using the last region chosen. The pill's accessible name reads both lines. On phones the pill drops its dot and caret so both lines fit.
- **Find** (`src/js/ui/find.js`): a search box at the top of Explore, plus a search button in the header (hidden below 480 px, where the Explore box is the way in) and the `/` key from anywhere.
  - It finds fish, countries, regions, waters and towns in what the build shows (447 entries in the app; phase 1 finds only South Africa). Filler words are ignored ("where can I catch bonefish"), and one-letter typos in longer words still match ("tigerfsh", "lesoto").
  - **A place** goes straight to its level: a country opens the country, a region or town opens the region, a water opens its region with the water's card.
  - **A fish** finds every region with a water that holds it, then: one region opens it; one country opens the country; several countries open the Africa view. Matching country names, outlines, region pins and water pins turn gold and the rest dim. The side panel lists the regions by country, with water counts and Pro tags, and a button to clear. A group such as "yellowfish" counts waters that list any of its members; a water that lists only the group does not count for each member.
  - The list is an ARIA combobox: arrow keys move, Enter picks, Escape clears.
  - The index builds when the box is first focused (87 ms at 4× CPU slowdown), and each search after that takes about 6 ms.

## Performance

Measured on the app build with Playwright and Chromium, external network blocked, median of runs. "Phone" is 390×844 with the CPU slowed 4×; "desktop" is 1440×900 at full speed. The map test flies Africa → South Africa → Garden Route and back.

| | Before | After |
|---|---|---|
| Phone: page ready (DOMContentLoaded) | 1,940 ms | 1,190–1,340 ms |
| Phone: first paint | — | 220–280 ms |
| Phone: longest main-thread task | 1,049 ms | 340–370 ms |
| Phone: total main-thread work at startup | 2,316 ms | 1,430–1,600 ms |
| Phone: frames over 33 ms in the map flight | 28 | 6–7 |
| Desktop: page ready | 452 ms | 280–300 ms |
| Desktop: longest task | — | 80 ms |
| JS heap after startup | 7.8 MB | 6.1 MB |
| DOM nodes after startup (CDP count) | 8,447 | 5,010 |
| Map overlay elements | 1,789 | 514 |
| App script the browser parses | 5.07 MB | 1.13 MB |
| Learn, first open (phone) | 440–610 ms | 145–170 ms |
| Rules, opened again (phone) | ~110 ms | ~58 ms |

What changed:

- **Images are not JavaScript any more.** Map tiles and hero photos sat in the script as base64 strings, so the browser parsed about 4 MB of them before anything ran. They now sit in inert `<script type="text/plain" data-img>` blocks after the app. `src/js/core/img-store.js` turns each one into a Blob URL the first time it is shown, then removes the block. The map's Africa base and the first hero decode at startup; every other region, country and photo decodes when you go there.
- **Data is parsed as JSON**, not as JavaScript object literals (`JSON.parse` is several times faster for large data). Only cited sources and tackle for species that live in a water reach the build. Species no water holds become name-only stubs.
- **Chart.js loads on demand** from cdnjs the first time the catch log has entries to chart, not on every start.
- **The map builds markers lazily.** Each level (Africa, a country, a region's venues and towns) is one container built the first time you open it. The container fades as a whole, then leaves the layout (`display:none`). Before, every marker in Africa was built at start and faded on its own, which made the browser re-layer 57 animations at every level change. Frames skip hidden markers. The zoom-dependent stroke width updates in steps during a flight, not every frame.
- **Start-up runs after first paint.** Boot runs on DOMContentLoaded. The catch log, permit reminder and What's new sheet run a tick later.
- **Off-screen content is not laid out.** `content-visibility:auto` is on the long Explore overview, the venues list, side-panel rows, Rules cards and Learn species cards. They stay in find-in-page and the accessibility tree.
- **Less repeated work:** region extras (flies, venue info, hatch tables) build on first use. The Rules panel reuses its last render unless the country, area or Pro state changes. The contrast check in Learn runs once per tab and caches background colours.

Tried and rejected:

- **AVIF instead of WebP**: 7–10% smaller at the same look, but slower to decode on phones and blurry when re-encoded from the WebP files. WebP stays.
- **2D translate for markers instead of `translate3d`**: no measurable gain. Reverted.

The HTML file grew about 60 KB, because JSON inside a JavaScript string needs escaping. Moving the data to `<script type="application/json">` blocks would remove that. It is a small, safe follow-up.

## Tests (Playwright, Chromium, 390×844 and 1440×900, external network blocked)

`npm test` runs the data validation, then the suite: **108 passed, 20 skipped** (one-viewport tests).

| Brief | File | Covers |
|---|---|---|
| 23.1–23.2 | `sandbox.spec.ts` | srcdoc iframe with `allow-scripts` only: POPIA notice writes `fg_consent` → plan screen once → trial → Pro; sign out; wrong password; Enter key; catch log; chat |
| 23.3, 23.16 | `map.spec.ts` | Phase 1 opens on SA, which fits with no clipped or overlapping labels. Legacy detail imagery sharp (≥ 1×). Pin → detail → Fish here. Legacy extras with `scoreAs`. Guest lock. Dashed estimate pins and no pin for `tbd`. Breadcrumb never clipped (`scrollLeft === 0`). Escape order region → country → Africa. Ctrl+wheel, pinch, double click. Phases 2–3 open on Africa, fitted, no overlaps; country names with no pins; a click inside an outline or on a name opens the country |
| 23.4–23.10 | `app.spec.ts` | Four cards for every legacy venue (including the §12 additions and extras); print card; paywall; catch log; Learn and "See all rules"; reduced motion at every level; no overflow at 390 px including `rules`; budgets for all three phases; no `<form>`; no secret-looking keys |
| 23.12–23.13 | `data.spec.ts` | Schema, month strings, regulation fields, evidence tags, foreign keys, corrections applied and logged |
| 23.14 | `gates.spec.ts` | KZN Mooi in July (closed banner, four scaly cards); Zambezi in January (phase 2); Sudan (phase 3: advisory, no Fish here, no print); `tbd` has no pin; Clanwilliam in November |
| 23.15 | `scoring-generic.spec.ts` | Legacy invariant over 20,000+ combinations against the untouched v19 extraction. Every non-legacy region × water × month gives four cards, deterministically (1,500+ cases). §14.2.7 checks |
| 23.17 | `phases.spec.ts` | Titles; no phase-3-only names in phase-1 visible UI; phase-2 wave visibility |
| 23.18 | `rules.spec.ts` | A card for every regulation, each with source and last verified; Expired pill; DFFE link; permit wallet |
| Search | `find.spec.ts` | Region pill follows the map (Africa, a country, a region with its sub-region); fish search opens every region that holds the fish, marked, and clears; water, country (with a typo) and town go straight there; keyboard and Escape; `/` from another panel; phase 1 finds nothing it does not show |
| The app | `app-africa.spec.ts` | Opens on Africa with all 57 countries; tackle and operator cards on a water (date and confirm line; no mailto or tel links); contacts hidden inside a block advisory; Learn calendars, wire knots and species tackle; Account → My data view, correct, delete |
| 23.19 | `payments.spec.ts` | Simulate flow; Paystack with no key falls back with one warning; refund on day 6, gone on day 8; prices only from `PRICING` |
| 23.11, 23.20 | `screenshots.spec.ts` | Every screen at both sizes, light and dark, plus the Africa view (all phases), Lesotho, rules panel, Sudan advisory, KZN July closed season, permit wallet and POPIA notice |

## Completed after the first v21 build

- **Tackle cards** (§15.2): on every water's detail card and on Learn species cards, collapsible, with rod, line and backing, leader, tippet or wire, hooks, notes, the evidence tag, the technique note and source links. "Not documented" where the brief has a dash. Not wired into the rig builder. The §13.35 saltwater rows now link to their species.
- **Food calendars** (§14.3): Learn → Entomology adds SA stillwaters (14.3b), SA streams (14.3c) and Western Cape streams (14.3d) beside the Eastern Cape calendar. Learn → Knots adds the wire and bite-tippet knots (§15.3).
- **Account → My data** (POPIA access and correction, GDPR erasure): shows everything this browser holds, corrects the name, and deletes the account, catch log, permits, consent and preferences behind a confirm sheet.
- **Operator cards** (§18): name, kind, waters, season, price with its date, booking and contact as text, link, Last verified and "Prices and seasons change. Confirm with the operator." On each water, each region (collapsible) and the Rules panel. Name-only listings stay as text rows. Inside a block advisory the contact hides behind "Show contact details anyway". No mailto: or tel: links anywhere.
- **Regulation countries**: six rows took their country from the section they sat in; they now follow their id prefix (`sd_dungonab_np` → Sudan, `eh_dakhla_licence` → Western Sahara, `tz_marine_parks_fees` → Tanzania, and three West African rows).

## Not done, or uncertain

- **Design tokens**: kept the current field-journal design (as asked) instead of the brief's §6 Geist forest/copper values.
- **Saltwater rules that need inputs the form does not ask for** stay silent: `windHours`, `seaTempTrend`, `coldFrontDaysAgo`, `flowM3s`, `rainDaysAgo`, night. Rules with a null input never fire (§14.2.1).

## Known limitations (carried over, §25)

- Accounts live in each browser (`fg_users`, base64 passwords). This is a demo, not secure auth.
- Chat and live payments need a small backend before launch. Never put a secret key in client code.
- Open-Meteo in a paid product needs its paid plan (OD-4).
- The claude.ai preview blocks live weather, chat, CSV download and printing. Accounts, consent and the permit wallet last only for the visit there.
- Regulation data is a dated snapshot (29 Nov 2026), and several tariffs have expired (Ezemvelo 31 Oct 2026; UWA). The app shows dates and is not a legal authority.
- DWS flows are not shown. Tides are a moon-phase estimate.
- Venue pins mark general areas, not access points.
- Advisories carry their FCDO dates; check current advice.
- The POPIA addendum and ECTA clause are drafts pending legal review.

See [docs/v21-tables.md](docs/v21-tables.md) for the coordinate table, flagged records, rules to re-verify and advisories to re-check.

## Fly photos

Fly photos never loaded: the hidden images were marked `loading="lazy"`, which browsers never fetch while hidden. The links behind them were poor too: 9 articles no longer exist, "Copper John" now leads to a prison, and several pointed at insects, not flies.

- **Now built in:** 21 photos for 26 flies, about 290 KB, chosen by eye to show the named pattern. Where a photo shows a variant or a close relative, the caption says so. The app no longer contacts Wikipedia.
- **No photo:** the other flies keep the name plate (hidden in the prototype). No clear, freely licensed photo of the pattern was found in the Wikipedia articles checked.
- **To add or change one:** edit `src/data/fly-photos.json`, then run `python3 scripts/fetch-photos.py <cache folder>`. The script stops on any licence it does not recognise.
- **Phase 1 build** uses 400 px copies to stay under its size limit (4.28 of 4.30 MB). The full app is at 5.86 of 6.00 MB and the prototype at 5.91, so there is room for only a few more photos.

## Proto-FlyGuide (prototype)

A second shell over the same data and engine, to try a quieter layout. The app itself is unchanged.
Build it with `npm run build:proto` (output `dist/Proto-FlyGuide.html` and `.artifact.html`).

- **Source:** `src/proto/index.html` (shell), `proto.css` (added after `styles.css`) and `proto.js` (loaded just before `init.js`, extends the shared functions). Forms, sheets and legal text are pulled from `src/index.html` by their section comments, so they stay in step.
- **Navigation:** no More menu. A sidebar lists all 11 features on wide screens; phones have five tabs (Map, Pick a fly, Flies, Guide, Log) with sub-tabs. Alerts, theme, what's new, account and legal share one menu.
- **Map:** fills the screen, with one panel (a draggable sheet on phones) that holds waters, season and shortcuts for the place shown. The place name appears once and still says Africa unless a region is open. One finger pans and the wheel zooms.
- **Search:** on every screen, and also finds tools and Learn sections.
- **Pick a fly, rigs, tippet:** results show on arrival and follow the form. Less used conditions sit under More conditions.
- **Long lists:** flies, species, rules and operators show one line each until opened. Learn on a phone went from 21,435 to 1,358 px, Rules from 25,218 to 8,318 px, Fly box from 9,700 to 2,539 px.
- **Shared code touched:** `FEATURE.mapFull` and `FEATURE.proto` switches in `map.js` and `log.js` (off in the app), and one icon name in `find.js`.
- **Sidebar:** collapses to a strip of icons with the button beside the name; the choice is kept on the device.
- **Tests:** `tests/proto.spec.ts`, including one that checks both builds give the same picks for the same conditions.
