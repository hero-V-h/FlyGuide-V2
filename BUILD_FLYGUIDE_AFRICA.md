# FlyGuide v21 — Africa edition: complete build brief for Claude Code

> **How to use this file**
> 1. Make a new folder, e.g. `flyguide/`.
> 2. Put two files in it: save this file as `BUILD_FLYGUIDE.md` next to the current app, `FlyGuide_v19.html`.
> 3. Open Claude Code in that folder and say: **"Read BUILD_FLYGUIDE.md and build it end to end. Ask me only if a STOP condition is hit."**
> 4. Claude Code needs internet access to `tiles.maps.eox.at`, `cloudless.eox.at` / `s2maps.eu`, `registry.npmjs.org`, `fonts.googleapis.com`, `fonts.gstatic.com` and `cdnjs.cloudflare.com` (and optionally `s3.amazonaws.com` for terrain shading). For pin verification (§4.6) it also needs web search or OpenStreetMap.

---

## Owner decisions (build with the defaults)

Do not block the build on these. Build with the default and list each one in `REPORT.md` under "Owner decisions needed".

| # | Decision | Default to build with | Why it is open |
|---|---|---|---|
| OD-1 | Annual price: **R749/year** (v19 code, "save 30%") or **R961.20/year** (owner's stated 10% yearly discount on R89/month) | Keep v19 values (R89 / R749, "save 30%") in one config file `src/config/pricing.js` | The two figures conflict: R89 × 12 = R1,068; 10% off is R961.20; R749 is 29.9% off |
| OD-2 | Payment provider: Paystack, PayFast, Peach, or Stripe via a foreign entity | `PAYMENT.provider = 'simulate'`, with a Paystack adapter written and a PayFast adapter stubbed | Stripe is not a standard sign-up country for SA ([Lilach Bullock, Nov 2026](https://www.lilachbullock.com/stripe-in-south-africa/)) |
| OD-3 | Plan-screen line "Secure payment via Stripe" | Change to "Secure card payment" until OD-2 is decided | The current line is inaccurate for an SA business |
| OD-4 | Open-Meteo paid plan (needed for any subscription app) | Code reads `OPEN_METEO_API_KEY`; with no key it uses the free endpoint and shows "Weather data by Open-Meteo.com" | Free tier is non-commercial ([Open-Meteo terms](https://open-meteo.com/en/terms)) |
| OD-5 | Which Phase 2 countries to unlock first | Build flag `--phase=1` (South Africa only) by default; phases 2–3 are built and tested but hidden | Owner's plan is SA first |
| OD-6 | Privacy policy and terms rewrite for POPIA s18 and ECTA s44 | Add the POPIA/ECTA addendum text from §19 to `LEGAL_CONTENT`, marked "Draft, pending legal review" | Legal text needs owner and legal sign-off |

---

## 0. Your role and the goal

You are a senior design engineer. Rebuild **FlyGuide** as **v21, a fly fishing guide to Africa that launches in South Africa**. v21 is v19 (the attached `FlyGuide_v19.html`) with these upgrades and a cleaner codebase:

1. **The map becomes a lifelike satellite map**, built into the file (no live tile loading at runtime). It has three levels: **Africa → country → region**. The user taps a country or region, the camera flies in, and that region's waters appear as pins on real, sharp satellite imagery.
2. **Everything else in v19 is kept**: every feature, every word of content, every fix, and the visual system in section 6. The only content changes are the **content corrections** in "## 12. Content corrections", applied as an auditable patch layer.
3. An **Africa data model and catalogue** ("## 11. Data model", "## 13. Africa catalogue" to "## 18. Operators"), stored as data files under `src/data/` and gated by a build **phase flag**.
4. A **generic, data-driven recommendation engine** for every region that is not one of the four legacy regions (§11 scoring algorithm, §14 rules).
5. **Regulation, hazard and advisory gating** in the UI (§16, §17).
6. A **payment-provider abstraction**, Paystack-ready (§19).
7. **POPIA/ECTA compliance hooks** (§19).
8. The source is reorganised into a small project with a build script that outputs **one self‑contained HTML file per phase**.

If a finished v20 project already exists in the folder, start from it and apply only what this brief adds or changes.

**Phases** (full rollout plan in "## 21. Rollout phases"):

| Phase | Build command | Ships | Output |
|---|---|---|---|
| 1 (default) | `npm run build` or `npm run build -- --phase=1` | South Africa only: the four corrected legacy regions plus the new SA regions in §13 | `dist/FlyGuide_v21.html` |
| 2 | `npm run build -- --phase=2` | Phase 1 plus Lesotho, Namibia, Botswana, Zimbabwe, Zambia, Seychelles, Mauritius (St Brandon) and Kenya | `dist/FlyGuide_v21_phase2.html` |
| 3 | `npm run build -- --phase=3` | Phase 2 plus every remaining country as a destination or an information-only listing, following the `status` field in §13 | `dist/FlyGuide_v21_phase3.html` |

- Build and test all three phases.
- The phase is injected by the build into `src/config/features.js` as `PHASE` plus `FEATURE` flags.

**Precedence when parts of this brief overlap:**
1. §12 (content corrections) wins over the "keep v19 wording unchanged" rule in §2.2, but **only for the exact items it lists**. Everything else in v19 stays byte for byte as extracted.
2. §11 and §13–§20 are **data and rules**. Load them into `src/data/` exactly as given. Where a value is marked `estimate`, `tbd`, `unverified`, `conflict` or `inferred`, keep the flag in the data and show it in the UI as specified in sections 4 and 5.
3. Use `lastVerified: '2026-11-29'` for every record unless a row gives another date.

Work autonomously. Use a task list. Commit to decisions; don't ask about things this brief already decides. Stop and ask only at the **STOP** points listed in section 24. **Do not STOP for OD-1 to OD-6.**

---

## 1. Deliverables

1. `dist/FlyGuide_v21.html` (phase 1), `dist/FlyGuide_v21_phase2.html` and `dist/FlyGuide_v21_phase3.html`. Each is one self‑contained file: all CSS, JS, data, icons and images inline. Each must work when:
   - opened directly from disk,
   - uploaded to a static host (Netlify or similar),
   - published as a **claude.ai artifact** (sandboxed iframe with a strict CSP, see section 2).
2. A source project (see section 3) that rebuilds `dist/` with one command per phase: `npm run build` (phase 1) and `npm run build -- --phase=2|3`.
3. `scripts/fetch-map-data.mjs`: downloads and processes the map imagery and borders once, caching the results in `assets/map/` so later builds work offline.
4. `scripts/validate-data.mjs`: validates every data file against the §11 schema. It runs as part of `npm run build` and `npm test`, and **fails the build on any error**.
5. `scripts/apply-corrections.mjs`: applies §12 to the extracted v19 data. It writes `src/data/corrections.applied.json`, listing every patch with its before and after values.
6. `tests/`: Playwright tests (section 23) passing.
7. `dist/screenshots/`: mobile (390×844) and desktop (1440×900) screenshots of every screen listed in section 23.
8. `REPORT.md`, containing:
   - what was built;
   - the corrections log;
   - the owner-decisions table (OD-1 to OD-6) under "Owner decisions needed";
   - per-phase file sizes and the image byte budget;
   - the final coordinate table for all waters, with precision, source and confidence;
   - a list of every catalogue record flagged `estimate`, `tbd`, `unverified`, `conflict` or `expired`;
   - licence confirmations and the data-source licence summary (§20);
   - anything not done.

---

## 2. Hard constraints (non‑negotiable)

### 2.1 Runtime environment (claude.ai artifact sandbox and static hosting)
Every output file must run under this content security policy and sandbox. The rules apply to **every new screen** (filters, Rules and permits, permit wallet, POPIA notice, What's new sheet).
- **Scripts**: inline, or from `cdnjs.cloudflare.com` only. (Chart.js 4.4.0 from cdnjs is the only external script.)
- **Stylesheets**: inline, or from `fonts.googleapis.com`. **Fonts**: `fonts.gstatic.com`.
- **Images**: `data:` and `blob:` URIs only. **Any remote image is blocked**, so every map image must be embedded.
- **fetch / XHR** to other hosts is blocked in the preview. Live features (weather, Wikipedia fly photos, chat) must fail gracefully there and work on a real host.
- **Blocked in the sandbox**: `alert`, `confirm`, `prompt`, `window.print`, downloads, geolocation, service workers, `window.open`, **and HTML form submission**.
  - **Never use `<form>` submit handlers anywhere, including the new filters.** v19 shipped this bug once: sign‑in and sign‑up silently did nothing in the preview because the sandbox blocks form submission *before* the `submit` event fires. Use plain `<button type="button" onclick=…>` plus an Enter‑key handler on inputs (a container with `data-enter="fnName"` that calls the function when Enter is pressed in an input). This applies to sign‑in, sign‑up, catch log "Save session", Ask FlyGuide "Send", the permit wallet "Save" and the POPIA "I understand".
- **File inputs work in the sandbox.** The permit wallet (5.15) uses `<input type="file">` and stores a data-URL thumbnail locally.
- **localStorage / sessionStorage may throw** (sandbox, private mode). Keep the v19 storage shim as the very first script: test each storage; if it throws, replace it on `window` with an in‑memory object exposing `getItem`, `setItem`, `removeItem`, `clear`, `key`, `length`. Wrap all storage reads/writes in try/catch.
- Hash routing is allowed only as plain `#name` (e.g. `#recommend`, `#rules`). Use `history.replaceState` inside try/catch.
- Links to other sites: plain `<a href>`; show `mailto:`/`tel:` values as text too.
- **Never put a secret key in client code** (payments, chat, weather).

### 2.2 Content preservation
`FlyGuide_v19.html` is the **source of truth for all content and logic**. Extract and keep, unchanged in wording and values except where §12 patches an exact item:
- `REGIONS` (4 legacy regions: `dullstroom`, `kzn`, `ec`, `cape`). Each has `name, tag, sub, bestMonths, venues, venueVals, flies, venueInfo, hatch, scoreRules`.
  - Fly counts: Dullstroom 27, KZN 20, Eastern Cape 19, Cape 17. Fly fields: `name, sz, type, why, tip, when`. Types: `dry, emerger, nymph, streamer, wet`.
  - `venueInfo` (4 per region) fields: `name, type, access, best, desc, flies`.
  - `hatch` (12 months) fields: `m, r, flies, note`; v19 ratings `prime, good, tech, wd`. §12 sets some rows to the new rating `closed`; the data model (§11) also adds `unknown`.
  - `scoreRules(flyKey, ctx)` scoring functions. **Copy them exactly. Corrections never edit scoring functions.** Calendar and closed-season changes act through the regulation gate (5.3), not inside `scoreRules`. `ctx` = `{season, month, tod, weather, clarity, level, temp, pressure, surface, species, venue}`; new keys are added in 5.3 and legacy `scoreRules` ignore them.
  - Venue dropdown values: dullstroom `stillwater, laverpa, rainbow_valley, dullstroom_dam, river, spekboom`; kzn `bushmans, mooi, mkhomazi, lotheni, stillwater, kamberg, stream`; ec `sterkspruit, bell_kraai, langkloof, bokspruit, rhodes, farm_stream, barkly`; cape `smalblaar, elandspad, holsloot, dutoits, witte, general`. §12 appends three Cape values with a `scoreAs` alias so the copied `scoreRules` receive a known value.
- `RIGS` (16 rigs: `anchor, dropper, len, depth, tip`) and the rig selection logic.
- `TIPPET_DATA` (hook sizes 8–22 × fly type), `TIPPET_INFO` (2X–7X), the tippet adjustment logic (one size finer for crystal water and always for Cape; one size heavier for murky), and the full 0X–7X reference table.
- `getMoonPhase`, `getTempSeason`, `getTimeOfDay`, `WMO_CODES`, and the Open‑Meteo weather fetch (`https://api.open-meteo.com/v1/forecast?...`) with its auto‑fill mapping. Add the OD-4 key hook: read `OPEN_METEO_API_KEY`; with no key use the free endpoint and show "Weather data by Open-Meteo.com".
- `CHAT_SYSTEM_PROMPT`, `FLYGUIDE_API_KEY` placeholder, chat call to `https://api.anthropic.com/v1/messages` (**model string exactly as in v19**), suggestions, thinking indicator. Append the Africa scope paragraph described in 5.11.
- `FLY_WIKI` (49 entries) and `SPECIES_WIKI` (10) with the Wikipedia summary image lookup (`https://en.wikipedia.org/api/rest_v1/page/summary/...`), plus typographic placeholders when it fails.
- The whole Learn content built by `buildKnowledge` in v19, with 7 sections: `species, entomology, water, casting, knots, temp, regs`, including the inline SVG diagrams.
- `LEGAL_CONTENT` (`privacy`, `terms`). §12 appends the POPIA addendum and the ECTA cooling-off clause from §19, marked "Draft, pending legal review".
- `NOTIFICATIONS` (10 items in v19: `type, icon, title, text, time`; types `hatch, tip, alert, reg`). §12 appends one alert, so the corrected count is 11.
- Auth/plan constants and logic: `OWNER_EMAIL = 'owner@flyguide.app'` (always full access), `PREMIUM_REGIONS` (extended in 5.13), Pro‑only panels `rig, tippet, log, stats, chat`, pricing **R89/month or R749/year (save 30%)** (moved to `src/config/pricing.js`, OD-1), 7‑day trial, `STRIPE_KEY / STRIPE_MONTHLY_LINK / STRIPE_ANNUAL_LINK` placeholders (moved into `src/config/payment.js`) with the "simulate locally until configured" behaviour, `checkStripeReturn`.
- Catch log logic: `saveEntry`, `renderLog`, top flies, `exportCSV`, `showCompare`, star rating, and stats charts (`renderStats` with Chart.js: fish per session, top flies, sessions by region).
- `REGION_HERO_IMAGES`: the four region photos (embedded WebP in v19). Reuse them exactly. New regions get no new photos (5.2).
- Storage keys (keep for backwards compatibility): `fg_user`, `fg_users`, `fg_session` (sessionStorage), `fg_last_email`, `fg_notif_seen`, `fg_region`, `flyguide_log`.

**New storage keys** (added alongside the v19 keys; they replace none of them):

| Key | Holds |
|---|---|
| `fg_country` | the last country viewed |
| `fg_phase_seen` | the "What's new" sheet was dismissed |
| `fg_permits` | the permit wallet (5.15): metadata and a data-URL thumbnail only, 1 MB cap |
| `fg_consent` | POPIA notice acknowledgement, with a timestamp and the notice version |

- `fg_region` may now hold any region key from §13. If the stored key is unknown, or is locked for the user, fall back to `dullstroom`, as v19 does.

**Extraction runs in three steps:**
1. **Extract** v19 by parsing its script blocks (e.g. evaluate them in Node with stubbed `document`/`localStorage`, then serialise to `src/data/v19/*.js`), **not** by retyping. `scoreRules` are functions; move them as source text. `src/data/v19/` is read only after extraction.
2. **Count check**: every region has the same number of flies (27/20/19/17), 4 venueInfo, 6 or 7 venues as listed above, and 12 hatch rows.
3. **Apply §12** through `apply-corrections.mjs`. Every patch identifies its target by path and by the exact old value, using the matching rules in §12. If an old value does not match the extracted value, or matches more than one place, **STOP** (section 24).

---

## 3. Project structure and build

```
flyguide/
  BUILD_FLYGUIDE.md
  FlyGuide_v19.html          (input, read only)
  package.json               (scripts: fetch-map, build, test; build accepts --phase=1|2|3)
  scripts/
    extract-v19.mjs          (pulls data + logic out of v19 into src/data/v19)
    apply-corrections.mjs    (§12 → src/data/corrections.applied.json)
    validate-data.mjs        (§11 schema + sanity checks; fails the build)
    fetch-map-data.mjs       (imagery + borders → assets/map, cached)
    build.mjs                (inlines everything → dist/FlyGuide_v21*.html, injects PHASE)
  src/
    index.html               (markup)
    styles.css
    config/
      pricing.js             (OD-1: PRICING = {monthly:89, annual:749, annualSaveLabel:'save 30%', currency:'ZAR', trialDays:7})
      payment.js             (OD-2: PAYMENT = {provider:'simulate', paystack:{publicKey:'', planMonthly:'', planAnnual:''}, payfast:{...}, stripe:{...v19 placeholders}})
      features.js            (PHASE, FEATURE flags; injected by build)
    data/
      v19/*.js               (exact extraction output, read only after extraction)
      corrections.js         (§12 as data)
      corrections.applied.json
      africa/
        countries.js  regions.js  waters.js  species.js  flies.js  rules.js
        regulations.js  operators.js  hazards.js  sources.js  tackle.js
    js/storage-shim.js
    core/*.js                (scoring, weather, auth, log, chat, knowledge)
    core/scoring-generic.js  (§11 generic engine, §14 rules)
    core/gates.js            (regulation, advisory and hazard gating)
    core/tides.js            (spring/neap estimate from local moon phase; no API in phase 1)
    core/payments/{index,simulate,paystack,payfast,stripe}.js
    js/ui/*.js               (nav, sheets, toast, hero, map, panels)
    js/ui/{country-list,water-card,rules-card,advisory-banner,permit-wallet,consent}.js
    icons.svg                (inline sprite)
  assets/map/                (processed WebP images + world JSON + manifest.json)
  tests/*.spec.ts            (incl. data, gates, scoring-generic, phases)
  dist/
```

**Where each data file comes from:**

| File in `src/data/africa/` | Contents | Section |
|---|---|---|
| `countries.js` | Country records (all 54 states plus Western Sahara, Réunion and Mayotte) | §13 |
| `regions.js` | Region records, including the new SA regions | §13 |
| `waters.js` | Water records with `p`, `pPrecision`, `months` | §13 |
| `species.js` | Species records, conservation and legal flags, thermal data | §14 |
| `rules.js` | `ConditionRule` records with evidence tags | §14 |
| `flies.js` | New flies (legacy flies keep their v19 shape) | §15 |
| `tackle.js` | Tackle matrix (saltwater and tigerfish rigs) | §15 |
| `regulations.js` | Regulation records | §16 |
| `hazards.js` | Hazard and advisory records | §17 |
| `operators.js` | Clubs, lodges, guides, authorities | §18 |
| `sources.js` | Source records referenced by id | §20 |

- Records follow the §11 schema exactly. Legacy regions join the new model through `legacyKey`.
- No framework. Vanilla JS, ES2019 output, no bundler requirement beyond a simple concatenating build (esbuild is fine for minifying). Output must have **zero external requests except** Google Fonts, Chart.js on cdnjs, and the live runtime APIs (Open‑Meteo, Wikipedia, Anthropic).
- The phase flag decides what the UI shows. The phase-1 file must show no phase-3-only country names in visible UI (it may contain them in data).
- Inline images as `data:image/webp;base64,…`.

**Size budgets, per output file** (report actual numbers):

| Build | Total HTML | Map imagery (raw, before base64) | Data JSON (minified) |
|---|---|---|---|
| Phase 1 | ≤ 4.3 MB | ≤ 2.8 MB (v20's 2.5 MB plus ≤ 0.3 MB for the Africa overview) | ≤ 250 KB |
| Phases 2 and 3 | ≤ 6 MB | ≤ 4.2 MB | — |

- If phase 2 or 3 cannot meet its budget without visible quality loss, **STOP** and propose the options in 4.2.

---

## 4. The satellite map (the main new work)

### 4.1 Data sources (fetch once, cache, credit)
- **Satellite imagery: EOX Sentinel‑2 cloudless, 2016 edition** (`s2cloudless_3857` WMTS, Web Mercator, GoogleMapsCompatible tile matrix). Example tile URL pattern: `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/GoogleMapsCompatible/{z}/{y}/{x}.jpg`. Verify the exact layer name from the WMTS GetCapabilities document.
  - **Licence check first**, on both `cloudless.eox.at` and `s2maps.eu`. Confirm that the **2016** layer is **CC BY 4.0**, which permits commercial use with attribution. EOX states that "2018–2025 data is under CC BY-NC-SA 4.0, and the 2016 data is under CC BY 4.0", and that commercial use of other years needs the EOX Commercial Attribution-RestrictedUse licence ([EOX licence](https://cloudless.eox.at/documentation/license); [EOX pricing](https://cloudless.eox.at/pricing)). Later editions do **not** suit a paid app, so don't use them. **STOP** and report if the 2016 licence isn't CC BY 4.0, if the EOX licence page no longer says so, or if EOX's service terms forbid this download.
  - Be polite: about 250 tiles for the v20 layers (report the total for all layers), max 4 concurrent requests, a User‑Agent naming the project, cache on disk, never re‑download cached tiles.
  - Attribution to show on the map: EOX's unified format (June 2026), expected **"EOxCloudless 2016 by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)"**. Before shipping, copy the exact wording from the EOX licence page, then put the string in `assets/map/manifest.json` and `REPORT.md`.
- **Borders and coastline: Natural Earth via npm `world-atlas` (`countries-10m.json`)** + `topojson-client`. Cover **every African country plus Western Sahara, Réunion and Mayotte**, using the ISO numeric ids in §13 (e.g. South Africa 710, Lesotho 426, eSwatini 748). Verify each id exists in `countries-10m.json` and log any mismatch. Small islands (Seychelles, Mauritius, Comoros, Cabo Verde, São Tomé, Réunion, Mayotte) may be tiny or absent at 10 m: if one is missing, draw its marker without a border and log it. Credit "Natural Earth".
- **Optional terrain shading**: AWS Terrain Tiles (Terrarium PNG, `s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`) to compute a hillshade and blend it subtly (multiply, about 15–25%) to give the Drakensberg and Cape mountains more relief. Add only if it visibly improves realism; credit per the AWS Terrain Tiles attribution. Skip if blocked.
- **Fallback if EOX is unreachable**: STOP and ask. Do not silently swap in another source.

### 4.2 Levels of detail (all Web Mercator)
Stitch tiles with `sharp` into these images, colour‑grade, export WebP (quality about 72–80; tune to hit the budget):

| Layer | Zoom | Coverage | Purpose | Phase | Budget |
|---|---|---|---|---|---|
| **Africa overview** | z4 | lon −26 → 64, lat 38 → −36 (includes Seychelles, Mauritius, Cape Verde) | Africa view | 1+ | ≤ 300 KB WebP (about 1024 × 900 px) |
| SA country base | z7 | lon 15.5 → 33.5, lat −21.5 → −35.5 (include neighbours and ocean) | Country view | 1+ | within the v20 2.5 MB |
| Region context ×4 (legacy) | z9 | about ±1.6° around each region centre | Transition while flying in | 1+ | within the v20 2.5 MB |
| Region detail ×4 (legacy) | z11 | bounding box of the region's venues and towns + 0.15° margin. **Recompute the Dullstroom bbox**: Valley of the Rainbow moves west to lon 29.93 | Sharp close‑up | 1+ | within the v20 2.5 MB |
| New SA regions (§13) | z9 context only | ±1.0° around each region centre | Region view | 1 | ≤ 120 KB each; drop to z8 if needed |
| Phase 2 country base | z7 | the bbox of each phase-2 region's waters plus a 0.5° margin. Seychelles and St Brandon each get one z9 tile set per atoll cluster | Country and region view | 2 | ≤ 1.4 MB total |
| Phase 3 | none | pins on the Africa overview only; no extra imagery | Africa view | 3 | 0 |

- **Colour grade** (bake at build): slightly lower brightness (about 0.88) and saturation (about 0.92), gentle contrast lift, so white labels stay readable and the photo reads natural, not neon. Ocean areas outside imagery use a flat colour sampled from the imagery's ocean.
- Write `assets/map/manifest.json` listing each image with its Web Mercator bounds (in normalised world units 0..1), pixel size, bytes and phase, plus the attribution strings.
- If phase 2 exceeds its budget, **STOP** and offer these options:
  - (a) Drop the z7 country bases and keep z9 crops of the destination clusters only.
  - (b) Ship one HTML file per country pack.
  - (c) Make a hosted (non-artifact) build that loads same-origin WebP packs. This is allowed on Netlify, but the claude.ai artifact build must stay self-contained.

### 4.3 Map engine
- **Projection**: Web Mercator everywhere (images, borders, pins, labels). Convert lon/lat → normalised mercator `x = (lon+180)/360`, `y = (1 − ln(tan φ + sec φ)/π)/2`, then to a world pixel space (e.g. ×256·2^7). **Do not reuse v19's equirectangular projection**; overlays must line up with the imagery.
- **Layers, bottom to top**:
  1. Stage background (ocean colour).
  2. **World layer**: one absolutely positioned `div` holding the `<img>` layers at their world positions, plus an inline `<svg>` with borders. The camera moves this layer with `transform: translate3d(...) scale(...)` (composited, GPU). Border strokes use `vector-effect: non-scaling-stroke`.
  3. **Marker overlay**: HTML markers positioned per frame with `transform: translate3d(x,y,0)` so they keep a constant screen size.
  4. UI chrome: breadcrumb, zoom controls, scale bar, attribution, hint.
- **LOD switching**: the Africa overview shows at Africa view; country, region context and region detail images are shown when the camera scale passes their threshold and they intersect the view. Decode before showing (`img.decode()`), then crossfade opacity over 250 ms. Decode a country's or region's images on first hover or tap of it, and idle‑preload the rest with `requestIdleCallback` (fallback to `setTimeout`).
- **Borders**: South Africa border as a crisp 1.25 px light line (about 70% white) with a faint dark outer halo; Lesotho and eSwatini dashed; other countries thin and subtle; coastline barely visible (the imagery shows it). At Africa view, all country borders are thin and subtle.
- **Camera** `{x, y, s}`: screen = (world − cam)·s + viewport/2.
  - `fitAfrica()` frames the Africa overview with the same padding as `fitCountry`.
  - `fitCountry()` frames South Africa (or the selected country) with 12 px padding on phones and 40 px on desktop.
  - `fitRegion(k)` frames the region's waters and towns with 64 px (phone) / 96 px (desktop) padding, minimum span so it never over‑zooms.
  - Clamp scale between 0.8× and 400× of the Africa fit, and never beyond 60× of the SA country fit (v20 limit). Clamp the centre to the imagery bounds.
- **Home level**: in **phase 1** the map opens on the South Africa country view, as in v20, and Africa view is reachable from the breadcrumb. In **phases 2–3** the map opens on the Africa view.
- **Flight**: country ↔ region flights take 760 ms; Africa → country flights take 900 ms (home 760 ms). Easing `cubic-bezier(0.77,0,0.175,1)` for both. Scale interpolates geometrically, and the centre pans in proportion to the change in visible width (`k = (1/s0 − 1/s)/(1/s0 − 1/s1)`) so the target stays steady on screen. Cancelable: any drag or pinch stops the flight and runs its completion callback. Reduced motion: jump instantly.
- **Gestures**: mouse drag pans; touch one‑finger pan only when zoomed in (`touch-action: pan-y` at the home view so the page still scrolls, `none` when zoomed); two‑finger pinch zooms about the midpoint; Ctrl/⌘ + wheel zooms about the cursor (plain wheel scrolls the page); double‑click zooms ×1.8; **Escape goes up one level: region view → country view → Africa view**. Coalesce pointer moves into one render per animation frame. Use pointer capture. Ignore extra touches mid‑drag.
- **Prevent the clipped stage from scrolling** (v19 bug: focusing a marker scrolled the `overflow:hidden` container sideways and cut off the breadcrumb). Use `overflow: clip` plus a scroll listener that resets `scrollLeft/scrollTop` to 0.
- **Scale bar**: pick the nicest of 5, 10, 20, 25, 50, 100, 200, 250, 500 km (add 1000 and 2000 km for the Africa view) that gives at least 56 px. Use the mercator scale at the current latitude.
- **Attribution chip**: bottom right, small, always visible, satellite and Natural Earth credits (and terrain if used).

### 4.4 Map content
- **Africa view markers**: one marker per country whose `status` is `live` or the current build phase (§13). Same 44 px tap target as v20, a copper pin and a label chip showing the country name and a count line ("6 regions" or "Info only").
  - Countries with a `block` advisory hazard (§17) show a muted marker with a warning icon, and their label reads "Travel advisory".
  - Countries with `status:'info'` show a hollow marker.
  - Neither kind shows a "Fish here" action.
- **Label placement (automatic)**: there are many markers, so replace v20's fixed `dir` with an automatic placement pass. For each label, try up, right, down and left, and keep the first that does not overlap any previous label or pin at the current viewport. Order labels by `status` priority and then by number of waters. Rerun on resize. No overlaps at 390 × 844 and 1440 × 900.
- **SA country view markers**: the four legacy region markers plus markers for the new SA regions in §13. Each is a 44 px tap target with a copper pin (24 px circle, white map‑pin icon) and a label chip (region short name, bold, plus sub line). The four legacy regions keep their v20 directions as **fixed anchors placed first**: Dullstroom **up**, KZN **up**, Eastern Cape **down**, Cape **right**. New regions (`dir:null`) use the automatic placement. Add a lock icon after the name when the region is locked for the user; the current region's chip gets a copper border.
- **Context labels (SA country view only)**: Botswana, Namibia, Mozambique (uppercase, letter‑spaced, muted); Indian Ocean / Atlantic Ocean (hidden under 640 px); cities Johannesburg, Durban, Gqeberha, Bloemfontein, Upington (small dot + name). Lesotho label visible at all SA zooms. On satellite imagery, all labels need a soft dark text shadow or a translucent dark chip for contrast (WCAG AA against the photo).
- **Legacy region data**. Coordinates are `[lon, lat]`. The v20 estimates are replaced with the corrected values from §12 (Legacy venue coordinates); precision and confidence are in the comments. Verify in 4.6.

```js
dullstroom: { short:'Dullstroom', sub:'Mpumalanga Highlands', c:[30.10,-25.42], dir:'up',
  venues:[ {name:'Laverpa Dam', val:'laverpa', p:[30.02,-25.35]},                // estimate, low: source says 7 km from town, pull in during 4.6
           {name:'Valley of the Rainbow', val:'rainbow_valley', p:[29.9329,-25.4083]}, // lodge GPS, high
           {name:'Dullstroom Dam', val:'dullstroom_dam', p:[30.11,-25.43]},      // estimate, medium
           {name:'Spekboom River', val:'spekboom', p:[30.22,-25.25]} ],          // estimate, low (Highland Run)
  towns:[ {n:'Dullstroom', p:[30.1061,-25.4167]}, {n:'Mashishing', p:[30.45,-25.10]}, {n:'Belfast', p:[30.03,-25.69]} ] },
kzn: { short:'KZN Drakensberg', sub:'KwaZulu-Natal Midlands', c:[29.65,-29.35], dir:'up',
  venues:[ {name:'Bushmans River', val:'bushmans', p:[29.66,-29.15]},            // estimate, low (farm reach)
           {name:'Mooi River', val:'mooi', p:[29.6681,-29.3880]},               // Kamberg NR point, medium
           {name:'Mkhomazi River', val:'mkhomazi', p:[29.70,-29.63]},           // estimate, low
           {name:'Midlands Stillwaters', val:'stillwater', p:[29.9953,-29.3572]} ], // town (Nottingham Road), medium
  towns:[ {n:'Estcourt', p:[29.87,-29.01]}, {n:'Underberg', p:[29.49,-29.79]}, {n:'Mooi River', p:[29.99,-29.21]} ] },
ec: { short:'Eastern Cape', sub:'Rhodes and Barkly East', c:[27.80,-30.85], dir:'down',
  venues:[ {name:'Sterkspruit River', val:'sterkspruit', p:[27.7925,-30.8728]},  // stream point (lower river), medium
           {name:'Kraai River System', val:'bell_kraai', p:[27.7778,-30.8525]}, // Moshesh's Ford, high
           {name:'Langkloof River', val:'langkloof', p:[27.5725,-30.9072]},     // stream point, medium
           {name:'Bokspruit / Upper streams', val:'bokspruit', p:[28.03,-30.90]} ], // estimate, low
  towns:[ {n:'Rhodes', p:[27.9647,-30.7953]}, {n:'Barkly East', p:[27.59,-30.97]}, {n:'Lady Grey', p:[27.22,-30.71]} ] },
cape: { short:'Cape Streams', sub:'Western Cape', c:[19.20,-33.70], dir:'right',
  venues:[ {name:'Smalblaar River', val:'smalblaar', p:[19.1821,-33.7223]},     // CPS beat parking, high
           {name:'Holsloot River', val:'holsloot', p:[19.3064,-33.8081]},       // gorge point in the CPS reach, medium
           {name:'Elandspad River', val:'elandspad', p:[19.1131,-33.7387]},     // CPS Beat 2 start, high
           {name:'Witte River', val:'witte', p:[19.1033,-33.6188]} ],          // CPS Beat 2, high
  towns:[ {n:'Rawsonville', p:[19.31,-33.69]}, {n:'Wellington', p:[19.01,-33.64]}, {n:'Worcester', p:[19.45,-33.65]} ] }
```
- The venue order matches each region's `venueInfo` order (pin number = index + 1).
- Store `pPrecision`, `pSource` and `pConfidence` for each legacy venue in the same shape as §11 `Water`, using the §12 coordinate table.
- **Legacy extra waters** (§13 rows marked "legacy extra"): draw them as **smaller unnumbered pins**. The side panel lists them under "More waters in {Region}". Their `scoreAs` value names the legacy venue value passed to the copied `scoreRules`, so Fish here and Recommend work without changing legacy scoring.
- **Region view**: country labels and region markers fade out (200 ms, together); region towns fade in; venue pins appear as numbered 36 px light circles (mono numerals) with a dark ring, and the selected pin turns copper. On desktop all venue pins show a name label below them. On phones only the selected pin shows its label (the side list names them).
- **Water pins for all regions** (from `waters.js`): same style as the legacy venue pins.
  - `pPrecision:'estimate'`: dashed ring; the detail card carries the chip "Approximate location".
  - `pPrecision:'tbd'`: **no pin**. List the water in the side panel only, with "Location to be confirmed".
  - Water with a `block` hazard: hidden unless the user turns on "Show advisory areas" in the side panel.
- **Footer note (all levels)**: *"Pins mark the general area of each water, not access points. Always confirm access, permits and current rules before you go."*

### 4.5 Side panel (desktop: right column 360 px inside the map card; phone: below the map)
- **Africa view**:
  - Eyebrow "Choose a country", title "Fly fishing across Africa", and a helper line.
  - Segmented filter (buttons, no form): All, Live, Coming soon, Info only.
  - Country list. Each button shows a flag-free initials badge (no flag images), the name, a status line and an arrow.
- **SA country view**: eyebrow "Choose a region", title "Four trout regions", helper text, then four list buttons for the legacy regions (44 px region photo thumbnail, region name, sub line or "Current region", Pro lock tag when locked, arrow). Below them, list the new SA regions from §13 under the eyebrow "More regions" (typographic initials badge instead of a photo; same row layout). Footer note.
- **Other country view** (any country other than South Africa): region list, a **country rules card** (the §16 summary for that country, with its last-verified date), and an **advisory banner** if the country has one (§17).
- **Region view**: eyebrow (sub), region name, `bestMonths`. A lock banner if locked ("{Region} is part of FlyGuide Pro." + "Unlock" button → plan screen). If a water is selected, a **detail card above the list**:
  - number and type, name;
  - chips: **Access**, **Best**, then the **Rules** chip (Closed now / Open / Check, from `gates.js`), the **Permit** chip, and up to 3 **hazard chips** (§17, most severe first); "Approximate location" when `pPrecision` is `estimate`;
  - description, "Top flies";
  - actions **Fish here** (primary; lock icon when locked) and **Hatch calendar**. Hide Fish here for waters with a `block` advisory and for `info` countries.
  - Then the numbered water list, "More waters in {Region}" (legacy extras), waters with "Location to be confirmed", the "Show advisory areas" toggle when the region has blocked waters, and the footer note.
- **Fish here**: if allowed, switch the app region, set the Recommend venue dropdown to that water's `val` (legacy extras pass their `scoreAs` to scoring), open Recommend, and toast "Venue set to {name}". If locked, toast "{Region} is part of FlyGuide Pro" and open the plan screen.
- Tapping a region on the map **also switches the app's region** when allowed, but only **after the flight lands** (switching rebuilds several sections; doing it mid‑flight drops frames). Locked regions can still be explored on the map (a teaser), but nothing that uses the region is allowed. Write `fg_country` when a country view opens.
- **Breadcrumb** (top left), one level up per tap:
  - Africa view: "Africa".
  - Country view: "← Africa / {Country}" (phase 1 SA view: "← Africa / South Africa").
  - Region view: "← {Country} / {Region}". On phones, hide the country text in region view and keep the arrow, with `aria-label`.
- Zoom controls (top right): +, −, recenter (to the current level's fit). Hint (bottom right, hidden on phones): "Drag to pan. Pinch or hold Ctrl and scroll to zoom." / in region view "Tap a numbered pin for details."
- Side panel content uses `aria-live`.

### 4.6 Verify the pins against the imagery
- **Starting values**: the legacy coordinates in 4.4 (from §12) and the §13 coordinates for every other water. Do not restart from v20's estimates.
- **Re-verify only rows marked `estimate` or `tbd`**. With the detail images in hand, check each against the imagery and public sources (web search, OpenStreetMap). Move pins onto the actual dam or river reach that matches the `venueInfo` or water description.
  - Laverpa: the source says 7 km from Dullstroom, so [30.02,-25.35] is likely too far out; pull it in.
  - Private waters may only be locatable approximately; keep them at the best general area and keep `pPrecision:'estimate'`.
  - The WTA gives a What3Words access point for every Rhodes-area beat. If a resolver is available, use it to refine the Rhodes pins ([WTA guidelines](https://www.wildtrout.co.za/index.php/wta-home/guidelines-for-arranging-fishing-on-wta-waters)).
- **Sanity check** in `validate-data.mjs`:
  - `p` must be `[lon, lat]` with lon in [−26, 64] and lat in [−36, 38].
  - South African points must have lon > 16 and lat < −22.
  - Points north of the equator must have lat > 0.
  - This check exists because the notes for Kinshasa and Brazzaville gave the latitude without its minus sign. §13 corrects both to −4.32 and −4.27.
- In `REPORT.md`, give a table of final coordinates for all waters, with precision, source and confidence (high/medium/low). Keep the "general area, not access points" note.

---

## 5. Information architecture and screens

### 5.1 Shell
- **Floating top bar** (fixed, 12 px from top, centred, max 1120 px wide, 64 px tall, 16 px radius, translucent white 82% with backdrop blur, 1 px border, soft shadow): brand (32 px forest‑green rounded square with fly/hook mark + "FlyGuide", word hidden under 640 px), **region pill** (copper dot, current region short name, caret; "{Region} · {Country code}" for non-SA regions; tapping goes to Explore and scrolls to the map), desktop nav links (Explore, Recommend, Fly box, Learn, Catch log, More) at ≥ 960 px with `aria-current="page"`, plan chip (desktop: "Owner", "Pro", "Pro trial · N days left", "Trial expired", "Free plan"), alerts bell with unread dot, account avatar (initial; "?" for guests → opens sign‑in).
- **Bottom tab bar** (phones < 960 px): Explore, Recommend, Fly box, Learn, More. 24 px icons, labels, safe‑area padding, current tab icon copper.
- **More sheet** (bottom sheet): Catch log, Hatch calendar, Rig builder, Tippet guide, Stats, Ask FlyGuide, **Rules and permits** (Free); "PRO" tags on Pro tools for non‑Pro users.
- Panels: `explore, recommend, flybox, knowledge, hatch, rig, tippet, log, stats, chat, rules`. Route on `#name`, default `explore`. On switch: scroll to top and rebuild what the panel needs (flybox, log, stats, hatch, knowledge, chat, rules).
- Footer: "FlyGuide · Built on local guide knowledge · Always watch what's on the water", Privacy policy and Terms and conditions links (open the legal modal).
- Skip‑to‑content link; `<main id="main">`.

### 5.2 Explore (home)
1. **Hero** (24 px radius, min height 600 desktop / 560 phone): the four legacy region photos stacked, crossfading to the current region (opacity 500 ms; scale 1.03→1 over 900 ms), dark bottom scrim for text, 5% film grain overlay. New regions have no photo (`hero:null`, §11): show a typographic hero with the same text layout and no new photos. Eyebrow chip with the region `tag`. H1: **"Pick the right fly / before you reach the water."** (white→#C9C6BE gradient text).
   - Sub, phase 1: the v19 text, "Fly recommendations weighted to today's conditions, built on local guide knowledge across South Africa's four great trout regions."
   - Sub, phases 2–3: "Fly recommendations weighted to today's conditions, built on local guide knowledge across Africa's trout, yellowfish, tigerfish and saltwater waters."
   - Primary button "Get today's recommendation" (→ Recommend). Glass button "Explore the map" (scrolls to map). Proof row (mono numbers): patterns in this region (fly count), featured waters (venueInfo or water count), prime season (first run of prime months from `hatch`, e.g. "Mar to May").
2. **Map section**: eyebrow "Where are you fishing", H2 "The waters of South Africa" (phase 1) or "The waters of Africa" (phases 2–3), then the satellite map card (section 4). Desktop map height 620 px; phone aspect 4:5, min 420 px; tablet 4:3.
3. **Season at a glance** card: "{Region} trout calendar", `bestMonths`, a 12‑column month strip coloured by rating, current month label in copper, legend.

   | Rating | Fill | Label |
   |---|---|---|
   | `prime` | forest | Prime |
   | `good` | #6E8F75 | Good |
   | `tech` | #C9B27C | Technical |
   | `wd` | border grey | Weather dependent |
   | `closed` (new) | `--closed-tint`, text `--closed` | Closed |
   | `unknown` (new) | `--surface-3` | No data |

   No gradients and no patterns. Update the legend to include the new ratings.
   - **This month** card: "{Month} in {Region}", rating word + flies, note, buttons "Full calendar" and "Fly box".
   - When the current month is `closed` for the region or water, the card shows a **rules banner**: "{Water} is closed to {species} this month" plus the rule source and verified date, and offers the open alternatives in the same region.
4. **Featured waters**: "{Region} venues". A grid of water cards (`water-card.js`: number badge, name, type, Access/Best chips, Rules chip, "Approximate location" chip when `estimate`, description, top flies), with buttons **Fish here** and **Show on map** (scrolls to the map, flies into the region, selects the pin). Hide Fish here on waters with a `block` advisory.

### 5.3 Recommend
Desktop: two columns (400 px sticky form | results); phone: stacked, and results scroll into view after "Get recommendation".
- Live weather prompt row ("Use live weather", "Fill temperature, wind and pressure from your location", Load button); skeleton loading state (not a spinner); error box; weather card (location, mono temperature, description, wind, pressure, humidity, rain, Refresh) with an auto‑fill bar ("Ready to fill: …", "Apply to conditions"); "Weather data by Open-Meteo.com" credit (OD-4).
- Groups: **Water and location** (Venue, Water clarity, Water level, Temp °C, Season, Month), **Conditions** (Time of day, Weather, Wind), **Pressure and fish activity** (segmented Rising, Stable, Falling, Post storm with `role="radio"` and keyboard support; Surface activity; Target species). Default Month, Season and Time of day from the current date.
  - Venue options: the legacy dropdown values for legacy regions (plus the §12 additions and legacy extras via `scoreAs`); the region's waters from `waters.js` for every other region. Target species options come from the water's `species`.
- **Saltwater and mixed inputs**, shown only when the region `kind` is `saltwater` or `mixed`, all segmented controls with `role="radio"` unless noted:
  - Tide stage: Rising, High, Falling, Low.
  - Tide range: Spring, Mid, Neap. Auto-estimate it from the moon phase (`tides.js`), then let the user override it.
  - Water trend: Rising, Stable, Falling.
  - Visibility: an "About {n} cm" select.
  - Water temperature: number input, °C.
- **`ctx`**: the legacy keys are unchanged. Add `tideStage, tideRange, waterTrend, visibilityCm, waterTempC, waterType, region, country`. Legacy `scoreRules` ignore them.
- **Scoring**: legacy regions use the copied `scoreRules`. Every other region uses `scoring-generic.js` (algorithm in §11, rules in §14). Same ctx gives the same order (deterministic; tie-break by fly key).
- **Regulation gate** (`gates.js`, data from §16), runs before scoring:
  - If the selected water and target species are **closed** for the selected month, show a rust banner: "Closed season for {species} on {water}. {rule text}. Source, verified {date}."
  - Then score only the species that are open at that water (e.g. scalies when KZN trout rivers are closed).
  - If nothing is open, show the four best flies for the nearest open water in the region, labelled "For {other water}".
  - Four cards always render.
- **Advisory gate** (data from §17): for a water with a `block` advisory, Recommend still works, but the results header shows the advisory banner, and Fish here, print and share actions are hidden.
- Buttons: "Get recommendation" (primary), "Print card".
- Empty state: "Your top four flies appear here" + helper.
- Results: condition chips (venue, season, weather, clarity, temp; plus tide and visibility when shown), confidence bar (5 segments; Very high ≥ 60, High ≥ 40, Moderate ≥ 25, else Mixed conditions) with moon phase.
  - **"Why" line** under the confidence bar: name the top rule that fired and its evidence tag (§14), e.g. "Clear, falling water · evidence-based".
  - Then **four fly cards** (rank label Primary pick / Second / Third / Fourth choice, name, type badge, image or placeholder, hook size, mono points, score bar fill scaled to `min(100, score×1.4)%`, why, guide tip, when). The first card gets a forest‑green outline. Then "Also worth trying" (next six with score > 10).
- Print card: compact card with top four flies, then `window.print()` in try/catch (blocked in the preview).

### 5.4 Fly box
Region eyebrow, title, segmented filter, groups "{Type} · {count}" with fly cards (no rank or score).
- Legacy regions: the v19 flies. Other regions: `flies.js` (§15) filtered by the region's `flyKeys`.
- Filters: All, Dry, Emerger, Nymph, Streamer, Wet, plus **Popper**, **Crab and shrimp** and **Baitfish**, each shown only if the region has flies of that type.
- Fly cards show hook size, plus the **origin** and its confidence where known (§15).

### 5.5 Learn
Seven tabs as a segmented scroller: Species, Entomology, Reading water, Casting, Knots, Temperature, Regulations (labels as in v19). Accordion cards with a rotating chevron, animated open/close (grid‑rows 0fr→1fr, 200 ms), `role="button"`, `aria-expanded`, Enter/Space support.
- Species cards: coloured header (flat colour, no gradient), Wikipedia photo or flat placeholder, stats chips. Add species cards generated from `species.js` (§14); each shows its conservation and legal flags (e.g. "TOPS: catch and release", "IUCN Vulnerable").
- Entomology: add the Eastern Cape terrestrial calendar (§14, rules R-E1 to R-E4) and the "Angler's curse" note.
- Temperature ranges as full‑bordered cards (no single‑side borders).
- Regulations: the v19 `regs` cards per region, with content patched by §12. The Rules and permits panel (5.14) does not replace this tab. Append a "See all rules" link that opens `#rules`.
- Keep all v19 SVG diagrams (font Geist, no italics).

### 5.6 Hatch calendar
Note card with `bestMonths`; table Month | Rating pill | Primary flies | Notes; current month row tinted copper with a "Now" tag. Rating pills include `closed` and `unknown` (5.2 table).
- Source note per region. Legacy regions keep v19's note: "Based on local guide knowledge, FOSAF reports and field experience." Other regions show "Built from: {source names}" with links, and each row shows a "Sourced" or "Inferred" pill.

### 5.7 Rig builder (Pro)
Season, Surface activity, Water type → "Build my rig". Result card: header "{Region} · {season} · {stillwater|river}", vertical rig diagram (Leader and tippet "5X to 6X, 9 to 12 ft" → Point fly → Dropper length → Dropper fly · depth), tip, moon line. **Use class names that don't collide with `.fly`** (v19 bug: a `.rig-step.fly` step inherited card styles). No new rig data in phase 1.
- Phases 2–3 (optional): saltwater and tigerfish rigs from the §15 tackle matrix, shown as a read-only **Tackle card** on water and species detail. Do not wire them into the rig builder logic.

### 5.8 Tippet guide (Pro calculator, free table)
Hook size, Water clarity, Fly type → "Calculate tippet". Result: four stat tiles (X rating, Diameter, Strength, Leader) and a note; highlight the matching row in the full reference table. No new tippet data in phase 1.

### 5.9 Catch log (Pro)
Stats tiles (Sessions, Fish, Avg per trip), Your top flies, Log a session (Date, Region, Fish caught, Venue or river, Temp, Weather, Flies that worked, Flies that failed, Session notes, 5‑star rating with label), buttons Save session / Export CSV / Compare sessions, comparison grid (best/worst), session history cards with Delete. **Delete uses an in‑app confirm sheet**, never `confirm()`.

### 5.10 Stats (Pro)
Tiles (Sessions, Total fish, Best region); empty state with "Open catch log"; Chart.js charts styled with Geist and brand colours, hidden when there are no sessions.

### 5.11 Ask FlyGuide (Pro)
Chat shell with welcome message, suggestion chips, input + Send (no form), footer note "Powered by Claude. Answers can be wrong, so always confirm regulations with the relevant authority." Keep the v19 message when no API key is set (update the file name it mentions to "the FlyGuide HTML file").
- Append to `CHAT_SYSTEM_PROMPT` a short Africa scope paragraph: the countries and belts covered (§13), an instruction to give `lastVerified` dates for any rule mentioned, and an instruction never to give figures for jurisdictions marked confidence `none` (§16).
- The model string stays exactly as in v19.

### 5.12 Overlays
- **Auth screen** (first run when no user): split layout (desktop: Eastern Cape photo left with brand, H2 "Four regions. / One guide in your pocket.", short copy; form right; phone: photo band on top). Tabs Sign in / Create account. Sign in: email, password, "Remember me on this device", Sign in, "Forgot your password?". Create account: Full name, Email, Password (min 6), "Create my account". Divider "or", link "Continue without an account (Dullstroom only)". Inline error box with v19's messages.
- **POPIA notice** (5.16) appears in Create account before any data is collected.
- **Plan screen** (modal): prices from `pricing.js`. Monthly/Annual toggle, saving line, Free card (features with locked items greyed), Pro card ("Most popular · 7 day free trial", price, features list including the interactive map; add "Africa waters and rules" in phases 2–3), confirm button, then the line "New subscriptions can be cancelled within 7 days for a full refund." (ECTA s44), then "Cancel anytime · Secure card payment" (OD-3), "Not now".
- **Account sheet**: avatar, name, email, plan pill, Upgrade (non‑Pro), Privacy notice (reopens the POPIA notice), Sign out (→ confirm sheet), Close.
- **Alerts sheet**: list of `NOTIFICATIONS` (11 after §12) with typed icons; opening clears the unread dot and sets `fg_notif_seen`.
- **What's new sheet**: shown once per phase build on open; dismissal writes `fg_phase_seen`. Content comes from §21.
- **Legal modal**: title + sections (including the §19 drafts marked "Draft, pending legal review"); close by X, backdrop or Escape.
- **Confirm sheet**: used for sign out, catch log delete and permit delete.
- **Toast**: bottom centre above the tab bar, dark, 400 ms `ease`; strip trailing "!" from messages.

### 5.13 Auth and plan behaviour (include these v19 fixes)
- Sign‑up creates a `trial` user (owner email → `owner`) in `fg_users`, signs in, and shows the **plan screen once** (`planChosen` flag stored on the user and in `fg_users`). Later sign‑ins never show it again.
- "Not now" or a confirmed plan sets `planChosen`. Free → `plan:'free'`. Pro → the payment provider in `src/core/payments/` (5.17).
- **Sign‑out** hides the plan screen and any sheet, shows the auth screen **on the Sign in tab**, clears password fields, and pre‑fills the last email.
- Guests: avatar shows "?" and opens the auth screen on the Sign in tab.
- `PREMIUM_REGIONS` = `['kzn','ec','cape']` plus **every region key in §13**. Dullstroom stays free.
- Free for everyone: the Rules and permits panel (5.14) and browsing the Africa map. Pro: Recommend, Fly box and Hatch for locked regions, plus the Pro panels.
- Paywall: non‑Pro users see Pro banners on rig, tippet, log, stats, chat and the permit wallet (content dimmed and non‑interactive; chat hidden); "PRO" tags in More; locked regions show locks on the map; switching to a locked region opens the plan screen. If the current region becomes locked (e.g. trial expired), fall back to Dullstroom.
- Owner email keeps full access.
- Remember the last region in `fg_region` and the last country in `fg_country`.

### 5.14 Rules and permits panel (`#rules`, Free)
- A country select (buttons or `<select>`, no form), then a province, park or club list for that country.
- A **regulation card** (`rules-card.js`) for each §16 record:
  - issuer; licence name and price with its currency and date; how to buy;
  - season; limits (bag, size, gear, C&R); legal basis;
  - source link, last verified date, a confidence pill;
  - `Expired` or `Draft` pill when flagged.
- Never show a fee, season or limit without its source and verified date beside it.
- A "Buy your DFFE permit" link to `https://fishing.dffe.gov.za` with the note "The portal may not download permits on iPhone or iPad; use Chrome on Android or Windows" ([The Atlantic Drift](https://www.theatlanticdrift.co.za/guides/fishing-permit)).
- Operators for the selected area (§18) as text rows: name, kind, contact shown as text, link, status.
- The permit wallet (5.15) sits at the end of this panel.

### 5.15 Permit wallet (Pro)
- Store a photo of a permit or licence locally in `fg_permits`: `<input type="file">`, a data-URL thumbnail, metadata only (e.g. permit name and issuer) and an expiry date. 1 MB cap; show an inline error when a save would pass it.
- On app open, show a reminder toast when a permit expires within 7 days.
- Delete uses the in-app confirm sheet.

### 5.16 POPIA notice (first account creation, and in Account)
- Show a short notice (`consent.js`) before sign-up collects data:
  - purpose;
  - what is stored, and that in the demo it is stored in this browser only;
  - recipients (Anthropic for chat when enabled), and cross-border transfer for chat;
  - the user's rights;
  - the Information Regulator's contact (§19).
- The user clicks "I understand", which writes `fg_consent` with a timestamp and the notice version.
- Never block guest use with it.

### 5.17 Payments (`src/core/payments/`)
- `index.js` picks the adapter from `PAYMENT.provider`: `simulate` (default, OD-2), `paystack` (written), `payfast` (stubbed), `stripe` (v19 placeholders, `checkStripeReturn` kept).
- `simulate` reproduces the v19 trial and Pro flow exactly (`simulateStripePayment` behaviour).
- `paystack` with an empty key falls back to `simulate` and logs one console warning, with no page error.
- Subscription creation and webhook verification need a backend; no secret key in client code (§19).

---

## 6. Design system

Use these rules for every value. If the skills named in section 22 are available, load them; these rules come from them and win over framework defaults. New components (country list, water card, rules card, advisory banner, permit wallet, consent notice) use only these tokens.

### 6.1 Tokens
```css
--font:'Geist',system-ui,-apple-system,'Segoe UI',sans-serif;
--mono:'Geist Mono',ui-monospace,SFMono-Regular,Menlo,monospace;   /* numbers and data only */
--s-25:2px;--s-50:4px;--s-75:8px;--s-100:12px;--s-200:16px;--s-300:24px;--s-400:32px;--s-500:40px;--s-600:48px;--s-700:64px;--s-800:80px;--s-900:96px;
--r-md:6px;--r-lg:8px;--r-xl:12px;--r-2xl:16px;--r-3xl:24px;--r-full:9999px;
--bg:#F5F3EE;--surface:#FFFFFF;--surface-2:#FAF9F6;--surface-3:#EFECE5;--border:#E3DED3;--border-strong:#CFC8B8;
--ink:#161A15;--ink-2:#3B4038;--ink-3:#5E6359;--ink-4:#8A8E83;
--forest:#1F3D29;--forest-2:#2D5539;--forest-tint:#E7EEE6;
--copper:#9C5B24;--copper-2:#844A1A;--copper-tint:#F6EBDD;--copper-glow:#D08A4A;
--river:#2F5263;--river-tint:#E3ECF0;--amber:#7D560E;--amber-tint:#F7EED6;--rust:#8A3B1A;--rust-tint:#F6E4DA;
--closed:#8A3B1A;--closed-tint:#F6E4DA;       /* aliases of --rust / --rust-tint */
--advisory:#7D560E;--advisory-tint:#F7EED6;   /* aliases of --amber / --amber-tint */
--map-ink:#E9E6DF;--map-ink-2:#A39F95;   /* map chrome uses dark surfaces #131209 #1F1F1F #272727 #313131 */
--sh-1:0 1px 2px rgb(22 26 21/.05),0 1px 3px rgb(22 26 21/.06);
--sh-2:0 2px 8px rgb(22 26 21/.06),0 8px 24px rgb(22 26 21/.06);
--sh-3:0 12px 40px rgb(22 26 21/.16);
--ring:0 0 0 3px rgb(156 91 36/.35);
--ease-out:cubic-bezier(0.23,1,0.32,1);--ease-in-out:cubic-bezier(0.77,0,0.175,1);--ease-drawer:cubic-bezier(0.32,0.72,0,1);
--nav-h:64px;--tab-h:64px;--content:1120px;
```
Load Geist 400/500/600 and Geist Mono 500/600 from Google Fonts.

### 6.2 Rules
- **One typeface (Geist).** Geist Mono only for numbers and data. **No italics anywhere.** Max weight 600.
- **Type scale (Tailwind steps only)** via named classes: Heading 1–6 (60/60, 48/48, 36/40, 30/36, 24/32, 20/28, semibold), Title 1–5 (20/28 … 12/16, medium), Body 1–6 (16/24 and 14/20 in semibold/medium/regular), Caption 1–5, Button sizes. Eyebrows: 12/16, 600, 0.12em tracking, uppercase. Hero H1 drops to 36/40 under 640 px; page titles to 30/36.
- **Spacing only from the scale above. Radius only Tailwind steps.** Nested radius = outer − gap when the gap is under 32 px and the result is above 2.
- **No background gradients.** Allowed exceptions: the hero/auth heading gradient text, photo scrims, and the skeleton shimmer.
- **No single‑sided card borders.**
- `text-wrap: balance` on headings, `pretty` on paragraphs.
- Buttons: min height 44 px (36 px small), 8×12 px padding, 12 px radius, `scale(0.97)` on press. Primary copper, forest, secondary (white + border), ghost, glass (on photos), dark (on map).
- **Icons: Phosphor (regular weight)**, inlined as an SVG sprite from npm `@phosphor-icons/core`: map-trifold, target, book-open, notebook, squares-four, bell, caret-down, arrow-left, arrow-right, plus, minus, x, lock, map-pin, cloud-sun, moon, waves, gauge, sun, link, ruler, chart-bar, chat-circle, calendar-blank, info, lightning, scroll, fish, printer, crosshair, **warning** (advisory markers). Brand fly/hook mark stays custom. Icon‑only buttons need `aria-label`.
- Dark map chrome: breadcrumb, zoom controls and chips use `rgb(31 31 31/.96)` with a `#3D3B36` border. **No backdrop‑filter on anything inside the map** (it re‑blurs every frame while panning).
- **Status components:**

| Component | Surface | Border | Icon | Role |
|---|---|---|---|---|
| Advisory banner | `--advisory-tint`, text `--advisory` | full 1 px | Phosphor `info` | `role="status"` |
| Closed-season banner | `--closed-tint`, text `--closed` | full 1 px | Phosphor `info` | `role="status"` |
| Advisory map marker | muted pin | — | Phosphor `warning` | button with `aria-label` |
| Info-only map marker | hollow pin | — | — | button with `aria-label` |
| Confidence / evidence pills | `--surface-3` | full 1 px | — | text label, never colour alone |

### 6.3 Copy rules (for new or changed UI copy; keep v19 data text as is, except §12 patches)
Sentence case for headings and buttons. No hyphens inside sentences (proper names like KwaZulu‑Natal are fine). **No exclamation marks** in system messages. Calm, specific confirmations ("Session saved", "Switched to Cape Streams", "Venue set to Mooi River"). Errors say what failed and what to do next. Banned filler words: revolutionize, supercharge, cutting edge, effortless, world class, harness the power. Never invent facts, prices, stats or testimonials. **Never state a fee, season or limit without its source and verified date beside it.**

---

## 7. Motion (choreography, timing, performance)

| Element | Role | Start | Duration | Motion | Notes |
|---|---|---|---|---|---|
| Map camera flight, Africa → country | Lead | 0 | 900 ms (home 760) | geometric zoom + proportional pan, ease‑in‑out | rAF; cancel on gesture; reduced motion jumps |
| Map camera flight, country → region | Lead | 0 | 760 ms (home 650) | geometric zoom + proportional pan, ease‑in‑out | rAF; cancel on gesture |
| Country markers out (Africa → country) | Decoration | 0 | 200 ms | fade | together |
| Region markers in (Africa → country) | Support | 60% of flight | 200 ms | fade | together |
| Country labels / region markers out | Decoration | 0 | 200 ms | fade | together |
| Region detail imagery | Support | when decoded | 250 ms | opacity crossfade | never pops |
| Towns in | Decoration | 60% of flight | 200 ms | fade | together |
| Venue pins in | Support | 60% of flight | 320 ms | fade + 6 px rise + scale 0.9→1, ease‑out | delays 0, 50, 90, 120 ms (shrinking gaps) |
| Region markers back in (home) | Support | 380 ms | 200 ms | fade | |
| Side panel content swap | Feedback | 0 | 180 ms | fade + 4 px rise | |
| Region switch app sections | None | after landing | — | — | rebuild only once landed |
| Panel switch | — | 0 | 150 ms | opacity only | tabs used tens of times a day |
| Recommend fly cards | Support | 0 | 300 ms | fade + 10 px rise | delays 0, 60, 110, 150 ms; first card leads |
| Score bars | Decoration | after insert | 500 ms | `scaleX` from left | transform only |
| Hero photo change | Explanation | 0 | 500 ms opacity, 900 ms scale | crossfade | |
| Sheets | — | 0 | open 500 ms / close 300 ms | translateY, drawer curve | asymmetric |
| Modals | — | 0 | 250 ms | fade + scale 0.96→1, centred | |
| Toast | — | 0 | 400 ms `ease` | translateY + fade | transition, not keyframes |
| Accordions | — | 0 | 200 ms | grid‑rows 0fr→1fr | sanctioned layout exception |
| Buttons/pins press | Feedback | 0 | 160 ms | scale 0.97 (pins 0.94) | |

- Animate only `transform` and `opacity` (plus the accordion and skeleton exceptions). Never `transition: all`. Never `scale(0)`. Never `ease-in` on UI. Hover effects only inside `@media (hover:hover) and (pointer:fine)`. No animation on keyboard‑triggered actions. No `will-change` unless a 1 px shift is observed.
- Label placement (4.4) runs once per landed view and on resize, never per frame during a flight.
- **Reduced motion**: keep fades, drop movement. The map jumps instantly (all levels), cards and pins just fade, sheets and toast fade in place, no score bar animation, no skeleton shimmer, no hero scale.

---

## 8. Accessibility and states
- Contrast AA everywhere, including labels on satellite imagery and the new rating, closed and advisory colours.
- Visible focus ring (`--ring`) on every interactive element. Keyboard reachable map: country markers, region markers and water pins are `<button>`s with descriptive `aria-label`s (include "Travel advisory", "Info only", "Approximate location" or "Locked" where they apply); Escape closes sheets/modals and goes up one map level.
- Sheets and modals: focus moves in on open and back on close; `role="dialog"`, `aria-modal`.
- Touch targets ≥ 44 px. Alt text on every photo (v19 alts). `aria-live` on toast and the map side panel. Advisory and closed-season banners use `role="status"`.
- Never convey a rating, status or confidence by colour alone: every pill and strip cell has a text label or `aria-label`.
- States: hover, active, focus, loading (skeletons), empty (composed, with an icon and next action), error (inline, specific). No dead links. Countries with `status:'not-researched'` show "No information yet" (§13).

## 9. Responsive
Breakpoints: < 640 (phone), 640–959 (tablet: 2‑column grids, map 4:3), ≥ 960 (desktop: top nav links, no tab bar, map card with side column, Recommend two columns), ≥ 1180 (two fly cards per row in results). Check 390 px: no horizontal overflow, buttons keep their text, primary action visible on first screen. The Africa view, the Rules and permits panel and the saltwater inputs must also fit 390 px with no overflow and no label overlaps.

## 10. Meta and shipping
- `<html lang="en-ZA">` in every phase.
- Title: phase 1 "FlyGuide · South African fly fishing guide"; phases 2–3 "FlyGuide · African fly fishing guide".
- Meta description and Open Graph title/description follow the phase.
- Theme‑color `#1F3D29`, Apple web‑app metas, inline SVG favicon (forest square with hook mark).
- Keep v19's service worker registration guarded in try/catch.

---

## Reading the data sections (§11–21)

Load §11–21 into `src/data/` and `src/config/` as the file map in §3 says. Some tables cite section labels from the drafting stage; read them as follows:

| Cited as | Means |
|---|---|
| Part B, Appendix Z, "v20 brief" | §0–10 of this file |
| Part C | §11 Data model |
| Part D (incl. D1–D7) | §12 Content corrections (D7 rows are in §15.1a) |
| Part E, E1, E2 (or 13.2), E3, E3.0, E3.1 (or 13.1) | §13: 13.A countries, 13.B regions, 13.C waters, 13.C.0 legacy attachment, 13.1 South Africa waters |
| Part F | §14 Species and scoring rules |
| Part G | §15 Fly library and tackle |
| Part H | §16 Regulations |
| Part I | §17 Safety and hazards |
| Part J | §18 Operators |
| Part K | §19 Legal, payments and pricing |
| Part L | §20 Data sources and licences |
| Part M | §21 Rollout, plus the "Owner decisions and conflicts" list you write in REPORT.md |

Ids proposed in one section (operators `op_*`, hazards `hz_*`, regulations, species keys, tackle ids) are defined in the section that owns them. When two sections propose the same thing under different ids, merge them and record the merge in REPORT.md. If a species key, operator id or regulation id is used but defined nowhere, STOP (see §24) instead of inventing it.

Every record keeps its flags (`estimate`, `tbd`, `unverified`, `conflict`, `inferred`, `old`, `draft`, `expired`, `nodata`, `fly-unverified`) and its source. Use `lastVerified: '2026-11-29'` unless the row gives another date.

---

## 11. Data model

All new data lives in `src/data/africa/*.js` as plain objects (ES2019). The v19 `REGIONS` object stays as extracted and corrected. Legacy regions are joined to the new model through `legacyKey`. The model's hatch ratings extend v19's set: `prime | good | tech | wd | closed | unknown`.

**Month-code encoding.** This is used in the Part E tables and in `water.months`. Each value is a 12-character string, January to December:

| Letter | Rating |
|---|---|
| `P` | prime |
| `G` | good |
| `T` | tech |
| `W` | wd (weather or water dependent) |
| `X` | closed (legal, operator or ethical closure; the reason goes in the note) |
| `U` | unknown, or the operator is not running |

```js
/** @typedef {'high'|'medium'|'low'|'none'} Confidence */
/** @typedef {'evidence-based'|'guide-consensus'|'anecdotal'|'inferred'} Evidence */

Country = {
  iso2:'ZA', isoNum:'710', name:'South Africa',
  status:'live'|'phase2'|'phase3'|'info'|'excluded'|'not-researched',
  phase:1|2|3,
  belts:['trout','yellowfish','tiger','flats','estuary','tarpon','bluewater','warmwater'],
  summary:'one paragraph, user-facing',
  regionKeys:[], regulationIds:[], hazardIds:[],
  currency:'ZAR', lastVerified:'2026-11-29', sources:['src_id']
}

Region = {
  key:'za_clarens', country:'ZA', legacyKey:null|'dullstroom'|'kzn'|'ec'|'cape',
  name, short, sub, tag, kind:'freshwater'|'saltwater'|'mixed',
  c:[lon,lat], dir:null|'up'|'down'|'left'|'right',   // null = auto-placed (B4.4)
  bestMonths:'text', months:'PPGG…',                     // region-level 12-char code
  hatch:[{m:'January', r:'good', flies:'…', note:'…', evidence:'sourced'|'inferred', sources:[]}], // 12 rows
  waterIds:[], flyKeys:[], speciesKeys:[], towns:[{n:'Clarens', p:[lon,lat]}],
  phase:1|2|3, premium:true, hero:null|'legacy'        // new regions use a typographic hero, no new photos
}

Water = {
  id:'ash_river', val:'ash_river', name:'Ash River (upper tailwater)',
  region:'za_clarens', country:'ZA',
  type:'river'|'tailwater'|'stream'|'stillwater'|'reservoir'|'lake'|'estuary'|'lagoon'|'flats'|'surf'|'reef'|'bluewater',
  species:['rainbow_trout'], months:'GGGGGGGGGGGG', monthsEvidence:'sourced'|'inferred',
  access:'text', operatorIds:[], regulationIds:[], hazardIds:[],
  p:[lon,lat], pPrecision:'exact-reach'|'feature'|'village'|'town'|'estimate'|'tbd',
  pSource:'url or "estimate"', pConfidence:'high'|'medium'|'low',
  desc:'text', topFlies:[flyKey], best:'text',
  status:'active'|'unverified'|'closed'|'conservation-only',
  flags:['unverified','conflict','old-source','aggregator'], sources:['src_id'], lastVerified:'2026-11-29'
}

Species = {
  key:'tigerfish', common:'Tigerfish', sci:'Hydrocynus vittatus', aka:['tiger'],
  status:{iucn:'LC'|'NT'|'VU'|'EN'|'CR'|null, iucnYear:null, sa:'TOPS'|null, notes:''},
  legal:[{flag:'mandatory-cnr'|'kill-in-rivers'|'closed-season'|'protected', scope:'ZA', text:'', regulationId:''}],
  thermal:{optMin, optMax, stress, lethal, evidence:'evidence-based'|…, source:''},
  seasons:[{system:'Upper Zambezi', months:'XXWTGPPPGGGX', source:''}],
  tackleId:'tackle_tiger', ruleIds:[], flyTags:['baitfish','dark','flash'], sources:[]
}

Fly = {  // legacy v19 flies keep their v19 shape; new flies add the optional fields
  key, name, type:'dry'|'emerger'|'nymph'|'streamer'|'wet'|'popper'|'crab'|'shrimp'|'baitfish',
  sz:'#1–#4' | '2/0–4/0', why, tip, when,
  species:['tigerfish'], tags:['clear','murky','lowlight','surface','deep','tide-rising'],
  origin:'Dan Blanton, 1964', originConfidence:'high'|'medium'|'low'|'unknown', sources:[]
}

Regulation = {
  id:'za_wc_capenature_licence', jurisdiction:{country:'ZA', province:'WC', park:null, club:null},
  appliesTo:{waterIds:[], speciesKeys:[], waterTypes:['river','stillwater']},
  issuer:'CapeNature', licence:{name, price:45, currency:'ZAR', validity:'', buy:'email form + EFT', url:''},
  season:{closedMonths:'', rule:'text'}, limits:{bag:'', size:'', gear:'', cnr:''},
  legalBasis:'', sourceUrl:'', sourceDate:'', lastVerified:'2026-11-29',
  confidence:'high'|'medium'|'low'|'none', flags:['expired','draft','aggregator','old','conflict']
}

Operator = { id, name, kind:'club'|'association'|'lodge'|'camp'|'guide'|'agent'|'shop'|'authority'|'research',
  countries:[], waterIds:[], contact:'shown as text', url:'', sourceUrl:'',
  status:'active'|'unverified'|'closed', note:'', lastVerified:'2026-11-29' }

Hazard = { id, kind:'advisory'|'wildlife'|'health'|'biosecurity'|'water'|'access'|'security',
  scope:{country:'SD', areas:[], waterIds:[]}, severity:'block'|'warn'|'info',
  text:'user-facing', source:'url', sourceDate:'', lastVerified:'2026-11-29' }

ConditionRule = { id:'R-T1', species:['tigerfish'], factor:'clarity'|'temp'|'trend'|'tide'|'moon'|'light'|'wind'|'month'|'time',
  when:'expression on ctx', effect:{gate:false, delta:+12} , evidence:'evidence-based', confidence:'high', source:'url', note:'' }

Source = { id, url, title, publisher, date, kind:'official'|'operator'|'club'|'research'|'media'|'aggregator' }
```

**Generic scoring algorithm** (`scoring-generic.js`; legacy regions keep `scoreRules`):
```
score(fly, ctx, water):
  open = water.species.filter(s => gates.isOpen(s, water, ctx.month))   // Part H regulations
  if (!open.length) return null                                          // caller falls back (B5.3)
  target = ctx.species === 'any' ? open : open.filter(s => s === ctx.species) || open
  base = Σ_s∈target affinity(fly, s)            // 10 if fly.species includes s, 0 otherwise
  month = {P:1.0, G:0.8, T:0.55, W:0.6, X:0, U:0.5}[water.months[ctx.monthIdx]]
  rules = Σ applicable ConditionRule.delta (only when the rule's species ∈ target and its `when` is true)
  tagFit = +4 per fly.tag matched by ctx (clear/murky/lowlight/surface/deep/tide-*), max +12
  return round((base * month) + rules + tagFit, 1)
Sort by score desc, tie-break by fly.key. Return the top 4, plus up to 6 more with score > 10 for "Also worth trying".
Confidence label thresholds are as in v19 (≥60 Very high, ≥40 High, ≥25 Moderate, else Mixed).
Rules tagged 'anecdotal' contribute at most ±3. Rules tagged 'inferred' contribute at most ±5.
```

---

## 12. Content corrections (apply to the extracted v19 data)

`apply-corrections.mjs` applies each row as `{path, old, new, reason, source}`. The `old` values were taken from a text summary of v19 (`00_current_flyguide_content.md`), not from the raw script source. When matching:
- Normalise whitespace, and treat `–`, `—` and `-` as the same character.
- Compare structured fields field by field. For example, `r:'wd'` means "the field `r` equals `wd`".
- If an `old` value still does not match, or matches more than one place, **STOP** (B13).
- `old` values marked `(match: …)` mean "match this substring". Replace only that substring.
- Rows marked **SOFTEN** remove or qualify an unverified claim.
- **OWNER** rows are default text pending owner review.

### D1. Eastern Cape (`REGIONS.ec`)
| # | Path | Old | New | Source |
|---|---|---|---|---|
| D1.1 | `bestMonths` | `Prime: Sep–May. Closed Jun–Aug (some areas)` | `Prime: Sep–May. WTA waters open all year since 2011 (Willow Stream brown-trout section on Balloch closed Jun–Aug)` | [WTA](https://wildtrout.co.za/index.php/wta-home/winter-fishing) |
| D1.2 | `hatch[5]` (June) | `r:'wd', flies:'Closed season (most WTA waters)', note:'Most Wild Trout Association waters closed. Check individual beat rules.'` | `r:'tech', flies:'Small nymphs #16–18, Hare's Ear, Pheasant Tail under indicator', note:'Winter fishing allowed on WTA waters since 2011. Willow Stream (Balloch) brown-trout section closed Jun–Aug. Beats can be closed if winter fishing harms them; check with the Rhodes Info Centre.'` | WTA |
| D1.3 | `hatch[6]` (July) | `r:'wd', flies:'Closed season (most WTA waters)', note:'Closed season. Cold and often snowy in higher areas.'` | `r:'tech', flies:'Small nymphs #16–18, midges, slow deep drifts', note:'Open on WTA waters except the Balloch browns. Cold and often snowy in higher areas; fish midday.'` | WTA |
| D1.4 | `hatch[7]` (August) | `r:'wd', flies:'Last days of closed season / opening prep', note:'Some waters reopen late August. Check individual beat rules.'` | `r:'tech', flies:'Nymphs, first small dries on warm days', note:'Open on WTA waters (Balloch browns closed to end Aug). Foot-and-mouth precautions apply: disinfect vehicles as instructed.'` | WTA; [FOSAF NE Cape](https://fosaf.co.za/report-north-east-cape.php) |
| D1.5 | `hatch[4]` (May) note | (match: `Some areas close in mid-May.`) | `Hoppers at full size before frosts; fish after 10 am.` | [Herbst, WTA](https://wildtrout.co.za/index.php/eastern-cape-highlands/insects-flies-in-the-eastern-cape-highlands) |
| D1.6 | `hatch[0]` (Jan) note | `Summer. Beetles fall from willows. Ant falls possible. Fish early and late.` | `Summer. Ants are the key midsummer food (far more often than hoppers in stomach samples). Fish early and late.` | Herbst |
| D1.7 | flies `foam_beetle.when` | `Oct–Jan · willow trees · beetles` | `Oct–Nov, again late summer to autumn · willow banks` | Herbst |
| D1.8 | flies `coch_y_bondhu.when` | `Oct–Jan · willow banks · beetle falls` | `Oct–Nov, again late summer to autumn · willow banks` | Herbst |
| D1.9 | venueInfo Sterkspruit `desc` | (match: `on Basie Vosloo's Birkhall and Branksome farms near Barkly East`) | `near Rhodes and Barkly East` (SOFTEN) | unverified |
| D1.10 | venueInfo Sterkspruit / Kraai `access` | `Wild Trout Association permit` | `WTA day permit from the Rhodes Info Centre (show on dashboard; catch return required)` | [WTA guidelines](https://www.wildtrout.co.za/index.php/wta-home/guidelines-for-arranging-fishing-on-wta-waters) |
| D1.11 | venueInfo Langkloof `desc` | (match: ` Christo du Plessis' home water.`) | `` (remove; SOFTEN) | unverified |
| D1.12 | flies `mrs_simpson.why` | (match: `Christo du Plessis and other Barkly East experts catch`) | `Barkly East anglers catch` (SOFTEN) | unverified |
| D1.13 | flies `hi_vis_midge.why` | (match: `Darryl Lampert's CDC version of the Griffiths Gnat developed specifically for Eastern Cape highland streams.`) | `A CDC version of the Griffith's Gnat used on Eastern Cape highland streams.` (SOFTEN) | unverified |
| D1.14 | flies `yellow_ddd.why` | (match: `Tom Sutcliffe famously caught a large rainbow on a small yellow DDD on the Rhodes area streams. `) | `` (SOFTEN) | unverified |
| D1.15 | flies `ddd` name | `DDD (Deerhair Dry)` | `DDD (Duckworth's Dargle Delight)` | [Daily Maverick](https://www.dailymaverick.co.za/article/2022-06-27-time-and-ties-wait-for-no-fisherman-the-lure-that-tells-the-story-of-fly-fishing) |
| D1.16 | flies `elk_caddis.why` | (match: `In the Western Cape micro-environment, case-building caddis predominate in the faster rocky sections.`) | `The most common local caddis, Cheumatopsyche afia, often hatches at twilight; twitch the dry.` | Herbst |

### D2. KwaZulu-Natal (`REGIONS.kzn`)
| # | Path | Old | New | Source |
|---|---|---|---|---|
| D2.1 | `bestMonths` | `Prime: Mar–May, Sep–Nov (trout). Scalies: Jun–Aug` | `Prime: Mar–May, Sep–Nov (trout). Trout rivers close in winter; stillwaters stay open. Scalies best Mar–Oct` | [The Witness](https://witness.co.za/news/kzn/2026/07/17/analysis-winter-conditions-bring-opportunities-for-midlands-anglers/); [FOSAF](https://fosaf.co.za/guide-yellowfish.php) |
| D2.2 | `hatch[5]` (June) | `r:'tech'` (keep flies) | `r:'tech'`, note: `Winter. Rivers: confirm the trout closure date with the club or Ezemvelo. Stillwaters open. Scalies hold in slow pools: weighted PTN, GRHE, pink bead nymphs, bloodworm under a dry.` | The Witness |
| D2.3 | `hatch[6]` (July) | `r:'tech', flies:'Small nymphs, Soft Hackle, Slow retrieves', note:'Coldest month. Short windows. Technical nymphing for trout. Scalies in pools.'` | `r:'closed', flies:'Stillwaters: small nymphs, slow retrieves. Rivers: scalies only (weighted PTN, GRHE)', note:'Trout rivers closed (reported 17 Jul 2026; exact dates unconfirmed). Stillwaters open. Target scalies on the Umkomaas and Tugela.'` | The Witness |
| D2.4 | `hatch[7]` (August) | `r:'good'` | `r:'closed'`, prepend to note: `Rivers likely still closed to trout until the season reopens (date unconfirmed; Highmoor dam reopens 1 Sep). ` | [Pathfinda Highmoor](https://pathfinda.com/af/ukhahlamba-drakensberg-park/highmoor-nature-reserve) |
| D2.5 | flies `scaly_nymph` name, sz | `Small Dark Nymph #18–20`, `18–22` | `Small Dark Nymph (scaly)`, `12–16` | FOSAF |
| D2.6 | flies `scaly_nymph.why` | (match: `Small dark nymphs presented slowly and deep in winter pools`) | `Black and olive nymphs #12–16 (Flashback, Copper John, GRHE) presented deep` | FOSAF |
| D2.7 | flies `ddd` name, `why` | `DDD (Deerhair Dry)`; (match: `Spun deer hair body is buoyant and highly visible.`) | `DDD (Duckworth's Dargle Delight)`; `Tom Sutcliffe's pattern, named partly after Bill Duckworth, who fished it on Dargle-area dams. Traditionally tied with klipspringer hair; buoyant and highly visible.` | Daily Maverick |
| D2.8 | flies `rab.why` | (match: `developed by Tony Biggs`) | `Tony Biggs's pattern` | [The Mission](https://themissionflymag.com/south-african-fishing-flies-the-ddd-and-rab/) |
| D2.9 | venueInfo Midlands Stillwaters `desc` | (match: `Highmoor at 2000m is a standout.`) | `Highmoor (about 2 000 m, Ezemvelo) has two stocked dams; daily permit at the office, bag limit 2.` | [EKZNW tariff](https://drakensberghikes.com/images/downloads/EKZNW_2025_2026.pdf) |
| D2.10 | all KZN venueInfo `access` containing `Private` | append | ` Ezemvelo reserve waters: R180/day trout permit (2025/26 tariff, expired 31 Oct 2026; confirm).` only on Mooi (Kamberg). Others unchanged | EKZNW |
| D2.11 | NEW alert in `NOTIFICATIONS` (append; does not replace v19 items, so v19 count +1) | — | `{type:'alert', icon:'alert', title:'Foot-and-mouth spray stations', text:'Mandatory spray stations on Kamberg Road (Connington Road junction) and near the amaHlubi area on the way to Giant's Castle.', time:'Jul 2026'}` | The Witness |

### D3. Western Cape (`REGIONS.cape`)
| # | Path | Old | New | Source |
|---|---|---|---|---|
| D3.1 | venueInfo Witte `type`, `access`, `best` | `River · brown trout specialist`; `Private / permit`; `Autumn` | `River · brown trout only (Loch Leven strain)`; `Cape Piscatorial Society booking + CapeNature licence`; `Early season in the lower beats; autumn` | [CPS Witte](https://www.piscator.co.za/CPS2/streams/witte/) |
| D3.2 | venueInfo Witte `desc` | `Home of the G&B Low Floater pattern developed specifically for its brown trout. Technical slow-flowing water with very selective fish. The Para-RAB and G&B Low Floater are the specialist patterns for this river.` | `High in the Bain's Kloof mountains above Wellington. Wild brown trout only, from a Loch Leven strain introduced in the late 1800s and not stocked since. Six CPS beats; most fish in the top four; Beat 6 suits 000–2 wt rods. Walk in from the Eerste Tol car park. The RAB is a proven search pattern; low-floating dries and small nymphs for selective fish.` | CPS; [The Mission](https://themissionflymag.com/south-african-fishing-flies-the-ddd-and-rab/) |
| D3.3 | venueInfo Witte `flies` | `G&B Low Floater, Para-RAB, CDC Emerger, Pheasant Tail #16–18` | `RAB, Para-RAB, CDC Emerger, Pheasant Tail #16–18` | CPS; The Mission |
| D3.4 | flies `para_rab.why` | (match: `Developed specifically for the fussy brown trout on the Witte River.`) | `Useful for fussy fish on slow, clear water.` (SOFTEN) | unverified |
| D3.5 | flies `gb_low_floater.why` | `Dean Riphagen's pattern developed in 1987 specifically for brown trout on the Witte River. Sits low in the film. One of the most technical Cape patterns.` | `A low-riding Cape dry that sits in the film for selective fish. Origin and Witte link not confirmed in current sources.` | unverified |
| D3.6 | venueInfo Smalblaar `desc` | (match: `The most popular trout river in South Africa, flowing`) | `A popular Cape trout river flowing` | SOFTEN |
| D3.7 | venueInfo Smalblaar `desc` | (match: ` Bank fishing, no wading required.`) | ` Fished up the riverbed across eight CPS beats; Ravens Crag needs wading boots. Barbless, catch and release, no take. The long-leader advice applies especially to the Donkergat beat.` | [CPS Smalblaar](https://www.piscator.co.za/CPS2/streams/smalblaar/) |
| D3.8 | venueInfo Smalblaar/Elandspad/Holsloot `access` | `Cape Piscatorial Society permit` | `CPS booking (members and non-members) + CapeNature licence` | [The Mission](https://themissionflymag.com/fishing-permits-and-licenses/) |
| D3.9 | venueInfo Holsloot `desc` | append | ` About 7 km in six CPS/CapeNature beats; the CPS gives the gate code when you book. Bow-and-arrow casts on Beat 5.` | [CPS Holsloot](https://www.piscator.co.za/CPS2/streams/holsloot/) |
| D3.10 | flies `bwo.why` (cape) | (match: `Baetis (dark Leptophlebid mayfly) hatches`) | `Small dark mayfly (Baetis and Leptophlebiidae) hatches` | CPS |
| D3.11 | flies `rab.why` (cape) | `The Cape Piscatorial Society's most iconic pattern, developed by Tony Biggs in 1965. A spider/crane fly imitation that is THE dry fly on Cape streams. Performs across all Cape rivers.` | `Tony Biggs's pattern and one of South Africa's best-known dries. A spider/crane fly imitation and the standard search dry on Cape streams.` | The Mission; date unverified |
| D3.12 | flies `caribou_spider.why` | (match: `Mark MacKereth's original Cape pattern using`) | `A Cape pattern using` (SOFTEN) | unverified |
| D3.13 | hatch `[5]–[7]` (Jun–Aug) | `r:'wd'` and `CLOSED —` text | `r:'closed'`; keep the text and append ` (CPS season dates to confirm on piscator.co.za Rules page.)` | CPS dates not fetched |
| D3.14 | `bestMonths` | `Season: 1 Sep–31 May. Best: Sep–Nov, Mar–May` | `Season: 1 Sep–31 May (CPS rule; confirm). Best: Sep–Nov, Mar–May. Holsloot best Dec–Feb` | CPS |
| D3.15 | venue dropdown (append, with `scoreAs` alias so legacy `scoreRules` get a known value) | — | `Jan du Toits River [jan_du_toits → general]`, `Molenaars River [molenaars → smalblaar]`, `Lakenvlei Dam [lakenvlei → general]`. Also label `dutoits` as `Du Toits River (confirm: Jan du Toits?)` | [CPS](https://www.piscator.co.za/CPS2/streams/smalblaar/) |
| D3.16 | venueInfo Elandspad `desc` | append | ` Fly only, barbless, no take; #16–18 dries on Beat 1.` | [CPS Elandspad](https://www.piscator.co.za/CPS2/streams/elandspad/) |

### D4. Dullstroom (`REGIONS.dullstroom`)
| # | Path | Old | New | Source |
|---|---|---|---|---|
| D4.1 | venueInfo Laverpa `desc` | `Widely regarded as the best dry fly stillwater in the Dullstroom area. Clear water, frequent hatches and actively rising fish make it ideal for technical dry fly fishing. Bank fishing only.` | `Three crystal-clear, well-stocked dams about 7 km from Dullstroom. Catch and release only, 10 rods a day; book at the Mavungana centre (key against a cash deposit). Browns over 8 lb and a 79 cm rainbow recorded. Damsel and dragonfly nymphs, small nymphs and buzzers produce; dries at times.` | [Mavungana Laverpa](https://flyfishing.co.za/pages/laverpa-car); [FOSAF Mpumalanga](https://www.fosaf.org.za/report-mpumalanga.php) |
| D4.2 | venueInfo Laverpa `access` | `Private / guided` | `Day ticket via Mavungana (R390 pp, 07:00–17:00; price undated)` | Mavungana |
| D4.3 | venueInfo Valley of the Rainbow `desc` | (match: `Known for the signature VR Caddis pattern developed specifically for this venue.`) | `A fly fishing estate on Witpoort Farm, reached from Belfast via the Stofberg road.` (VR Caddis SOFTEN) | [SA-Venues](https://sa-venues.com/visit/valleyoftherainbow/map.php) |
| D4.4 | flies `vr_caddis.why` | (match: `Signature Valley of the Rainbow pattern.`) | `A caddis dry used at Valley of the Rainbow (origin unconfirmed).` | unverified |
| D4.5 | flies `purple_haze.why` | (match: `Dullstroom guide favourite — `) | `` (SOFTEN) | unverified |
| D4.6 | venueInfo Spekboom `access`, `desc` | `Private`; append | `Highland Run estate (fly rods only, R75 road levy, 6-fish bag, beats of 4–5 rods)`; ` About 5 km of river in the Spekboom Valley, 17 km of dirt road from Lydenburg; wild rainbows and browns averaging 2–3 lb.` | [SA-Venues Highland Run](https://www.sa-venues.com/visit/highlandrun) |
| D4.7 | venueInfo Dullstroom Dam `access` | `Public (small fee)` | `Dullstroom Dam Nature Reserve (temporary licences sold; small fee)` | [Lekkeslaap](https://www.lekkeslaap.co.za/attractions/dullstroom-dam-nature-reserve) |

### D5. App-wide
| # | Path | New | Source |
|---|---|---|---|
| D5.1 | Plan screen footer | "Cancel anytime · Secure card payment" (OD-3) | Stripe unavailable for SA |
| D5.2 | `LEGAL_CONTENT.privacy` | Append the POPIA addendum from Part K, marked "Draft, pending legal review" (OWNER) | POPIA s18 |
| D5.3 | `LEGAL_CONTENT.terms` | Append the ECTA 7-day cooling-off clause from Part K (OWNER) | ECTA s44 |
| D5.4 | `NOTIFICATIONS` and the Learn `regs` text | Scan for "closed" claims about WTA June–August, "Deerhair Dry", Witte "private", or the RAB 1965 date. Patch each with the same wording as D1–D3. List every hit in REPORT.md | consistency |
| D5.5 | Learn `regs` (trout legal status) | Any statement that trout are simply "legal" or "invasive" becomes: "Rainbow and brown trout are listed as Category 2 under the 2020 NEMBA lists, with implementation of the listing suspended pending a ministerial task team (status as at Nov 2026)." | [FOSAF](https://www.fosaf.org.za/news-general.php) |
| D5.6 | Fly origin notes (any v19 text) | Walker's Killer: "Lionel Walker, South Africa, 1950s (single secondary source)". Mrs Simpson: "originator unknown". | [Fish the Fly SA](https://fishthefly.co.za/?p=54); [Fish the Fly SA](https://fishthefly.co.za/?p=1021) |

### D6. Legacy venue coordinates (replace the v20 brief §4.4 estimates; order unchanged)
| Region | Venue (val) | v20 estimate | **v21 `p:[lon,lat]`** | Precision / confidence | Source |
|---|---|---|---|---|---|
| dullstroom | Laverpa Dam (laverpa) | [30.02,-25.35] | **[30.02,-25.35]** | estimate, low. The source says 7 km from town, so this is likely too far out; pull it in during §4.6 | [Mavungana](https://flyfishing.co.za/pages/laverpa-car) |
| dullstroom | Valley of the Rainbow (rainbow_valley) | [30.20,-25.50] | **[29.9329,-25.4083]** | lodge GPS, high | [SA-Venues](https://sa-venues.com/visit/valleyoftherainbow/map.php) |
| dullstroom | Dullstroom Dam (dullstroom_dam) | [30.11,-25.43] | **[30.11,-25.43]** | estimate, medium (town −25.4167, 30.1061) | [GeoNames](https://www.geonames.org/search.html?q=Dullstroom&country=ZA) |
| dullstroom | Spekboom River (spekboom) | [30.22,-25.25] | **[30.22,-25.25]** | estimate, low (Highland Run, 17 km from Lydenburg) | [SA-Venues](https://www.sa-venues.com/visit/highlandrun) |
| kzn | Bushmans River (bushmans) | [29.66,-29.15] | **[29.66,-29.15]** | estimate, low (farm reach). Giant's Castle camp [29.5203,-29.2697] is a separate water | [GeoNames](https://www.geonames.org/search.html?q=Giants+Castle&country=ZA) |
| kzn | Mooi River (mooi) | [29.72,-29.39] | **[29.6681,-29.3880]** | Kamberg NR point, medium | [The Saunter](https://www.thesaunter.co.za/listing/nature-reserves-central-drakensberg-1/) |
| kzn | Mkhomazi River (mkhomazi) | [29.70,-29.63] | **[29.70,-29.63]** | estimate, low (Lotheni stream point [29.6774,-29.5920] nearby) | [GeoNames](https://www.geonames.org/search.html?q=Lotheni&country=ZA) |
| kzn | Midlands Stillwaters (stillwater) | [29.98,-29.37] | **[29.9953,-29.3572]** | town (Nottingham Road), medium | [GeoNames](https://www.geonames.org/search.html?q=Nottingham+Road&country=ZA) |
| ec | Sterkspruit (sterkspruit) | [27.78,-30.86] | **[27.7925,-30.8728]** | stream point (lower river), medium | [GeoNames](https://www.geonames.org/search.html?q=Sterkspruit&country=ZA) |
| ec | Kraai River System (bell_kraai) | [27.60,-30.80] | **[27.7778,-30.8525]** | Moshesh's Ford (Kraai source), high | [Wikipedia](https://en.wikipedia.org/wiki/Kraai_River) |
| ec | Langkloof (langkloof) | [27.52,-31.04] | **[27.5725,-30.9072]** | stream point, medium | [GeoNames](https://www.geonames.org/search.html?q=Langkloof&country=ZA) |
| ec | Bokspruit / Upper streams (bokspruit) | [28.03,-30.90] | **[28.03,-30.90]** | estimate, low | [GeoNames](https://www.geonames.org/search.html?q=Bokspruit&country=ZA) |
| cape | Smalblaar (smalblaar) | [19.17,-33.69] | **[19.1821,-33.7223]** | CPS beat parking (Picnic/Helderwater), high | [CPS](https://www.piscator.co.za/CPS2/streams/smalblaar/) |
| cape | Holsloot (holsloot) | [19.30,-33.79] | **[19.3064,-33.8081]** | gorge point in the CPS reach, medium | [GeoNames](https://www.geonames.org/search.html?q=Stettynskloof&country=ZA) |
| cape | Elandspad (elandspad) | [19.10,-33.74] | **[19.1131,-33.7387]** | CPS Beat 2 start, high | [CPS](https://www.piscator.co.za/CPS2/streams/elandspad/) |
| cape | Witte (witte) | [19.11,-33.59] | **[19.1033,-33.6188]** | CPS Beat 2, high (beats run [19.1126,-33.6110] to [19.1252,-33.6668]) | [CPS](https://www.piscator.co.za/CPS2/streams/witte/) |

Towns are unchanged except that Dullstroom gets the GeoNames point [30.1061,-25.4167] and Rhodes gets [27.9647,-30.7953]. The WTA gives a What3Words access point for every beat. The W3W app was not available during research. During §4.6, if a resolver is available, use it to refine the Rhodes pins ([WTA guidelines](https://www.wildtrout.co.za/index.php/wta-home/guidelines-for-arranging-fishing-on-wta-waters)).

---

## 13. Africa catalogue

**How to read the tables**

- **Coordinates** are `[lon, lat]`, matching the brief's `p:` format.
- **Precision codes:**

| Code | Precision |
|---|---|
| `R` | exact reach or beat GPS |
| `F` | feature point (lake, falls, confluence, mouth, island) |
| `V` | village, camp or lodge |
| `T` | town |
| `E` | estimate from general geography, not sourced; verify in §4.6 and show the dashed ring |
| `tbd` | no pin |

- **Months** use the Part C codes.
- **Evidence:** `s` = from a cited season statement; `i` = inferred by the researchers from cited timing. Show an "Inferred" pill for `i`.
- Species keys are defined in Part F. Operator and regulation ids are defined in Parts H and J.

### 13.A Countries (cited as E1) (all 54 states plus Western Sahara, Réunion and Mayotte)

| iso2 | isoNum | Country | status / phase | Fly belts | User-facing summary | Advisory (Part I) |
|---|---|---|---|---|---|---|
| ZA | 710 | South Africa | live / 1 | trout, yellowfish, tiger, estuary, surf, offshore | Four classic trout regions plus yellowfish, Jozini tigerfish and estuary sight fishing | biosecurity (FMD) |
| LS | 426 | Lesotho | phase2 / 2 | yellowfish, trout | Bokong sight fishing for yellowfish; autumn trout | — |
| NA | 516 | Namibia | phase2 / 2 | tiger, bream, surf (DIY) | Zambezi and Chobe tigerfish; Kavango; DIY surf | — |
| BW | 072 | Botswana | phase2 / 2 | tiger, bream, catfish run | Okavango Panhandle tigerfish and the barbel run; closed Jan–Feb | — |
| ZW | 716 | Zimbabwe | phase2 / 2 | trout, tiger | Nyanga trout; Kariba and Zambezi tigerfish | — |
| ZM | 894 | Zambia | phase2 / 2 | tiger, bream, Tanganyika | Upper and Lower Zambezi tigerfish; national ban Dec–Feb | — |
| SC | 690 | Seychelles | phase2 / 2 | flats, GT, milkfish, permit, bumphead | Outer-atoll flats run by Blue Safari; weekly packages | — |
| MU | 480 | Mauritius (St Brandon) | phase2 / 2 | flats (bonefish) | St Brandon bonefish, two seasonal windows | — |
| KE | 404 | Kenya | phase2 / 2 | trout, bass, Nile perch, billfish | Aberdares and Mt Kenya trout; Naivasha bass; sailfish on fly | partial (north-east counties) |
| TZ | 834 | Tanzania | phase3 / 3 | blue tiger, tiger, Nile perch, tiny trout | Kilombero blue tigerfish, fly only; Lake Nyerere | — |
| MW | 454 | Malawi | phase3 / 3 | mpasa, trout, tiger | Bua mpasa; Nyika trout (camp closed); Shire tigerfish | — |
| MZ | 508 | Mozambique | phase3 / 3 | tiger, GT, bluewater | Cahora Bassa tigerfish; Bazaruto and Pomene GT | **block**: Cabo Delgado; Niassa (Mecula, Marrupa) |
| UG | 800 | Uganda | phase3 / 3 | Nile perch | Murchison Falls Nile perch (lure-dominated; fly possible) | — |
| ET | 231 | Ethiopia | phase3 / 3 | trout, Nile perch | Bale Web River rainbows; Lake Chamo perch | **block**: Amhara (Lake Tana), Gambela; border 10 km |
| EG | 818 | Egypt | phase3 / 3 | Nile perch, tiger (H. forskahlii) | Lake Nasser live-aboard sight fishing; Red Sea exploratory | partial (Libya border, N Sinai) |
| MA | 504 | Morocco | phase3 / 3 | trout (No-Kill), bass, white marlin | Middle Atlas trout under ANEF rules; Mohammedia white marlin on fly | — |
| EH | 732 | Western Sahara | phase3 / 3 (via MA region) | garrick (leerfish), meagre | Dakhla lagoon (low-confidence source) | **block** east of the Berm |
| GA | 266 | Gabon | phase3 / 3 | tarpon, threadfin, cubera | Sette Cama and Port-Gentil tarpon on fly | — |
| AO | 024 | Angola | phase3 / 3 | tarpon, threadfin | Kwanza tarpon (lure-first); a fly-only surf trip from an SA outfitter | — |
| SD | 729 | Sudan | phase3 / 3 | triggerfish, GT, bluefin | Nubian Flats triggerfish (Feb–Jun) | **block**: FCDO against all travel; US Level 4 |
| CD | 180 | DR Congo | phase3 / 3 (expedition) | goliath tiger | Goliath tigerfish from Kinshasa; bait-dominant, fly rare | **warn/block** zones; Ebola PHEIC |
| CG | 178 | Republic of Congo | phase3 / 3 (expedition) | goliath, tiger, African pike | Congo River and Odzala expeditions; Conkouati exploratory | partial (Likouala) |
| CF | 140 | Central African Rep. | phase3 / 3 (expedition) | goliath | Chinko Reserve goliath on fly (African Parks) | **block**: all travel except Bangui |
| MG | 450 | Madagascar | phase3 / 3 | GT, sailfish (boat) | Nosy Be bluewater and reef fly from boats; flats unverified | — |
| SZ | 748 | Eswatini | info / 3 | tiger | Royal Jozini, listed with SA's Jozini | — |
| RW | 646 | Rwanda | info / 3 | — | Casual lake fishing (Akagera, Muhazi, Kivu); no fly fishery found | — |
| BI | 108 | Burundi | info / 3 | — | No recreational fly fishing found | — |
| GW | 624 | Guinea-Bissau | info / 3 | tarpon | Bijagós tarpon: historically bait-based; no current fly operator verified | — |
| SL | 694 | Sierra Leone | info / 3 | tarpon | Sherbro tarpon fly history (1992); no fly operator now | — |
| SN | 686 | Senegal | info / 3 | — | Conventional charters only (low-confidence source) | — |
| CV | 132 | Cabo Verde | info / 3 | — | Conventional big game only | — |
| ST | 678 | São Tomé & Príncipe | info / 3 | — | Blue marlin (conventional) only | — |
| MR | 478 | Mauritania | info / 3 | — | Banc d'Arguin: fishing reserved for the Imraguen; motorised boats banned | — |
| CM | 120 | Cameroon | info / 3 | capitaine (freshwater, unverified) | A fly combo trip exists; coastal fly not found | **block**: NW, SW, Bakassi, parts of Far-North |
| ER | 232 | Eritrea | info / 3 | — | Dahlak needs a special government permit; no operators | — |
| DJ | 262 | Djibouti | info / 3 | — | No fly fishery found | not fetched |
| SO | 706 | Somalia | info / 3 | — | No recreational fishery found | not fetched |
| SS | 728 | South Sudan | info / 3 | — | Nile perch present; no operators | **block**: all travel |
| ML | 466 | Mali | info / 3 | — | No fly fishery found | **block**: all travel |
| DZ | 012 | Algeria | info / 3 | — | No fishery; Algerian trout (*S. macrostigma*) for conservation only | partial (border zones) |
| TN | 788 | Tunisia | info / 3 | — | No fly operator found | partial |
| LY | 434 | Libya | info / 3 | — | No fly operator found | **block** most areas |
| GH | 288 | Ghana | info / 3 | — | No fly evidence (weak negative) | — |
| LR | 430 | Liberia | info / 3 | — | No fly evidence (weak negative) | — |
| CI | 384 | Côte d'Ivoire | info / 3 | — | No fly evidence (weak negative) | partial (north border) |
| KM | 174 | Comoros | info / 3 | — | No source found | — |
| RE | 638 | Réunion (FR) | info / 3 | — | No source found | — |
| YT | 175 | Mayotte (FR) | info / 3 | — | No source found | — |
| GM | 270 | The Gambia | not-researched / 3 | — | Not researched; show "No information yet" | — |
| GN | 324 | Guinea | not-researched / 3 | — | Not researched | — |
| TG | 768 | Togo | not-researched / 3 | — | Not researched | — |
| BJ | 204 | Benin | not-researched / 3 | — | Not researched | — |
| NG | 566 | Nigeria | not-researched / 3 | — | Not researched | **block** several states |
| GQ | 226 | Equatorial Guinea | not-researched / 3 | — | Not researched | — |
| NE | 562 | Niger | not-researched / 3 | — | Not researched | not fetched |
| BF | 854 | Burkina Faso | not-researched / 3 | — | Not researched | not fetched |
| TD | 148 | Chad | not-researched / 3 | — | Not researched | **block** north, Lake Chad, borders |

ISO numeric ids are the standard ISO 3166-1 values. Verify each against `world-atlas` `countries-10m.json` ids at build time and log any mismatch. Seychelles, Mauritius, Comoros, Cabo Verde, São Tomé, Réunion and Mayotte may be tiny or missing at 10 m. If one is missing, draw its marker without a border.

### 13.B Regions (cited as E2 and 13.2)

| key | Country | Name (short) | kind | `c:[lon,lat]` | Region months | Phase | Notes |
|---|---|---|---|---|---|---|---|
| dullstroom | ZA | Dullstroom (legacy) | freshwater | [30.10,-25.42] | v19 hatch + D4 | 1 (free) | extra waters in E3 |
| kzn | ZA | KZN Drakensberg (legacy) | freshwater | [29.65,-29.35] | v19 hatch + D2 | 1 | extra waters in E3 |
| ec | ZA | Eastern Cape (legacy) | freshwater | [27.80,-30.85] | v19 hatch + D1 | 1 | extra waters in E3 |
| cape | ZA | Cape Streams (legacy) | freshwater | [19.20,-33.70] | v19 hatch + D3 | 1 | extra waters in E3 |
| za_clarens | ZA | Clarens and Free State Highlands | freshwater | [28.42,-28.52] E | `GGGGGGGGPGGG` i | 1 | Ash River tailwater fishes almost all year |
| za_escarpment | ZA | Sabie and Magoebaskloof | freshwater | [30.40,-24.50] E | `TTPPPTTGPPPT` i | 1 | club and day-ticket trout |
| za_vaal_orange | ZA | Vaal and Orange yellowfish | freshwater | [26.50,-28.00] E | `GGGPGTTTGPGG` i | 1 | smallmouth best Oct, Apr–May; largemouth May–Sep |
| za_cederberg | ZA | Cederberg yellowfish | freshwater | [19.00,-32.30] E | `TTPPGTTTPPXT` i | 1 | Clanwilliam yellowfish: mandatory C&R; avoid November |
| za_jozini | ZA | Jozini tigerfish | freshwater | [32.0714,-27.4183] F | `TTTTGGGPPGTT` i | 1 | southernmost tigerfish; C&R |
| za_amatola | ZA | Amatola and Stormberg | freshwater | [26.93,-32.59] E | `TTPPPTTTPPPT` i | 1 | Amatola FFC dams; thin data |
| za_kzn_coast | ZA | Maputaland coast | saltwater | [32.80,-27.10] E | `GPGGTTTTTGGG` s | 1 | GT surf Oct–Apr, peak Feb; garrick Jun–Nov |
| za_garden_route | ZA | Garden Route estuaries | saltwater | [22.60,-34.15] E | `GGGGTTTTGGPP` i | 1 | grunter and garrick |
| za_sunshine_coast | ZA | Eastern Cape estuaries | saltwater | [26.30,-33.70] E | `GGGGTTTTGGGG` i | 1 | Kowie, Kenton blind rivers, Swartkops |
| za_west_overberg | ZA | West Coast and Overberg | saltwater | [19.50,-34.00] E | `GGGGTTTTGGGG` i | 1 | Langebaan, De Mond, Klein River |
| ls_highlands | LS | Lesotho Highlands | freshwater | [28.47,-29.33] V | `PPGGXXXXUUGP` i | 2 | Bokong camp seasons |
| na_zambezi | NA | Zambezi Region (Caprivi) | freshwater | [24.70,-17.65] E | `XXTTGPPPPPGX` i | 2 | statutory closure 1 Dec–28 Feb |
| na_kavango | NA | Kavango (Divundu) | freshwater | [21.58,-18.11] E | `WWGGGPPPPPGW` i | 2 | no confirmed closed season |
| na_central | NA | Central dams | freshwater | [17.45,-23.20] E | `GGGGGTTTGGGG` i | 2 | bass and kurper (low priority) |
| na_coast | NA | Skeleton and Dorob coast | saltwater | [14.30,-22.40] E | `GGGTTTTTTTGG` i | 2 | DIY fly only; kob closed Jan–Mar at Pelican Point |
| bw_panhandle | BW | Okavango Panhandle | freshwater | [22.00,-18.60] V | `XXGTTGGPPPPG` i | 2 | closed Jan–Feb; statutory C&R |
| bw_chobe | BW | Chobe and Kasane | freshwater | [25.15,-17.80] E | `XXTTGPPPPPGG` i | 2 | — |
| zw_nyanga | ZW | Nyanga | freshwater | [32.7251,-18.2869] V | `WWGPPUUUUUGW` i | 2 | **season conflict** (see Part M) |
| zw_kariba | ZW | Kariba and Middle Zambezi | freshwater | [28.80,-16.52] E | `WWTTGGGGPPPW` i | 2 | tournament every October |
| zw_mana | ZW | Mana Pools (Lower Zambezi) | freshwater | [29.36,-15.73] E | `WWTTGGGGPPPW` i | 2 | dangerous game |
| zm_upper_zambezi | ZM | Upper Zambezi | freshwater | [23.90,-17.10] E | `XXWTGPPPGGGX` i | 2 | ban 1 Dec–28 Feb |
| zm_lower_zambezi | ZM | Lower Zambezi | freshwater | [29.3397,-15.7156] F | `XXGGGGGPPPPX` i | 2 | ban 1 Dec–28 Feb |
| zm_tanganyika | ZM | Lake Tanganyika (Nsumbu) | freshwater | [30.48,-8.52] E | `XXGGGGGGGGGX` i | 3 | Tanganyika ban dates unknown |
| sc_outer_atolls | SC | Seychelles outer atolls | saltwater | [50.50,-8.30] E | `PPPPGTTTTPPP` i | 2 | per-atoll months in E3 |
| mu_st_brandon | MU | St Brandon | saltwater | [59.6333,-16.6333] F | `UUUGGGUUPPPG` i | 2 | Apr–Jun and Sep–Nov windows |
| ke_highlands | KE | Aberdares and Mt Kenya | freshwater | [37.00,-0.30] E | `PPGWWWGPPGWG` i | 2 | trout introduced 1905 |
| ke_rift | KE | Rift lakes | freshwater | [36.35,-0.77] E | `GGGWWWGGGGGG` i | 2 | Naivasha bass; Turkana Nile perch |
| ke_coast | KE | Kenya coast billfish | saltwater | [40.10,-3.20] E | `PPPGGGGGGPPP` i | 2 | Watamu, Malindi, Lamu (Manda) |
| tz_kilombero | TZ | Kilombero (Mnyera, Ruhudji) | freshwater | [36.2833,-8.6000] F | `UUUUUUUGPPGU` s | 3 | about 1 Aug to mid-Nov; 8 rods/week |
| tz_nyerere | TZ | Lake Nyerere and Rufiji | freshwater | [38.00,-7.80] E | `UUUUUUGGGGUU` s | 3 | Jul–Oct |
| tz_lakes | TZ | Victoria and Tanganyika | freshwater | [31.00,-5.00] E | `GGGGGGGGGGGU` i | 3 | Lake Shore Lodge mid-Feb to mid-Dec |
| tz_kili | TZ | Kilimanjaro foothills | freshwater | [37.20,-3.20] E | `UUUUUUUUUUUU` | 3 | single licensed guide |
| mw_lake | MW | Lake Malawi and Bua | freshwater | [34.00,-12.90] E | `UUUUGGGGGGXX` i | 3 | lake closed 1 Nov–31 Dec (small-scale) |
| mw_highlands | MW | Nyika and Zomba | freshwater | [33.827,-10.597] V | `GGGGUUUUGGGG` i | 3 | Chelinda Camp closed |
| mw_shire | MW | Lower Shire | freshwater | [34.75,-15.97] E | `UUUUGGGGGGUU` i | 3 | aggregator only |
| mz_inland | MZ | Cahora Bassa | freshwater | [32.75,-15.60] E | `WWTTGGGGPPPW` i | 3 | pattern assumed from the Lower Zambezi |
| mz_coast | MZ | Southern Mozambique coast | saltwater | [35.40,-22.50] E | `GGPPPPPGGGGG` s | 3 | season Mar–Oct, peak Mar–Jul |
| mz_north | MZ | Quirimbas and Niassa | mixed | [39.00,-12.30] E | `UUUUUUUUUUUU` | 3 | **block** (Cabo Delgado; Mecula and Marrupa) |
| ug_murchison | UG | Murchison Falls | freshwater | [31.68,2.28] E | `TTTTTTTTTTTT` i | 3 | months unknown; tech/wd until verified |
| et_bale | ET | Bale Mountains | freshwater | [39.78,7.10] E | `PPGUUWWWWPPP` i | 3 | C&R only in the park |
| et_rift | ET | Rift lakes (Chamo) | freshwater | [37.56,5.85] E | `GGGUUUUUUGGG` i | 3 | trolling-dominant |
| eg_nasser | EG | Lake Nasser | freshwater | [31.867,22.50] F | `TTPPPGGGGTTT` i | 3 | no closed season |
| ma_atlas | MA | Middle Atlas trout | freshwater | [-5.20,33.20] E | `XXGPPGTTGXXX` i | 3 | dates set by the annual ANEF arrêté |
| ma_atlantic | MA | Atlantic coast (Mohammedia, Dakhla) | saltwater | [-7.39,33.69] E | `GGGGGUUPPGGG` i | 3 | white marlin mid-Aug to end Sep; Dakhla Oct–May |
| ga_loango | GA | Gabon coast | saltwater | [9.30,-1.60] E | `GGGGGUUUGGGG` s | 3 | Sette Cama Sep–Apr; Port-Gentil Oct–May |
| ao_coast | AO | Angola coast | saltwater | [13.15,-9.35] F | `GPPPGPPGGGGG` s | 3 | tarpon Feb–Apr; threadfin Jun–Jul |
| sd_nubian | SD | Nubian Flats | saltwater | [37.17,20.95] F | `UGPPPGUUUUUU` s | 3 | **block** advisory |
| congo_basin | CD/CG/CF | Congo basin goliath | freshwater | [15.31,-4.32] T | `UGUUUGGGGGGU` s | 3 | expedition-grade |
| mg_north | MG | Nosy Be | saltwater | [48.27,-13.33] E | `WWGPPPPGGGGG` s | 3 | season about 15 Mar–15 Jan, peak Apr–Jul |

Information-only regions (no water cards; a country card only): Rwanda, Burundi, Guinea-Bissau, Sierra Leone, Senegal, Cabo Verde, São Tomé, Mauritania, Cameroon, Eritrea, Djibouti, Somalia, South Sudan, Mali, Algeria, Tunisia, Libya, Ghana, Liberia, Côte d'Ivoire, Comoros, Réunion, Mayotte and every `not-researched` country. Eswatini's only water (Royal Jozini) is listed under `za_jozini` with the country tag SZ.

### 13.C Waters (cited as E3)

#### 13.C.0 How waters attach to the four legacy regions (cited as E3.0)
- Legacy regions keep their 4 numbered v19 pins (§4.4).
- Rows in E3.1 marked "legacy extra" are drawn as **smaller unnumbered pins**, and the side panel lists them under "More waters in {Region}".
- Their `scoreAs` value names the legacy venue value passed to the copied `scoreRules`. This lets Fish here and Recommend work without changing the legacy scoring.

### 13.1 South Africa (phase 1) (cited as E3.1)

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **dullstroom: legacy extras** (scoreAs `stillwater` unless noted) |||||||||
| jansons_dam | Jansons Dam | stillwater | rainbow_trout, brown_trout | `WWPPPTTGPPPW` i | Dullstroom Fly Fishers Association; 17–18 °C on 6 Nov 2026 | — | tbd | [FOSAF Mpumalanga](https://www.fosaf.org.za/report-mpumalanga.php) |
| upper_crocodile | Upper Crocodile River (Jansons property); scoreAs `river` | stream | rainbow_trout, brown_trout | `WWPPPTTGPPPW` i | via Jansons | — | tbd | FOSAF Mpumalanga |
| bird_of_prey | Bird of Prey trophy lake (3 ha, ~1 km from town) | stillwater | rainbow_trout, brown_trout | `XXXXXGGGGXXX` s | closes end Sep, reopens Jun (cool-season venue); day ticket | — | tbd | [flyfishing.co.za](https://www.flyfishing.co.za/pages/dullstroom-day-waters); FOSAF Mpumalanga |
| fish_eagle_pond | Fish Eagle Pond | stillwater | rainbow_trout | `WWPPPTTGPPPW` i | put-and-take, catch and keep, kids, rod hire | — | tbd | flyfishing.co.za |
| transvaal_ffc | Transvaal FFC dams (7 dams, ~20 ha) | stillwater | trout | `WWPPPTTGPPPW` i | club | — | tbd | FOSAF Mpumalanga |
| maggsleigh | Maggsleigh dams | stillwater | trout | `WWPPPTTGPPPW` i | via York Timbers; restocking Dec 2026 | — | tbd | FOSAF Mpumalanga |
| elandskloof_tf | Elandskloof Trout Farm (Dullstroom, NOT Villiersdorp) | stillwater | rainbow_trout | `WWPPPTTGPPPW` i | 2-fish bag; C&R promoted; 7 or 11 dams (listing inconsistent) | — | tbd | [BaitYourHook](https://www.baityourhook.com/listing/1551) |
| skurweberg | Skurweberg Trout Hideaway (Machadodorp–Badplaas) | stillwater + river | rainbow_trout | `WWPPPTTGPPPW` i | private | [30.3886,-25.8052] | V | [Flyloops](https://flyloops.net/venue/skurweberg-trout-hideaway) |
| machado_glenshee | Glenshee dams (Machado Flyfishing Club) | stillwater | trout | `WWPPPTTGPPPW` i | club | [30.25,-25.67] | E (town) | [FOSAF trout](https://www.fosaf.org.za/guide-trout.php/articles/documents/publications.php) |
| **kzn: legacy extras** |||||||||
| kamberg_nr | Kamberg Nature Reserve (Mooi + dams); scoreAs `mooi` | river + stillwater | rainbow_trout, brown_trout | `WWPPPTXXPPPW` i | Ezemvelo permit at the office: R180/day (bag 10), 7-day R650 (2025/26 tariff, **expired** 31 Oct 2026); gates 06:00–18:00; Kamberg Trout Festival each June; FMD spray station on Kamberg Rd | [29.6681,-29.3880] | V | [The Saunter](https://www.thesaunter.co.za/listing/nature-reserves-central-drakensberg-1/); [EKZNW](https://drakensberghikes.com/images/downloads/EKZNW_2025_2026.pdf) |
| highmoor | Highmoor dams (2 stocked) | stillwater | rainbow_trout | `XXPPPTXXPPGW` s (conflict) | R180/day, bag 2; stated season "1 Mar–31 Jun, 1 Sep–31 Dec" (impossible date; confirm) | [29.5888,-29.3858] | F | [Pathfinda](https://pathfinda.com/af/ukhahlamba-drakensberg-park/highmoor-nature-reserve); EKZNW |
| lotheni_nr | Lotheni River (16 km stocked browns); scoreAs `lotheni` | stream | brown_trout | `WWPPPTXXPPPW` i | R180/day at reception; "recognised trout tackle and techniques" only; Simes cottage dam for guests; high-clearance vehicle | [29.6774,-29.5920] | F | [KZN Wildlife](https://kznwildlife.com/ecotourism-home/item/lotheni-nature-reserve.html) |
| giants_castle | Giant's Castle (upper Bushmans); scoreAs `bushmans` | stream | brown_trout, rainbow_trout | `WWPPPTXXPPPW` i | Ezemvelo scheduled water R180/day (fishing rules not found); FMD spray station near amaHlubi | [29.5203,-29.2697] | V | [GeoNames](https://www.geonames.org/search.html?q=Giants+Castle&country=ZA); EKZNW |
| ezemvelo_other | Other Ezemvelo scheduled trout waters: Cobham, Didima, Garden Castle, Injisuthi, Royal Natal (Mahai, Rugged Glen), Vergelegen; scoreAs `stream` | stream | trout | `WWPPPTXXPPPW` i | R180/day, bag 10 (expired tariff) | — | tbd | EKZNW |
| umzimkhulu | Upper Umzimkhulu and Pholela; scoreAs `stream` | river | brown_trout, rainbow_trout | `WWPPPTXXPPPW` i | UHTFC; lower river 22 °C (23 Nov 2026), upper fishes better | [29.50,-29.79] | E (Underberg) | [FOSAF S. Drakensberg](https://fosaf.co.za/report-southern-drakensberg.php) |
| uhtfc_dams | UHTFC club dams (16, restocked) | stillwater | rainbow_trout | `WWPPPGGGPPPW` i | club; stillwaters open in winter | [29.50,-29.79] | E | FOSAF S. Drakensberg |
| umkomaas_scalies | Umkomaas (NFFC beats); scoreAs `mkhomazi` | river | yf_natal | `WWPPPGGGPPWW` i | NFFC membership; winter target when trout rivers close | — | tbd | [The Witness](https://witness.co.za/news/kzn/2026/07/17/analysis-winter-conditions-bring-opportunities-for-midlands-anglers/); [FOSAF yellowfish](https://fosaf.co.za/guide-yellowfish.php) |
| tugela_scalies | Thukela system and dam tailwaters (Midmar, Albert Falls, Inanda); scoreAs `stream` | river / tailwater | yf_natal, largemouth_bass | `WWPPPGGGPPWW` i | reserves charge day tickets (Midmar, Albert Falls) | — | tbd | The Witness; FOSAF yellowfish; [The Mission](https://themissionflymag.com/fishing-permits-and-licenses/) |
| **ec: legacy extras** (scoreAs `rhodes` unless noted) |||||||||
| wta_rhodes | WTA beats: Bell, Bokspruit, Riflespruit, Sterkspruit, upper Kraai | stream | rainbow_trout, brown_trout | `GGPPPTTTPPPG` s | WTA day permit from the Rhodes Info Centre (Muller St; 061 586 8671); shown on dashboard; catch return; What3Words point per beat; FMD rules | [27.9647,-30.7953] | T | [WTA guidelines](https://www.wildtrout.co.za/index.php/wta-home/guidelines-for-arranging-fishing-on-wta-waters) |
| willow_balloch | Willow Stream (Balloch), brown-trout section | stream | brown_trout | `GGPPPXXXPPPG` s | closed Jun–Aug | — | tbd | [WTA winter](https://wildtrout.co.za/index.php/wta-home/winter-fishing) |
| loch_ness_rhodes | Loch Ness stillwater | stillwater | rainbow_trout (wild-bred) | `GGPPPTTTPPPG` i | 4x4 advised | — | tbd | [FOSAF NE Cape](https://fosaf.co.za/report-north-east-cape.php) |
| kraai_yellowfish | Upper Kraai yellowfish | river | yf_smallmouth | `GGGPGTTTGPGG` i | WTA; good for yellowfish (Nov 2026) | [27.7778,-30.8525] | F | FOSAF NE Cape; [Wikipedia](https://en.wikipedia.org/wiki/Kraai_River) |
| barkly_club | Barkly East Angling Society (Kraai near town); scoreAs `barkly` | river | rainbow_trout, yf_smallmouth | `GGPPPUUUPPPG` i | club ticket R150 (Andrew Clark, 084 516 6471); disinfect vehicles at the Matla Energy fuel station; winter rule unconfirmed | [27.59,-30.97] | T | FOSAF NE Cape |
| karnmelkspruit | Karnmelkspruit (Lady Grey); scoreAs `farm_stream` | stream | rainbow_trout, yf_smallmouth | `GGPPPUUUPPPG` i | Karnmelkspruit FFA riparian owners (Glen Doone, Kantienpoort, Karnmelkspruit River Resort, Lammergeier Highlands, Lupela Lodge); permit, stay on beat, fly only, barbless, C&R (1–2 for the table at times; ≥1.5 lb back), no pets; full of spawning yellowfish (Nov 2026) | [27.22,-30.71] | T | [ladygrey.co.za](https://www.ladygrey.co.za/?p=1788); FOSAF NE Cape |
| maclear_streams | Maclear streams: upper Hawerspruit, Tentkopspruit, Little Pot; Tsitsa, Pot, Mooi, Wildebees; scoreAs `farm_stream` | stream | trout | `GGPPPUUUPPPG` i | Maclear FFC; day tickets Dean Naude (063 469 7264) | [28.35,-31.07] | E | FOSAF NE Cape; FOSAF trout |
| **cape: legacy extras** |||||||||
| jan_du_toits | Jan du Toits River; scoreAs `general` | stream | rainbow_trout | `WWPPPXXXPPPG` i | CPS booking + CapeNature licence | — | tbd (no source point) | [CPS](https://www.piscator.co.za/CPS2/streams/smalblaar/) |
| molenaars | Molenaars River; scoreAs `smalblaar` | stream | rainbow_trout | `WWPPPXXXPPPG` i | CPS booking + CapeNature | [19.2800,-33.7158] | F (lower river) | [GeoNames](https://www.geonames.org/search.html?q=Molenaars&country=ZA) |
| lakenvlei | Lakenvlei Dam (Ceres); scoreAs `general` | stillwater | trout, largemouth_bass | `GGPPPUUUPPPG` i | CPS members (permanent or temporary) | [19.5617,-33.3325] | V (farm proxy) | [GeoNames](https://www.geonames.org/search.html?q=Lakenvlei&country=ZA); [FlyFishingShop](https://www.theflyfishingshop.co.za/fly-fishing-venues-in-the-western-cape.html) |
| holsloot_lower | Lower Holsloot (Dwarsberg Trout Hideaway); scoreAs `holsloot` | tailwater | rainbow_trout | `PPGGGUUUGGPP` i | private | — | tbd | [CPS Holsloot](https://www.piscator.co.za/CPS2/streams/holsloot/) |
| witels_upper | Upper Witels; scoreAs `general` | stream | trout | `WWPPPUUUPPPG` i | permit via UCT Mountain & Ski Club | — | tbd | FOSAF trout |
| la_ferme | La Ferme (R301, ~11 km from Franschhoek); scoreAs `general` | stillwater (4 dams) + river | trout, largemouth_bass, carp | `GGGGGGGGGGGG` i | day pass about R100 adult / R30 child (undated), no booking; C&R except in summer | — | tbd | [SafariNow](https://wesgro.safarinow.com/destinations/franschhoek/PopularAttractions/La-Ferme-Fly-Fishing.aspx) |
| brandvlei | Brandvlei / Kwaggaskloof (Worcester, Nekkies) | reservoir | whitefish, largemouth_bass, carp, sharptooth_catfish | `GGGGGTTTGGXG` i | whitefish Endangered, mandatory C&R, avoid Nov; CapeNature licence | — | tbd | [FOSAF yellowfish](https://fosaf.co.za/guide-yellowfish.php); FlyFishingShop |
| wc_stillwaters | Other WC stocked stillwaters: Rockhaven (Elgin), Bluegum Grove (Stellenbosch), Vaalvlei (Stanford), Kilarney and Bo-Vlakte (R62), Two Dam (Montagu), DuKloof, Hermanus FFC, Worcester Trout Anglers, Panorama (Tulbagh) | stillwater | trout, bass, carp | `GGGGGGGGGGGG` i | private or club | — | tbd | FlyFishingShop |
| **za_clarens** |||||||||
| ash_river | Ash River upper tailwater (below the LHWP outlet) | tailwater | rainbow_trout (wild-bred) | `GGGGGGGGPGGG` i | no public access; drift boat; **operator conflict**: Mavungana claims exclusive ~10 km at the top; Ash River Outfitters is named in 2026 reports; ≤15 °C; 11 °C on 29 Sep 2026 | [28.42,-28.52] | E (Clarens; GeoNames Asrivier point is the lower river) | [Mavungana](https://flyfishing.co.za/pages/ash-river-drift-boat-trout); [FOSAF E. Free State](https://fosaf.co.za/report-free-state-lesotho.php); [GeoNames](https://www.geonames.org/search.html?q=Asrivier&country=ZA) |
| klein_caledon | Klein (Little) Caledon | stream | trout | `WWGPPUUUPPGW` i | low after 60 mm Sep rain (2026) | — | tbd | FOSAF E. Free State |
| townlands_dam | Townlands Dam (Clarens Fly Fishers Club) | stillwater | trout | `GGPPPGGGPPGG` i | club; day tickets Outdoor Extreme | — | tbd | FOSAF trout |
| sterkfontein | Sterkfontein Dam | reservoir | yf_smallmouth, rainbow_trout (stocked) | `GGGPGTTTTPGG` i | best smallmouth sight fishing; yellowfish wait for warming into Oct | — | tbd | FOSAF yellowfish; FOSAF E. Free State |
| **za_escarpment** |||||||||
| sabie_river | Sabie River (trout section) | river | rainbow_trout, brown_trout | `WWPPPTTGPPPW` i | Sabie Trout Club; day tickets Merry Pebbles, Uvavi, Angling & Outdoors (Mbombela) | [30.78,-25.10] | E (town) | FOSAF Mpumalanga |
| lydenburg_streams | Lydenburg streams (Dorps, Sterkspruit, Klip, Waterval) | stream | trout | `WWPPPTTGPPPW` i | mostly private; MTPA Sterkspruit NR "day fisherman" R40 (tariff 1 Nov 2023) | [30.45,-25.10] | E (town) | FOSAF trout; [MTPA](https://www.citizen.co.za/lowvelder/wp-content/uploads/sites/44/2023/11/MTPA-General-Schedule-of-Tariffs-2023-2024-31-10-2023-_-approved.pdf) |
| elands_boven | Elands River (Waterval Boven / Emgwenya) | river | trout | `WWPPPTTGPPPW` i | details not fetched | [30.33,-25.65] | E | FOSAF trout |
| haenertsburg | Magoebaskloof / Haenertsburg (Broederstroom, Helpmekaar, private dams) | stream + stillwater | trout | `WWPPPTTGPPPW` i | Haenertsburg Trout Association | [29.94,-23.94] | E (town) | FOSAF trout |
| **za_vaal_orange** |||||||||
| vaal_middle | Vaal River (Parys–Vredefort reach) | river | yf_smallmouth, yf_largemouth, carp | `GGGPGTTTGPGG` i | private landowners or lodges only; unfishable under 15 cm visibility; clears ~14 days after heavy rain; flows over ~30 m³/s difficult; wading staff | — | tbd | FOSAF yellowfish; The Mission (permits) |
| vaal_lower | Lower Vaal (Bloemhof–Douglas) | river | yf_largemouth | `WWWTGPPPPGWW` i | largemouth TOPS: C&R | — | tbd | FOSAF yellowfish |
| riet_vanderkloof | Riet River and Van der Kloof Dam | river / reservoir | yf_largemouth (trophy, boat) | `GGGGGGGGGGGG` s | fishes all year in clear water; C&R | — | tbd | FOSAF yellowfish |
| orange_lower | Orange River (below Gariep to the Richtersveld; Noordoewer–Vioolsdrif float) | river | yf_smallmouth, yf_largemouth | `GGGPGTTTGPGG` i | border water; licence body unverified | — | tbd | FOSAF yellowfish; [FlyLoops (agg)](https://flyloops.net/articles/species/yellowfish-on-the-fly-the-complete-guide) |
| **za_cederberg** |||||||||
| bushmanskloof | Bushmanskloof | river | yf_clanwilliam, sawfin | `TTPPGTTTPPXT` s | lodge overnight required; mandatory C&R; summer 05:00–09:00 and 18:00–20:00 | — | tbd | FOSAF yellowfish |
| beaverlac | Beaverlac (upper Olifants, Ratels) | river | yf_clanwilliam, sawfin | `TTPPGTTTPPXT` s | overnight stay; 10–20 km return walks | — | tbd | FlyFishingShop |
| die_mond | Die Mond on the Doring (Tankwa) and Karmedo River Lodge | river | yf_clanwilliam, smallmouth_bass, bluegill | `TTPPGTTTPPXT` s | rough road | — | tbd | FlyFishingShop |
| clanwilliam_dam | Clanwilliam and Bulshoek dams | reservoir | smallmouth_bass, largemouth_bass, bluegill, yf_clanwilliam | `GGGGGTTTGGXG` i | CapeNature licence | — | tbd | FlyFishingShop; FOSAF yellowfish |
| **za_jozini** |||||||||
| jozini_dam | Pongolapoort (Jozini) Dam | reservoir | tigerfish | `TTTTGGGPPGTT` s | Pongola Game Reserve entry; treat as C&R; Uncharted Fishing (Qwantani), Shayamoya; summer run-off muddies the dam | [32.0714,-27.4183] | F | [Wikipedia](https://en.wikipedia.org/wiki/Pongolapoort_Dam); [Uncharted](https://unchartedfishing.co.za/jozinitigerfishing/); [FishingBooker](https://fishingbooker.com/blog/tiger-fishing-south-africa-lake-jozini/) |
| phongolo_below | Phongolo River below the dam | river | tigerfish | `TTGGGGGPPGTT` i | stays clear in autumn when the lake is murky | — | tbd | FishingBooker |
| royal_jozini | Royal Jozini (Eswatini shore), country tag SZ | reservoir | tigerfish | `TTTTGGGPPGTT` i | crocodiles in dams | [31.90,-27.30] | E | [BaitYourHook](https://www.baityourhook.com/listing/2443) |
| **za_amatola** |||||||||
| amatola_dams | Gubu and Maden dams (Amatola FFC), Hogsback | stillwater | trout | `WWPPPGGGPPPW` i | club | [26.93,-32.59] | E | FOSAF trout |
| stormberg | Naude's, Klipplaat, Cata, Wolf (Queenstown FFC, Bankberg TFC) | stream | trout | `WWPPPUUUPPPW` i | club | — | tbd | FOSAF trout |
| **za_kzn_coast** |||||||||
| kosi_bay | Kosi Bay lakes and mouth | estuary lakes, mouth reef | gt, garrick, spotted_grunter, brassy_kingfish | `GPGGTTTTTGGG` i | DFFE permit (Post Office or Manguzi PO); boat angling on lakes only (own boat, skipper's ticket); shore only from the campsite; **no fishing in the sanctuary between Beacons 8 and 9**; no spearfishing; fish traps need community consent; 4x4 permit to the mouth; tag and release encouraged; gill-net pressure (Aug 2026) | [32.8333,-27.0000] (mouth E [32.88,-26.90]) | F | [KZN Wildlife Kosi](https://kznwildlife.com/ecotourism-home/item/kosi-bay.html); [Wikipedia](https://en.wikipedia.org/wiki/Kosi_Bay); [Daily Maverick](https://www.dailymaverick.co.za/article/2026-08-17-gill-nets-galore-in-kosi-lakes-despite-illegal-fishing-clampdown/) |
| maputaland_surf | Rocktail Bay and Mabibi surf | surf, rocky points | gt, garrick, bluefin_trevally, brassy_kingfish | `GPGGTTTTTGGG` s | GT best at spring high tide, 03:30–05:30 light; DFFE permit; marine reserve rules | [32.73,-27.32] | E | [The Mission 2022](https://themissionflymag.com/south-african-giant-trevally/); [FOSAF onshore](https://fosaf.co.za/guide-onshore-saltwater.php) |
| kzn_surf_garrick | KZN surf (rocky points) | surf | garrick, elf | `TTTTTGGPPPGT` s | garrick Jun–Nov; **elf closed 1 Oct–30 Nov** (DFFE) | [31.03,-29.87] | E (Durban) | FOSAF onshore; [DFFE](https://www.gov.za/news/media-statements/forestry-fisheries-and-environment-clarifies-seasonal-closure-shad-south) |
| st_lucia | St Lucia estuary | estuary | dusky_kob, spotted_grunter | `UUUUUUUUUUUU` | rules not fetched; show "Check iSimangaliso rules" | [32.42,-28.38] | E | (gap) |
| **za_garden_route** |||||||||
| keurbooms | Keurbooms estuary | estuary | spotted_grunter, garrick, white_steenbras | `GGGGTTTTGGPP` i | DFFE permit; 11 garrick on a 1/0 Clouser at the drop-off (Sep–Oct 2026) | [23.38,-34.05] | E | [FOSAF Garden Route](https://www.fosaf.org.za/report-garden-route.php) |
| knysna | Knysna lagoon (Leisure Isle) | lagoon | spotted_grunter, garrick | `GGGGTTTTGGPP` i | Adventure On Fly charter (1 Sep–15 May) | [23.06,-34.07] | E | FOSAF Garden Route; [FishingBooker](https://fishingbooker.com/charters/view/30688) |
| swartvlei | Swartvlei (Sedgefield) | estuary lake | spotted_grunter, dusky_kob, garrick, white_steenbras | `GGGGGGGGGGPP` i | Mavungana guided; autumn and winter calm sight fishing | [22.80,-34.02] | E | FOSAF Garden Route; [Mavungana](https://www.flyfishing.co.za/pages/estaury-sightfishing-on-the-garden-route) |
| goukou | Goukou (Stilbaai) | estuary | spotted_grunter | `GGGGTTTTGPPP` i | 74 cm grunter on 6 lb tippet; active from end Aug | [21.42,-34.38] | E | FOSAF Garden Route |
| breede | Breede estuary (Witsand–Malgas) | estuary | spotted_grunter, dusky_kob, garrick, white_steenbras | `GGGGTTTTGGPP` i | DFFE permit; mud-bank grunter (tips from Richie Wale) | [20.8333,-34.4000] | F (mouth) | [Wikipedia](https://en.wikipedia.org/wiki/Breede_River); FOSAF Garden Route; [Mavungana grunter](https://www.flyfishing.co.za/blogs/saltwater-1/all-you-need-to-catch-spotted-grunter-on-fly) |
| **za_sunshine_coast** |||||||||
| kowie | Kowie River (Port Alfred) | estuary | dusky_kob, spotted_grunter, garrick, elf | `GGGGTTTTGGGG` i | Tokoloshi Expeditions houseboat (conventional, fly gear included) | [26.90,-33.60] | E | [FishingBooker](https://fishingbooker.com/charters/view/15507) |
| kenton_blind | Kenton "blind rivers" (Boknes, Kasouga, Kleinemonde) | estuary | garrick (juv.), spotted_grunter, cape_moony | `GGGGTTTTGGGG` i | DIY; red tides spoil the Kariega and Bushmans at times | [26.66,-33.69] | E | [Fish The Fly 2015](https://fishthefly.co.za/?p=560) |
| swartkops | Swartkops estuary | estuary | dusky_kob | `GGGGTTTTGGGG` i | a 35 kg kob on fly recorded | [25.63,-33.86] | E | [FOSAF offshore](https://fosaf.co.za/guide-offshore-saltwater.php) |
| **za_west_overberg** |||||||||
| langebaan | Langebaan Lagoon (northern controlled zone only) | lagoon flats | garrick, elf, white_steenbras, sand_shark | `GGGGTTTTGGGG` i | SANParks MPA: restricted zone no fishing; southern sanctuary closed to all; zoning under review (2026–30 plan); guide: Fly Fish Cape Town (Graeme Field, undated listing) | [18.03,-33.09] | E | [Wikipedia](https://en.wikipedia.org/wiki/Langebaan_Lagoon); [GN 7558](https://www.gov.za/sites/default/files/gcis_document/202606/54783gon7558.pdf); [sa-venues](https://www.sa-venues.com/things-to-do/westerncape/fly-fish-cape-town/) |
| de_mond | De Mond (Heuningnes estuary) | estuary flats, surf | dusky_kob, white_steenbras, garrick, elf, spotted_grunter | `GGGGTTTTGGGG` i | east of Agulhas: kob 1 @ 60 cm; **no angling 17:00–07:30**; gates 07:30–16:00; no bait collecting | [20.11,-34.71] | E | [CapeNature De Mond](https://capenature.co.za/uploads/files/Cape-Nature-De-Mond-V1-08.04.24.pdf) |
| klein_river | Klein River lagoon (Stanford) | lagoon | spotted_grunter, garrick | `GGGGTTTTGGPP` i | DFFE permit required (the Flyloops "no permit" claim is wrong); mouth opens and closes | [19.348579,-34.417203] | V | [Flyloops](https://flyloops.net/venue/klein-river-lagoon-stanford) |
| cape_offshore | Cape Point / False Bay offshore | bluewater | yellowtail, yellowfin_tuna | `GGPPPTTTGPPP` i | charter (no fly operator verified); yellowtail Sep–Apr | [18.50,-34.36] | E | FOSAF offshore |

<!-- C1 waters, southern Africa outside ZA. Part 1: conventions, 13.4 Lesotho, 13.5 eSwatini, 13.6 Namibia -->

**Conventions for 13.4–13.12 (read with Part C and E1/E3.1)**
- Table A per country = E3.1 format, same columns and order. Load each row into `Water` (`p`, `pPrecision`, `months`, `monthsEvidence`, `access`, `sources`). Bold rows are region keys from E2.
- Table B per country = the rest of each `Water`: `desc`, flies, tackle, `operatorIds`, `hazardIds`, `regulationIds`, `status`, `flags`. Join on `id`.
- `months (ev)`: Part C codes; `s` = sourced season statement, `i` = inferred (show "Inferred" pill). `X` = legal, operator or ethical closure; the reason is in the access cell.
- Precision: `R F V T E tbd` as in E1. Coordinates sourced from `coordinates_and_sa_gaps.md` where it has a point; every other point is the research note's own estimate (`E`, dashed ring, verify in §4.6).
- Flags (Part C `Water.flags` / `Regulation.flags`): `unverified`, `aggregator`, `old-source` (source before 2023), `conflict`. FishingWorldGuide (FWG) and BaitYourHook (BYH) are aggregators.
- Rows with id `*_unsourced`: **do not load as `Water`**. Put the names in the region (or country) card under "Not yet covered". No pin.
- Rows marked "patch to E3.1": change the E3.1 row; do not create a second record.
- Operator ids (`op_*`), hazard ids (`hz_*`) and regulation ids (`{iso2}_*`) are proposed keys for Parts J, I and H. The operator table under each country gives their `Operator` rows. Reuse an id once it has been defined.
- Species keys not in E3.1 are listed in each Table B. Part F must define them (or map them); STOP (B13) if a key has no Part F entry at build time.

**Shared tackle box `tackle_tiger`** (inferred; synthesised by researchers from FOSAF, Nxamaseri and Aardvark; flag `inferred`)

| Item | Value |
|---|---|
| Rod | 8–9 wt |
| Lines | extra-fast sinking and intermediate |
| Bite tippet | 20 lb wire, about 10 cm |
| Flies | Clouser, Deceiver, Zonker, SF Minnow, Whistler, #2–2/0 |
| Source | [FOSAF tigerfish](https://fosaf.co.za/guide-tigerfish.php); [Nxamaseri package](https://www.south-african-lodges.com/lodges/five-day-tiger-fishing-okavango-delta/); [Aardvark when to go](https://www.aardvarkmcleod.com/in-pursuit-of-african-tigers-a-short-summary-of-when-to-go/) |

**Shared hazards (Part I rows)**

| id | kind | severity | text (user-facing) | source | flags |
|---|---|---|---|---|---|
| hz_croc_hippo | wildlife | warn | Hippos and crocodiles in nearly all waters. Do not wade. Take care when releasing fish. | [Zambia Tourism](https://www.zambiatourism.com/holidays/fishing/); [SI, Mar 2026](https://www.si.com/onsi/fishing/destinations/a-fly-angler-s-trip-to-the-okavango-river) | source covers Zambia and the Okavango; applied elsewhere by inference where marked |
| hz_malaria | health | info | Malaria area. Prophylaxis advised. | Zambia Tourism | as above |
| hz_tsetse | health | info | Tsetse flies. | Zambia Tourism | — |
| hz_sun_boat | health | info | No shade on boats. About 6 °C at dawn to 30 °C+ at midday. Sun gloves advised. | [Pelagic Gear, Apr 2026](https://za.pelagicgear.com/blogs/news/upper-zambezi-tigerfish-2026) | — |
| hz_dangerous_game | wildlife | warn | National park with dangerous game. Fish only from the bank or a guided boat, under park rules. | none (researcher inference) | `unverified` |

---

### 13.4 Lesotho

Build: phase 2 (`LS` status `phase2`). Region `ls_highlands`. Bokong is the only well-sourced water; every other row is aggregator-only. Hidden under `--phase=1`.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **ls_highlands** |||||||||
| bokong | Bokong River, Makhangoa Community Camp (lower Bokong above Katse Dam, ~2,200 m) | river | yf_smallmouth, yf_largemouth, brown_trout, rainbow_trout | `PPGGXXXXUUGP` i | camp holds exclusive access under a Fishery Management Plan; fly only, strict C&R, rotating beats; licence and community levies included in the package; max 8 rods, 1 guide per 3 anglers, 4x4 to the water; transfers from Katse not included. Seasons 2026/27: yellowfish 15 Nov 2026–10 Mar 2027, autumn trout 10 Mar–1 May 2027; 2027/28: 20 Nov 2027–10 Mar 2028, trout to 1 May 2028. `X` May–Aug = camp closed (FWG also gives a trout closure 1 May–31 Aug, agg). `U` Sep–Oct = no camp operation. Nov early season can run high (W); Dec cold water can push fish back to the dam. Older listing: "Prime River Season" 1 Nov–31 Mar (old). USD pp sharing 2026/27: yellowfish 5/7/10 nights $3,490/$4,750/$6,720; trout $2,620/$3,565/$5,040. Visitor fee into a community fund, amount not stated (2019) | [28.4831,-29.3253] | F (Bokung stream point near the Katse inflow; camp not sourced. Old estimate [28.45,-29.15] is ~20 km N: drop it) | [Aardvark availability](https://www.aardvarkmcleod.com/lesotho-makhangoa-community-camp-availability/); [Aardvark older page](https://aardvarkmcleod.com/lesotho-makangoa-yellowfish-fishing); [Aardvark 2026 review](https://www.aardvarkmcleod.com/south-africa-lesotho-trout-yellowfish-season-review/); [Fly Fisherman 2019](https://www.flyfisherman.com/editorial/africas-highlands-sight-fishing-in-the-tiny-kingdom-of-lesotho/364179); [The Mission 2014](https://themissionflymag.com/fishing-for-yellowfish-in-lesotho/); [FWG Lesotho](https://www.fishingworldguide.com/en/blog/fishing-in-lesotho); [Frontiers](https://www.frontierstravel.com/makhangoa-community-camp-lesotho); [GeoNames Bokong](https://www.geonames.org/search.html?q=Bokong&country=LS) |
| motsoele_camp | Motsoele Mobile Camp, upper Bokong (~14 km upriver of Makhangoa) | river | not stated (show bokong species, flagged) | `UUGGUUUUUUUU` i | new fly camp, open Mar–Apr; free for guests staying 4+ nights at Makhangoa | — | tbd | Aardvark availability |
| katse_dam | Katse Dam (Malibamatso/Bokong impoundment) | reservoir | rainbow_trout (stocked; agg) | `UUUUUUUUUUUU` | LHDA permit under the LHWP (Reservoirs) Fishing Regulations: M100 for 2 weeks, M200 for a month, from the LHDA office; 4 fish/day per household; nets restricted; commercial fishing prohibited. The source covers local subsistence fishers; it does not say the same permit applies to visiting anglers. SanLei Premium Trout runs cage farming on the dam. Agg: float tube, kickboat or drift boat; Motebong Lodge for stillwater permits and trips. Motebong (undated): dams open all year, 4 fish/day | [28.5061,-29.3369] | F (dam) | [GroundUp/EWN, Apr 2025](https://www.ewn.co.za/2025/04/22/fight-over-fish-in-lesotho-s-katse-dam); FWG; [Motebong](https://motebong.com/news/licensed-fishing); [Wikipedia Katse Dam](https://en.wikipedia.org/wiki/Katse_Dam) |
| maletsunyane | Maletsunyane River below the Semonkong falls | river | brown_trout, rainbow_trout | `UUUUXXXXUUUU` i | steep hike or pony; Semonkong Lodge guided packages. `X` = trout closed season May–Aug (agg/operator; unverified) | [28.05,-29.85] | E | FWG; [Semonkong Lodge](https://semonkonglodge.com/?p=1487) (not fetched) |
| malibamatso | Malibamatso River (Oxbow, Lejone) | river | rainbow_trout, yellowfish (lower river; species not stated) | `UUUUXXXXUUUU` i | private lodge stretches. `X` as maletsunyane | [28.62,-28.75] | E (Oxbow) | FWG |
| tsoelikane | Tsoelikane River (Sehlabathebe NP, above 2,400 m) | stream | brown_trout, rainbow_trout | `UUUUXXXXUUUU` i | 4WD plus hiking. `X` as maletsunyane | [29.10,-29.88] | E | FWG |
| ls_unsourced | Not yet covered: Tsehlanyane NP, Mohale Dam, Sani Pass top / Mokhotlong, Senqu (Orange) headwaters, Tsoelike River | — | — | `UUUUUUUUUUUU` | no current source found (Tsehlanyane: possibly an older or minor beat) | — | tbd | (gap) |

**Table B**

| id | desc (facts for the card) | flies (sizes) | tackle | operatorIds | hazardIds | regulationIds | status · flags |
|---|---|---|---|---|---|---|---|
| bokong | Freestone highland river feeding Katse. Prime season is "almost exclusively" dry-fly sight fishing for yellowfish. Wild browns sparse (about one fish per mile or two) but some very large (24 in landed, 2019). 2025/26 called a "landmark" season: yellowfish over 60 cm from Nov to close, trophy browns; flows high early, "skinny" late. Yellowfish run upstream before spawning Jan–Feb; drop back in Mar as the watershed cools, when trout get harder to find (old) | Sourced: dry flies; dry-dropper; sight nymphing; small nymphs, a small tadpole imitation, a "biggish" crab, hoppers abundant (2014, old). Sizes inferred, NOT sourced for LS: hoppers and attractor dries #10–14, small tungsten nymphs #14–18, crab or tadpole #8–10 | 6 wt (2014, old). Tippet 3X–5X (agg). Inferred: 4–6 wt, floating line, 4X–5X | op_makhangoa_camp, op_aardvark_mcleod, op_frontiers, op_tourette_fishing, op_african_waters | hz_ls_river_rise, hz_ls_mountain | ls_bokong_fmp | active · `conflict` (operator: Tourette leased rights 2019; FWG 2026 names African Waters), `old-source` |
| motsoele_camp | Mobile fly camp on the upper Bokong, Mar–Apr (autumn trout window) | as bokong | as bokong | op_motsoele_camp, op_aardvark_mcleod | hz_ls_river_rise, hz_ls_mountain | ls_bokong_fmp | active · species not stated |
| katse_dam | Large reservoir governed by the LHDA. Cage trout farm on the dam | — | agg: float tube, kickboat, drift boat | op_lhda, op_motebong_lodge | hz_ls_katse_enforcement | ls_lhda_reservoir_permit, ls_motebong_licence | unverified · `aggregator` (stocking, craft, Motebong) |
| maletsunyane | Trout below the falls; steep access | — | — | op_semonkong_lodge | hz_ls_mountain | ls_trout_closed_season | unverified · `aggregator` |
| malibamatso | Rainbows, yellowfish lower down; private lodge water | — | — | — | — | ls_trout_closed_season | unverified · `aggregator` |
| tsoelikane | Wild browns and rainbows above 2,400 m | — | — | — | hz_ls_mountain | ls_trout_closed_season | unverified · `aggregator` |

**Closed seasons and key rules (Part H rows)**
- `ls_bokong_fmp`: Bokong is exclusive to the camp under a Fishery Management Plan; fly only, strict C&R, beat rotation; licence and levies are in the package. Gate bokong and motsoele_camp by the camp seasons above, not by national rules. Confidence medium (operator). [Aardvark older page](https://aardvarkmcleod.com/lesotho-makangoa-yellowfish-fishing); [Aardvark availability](https://www.aardvarkmcleod.com/lesotho-makhangoa-community-camp-availability/)
- `ls_lhda_reservoir_permit`: Katse; LHWP (Reservoirs) Fishing Regulations; M100/2 weeks, M200/month; 4 fish/day per household; nets restricted; no commercial fishing. Visitor applicability unconfirmed. Confidence medium. [GroundUp/EWN 2025](https://www.ewn.co.za/2025/04/22/fight-over-fish-in-lesotho-s-katse-dam)
- `ls_motebong_licence` (`unverified`, undated operator page): M50/month or M200/year, sold at the lodge, valid on rivers and dams nationwide. River closed seasons: trout May–Aug, yellowfish Nov–Jan. Dams stay open; 4 fish/day on dams. Issuing ministry not stated. **`conflict`**: the Nov–Jan yellowfish closure clashes with Bokong's 15 Nov–10 Mar prime yellowfish season; do not apply it to bokong; show the conflict pill. [Motebong](https://motebong.com/news/licensed-fishing)
- `ls_trout_closed_season` (`aggregator`, `conflict`): FWG body text: trout closed 1 May–31 Aug, open Sep–Apr; the same page's metadata says Sep–May; an earlier FWG reading (3 Jun 2026) gave Jun–Aug, LSL 50–100, bag 5–10/day. No national licence: site permits (lodge, community or local authority) LSL 50–240/day; ask the chief's permission in remote areas; fly only on most rivers; barbless. Legal basis: 1951 regulations (`old-source`); official fee unknown. Confidence low. [FWG Lesotho](https://www.fishingworldguide.com/en/blog/fishing-in-lesotho)
- Not fetched, possible cross-check: [FOSAF East Free State & Lesotho report](https://fosaf.co.za/report-free-state-lesotho.php).

**Operators (Part J rows)**

| id | name | kind | url / contact | status | note |
|---|---|---|---|---|---|
| op_makhangoa_camp | Makhangoa Community Camp | camp | [Aardvark availability](https://www.aardvarkmcleod.com/lesotho-makhangoa-community-camp-availability/) | active | staff from a local village of 16 families (2019) |
| op_motsoele_camp | Motsoele Mobile Camp | camp | Aardvark availability | active | Mar–Apr only |
| op_aardvark_mcleod | Aardvark McLeod | agent | [aardvarkmcleod.com](https://www.aardvarkmcleod.com/fishing-in-africa/); Charlotte Chilcott, Alex Jardine, +44 (0)1980 847389 | active | does not name the in-country operator; reused in NA, ZW, ZM |
| op_frontiers | Frontiers | agent | [Frontiers](https://www.frontierstravel.com/makhangoa-community-camp-lesotho) | active | — |
| op_tourette_fishing | Tourette Fishing | guide | [Fly Fisherman 2019](https://www.flyfisherman.com/editorial/africas-highlands-sight-fishing-in-the-tiny-kingdom-of-lesotho/364179) | unverified | leased the Bokong rights in 2019 (head guide then Johann Du Preez); probably still the operator, but its site could not be retrieved |
| op_african_waters | African Waters | guide | [The Mission 2014](https://themissionflymag.com/fishing-for-yellowfish-in-lesotho/) | unverified | built a lower-Bokong camp in Dec 2013; FWG 2026 attribution looks stale |
| op_motebong_lodge | Motebong Lodge | lodge | [Motebong](https://motebong.com/news/licensed-fishing) | unverified | sells a licence; Katse trips (agg) |
| op_semonkong_lodge | Semonkong Lodge | lodge | [Semonkong Lodge](https://semonkonglodge.com/?p=1487) | unverified | not fetched |
| op_lhda | Lesotho Highlands Development Authority | authority | GroundUp/EWN 2025 | active | Katse permits |

**Hazards (Part I rows)**

| id | kind | severity | text | source | flags |
|---|---|---|---|---|---|
| hz_ls_river_rise | water | info | Storms can raise the river about 6 ft overnight. It usually clears to fishable within 12–24 hours. | Fly Fisherman 2019 | `old-source` |
| hz_ls_mountain | access | info | Mountain weather. A high fitness level is needed. | Aardvark older page | — |
| hz_ls_katse_enforcement | security | info | Reports of harsh LHDA enforcement against villagers, and fights over fish heads in 2023. | GroundUp/EWN 2025 | — |

---

### 13.5 eSwatini

Build: info only (`SZ` status `info`, phase 3). No `SZ` region in E2. The only fly water, Royal Jozini, stays in E3.1 under `za_jozini` with country tag `SZ`; patch it, do not duplicate it.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **za_jozini** (patch to E3.1) |||||||||
| royal_jozini | Royal Jozini (Pongolapoort/Jozini Dam, eSwatini side, Shiselweni Region) | reservoir | tigerfish; **add** sharptooth_catfish (listed as "barbel"), bream | keep `TTTTGGGPPGTT` i | keep E3.1 text; append: summer rains can affect Jozini clarity | keep [31.90,-27.30] | E | [BYH tigerfish fly offers](https://www.baityourhook.com/fly-fishing-offers-for-tigerfish); [BYH listing 2443](https://www.baityourhook.com/listing/2443); [FOSAF tigerfish](https://fosaf.co.za/guide-tigerfish.php) |
| **country card only** |||||||||
| sz_unsourced | Not yet covered: Maguga Dam (estimate [31.25,-26.08]), Malolotja trout, Hawane Dam, Mnjoli Dam | — | — | `UUUUUUUUUUUU` | no fly fishing source, permits, fees or named operators found | — | tbd | (gap); [FWG eSwatini](https://www.fishingworldguide.com/en/blog/fishing-in-eswatini) not fetched |

Country card text (`aggregator`, page undated, © 2026): about 160 sq miles of open water in many small dams, no natural lakes. Tigerfish in "all the sizeable rivers and some dams"; bass in many small dams; carp widespread; sharptooth catfish. Fly fishing recommended for tigerfish in clear water, with a steel trace. Crocodiles in dams. [BYH eSwatini](https://www.baityourhook.com/fishing-in-eswatini)

**Table B**

| id | desc | flies (sizes) | tackle | operatorIds | hazardIds | regulationIds | status · flags |
|---|---|---|---|---|---|---|---|
| royal_jozini | Only concrete eSwatini tigerfish listing | `tackle_tiger` (inferred) | steel trace (BYH, country-level) | op_royal_jozini | hz_croc_hippo (BYH: crocodiles in dams) | sz_rules_unverified | unverified · `aggregator` |

**Closed seasons and key rules**
- `sz_rules_unverified`: no official data (no ENTC/Malolotja or Big Game Parks fishing rules found). Show "Rules not yet verified. Contact the local authority or lodge." Confidence none. `aggregator`. Source: research gap.
- Jozini harvest: E3.1 already says treat as C&R.

**Operators**

| id | name | kind | url | status | note |
|---|---|---|---|---|---|
| op_royal_jozini | Royal Jozini | lodge | [BYH listing 2443](https://www.baityourhook.com/listing/2443) | unverified | aggregator listing only |

---

### 13.6 Namibia (inland)

Build: phase 2 (`NA` status `phase2`). Regions `na_zambezi`, `na_kavango`, `na_central` (the saltwater `na_coast` is out of scope here). Statutory Zambezi/Chobe closure 1 Dec–28 Feb. Rod, line and fly specs: use `tackle_tiger`. Hidden under `--phase=1`.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **na_zambezi** |||||||||
| na_katima | Upper Zambezi at Katima Mulilo (incl. Mambova Rapids, the Caprivi reach) | river | tigerfish, yellowbelly_bream, catfish | `XXTTGPPPPPGX` i | `X` 1 Dec–28 Feb statutory (Zambezi and Chobe). Mar–Apr flood (T); May receding. MFMR permit from any MFMR office; national limits apply (see rules). Lodges: Zambezi Mubala Lodge and Camp; Caprivi Mutoya Lodge (river and lake; location in the Caprivi not stated; agg) | [24.27,-17.50] | E (town) | [Gondwana 2021](https://gondwana-collection.com/blog/the-best-fishing-spots-in-namibia); [NACSO 2017](https://nacso.org.na/news/2017/01/government-gazette-review-on-inland-fisheries); [FOSAF tigerfish](https://fosaf.co.za/guide-tigerfish.php); [BYH 1794](https://www.baityourhook.com/listing/1794) |
| na_impalila | Chobe rapids at Impalila Island | river | tigerfish | `XXTTGPPPPPGX` i | `X` statutory. Lodges via Aardvark: Chobe Savanna Lodge, Ichingo Chobe River Lodge, Kaza Safari Lodge (formerly Impalila Island Lodge) | [25.17,-17.78] | E | [Aardvark Africa](https://www.aardvarkmcleod.com/fishing-in-africa/); [Aardvark Ichingo](https://www.aardvarkmcleod.com/destination/ichingo-chobe-river-lodge-namibia/); [Aardvark Kaza](https://www.aardvarkmcleod.com/destination/kaza-safari-lodge-zambezi-chobe-namibia-tigerfish/); [Pelagic Gear 2026](https://za.pelagicgear.com/blogs/news/upper-zambezi-tigerfish-2026); FOSAF tigerfish |
| kasaya_channel | Kasaya (Kasai) Channel Fisheries Reserve, Impalila Conservancy (11 km channel near Kasane) | river | tigerfish | `XXTTGPPPPPGX` i | angling C&R only; no netting; daily fee to the conservancy (amount not given). `X` assumed under the Zambezi/Chobe closure (confirm) | — | tbd | NACSO 2017; FOSAF tigerfish |
| **na_kavango** |||||||||
| kavango_divundu | Kavango (Okavango) River at Divundu / Popa Falls | river | tigerfish (species not stated by the lodge sources) | `WWGGGPPPPPGW` i (E2 region string; no Kavango timing source) | no confirmed closed season: the 2016 Gazette closure does not name the Kavango. MFMR licence and national limits. Listed: Divava fishing on the Okavango; Mahangu Safari Lodge, Nunda River Lodge, Shametu River Lodge (fishing not verified) | [21.58,-18.11] | E | [Portfolio Divava](https://portfoliocollection.com/activities/namibia/divundu/divava-fishing-on-the-okavango-river/); [Expert Africa Mahangu](https://www.expertafrica.com/namibia/caprivi-strip/mahangu-safari-lodge); NACSO 2017 |
| **na_central** |||||||||
| von_bach | Von Bach Dam (south of Okahandja, ~60 km north of Windhoek) | reservoir | blue_kurper, largemouth_bass, yf_smallmouth, sharptooth_catfish (barbel), carp | `GGGGGTTTGGGG` i (E2 region string; no water timing source) | MFMR licence; dam permit details not fetched | [17.07,-22.00] | E | Gondwana 2021 |
| hardap | Hardap Dam (MEFT Hardap game park) | reservoir | bass, kurper (from the note's summary only) | `GGGGGTTTGGGG` i (E2) | inside a MEFT park; permit details not fetched | [17.85,-24.50] | E | [MEFT Hardap](https://www.meft.gov.na/national-parks/hardap-game-park/219/) (not fetched) |
| na_unsourced | Not yet covered: Kwando (Namushasha), Lake Liambezi | — | — | `UUUUUUUUUUUU` | no fly source; Kwando closed season unconfirmed | — | tbd | (gap) |

**Table B**

| id | desc | flies (sizes) | tackle | operatorIds | hazardIds | regulationIds | status · flags |
|---|---|---|---|---|---|---|---|
| na_katima | Tigerfish, yellow-belly bream and catfish on the upper Zambezi. Mutoya lists tigerfish, barbel, bream, tilapia, largemouth bass | `tackle_tiger` flies | `tackle_tiger` | op_zambezi_mubala, op_caprivi_mutoya, op_mfmr | hz_croc_hippo, hz_malaria (inferred for NA) | na_zambezi_chobe_closure, na_mfmr_inland_licence, na_inland_limits | active · `old-source` (Gondwana 2021); Mutoya `aggregator` |
| na_impalila | Chobe rapids at Impalila Island (FOSAF spot) | `tackle_tiger` | `tackle_tiger` | op_chobe_savanna, op_ichingo, op_kaza_safari_lodge, op_aardvark_mcleod | hz_croc_hippo, hz_malaria (inferred) | na_zambezi_chobe_closure, na_mfmr_inland_licence, na_inland_limits | active |
| kasaya_channel | 11 km channel fisheries reserve; C&R | `tackle_tiger` | `tackle_tiger` | op_impalila_conservancy | hz_croc_hippo (inferred) | na_kasaya_reserve, na_zambezi_chobe_closure, na_mfmr_inland_licence | active · fee unknown |
| kavango_divundu | Kavango below Popa Falls; lodge fishing details not verified | `tackle_tiger` | `tackle_tiger` | op_divava, op_mahangu, op_nunda, op_shametu | hz_croc_hippo, hz_malaria (inferred) | na_mfmr_inland_licence, na_inland_limits | unverified |
| von_bach | Central dam: kurper, bass, smallmouth yellowfish, barbel, carp | — | — | op_mfmr | — | na_mfmr_inland_licence, na_inland_limits | unverified · `old-source` |
| hardap | Dam inside the MEFT Hardap park | — | — | — | — | na_mfmr_inland_licence | unverified |

New species keys: yellowbelly_bream, catfish (generic), blue_kurper, kurper (generic), bass (generic, as E3.1).

**Closed seasons and key rules (Part H rows)**
- `na_zambezi_chobe_closure`: Zambezi and Chobe closed 1 Dec–28 Feb every year (Government Gazette 15 Dec 2016, Notices 296–298). Kavango not named; Kwando unconfirmed. `old-source` (statutory). [NACSO 2017](https://nacso.org.na/news/2017/01/government-gazette-review-on-inland-fisheries)
  - GN 118/2003 says seasons are "indicated by signs displayed by the relevant traditional authority or regional council"; no fixed dates in the regulations. App text: "Check regional council notices (usually Dec–Feb)." [GN 118/2003 (LAC)](https://www.lac.org.na/laws/annoREG/Inland%20Fisheries%20Resources%20Act%201%20of%202003-Regulations%202003-118.pdf)
  - Ad-hoc moratoria happen: 12 Dec 2006 to about 21 Feb 2007 (water quality) [New Era 2007](https://neweralive.na/zambezi-fishing-ban-lifted); the regional moratorium "usually comes into effect every December" and ends around early March, commercial focus, recreational effect not stated [New Era 2021](https://neweralive.na/?p=319347). Both `old-source`.
- `na_mfmr_inland_licence` (`old-source`): Inland Fisheries Resources Act 1 of 2003. Recreational licence N$14.20/month (Namibians and permanent residents), N$28.40/month (others); valid one month; carry it while fishing. Charter boat N$50/yr; competition N$200. Buy at any MFMR office (Gondwana 2021). MFMR's angling page covers marine rules only; +264-61-205 3911, MFMRenquiries@mfmr.gov.na. A 2017 NamibLII consolidation may include later amendments (not reviewed). [GN 118/2003 (LAC)](https://www.lac.org.na/laws/annoREG/Inland%20Fisheries%20Resources%20Act%201%20of%202003-Regulations%202003-118.pdf); [MFMR angling](https://mfmr.gov.na/angling); [NamibLII](https://namiblii.org/akn/na/act/gn/2003/118/eng@2017-11-15/source)
- `na_inland_limits` (`old-source`): 10 fish/day of any species, at most 2 tigerfish/day; tigerfish minimum 30 cm; at most 2 rods with 2 hooks per line. Monofilament nets banned nationally. Same sources; NACSO 2017.
- `na_kasaya_reserve`: Kasaya Channel Fisheries Reserve: no netting, angling C&R, daily conservancy fee (amount unknown). NACSO 2017. A Zambezi River System fisheries reserve declaration exists ([LEAP](https://leap.unep.org/en/countries/na/national-legislation/declaration-zambezi-river-system-fisheries-reserve-terms-section), not fetched).

**Operators**

| id | name | kind | url | status | note |
|---|---|---|---|---|---|
| op_zambezi_mubala | Zambezi Mubala Lodge and Camp | lodge | Gondwana 2021 | unverified | `old-source` |
| op_caprivi_mutoya | Caprivi Mutoya Lodge | lodge | [BYH 1794](https://www.baityourhook.com/listing/1794) | unverified | `aggregator` |
| op_chobe_savanna | Chobe Savanna Lodge | lodge | Aardvark Africa | active | — |
| op_ichingo | Ichingo Chobe River Lodge | lodge | [Aardvark Ichingo](https://www.aardvarkmcleod.com/destination/ichingo-chobe-river-lodge-namibia/) | active | also cited by Pelagic 2026 |
| op_kaza_safari_lodge | Kaza Safari Lodge (formerly Impalila Island Lodge) | lodge | [Aardvark Kaza](https://www.aardvarkmcleod.com/destination/kaza-safari-lodge-zambezi-chobe-namibia-tigerfish/) | active | — |
| op_impalila_conservancy | Impalila Conservancy | authority | NACSO 2017 | active | collects the Kasaya fee |
| op_divava | Divava (fishing on the Okavango) | lodge | [Portfolio Divava](https://portfoliocollection.com/activities/namibia/divundu/divava-fishing-on-the-okavango-river/) | unverified | — |
| op_mahangu | Mahangu Safari Lodge | lodge | [Expert Africa](https://www.expertafrica.com/namibia/caprivi-strip/mahangu-safari-lodge) | unverified | fishing not verified |
| op_nunda | Nunda River Lodge | lodge | Expert Africa | unverified | fishing not verified |
| op_shametu | Shametu River Lodge | lodge | Expert Africa | unverified | fishing not verified |
| op_mfmr | Ministry of Fisheries and Marine Resources | authority | [MFMR](https://mfmr.gov.na/angling); +264-61-205 3911 | active | inland licences at any office |

<!-- C1 waters, southern Africa outside ZA. Part 2: 13.7 Botswana, 13.8 Zimbabwe. Conventions, tackle_tiger and shared hazards are in part 1 -->

---

### 13.7 Botswana

Build: phase 2 (`BW` status `phase2`). Regions `bw_panhandle`, `bw_chobe`. Closed 1 Jan–end Feb by statute (`X`, sourced, on every row). Statutory C&R and single rod outside parks and private waters. Hidden under `--phase=1`.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **bw_panhandle** |||||||||
| nxamaseri | Nxamaseri Island Lodge (Okavango Panhandle) | river | tigerfish, nembwe, thinface_largemouth, sharptooth_catfish (barbel) | `XXGTTGGPPPPG` i | `X` Jan–Feb statutory. DWNP licence plus lodge letter. Transfer via Shakawe airstrip, charter from Maun. Lodge run by Desert & Delta. Lodge seasons: tigerfish and barbel Mar–Apr and Aug–Dec; barbel run peaks late Aug–early Nov (starts mid-Aug, full swing around Nov as floodwaters rise; tigerfish gather with it); bream best Apr–Aug. Apr–May `T`: lodge lists Mar–Apr as a tiger window, FOSAF calls Apr–May poor (floods). Dec good/wd. 2026: from US$8,200 pp sharing (Jun–Oct), from US$6,400 (Apr–May, Nov–Dec) | [21.9722,-18.5789] | V (village; airstrip [22.0697,-18.5992]; lodge itself not sourced) | [Nxamaseri package](https://www.south-african-lodges.com/lodges/five-day-tiger-fishing-okavango-delta/); [Desert & Delta, Aug 2024](https://desertdelta.com/?p=4319); [SI, Mar 2026](https://www.si.com/onsi/fishing/destinations/a-fly-angler-s-trip-to-the-okavango-river); [FOSAF tigerfish](https://fosaf.co.za/guide-tigerfish.php); [GeoNames Nxamaseri](https://www.geonames.org/search.html?q=Nxamaseri&country=BW) |
| guma_lagoon | Guma Lagoon Camp (Etsha 13) | lagoon | tigerfish, nembwe, african_pike, sharptooth_catfish, blunttooth_catfish, redbreast_tilapia, threespot_tilapia, greenhead_tilapia, purple_largemouth | `XXGTTGGPPPPG` i | camp says fishable all year, but Jan–Feb is legally closed (`X`). About 280 km from Maun; 4x4 only, ~45 min of thick sand from Etsha 13 village; fuel at Gumare and Etsha 6. Guided only; no private boats; fly limited to 2 per boat; camp "encourages" C&R (statutory C&R applies). Tigerfish record 7.2 kg on fly | [22.37,-18.96] | E (GeoNames: no result) | [namibweb Guma Lagoon](https://namibweb.com/guma-lagoon-camp.htm) |
| shakawe_lodges | Other Panhandle lodges: Drotsky's Cabins (Shakawe), Shakawe Lodge, Nguma Island Lodge, Xaro, Lawdons Lodge | river | tigerfish (Panhandle; lodge specifics not fetched) | `XXGTTGGPPPPG` i | `X` Jan–Feb statutory. DWNP licence plus lodge letter. Fishing details not fetched | [21.84,-18.36] | E (Shakawe) | [namibweb Drotsky's](https://namibweb.com/drotskyscabins.htm); [namibweb Nguma](https://namibweb.com/ngumalodge.htm); [Portfolio Lawdons](https://portfoliocollection.com/accommodation/botswana/okavango-panhandle/lawdons-lodge/) |
| **bw_chobe** |||||||||
| kasane_chobe | Chobe River at Kasane (Botswana bank) | river | tigerfish | `XXTTGPPPPPGG` i (E2 region string) | `X` Jan–Feb statutory; DWNP licence. The Fish Protection Regulations do not apply inside national parks: Chobe NP waters follow park rules (not found). FOSAF's Chobe rapids at Impalila and the Kasai Channel are on the Namibian side (13.6: na_impalila, kasaya_channel). Sandpiper Villas Chobe listed (agg) | [25.15,-17.80] | E (town) | FOSAF tigerfish; [BYH 1491](https://www.baityourhook.com/listing/1491) |
| bw_unsourced | Not yet covered: Linyanti (estimate [23.9,-18.2]) | — | — | `UUUUUUUUUUUU` | no fishing source; many Linyanti concessions are photographic; fishing policy unknown | — | tbd | (gap) |

**Table B**

| id | desc | flies (sizes) | tackle | operatorIds | hazardIds | regulationIds | status · flags |
|---|---|---|---|---|---|---|---|
| nxamaseri | Panhandle lodge reached by air. Swing the fly down and across channel confluences toward drop-offs | Lodge: black-and-red Clouser Minnow, SF Minnow, Zonker, #1–#4, dark colours. SI 2026: large gaudy streamers | Lodge: 7–9 wt; 100–150 m backing; extra-fast sinking line (12–18 cm/s); Rio Wire Bite 20 lb. SI 2026: 9 wt, sinking line, 40 lb leader plus wire | op_nxamaseri, op_desert_delta, op_guide_kapinga, op_dwnp | hz_croc_hippo (SI: crocodiles during release), hz_malaria (inferred) | bw_fish_protection_2016, bw_dwnp_licence | active |
| guma_lagoon | Lagoon camp with mixed bream, pike and catfish; camp lists "barbel" and sharptooth catfish separately (map barbel to sharptooth_catfish unless Part F says otherwise) | see Panhandle box below | Panhandle box | op_guma_lagoon, op_dwnp | hz_croc_hippo, hz_malaria (inferred), hz_bw_guma_sand | bw_fish_protection_2016, bw_dwnp_licence | active · `conflict` (camp "all year" vs statutory Jan–Feb closure) |
| shakawe_lodges | Shakawe-area lodges; fishing specifics not fetched | Panhandle box | Panhandle box | op_drotskys, op_shakawe_lodge, op_nguma_island, op_xaro, op_lawdons, op_dwnp | hz_croc_hippo, hz_malaria (inferred) | bw_fish_protection_2016, bw_dwnp_licence | unverified |
| kasane_chobe | Chobe at Kasane | `tackle_tiger` | `tackle_tiger` | op_sandpiper_villas, op_dwnp | hz_croc_hippo, hz_malaria (inferred) | bw_fish_protection_2016, bw_dwnp_licence | unverified · `aggregator` (lodge) |

**Panhandle box (all `bw_panhandle` rows; FOSAF)**: Aug–Nov best; Apr–May poor (floods); catfish run can start late Sep, Oct–Nov most productive; Delta access via Maun. Pink bream (pink happy): Rabbits and small Clousers. Thinface largemouth: #6 minnow patterns (Peacock Zulu, Marabou and Copper). Nembwe: bulky Deceivers fished tight under mud banks and reeds. Catfish run: bulky dark flies (Half Chicken, Woolly Bugger) on an 8 wt. Backwater species (tilapia, pike, bream): 5/6 wt. Tigerfish: Nxamaseri box above. [FOSAF tigerfish](https://fosaf.co.za/guide-tigerfish.php)

New species keys: nembwe, thinface_largemouth, pink_happy, african_pike (Part F: *Hepsetus cuvieri*), blunttooth_catfish, redbreast_tilapia, threespot_tilapia, greenhead_tilapia, purple_largemouth.

**Closed seasons and key rules (Part H rows)**
- `bw_fish_protection_2016` (confidence high): Fish Protection Regulations 2016 (SI 16 of 2016, 19 Feb 2016). Open season 1 Mar–31 Dec; fishing 1 Jan–end Feb is an offence (reg. 12). Recreational fishing is catch-and-release (reg. 16(4)(a)) with a single rod, line or hook (16(4)(b)). The regulations do not apply inside game reserves and national parks (reg. 3) or to private waters (16(3)). This settles the "bream retention unverified" gap: C&R outside parks and private waters. [Botswana Laws](https://botswanalaws.com/consolidated-statutes/subsidiary-legislation/fish-protection-subsidiary-legislation); [LEAP SI 16/2016](https://leap.unep.org/en/countries/bw/national-legislation/fish-protection-regulations-2016-si-no-16-2016)
- `bw_dwnp_licence` (confidence high): DWNP recreational licence; applicants 18+ (Omang or passport copy); any DWNP office, about 2 hours, not online; lodge letter for lodge waters; Water Utilities Corporation permit for dams; fee in Schedule 2 (not published). DWNP Moedi House, Gaborone; +267 3971405; dwnp@gov.bw. [gov.bw](https://www.gov.bw/tourism/recreational-fishing-licence). Nxamaseri confirms the Jan–Feb closure ([Nxamaseri package](https://www.south-african-lodges.com/lodges/five-day-tiger-fishing-okavango-delta/)).
- Bag limits beyond C&R: not stated.

**Operators**

| id | name | kind | url | status | note |
|---|---|---|---|---|---|
| op_nxamaseri | Nxamaseri Island Lodge | lodge | [Nxamaseri package](https://www.south-african-lodges.com/lodges/five-day-tiger-fishing-okavango-delta/) | active | 2026 prices |
| op_desert_delta | Desert & Delta | lodge | [Desert & Delta](https://desertdelta.com/?p=4319) | active | runs Nxamaseri |
| op_guide_kapinga | Adam Kapinga (guide) | guide | [SI 2026](https://www.si.com/onsi/fishing/destinations/a-fly-angler-s-trip-to-the-okavango-river) | unverified | named in a magazine report |
| op_guma_lagoon | Guma Lagoon Camp | camp | [namibweb](https://namibweb.com/guma-lagoon-camp.htm) | active | guided only |
| op_drotskys | Drotsky's Cabins | lodge | [namibweb](https://namibweb.com/drotskyscabins.htm) | unverified | fishing not fetched |
| op_shakawe_lodge | Shakawe Lodge | lodge | namibweb | unverified | — |
| op_nguma_island | Nguma Island Lodge | lodge | [namibweb](https://namibweb.com/ngumalodge.htm) | unverified | — |
| op_xaro | Xaro | lodge | namibweb | unverified | fishing not fetched |
| op_lawdons | Lawdons Lodge | lodge | [Portfolio](https://portfoliocollection.com/accommodation/botswana/okavango-panhandle/lawdons-lodge/) | unverified | — |
| op_sandpiper_villas | Sandpiper Villas Chobe | lodge | [BYH 1491](https://www.baityourhook.com/listing/1491) | unverified | `aggregator` |
| op_dwnp | Department of Wildlife and National Parks | authority | [gov.bw](https://www.gov.bw/tourism/recreational-fishing-licence); +267 3971405 | active | licences |

**Hazards**

| id | kind | severity | text | source | flags |
|---|---|---|---|---|---|
| hz_bw_guma_sand | access | info | 4x4 only: about 45 minutes of thick sand from Etsha 13. Fuel at Gumare and Etsha 6. | namibweb Guma Lagoon | — |

---

### 13.8 Zimbabwe

Build: phase 2 (`ZW` status `phase2`). Regions `zw_nyanga`, `zw_kariba`, `zw_mana`. Nyanga trout season is in **conflict** (log in Part M). No statutory tigerfish closed season found (aggregator only). Hidden under `--phase=1`.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **zw_nyanga** |||||||||
| nyanga_rivers | Nyanga NP rivers: Kairezi (Gairezi), Mare, Nyamuziwa, Nyangombe, Pungwe | stream | rainbow_trout (stocked) | `WWGPPUUUUUGW` i (conflict) | park entrance includes the fishing licence for open waters. **Season conflict**: Nov to end May (zimfieldguide, undated) vs closed 1 Jul for breeding (trout breed 15 Jun–end Aug), reopened 1 Oct (Manica Post 2017, old); FWG "best May–Aug" (agg, likely wrong). String = conservative reading: Nov–Mar good, summer rain makes Dec–Feb `W`; Apr–May good to prime; Jun–Oct closed or uncertain (`U`). Verify with ZimParks. Park lodges at Rhodes, Mare and Udu dams and Pungwe Drift; camping by the Mare River and at Mtarazi; nearby Rhodes Nyanga Hotel, Troutbeck Inn, La Rochelle, Aberfoyle | [32.7251,-18.2869] | V (park HQ; river reaches not sourced) | [zimfieldguide Nyanga NP](https://zimfieldguide.com/manicaland/nyanga-national-park); [Manica Post, Feb 2017](https://www.manicapost.co.zw/?p=41757); [FWG Zimbabwe](https://www.fishingworldguide.com/en/blog/fishing-in-zimbabwe) |
| nyanga_dams | Nyanga NP dams: Mare, Udu (also bream), Rhodes | stillwater | rainbow_trout, bream (Udu) | `WWGPPUUUUUGW` i (conflict) | as nyanga_rivers; hatcheries near Purdon and Mare | [32.7251,-18.2869] | V (HQ) | zimfieldguide; [Herald](https://www.heraldonline.co.zw/reduced-tourist-inflows-affect-nyanga-trout-hatchery-business/) (not fetched) |
| gulliver_purdon | Lake Gulliver and Purdon Dam | stillwater | rainbow_trout, brown_trout, brook_trout | `WWGPPUUUUUGW` i (conflict) | separate US$20 licence (zimfieldguide); FWG: about US$20/day (agg). ZimParks restocks both and runs a trout tournament every October (revived 2012, old) | [32.7251,-18.2869] | V (HQ) | zimfieldguide; Manica Post 2017; FWG |
| troutbeck | Troutbeck Resort private trout waters (Gairezi River also named) | stillwater (type not stated) | trout | `WWGPPUUUUUGW` i (conflict) | private | [32.80,-18.21] | E | FWG |
| **zw_kariba** |||||||||
| kariba_lake | Lake Kariba, Zimbabwe shore (Kariba town, Matusadona, Ume/Sanyati) | lake | tigerfish, bream, vundu, humpback_largemouth (nkupe), cornish_jack, catfish | `WWTTGGGGPPPW` i | Jan–Feb rains (`W`); Mar–Apr floods, lake less affected (`T`); dry season Apr–Oct best, Sep–Oct prime (Giltedge 2024); Sep–Nov best sport window (Wild Zambezi, old); Nov heat; Dec `W`. Kariba International Tiger Fish Tournament (KITFT) every October. No statutory tigerfish closed season found (agg). Vundu protected, C&R only. Fees: see zw_zimparks_fees and zw_fwg_limits. About 5,580 km²; many houseboats | [28.80,-16.52] | E (Kariba town) | FWG Zimbabwe; [Wild Zambezi 2019](https://www.wildzambezi.com/articles/2019/09/06/fishing-the-zambezi-where-to-catch-the-action); [Giltedge, Dec 2024](https://giltedge.travel/2024/12/10/fishing-in-zimbabwe-guide/); [Aardvark Africa](https://www.aardvarkmcleod.com/fishing-in-africa/); [ZimParks 2023 rates](https://www.zimparks.org.zw/wp-content/uploads/2024/04/2023-ZIMPARKS-RATES-1.pdf) |
| vicfalls_deka | Middle Zambezi, Victoria Falls to Kariba (Kazungula, Victoria Falls, Deka Mouth) | river | tigerfish | `WWTTUUUGPPPG` i | Aardvark: Middle Zambezi good Aug–Dec; Sep–Nov best (Wild Zambezi, old); May–Jul no source (`U`); Jan–Apr from the Kariba reading. ZimParks applied VAT to Victoria Falls entry fees, Feb 2026 (title only) | — | tbd | [Aardvark when to go](https://www.aardvarkmcleod.com/in-pursuit-of-african-tigers-a-short-summary-of-when-to-go/) (2015, updated Nov 2023); Wild Zambezi 2019; [ATTA, Feb 2026](https://atta.travel/resource/zimparks-lifts-victoria-falls-entry-fees-as-vat-takes-effect.html) |
| **zw_mana** |||||||||
| mana_pools | Mana Pools / Lower Zambezi, Zimbabwe bank (Nyamepi) | river | tigerfish | `WWTTGGGGPPPW` i | Lower Zambezi best late Aug–mid Nov (Aardvark). National park with dangerous game: assume bank or guided-boat fishing under park rules (unverified); Mana-specific rules not found. Vundu C&R | [29.36,-15.73] | E (Nyamepi) | Wild Zambezi 2019; Aardvark when to go |
| chirundu_kanyemba | Lower Zambezi, Chirundu to Kanyemba | river | tigerfish | `WWTTGGGGPPPW` i | lodges listed below; rules not found | — | tbd | Wild Zambezi 2019 |
| **no E2 region** (hold: do not load until the owner adds a region or drops it) |||||||||
| lake_chivero | Lake Chivero (about 30 min from Harare) | lake | bass, bream, tilapia | `UUUUUUUUUUUU` | no rules or timing source | — | tbd | FWG |
| zw_unsourced | Not yet covered: Chimanimani (estimate [32.87,-19.80]) and Vumba (estimate [32.75,-19.10]) trout waters; Lake Mutirikwi/Kyle bass (estimate [31.00,-20.22]); Mana Pools fishing rules | — | — | `UUUUUUUUUUUU` | no rules, operators or sources found | — | tbd | (gap) |

**Table B**

| id | desc | flies (sizes) | tackle | operatorIds | hazardIds | regulationIds | status · flags |
|---|---|---|---|---|---|---|---|
| nyanga_rivers | Stocked rainbows in five park rivers | No Zimbabwe-sourced patterns. Unsourced suggestion (general African trout box): Woolly Bugger, Mrs Simpson, damsel nymph, Walker's Killer; no sizes | — | op_zimparks, op_rhodes_nyanga_hotel, op_troutbeck, op_la_rochelle, op_aberfoyle | — | zw_nyanga_trout_season, zw_nyanga_licence | unverified · `conflict`, `old-source`, `aggregator` |
| nyanga_dams | Park dams with rainbows; Udu also holds bream | as nyanga_rivers | — | op_zimparks | — | zw_nyanga_trout_season, zw_nyanga_licence | unverified · `conflict` |
| gulliver_purdon | The only Nyanga waters with browns and brook trout; restocked by ZimParks | as nyanga_rivers | — | op_zimparks | — | zw_nyanga_trout_season, zw_nyanga_licence | unverified · `conflict`, `old-source` |
| troutbeck | Resort with private trout water | as nyanga_rivers | — | op_troutbeck | — | zw_nyanga_trout_season | unverified · `aggregator` |
| kariba_lake | Late dry season brings stable levels and concentrated baitfish (Aardvark, Fothergill). KITFT every October | `tackle_tiger` | `tackle_tiger`; FWG: #8–9 rod, sinking lines; wire trace required (agg) | op_bumi_hills, op_musango, op_rhino_safari_camp, op_changa, op_caribbea_bay, op_spurwing, op_fins_fishing, op_fothergill, op_aardvark_mcleod, op_zimparks | hz_croc_hippo, hz_malaria (inferred for ZW) | zw_fwg_limits, zw_zimparks_fees, zw_vundu_cnr | active · `old-source`, `aggregator` (rules) |
| vicfalls_deka | Middle Zambezi lodges above Kariba | `tackle_tiger` | `tackle_tiger` | op_imbabala, op_zambezi_sands, op_chundu_island, op_vf_river_lodge, op_simwenge | hz_croc_hippo, hz_malaria (inferred) | zw_fwg_limits, zw_vundu_cnr | active · `old-source` |
| mana_pools | National park reach with dangerous game | `tackle_tiger` | `tackle_tiger` | op_zambezi_expeditions, op_chikwenya, op_chewore, op_tafika, op_shamashanga | hz_dangerous_game, hz_croc_hippo, hz_malaria (inferred) | zw_fwg_limits, zw_vundu_cnr | unverified · `old-source` |
| chirundu_kanyemba | Chirundu–Kanyemba lodges | `tackle_tiger` | `tackle_tiger` | op_tiger_safaris, op_jecha_point, op_chirundu_safari_lodge, op_river_god | hz_croc_hippo, hz_malaria (inferred) | zw_fwg_limits, zw_vundu_cnr | active · `old-source` |
| lake_chivero | Bass, bream and tilapia near Harare | — | — | — | — | — | unverified · `aggregator` |

New species keys: brook_trout, bream (generic), vundu, humpback_largemouth, cornish_jack, tilapia (generic).

**Closed seasons and key rules (Part H rows)**
- `zw_nyanga_trout_season` (`conflict`; confidence low): (a) open Nov to end May [zimfieldguide](https://zimfieldguide.com/manicaland/nyanga-national-park), undated; (b) closed 1 Jul, reopened 1 Oct; the October tournament fits this reading [Manica Post 2017](https://www.manicapost.co.zw/?p=41757), `old-source`; (c) FWG "best May–Aug", `aggregator`, likely wrong. Build with the conservative string; show the conflict pill; owner to confirm with ZimParks.
- `zw_nyanga_licence`: park entrance includes the fishing licence for open waters; Lake Gulliver and Purdon Dam need a separate US$20 licence (zimfieldguide, undated). FWG: about US$20/day (`aggregator`). The 2023 ZimParks rates list no Nyanga trout fee.
- `zw_zimparks_fees` (official, no validity dates): 2023 rates: Ume/Sanyati fishing included in the conservation fee of US$15 (Zimbabwean), US$20 (SADC), US$25 (international) per day; public fishing at ZimParks Gardens US$5/person/day; no Kariba sport-angling, Nyanga or boat fees listed. Tariff of Fees By-laws 2019 not fetched (`old-source`). [ZimParks 2023 rates](https://www.zimparks.org.zw/wp-content/uploads/2024/04/2023-ZIMPARKS-RATES-1.pdf); [LEAP by-laws 2019](https://leap.unep.org/en/countries/zw/national-legislation/parks-and-wildlife-management-authority-tariff-fees-laws-2019-si)
- `zw_fwg_limits` (`aggregator`, `unverified`): daily rod permit US$10–20; Kariba conservation fee US$10/day; bag 5 fish/day; 2 rods with 3 hooks each; wire traces required for tigerfish; tigerfishing allowed all year (no statutory closed season, unlike ZM and NA); Binga and Nyaminyami RDCs may also issue Kariba permits. Confirm with ZimParks. [FWG Zimbabwe](https://www.fishingworldguide.com/en/blog/fishing-in-zimbabwe)
- `zw_vundu_cnr` (`old-source`): vundu protected, C&R only; most Zambezi and Kariba sport fishing is C&R. [Wild Zambezi 2019](https://www.wildzambezi.com/articles/2019/09/06/fishing-the-zambezi-where-to-catch-the-action)

**Operators** (all from Wild Zambezi 2019 unless noted; status `unverified`, `old-source`, until re-checked)

| id | name | kind | url / source | status | note |
|---|---|---|---|---|---|
| op_zimparks | Zimbabwe Parks and Wildlife Management Authority | authority | [ZimParks 2023 rates](https://www.zimparks.org.zw/wp-content/uploads/2024/04/2023-ZIMPARKS-RATES-1.pdf) | active | Nyanga lodges (Rhodes, Mare, Udu, Pungwe Drift); restocks Gulliver and Purdon |
| op_rhodes_nyanga_hotel | Rhodes Nyanga Hotel | lodge | zimfieldguide | unverified | near the park |
| op_troutbeck | Troutbeck Inn / Troutbeck Resort | lodge | zimfieldguide; FWG | unverified | private trout waters (agg) |
| op_la_rochelle | La Rochelle | lodge | zimfieldguide | unverified | — |
| op_aberfoyle | Aberfoyle | lodge | zimfieldguide | unverified | — |
| op_bumi_hills | Bumi Hills | lodge | Wild Zambezi | unverified | Kariba |
| op_musango | Musango Island | lodge | Wild Zambezi | unverified | Kariba |
| op_rhino_safari_camp | Rhino Safari Camp | camp | Wild Zambezi | unverified | Kariba |
| op_changa | Changa Safari Camp | camp | Wild Zambezi | unverified | Kariba |
| op_caribbea_bay | Caribbea Bay | lodge | Wild Zambezi | unverified | Kariba |
| op_spurwing | Spurwing Island (Matusadona) | lodge | Wild Zambezi | unverified | fishing specialist |
| op_fins_fishing | Fin's Fishing Safaris | guide | Wild Zambezi | unverified | fishing specialist |
| op_fothergill | Fothergill (Kariba) | lodge | [Aardvark Africa](https://www.aardvarkmcleod.com/fishing-in-africa/) | active | via Aardvark |
| op_imbabala | Imbabala (Kazungula) | lodge | Wild Zambezi | unverified | Middle Zambezi |
| op_zambezi_sands | Zambezi Sands | lodge | Wild Zambezi | unverified | Middle Zambezi |
| op_chundu_island | Chundu Island | lodge | Wild Zambezi | unverified | Middle Zambezi |
| op_vf_river_lodge | Victoria Falls River Lodge | lodge | Wild Zambezi | unverified | Middle Zambezi |
| op_simwenge | Simwenge Fishing Lodge (near Deka Mouth) | lodge | Wild Zambezi | unverified | — |
| op_zambezi_expeditions | Zambezi Expeditions | camp | Wild Zambezi | unverified | Mana Pools |
| op_chikwenya | Chikwenya | camp | Wild Zambezi | unverified | Mana Pools |
| op_chewore | Chewore Lodge | lodge | Wild Zambezi | unverified | fishing specialist |
| op_tafika | Tafika | lodge | Wild Zambezi | unverified | fishing specialist |
| op_shamashanga | Shamashanga (Sapi) | lodge | Wild Zambezi | unverified | fishing specialist |
| op_tiger_safaris | Tiger Safaris | guide | Wild Zambezi | unverified | Chirundu–Kanyemba |
| op_jecha_point | Jecha Point | lodge | Wild Zambezi | unverified | Chirundu–Kanyemba |
| op_chirundu_safari_lodge | Chirundu Safari Lodge | lodge | Wild Zambezi | unverified | Chirundu–Kanyemba |
| op_river_god | River God Adventures | guide | Wild Zambezi | unverified | Chirundu–Kanyemba |

<!-- C1 waters, southern Africa outside ZA. Part 3: 13.9 Zambia, 13.10 Malawi. Conventions, tackle_tiger and shared hazards are in part 1 -->

---

### 13.9 Zambia

Build: phase 2 (`ZM` status `phase2`; `zm_tanganyika` is phase 3). Regions `zm_upper_zambezi`, `zm_lower_zambezi`, `zm_tanganyika`. National ban 1 Dec–28 Feb on the Zambezi, Kafue and other named waters: `X` on every row. Angling is C&R. Hidden under `--phase=1`.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **zm_upper_zambezi** |||||||||
| shackletons_mwandi | Upper Zambezi at Mwandi (Shackleton's Tigerfishing Lodge, 130 km of private water) | river | tigerfish | `XXWTGPPPGGGX` i | `X` 1 Dec–28 Feb national ban. Mar flood (`W`); floodplain drains Apr–May (`T` Apr); recession begins May, clear water May–Dec; Jun prime: baitfish leave the draining Barotse floodplain for the main channels, sight fishing on bait balls; Jul quality up, numbers down; catfish run Aug–Nov, mainly Sep and Nov; lowest water Sep–Oct; Sep–Nov for trophy fish. **Nov conflict**: Aardvark says Nov–Mar flood, fly "effectively closed"; Pelagic and Zambia Tourism run the season to Nov. Prime Jun–Jul slots sell out about 18 months ahead | [24.82,-17.52] | E (Mwandi) | [Pelagic Gear, Apr 2026](https://za.pelagicgear.com/blogs/news/upper-zambezi-tigerfish-2026); [Aardvark when to go](https://www.aardvarkmcleod.com/in-pursuit-of-african-tigers-a-short-summary-of-when-to-go/); [Zambia Monitor, Dec 2024](https://www.zambiamonitor.com/zambia-enforces-annual-fishing-ban-to-protect-aquatic-resources/); [Zambia Tourism](https://www.zambiatourism.com/holidays/fishing/) |
| mutemwa_sioma | Upper Zambezi at Sioma / Ngonye Falls and Sesheke (Mutemwa Lodge) | river | tigerfish, bream (big fish reported) | `XXWTGPPPGGGX` i | as shackletons_mwandi | [23.5683,-16.6502] | F (Ngonye/Sioma falls; Sioma village [23.5333,-16.6667]) | Pelagic Gear 2026; [GeoNames Sioma](https://www.geonames.org/search.html?q=Sioma&country=ZM); [FOSAF tigerfish](https://fosaf.co.za/guide-tigerfish.php) |
| sekoma_island | Upper Zambezi above Victoria Falls (Sekoma Island Lodge) | river | tigerfish | `XXWTGPPPGGGX` i | as shackletons_mwandi | — | tbd | Pelagic Gear 2026 |
| barotse_sections | Other Upper Zambezi sections (FOSAF): Barotse floodplain, Katima (Zambian bank), Mambova and Katambora rapids | river | tigerfish | `XXWTGPPPGGGX` i | as shackletons_mwandi. Western Province lodges: Royal Barotse Safaris, Zambelozi Island Lodge (agg) | — | tbd | FOSAF tigerfish; [BYH tigerfish offers](https://www.baityourhook.com/fly-fishing-offers-for-tigerfish) |
| **zm_lower_zambezi** |||||||||
| lower_zambezi | Lower Zambezi NP lodge reach (Chongwe confluence) | river | tigerfish | `XXGGGGGPPPPX` i | `X` 1 Dec–28 Feb national ban. Best late Aug to mid-Nov: clearing, warming water brings pre-spawn aggression (Aardvark). Royal Zambezi: 3.5 km frontage, fish to 14 lb common, best Mar, Apr and Sep–Dec (**Dec conflicts with the ban**: probably early Dec before the ban, or an older text; verify). C&R; the Lower Zambezi Catch and Release Initiative publishes hook-injury guidelines. Park fees: see zm_park_fees | [29.3397,-15.7156] | F (Chongwe stream point at the confluence; lodge-area marker. Note estimate [29.31,-15.71] superseded) | Pelagic Gear 2026; [Aardvark Africa](https://www.aardvarkmcleod.com/fishing-in-africa/); Aardvark when to go; [andBeyond](https://andbeyond.com/experiences/africa/zambia/lower-zambezi-national-park/catch-and-release-fishing); [Wild Zambezi](https://www.wildzambezi.com/articles/2019/09/06/fishing-the-zambezi-where-to-catch-the-action); [GeoNames Chongwe](https://www.geonames.org/search.html?q=Chongwe&country=ZM) |
| **zm_tanganyika** |||||||||
| ndole_bay | Lake Tanganyika at Nsumbu (Ndole Bay Lodge) | lake | nile_perch (to 50 kg), tanganyika_lake_salmon (to 25 kg), nkupi (yellowbelly, to 4 kg), tigerfish, vundu, golden_perch (rare), goliath_tigerfish (to 30 kg, less common) | `XXGGGGGGGGGX` i (E2) | Dec–Feb `X` is assumed: Tanganyika has its own ban regime (dates not found; see zm_tanganyika_ban) and an exemption from the national ban is unverified. National Fishing Competition every March; C&R encouraged. Little fished by fly anglers; main fly targets Nile perch, nkupi and tigerfish | [30.48,-8.52] | E | [Beautiful Zambia blog, 2017](https://beautifulzambia.blogspot.com/2017/05/fishing-in-zambia-ndole-bay-lodge.html); [ISS Today](https://issafrica.org/iss-today/overfishing-forces-zambia-s-third-lake-tanganyika-fishing-ban) |
| **no E2 region** (hold: do not load until the owner adds a region or drops it) |||||||||
| kafue | Kafue River | river | not stated | `XXUUUUUUUUUX` s | named in the 1 Dec–28 Feb ban. Galamuka Eco Lodge (Lusaka Province) listed for "goliath tigerfish": doubtful, goliath tigerfish are Congo basin and Tanganyika fish | — | tbd | Zambia Monitor; BYH tigerfish offers |
| zm_unsourced | Not yet covered: Bangweulu (Shoebill Island), Kasanka, Luangwa, Kariba north shore (Siavonga) | — | — | `UUUUUUUUUUUU` | no fly sources fetched. zambia.travel lists Tanganyika, Bangweulu, Kariba and the Zambezi for tigerfish, bream, mbilli and "trout". Kariba exemption from the ban unverified | — | tbd | [zambia.travel](https://www.zambia.travel/fishing.html) |

**Table B**

| id | desc | flies (sizes) | tackle | operatorIds | hazardIds | regulationIds | status · flags |
|---|---|---|---|---|---|---|---|
| shackletons_mwandi | Lodge reports an average of 5 tigers per angler per day. Pelagic says tigers are "typically 14–22 lb"; **`conflict`** with FOSAF (most fly-caught tigers 1–3 kg; 8 kg+ most seasons): show as the lodge's claim | `tackle_tiger` | `tackle_tiger` | op_shackletons | hz_croc_hippo, hz_malaria, hz_tsetse, hz_sun_boat | zm_annual_ban, zm_cnr, zm_licence | active · `conflict` (Nov; fish size) |
| mutemwa_sioma | Also produces big bream | `tackle_tiger` | `tackle_tiger` | op_mutemwa | hz_croc_hippo, hz_malaria, hz_tsetse, hz_sun_boat | zm_annual_ban, zm_cnr, zm_licence | active |
| sekoma_island | Island lodge above the falls | `tackle_tiger` | `tackle_tiger` | op_sekoma | hz_croc_hippo, hz_malaria, hz_tsetse, hz_sun_boat | zm_annual_ban, zm_cnr, zm_licence | active |
| barotse_sections | FOSAF-named sections on the upper river | `tackle_tiger` | `tackle_tiger` | op_royal_barotse, op_zambelozi | hz_croc_hippo, hz_malaria, hz_tsetse | zm_annual_ban, zm_cnr, zm_licence | unverified · `aggregator` (lodges) |
| lower_zambezi | Lodge cluster inside and next to the national park; C&R | `tackle_tiger` | `tackle_tiger` | op_royal_zambezi, op_sausage_tree, op_chiawa, op_chongwe_river_camp, op_old_mondoro, op_andbeyond_lz, op_aardvark_mcleod, op_lz_cnr_initiative | hz_croc_hippo, hz_malaria, hz_tsetse, hz_sun_boat | zm_annual_ban, zm_cnr, zm_park_fees, zm_licence | active · `conflict` (Royal Zambezi Dec) |
| ndole_bay | Big-lake fly fishing for Nile perch, nkupi and tigerfish | — (none named) | heavy rods, fast sinking lines | op_ndole_bay | hz_croc_hippo, hz_malaria | zm_tanganyika_ban, zm_cnr, zm_licence | unverified · `old-source` |
| kafue | River under the national ban | — | — | op_galamuka | hz_croc_hippo, hz_malaria | zm_annual_ban | unverified · `aggregator` |

New species keys: nile_perch, tanganyika_lake_salmon (keep separate from Malawi `mpasa`), nkupi, golden_perch, goliath_tigerfish, mbilli (if used).

**Closed seasons and key rules (Part H rows)**
- `zm_annual_ban` (confidence medium): 1 Dec–28 Feb on "major rivers, lakes and swamps"; the Zambezi, Kafue, Chambishi, Lunga and Luapula named; "all kinds of fishing activities" prohibited; announced by the Ministry of Fisheries and Livestock (confirmed for 2024/25). Zambia Tourism: closed Dec, Jan, Feb; season 1 Mar–30 Nov. Neither says whether sport angling is exempt. A 2026 statutory instrument (SI 7 of 2026) exists, not fetched. App: gate as `X`; show "Recreational angling may be banned 1 Dec–28 Feb." [Zambia Monitor, Dec 2024](https://www.zambiamonitor.com/zambia-enforces-annual-fishing-ban-to-protect-aquatic-resources/); [Zambia Tourism](https://www.zambiatourism.com/holidays/fishing/); [ZambiaLII SI 7/2026](https://media.zambialii.org/media/legislation/45822/source_file/0ee2dd105ea0aa5d/zm-act-si-2026-7-publication-document.pdf)
- `zm_cnr`: angling strictly catch-and-release; tigerfishing generally May to Oct/Nov depending on rains. [Zambia Tourism](https://www.zambiatourism.com/holidays/fishing/). Lower Zambezi Catch and Release Initiative hook-injury guidelines ([Wild Zambezi](https://www.wildzambezi.com/articles/2019/09/06/fishing-the-zambezi-where-to-catch-the-action), `old-source`).
- `zm_tanganyika_ban` (`unverified`): Lake Tanganyika Authority annual ban introduced 2023; Zambia and Tanzania implement it, DRC and Burundi reportedly not; Zambia's third ban reported Aug 2025; no dates; effect on sport fishing not stated. [ISS Today](https://issafrica.org/iss-today/overfishing-forces-zambia-s-third-lake-tanganyika-fishing-ban); [Daily Maverick/ISS, Aug 2025](https://www.dailymaverick.co.za/article/2025-08-07-overfishing-forces-zambias-third-lake-tanganyika-fishing-ban)
- `zm_park_fees` (`unverified`; commercial portal, 2025): park angling K42.00/person/day (citizens and residents), US$30 (non-residents). Park entry: Lower Zambezi K55.60 (citizens) / US$20 (residents, SADC) / US$25 (international); Kafue K44.80 / $15 / $20. [zambiatourism.com park fees](https://www.zambiatourism.com/park-entry-fees/)
- `zm_licence` (confidence none): statutory angling licence fees (SI 59/2008, SI 17/2023) not extracted; issuing office (Department of Fisheries) unconfirmed; FWG gives ZMW 50–100 (`aggregator`) [FWG Zambia](https://www.fishingworldguide.com/en/zambia). Show "Confirm the licence with your lodge."

**Operators**

| id | name | kind | url / source | status | note |
|---|---|---|---|---|---|
| op_shackletons | Shackleton's Tigerfishing Lodge (Mwandi) | lodge | Pelagic Gear 2026 | active | 130 km private water |
| op_mutemwa | Mutemwa Lodge (Sesheke/Sioma) | lodge | Pelagic Gear 2026 | active | — |
| op_sekoma | Sekoma Island Lodge | lodge | Pelagic Gear 2026 | active | above Victoria Falls |
| op_royal_barotse | Royal Barotse Safaris | lodge | BYH tigerfish offers | unverified | `aggregator` |
| op_zambelozi | Zambelozi Island Lodge | lodge | BYH tigerfish offers | unverified | `aggregator` |
| op_royal_zambezi | Royal Zambezi Lodge | lodge | Pelagic Gear 2026 | active | — |
| op_sausage_tree | Sausage Tree Camp | camp | Pelagic Gear 2026 | active | — |
| op_chiawa | Chiawa Camp | camp | Aardvark Africa | active | — |
| op_chongwe_river_camp | Chongwe River Camp | camp | Aardvark Africa | active | — |
| op_old_mondoro | Old Mondoro | camp | Aardvark Africa | active | — |
| op_andbeyond_lz | andBeyond (Lower Zambezi) | lodge | [andBeyond](https://andbeyond.com/experiences/africa/zambia/lower-zambezi-national-park/catch-and-release-fishing) | active | C&R fishing |
| op_lz_cnr_initiative | Lower Zambezi Catch and Release Initiative | association | Wild Zambezi 2019 | unverified | hook-injury guidelines |
| op_ndole_bay | Ndole Bay Lodge (Nsumbu) | lodge | Beautiful Zambia blog 2017 | unverified | `old-source` |
| op_galamuka | Galamuka Eco Lodge | lodge | BYH tigerfish offers | unverified | goliath claim doubtful |

---

### 13.10 Malawi

Build: phase 3 (`MW` status `phase3`). Regions `mw_lake`, `mw_highlands`, `mw_shire`. Nearly every detail comes from one 2026 aggregator (FWG Malawi, May 2026): flag `aggregator` unless noted. Bua mpasa is the most app-worthy water. Chelinda Camp is closed. Hidden under `--phase=1` and `--phase=2`.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **mw_lake** |||||||||
| bua_mpasa | Bua River, Nkhotakota Wildlife Reserve | river | mpasa | `UUUUGGGGGGUU` i (conflict) | run in the dry season, about May–Oct (FWG). **`conflict`**: Wikipedia says adults run up tributaries (Bua, North Rukuru, Linthipe) in the rainy season, mainly at night, and gives a spawning period of May–Oct. Exclusive concession operators (none named). Tongole Wilderness Lodge is in Nkhotakota (fishing not verified). Licence: mw_fwg_licence | [34.0,-12.9] | E | [FWG Malawi, May 2026](https://www.fishingworldguide.com/en/blog/fishing-in-malawi); [Wikipedia Lake salmon](https://en.wikipedia.org/wiki/Lake_salmon); [eGlobal Travel](https://www.eglobaltravelmedia.com.au/relaxing-retreat-activities-at-tongole/); [Nation Online](https://mwnation.com/lake-salmon-species-survival-under-threat/) (not fetched) |
| lake_malawi | Lake Malawi shore areas: Mangochi, Senga Bay, Cape Maclear, Nankumba Peninsula | lake | mpasa (drop-offs, rocky points), ncheni (lake tiger), kampango | `UUUUGGGGGGXX` i (E2 region string; no lake timing source) | `X` 1 Nov–31 Dec lake closed season (small-scale fisheries; FWG says "many recreational methods" too; hook-and-line exemption not stated). Mbenje Island: 4-month customary ban | — | tbd | FWG Malawi; [Africanews, Dec 2025](https://www.africanews.com/2025/12/24/lake-malawis-mbenje-island-protects-vital-fish-stocks-with-annual-fishing-ban/) |
| **mw_highlands** |||||||||
| nyika_chelinda | Nyika Plateau: Chelinda dams and streams (above 2,000 m) | stillwater + stream | rainbow_trout (wild) | `GGGGUUUUGGGG` i | season roughly Sep–Apr (agg); highland trout waters fly only, single hook (agg); Chelinda dams C&R (Expert Africa). **Chelinda Camp closed, reopening unclear**; Chelinda Lodge status not verified. Nat Geo shows fly fishing for trout in Nyika dams | [33.827,-10.597] | V (Chelinda Camp, 10°35'49.8"S 33°49'36.9"E) | FWG Malawi; [Expert Africa Chelinda Camp](https://expertafrica.com/malawi/nyika-plateau/chelinda-camp/in-detail); [Expert Africa Chelinda Lodge](https://www.expertafrica.com/malawi/nyika-plateau/chelinda-lodge/in-detail); [Nat Geo](https://www.nationalgeographic.com/travel/article/inside-the-warm-heart-of-africa) |
| zomba_plateau | Zomba Plateau small dams and streams (near Blantyre) | stillwater + stream | trout (0.5–2 kg) | `GGGGUUUUGGGG` i (E2 region string) | rules not found; Mulunguzi specifics not found | [35.30,-15.35] | E | FWG Malawi |
| mulanje | Mulanje clear streams and small reservoirs (Likhubula) | stream + stillwater | trout | `GGGGUUUUGGGG` i (E2 region string) | technical upstream fishing; specifics not found | [35.50,-15.93] | E (Likhubula) | FWG Malawi |
| **mw_shire** |||||||||
| lower_shire_majete | Lower Shire River near Majete | river | tigerfish | `UUUUGGGGGGUU` i | best May–Oct; boat only (crocodiles and hippos); some pools may be closed by wildlife authorities | [34.75,-15.97] | E | FWG Malawi |
| mw_unsourced | Not yet covered: a named Bua concession operator; Mulunguzi (Zomba); Lake Malawi cichlids on fly | — | — | `UUUUUUUUUUUU` | no sources found | — | tbd | (gap) |

**Table B**

| id | desc | flies (sizes) | tackle | operatorIds | hazardIds | regulationIds | status · flags |
|---|---|---|---|---|---|---|---|
| bua_mpasa | Lake salmon running up from Lake Malawi. Fish 2–6 kg, up to about 8 kg (FWG); **`conflict`**: Wikipedia gives max 4 kg / 47 cm. Survival reported under threat (weirs, gill nets, siltation, abstraction). IUCN: Wikipedia shows Vulnerable, the brief says Endangered: Part F to check | weighted streamers or salmon-style flies; no sizes sourced | 6–8 wt, sinking lines | op_tongole, op_mw_dof | — | mw_fwg_licence | unverified · `aggregator`, `conflict` |
| lake_malawi | Mpasa at drop-offs and rocky points; ncheni; kampango | — | — | op_mw_dof | — | mw_lake_closed_season, mw_mbenje_ban, mw_fwg_licence | unverified · `aggregator` |
| nyika_chelinda | Wild rainbows in streams and the Chelinda dams. Camp closed: show "Access via Chelinda Camp is closed; reopening unclear" | — | fly only, single hook (agg) | op_chelinda_camp, op_chelinda_lodge | — | mw_highland_trout_rules, mw_fwg_licence | unverified · `aggregator` |
| zomba_plateau | Small trout waters close to Blantyre | — | fly only, single hook (agg, highland rule) | — | — | mw_highland_trout_rules, mw_fwg_licence | unverified · `aggregator` |
| mulanje | Technical upstream fishing | — | as zomba_plateau | — | — | mw_highland_trout_rules, mw_fwg_licence | unverified · `aggregator` |
| lower_shire_majete | Tigerfish 5–8 kg; 10 kg reported (FWG). Researchers judge the 10 kg claim inflated for *H. vittatus* here: show as reported | `tackle_tiger` | `tackle_tiger` | — | hz_croc_hippo (FWG: boat only because of crocodiles and hippos) | mw_fwg_licence | unverified · `aggregator` |

New species keys: mpasa (*Opsaridium microlepis*), ncheni, kampango, trout (generic, as E3.1).

**Closed seasons and key rules (Part H rows)**
- `mw_lake_closed_season` (confidence low): Lake Malawi closed 1 Nov–31 Dec for small-scale fisheries; gear and hook-and-line exemption not stated [Africanews, Dec 2025](https://www.africanews.com/2025/12/24/lake-malawis-mbenje-island-protects-vital-fish-stocks-with-annual-fishing-ban/). FWG: also "many recreational methods" (`aggregator`). 2020: closure 1 Nov 2020–31 Jan 2021, mainly seine nets and trawlers; Mangochi by-laws extended it to 31 Mar (`old-source`) [Nation, Oct 2020](https://mwnation.com/no-fishing-activities-on-lake-malawi-from-november-1/).
- `mw_mbenje_ban`: Mbenje Island 4-month customary ban, enforced by Senior Chief Makanjira (months not given). Africanews, Dec 2025.
- `mw_fwg_licence` (`aggregator`, `unverified`): sport licence from the Department of Fisheries (Lilongwe) or the Angling Society of Malawi; about MWK 45,000/year; 30-day MWK 18,000–25,000; trout MWK 10,000–15,000/week. No Department of Fisheries confirmation. [FWG Malawi](https://www.fishingworldguide.com/en/blog/fishing-in-malawi)
- `mw_highland_trout_rules` (`aggregator`): highland trout waters fly only, single hook; season roughly Sep–Apr. DNPW (Nyika, Lake Malawi NP) fishing permits not found. FWG Malawi.

**Operators**

| id | name | kind | url / source | status | note |
|---|---|---|---|---|---|
| op_tongole | Tongole Wilderness Lodge (Nkhotakota) | lodge | [eGlobal Travel](https://www.eglobaltravelmedia.com.au/relaxing-retreat-activities-at-tongole/) | unverified | fishing not verified |
| op_chelinda_camp | Chelinda Camp (Nyika) | camp | [Expert Africa](https://expertafrica.com/malawi/nyika-plateau/chelinda-camp/in-detail) | closed | reopening unclear |
| op_chelinda_lodge | Chelinda Lodge (Nyika) | lodge | [Expert Africa](https://www.expertafrica.com/malawi/nyika-plateau/chelinda-lodge/in-detail) | unverified | status not verified |
| op_angling_society_mw | Angling Society of Malawi | association | FWG Malawi | unverified | licence seller (agg) |
| op_mw_dof | Department of Fisheries, Malawi (Lilongwe) | authority | FWG Malawi | unverified | — |

<!-- C1 waters, southern Africa outside ZA. Part 4: 13.11 Mozambique (inland), 13.12 Angola (inland). Conventions, tackle_tiger and shared hazards are in part 1 -->

---

### 13.11 Mozambique (inland)

Build: phase 3 (`MZ` status `phase3`). Regions `mz_inland` (Cahora Bassa) and `mz_north` (**block** advisory per E1: Cabo Delgado; Niassa, Mecula and Marrupa). Inland licence rules and closed seasons not found. Lake Niassa: no fly sources. Coastal waters, the Maputo NP fee table and the Bazaruto sport-fishing tax belong to `mz_coast`, not here. Hidden under `--phase=1` and `--phase=2`.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **mz_inland** |||||||||
| cahora_bassa | Cahora Bassa lake and its inflow regions (Songo, Tete) | reservoir | tigerfish, catfish, tilapia, bream, vundu | `WWTTGGGGPPPW` i | months assumed from the Lower Zambezi/Kariba pattern (Sep–Nov prime); unsourced for the lake. Access via Tete (from Maputo). Lodges: Ugezi Tiger Lodge (Songo), Panyame Lodge, Cahora Bassa Safaris Island Lodge (agg). Niassaland Safaris runs river tigerfishing in Tete Province (agg; water not named). Licence and closed season not found | [32.75,-15.60] | E (Songo) | [Plek Ugezi](https://plek.co.za/products/ugezi-tiger-lodge-songo-tete-prov-mozambique); [Africastay Ugezi](https://www.africastay.com/ugezi-tiger-lodge); [Africastay Panyame](https://www.africastay.com/panyame-lodge-cahora-bassa); [BYH 1656](https://baityourhook.com/listing/1656); [BYH 1757](https://www.baityourhook.com/listing/1757); [FOSAF tigerfish](https://fosaf.co.za/guide-tigerfish.php); [Aardvark Africa](https://www.aardvarkmcleod.com/fishing-in-africa/) |
| **mz_north** (block advisory) |||||||||
| lugenda | Lugenda River, Niassa Reserve (Lugenda Wilderness Camp, eastern bank) | river | tigerfish | `UUUUUUUUUUUU` | the camp listing does not mention fishing; current fly operations not confirmed. The river has "legend" status for tigerfish on fly (2013, old). A 2004 Lugenda valley fishing report exists (old). Insurgency risk in northern Niassa and Cabo Delgado: Part I check needed | [37.6,-12.1] | E | [Rainbow Tours](https://www.rainbowtours.co.uk/accommodation/mozambique/lugenda-wilderness-camp/); [IOL 2013](https://iol.co.za/travel/2013-06-11-the-lugenda-legend-takes-flight/) (not fetched); [Begg 2004 / BIOFUND](https://biblioteca.biofund.org.mz/wp-content/uploads/2021/01/1611658381-2004_Lugenda%20River%20valley%20fishing%20report%20-%20Begg%202004.pdf) (not fetched) |
| mz_unsourced | Not yet covered: Lake Niassa (Mozambique side) | — | — | `UUUUUUUUUUUU` | no fly fishing sources found | — | tbd | (gap) |

**Table B**

| id | desc | flies (sizes) | tackle | operatorIds | hazardIds | regulationIds | status · flags |
|---|---|---|---|---|---|---|---|
| cahora_bassa | Tigerfish lake with inflow regions, reached via Tete/Songo | `tackle_tiger` | `tackle_tiger` | op_ugezi, op_panyame, op_cb_safaris_island, op_niassaland | hz_croc_hippo, hz_malaria (inferred for MZ) | mz_inland_rules_unknown | unverified · `aggregator` (two lodges) |
| lugenda | Remote Niassa tigerfish river; fishing status unconfirmed | `tackle_tiger` | `tackle_tiger` | op_lugenda_camp | hz_mz_niassa_advisory | mz_inland_rules_unknown | unverified · `old-source` |

**Closed seasons and key rules**
- `mz_inland_rules_unknown` (confidence none): no inland licence rules or closed seasons found. National recreational licence issuer and fee not found (the regulations notes suggest Ministry of the Sea / ADNAP, unverified). Show "Rules not yet verified. Confirm with your lodge."
- Security: E1 gives a **block** advisory for Cabo Delgado and for Niassa (Mecula, Marrupa). The freshwater research did not check whether the Lugenda reach lies inside the blocked districts. Default `hz_mz_niassa_advisory` to `block` for `lugenda` until Part I confirms.

**Operators**

| id | name | kind | url / source | status | note |
|---|---|---|---|---|---|
| op_ugezi | Ugezi Tiger Lodge (Songo, Tete) | lodge | [Plek](https://plek.co.za/products/ugezi-tiger-lodge-songo-tete-prov-mozambique); [Africastay](https://www.africastay.com/ugezi-tiger-lodge) | unverified | — |
| op_panyame | Panyame Lodge (Cahora Bassa) | lodge | [Africastay](https://www.africastay.com/panyame-lodge-cahora-bassa) | unverified | — |
| op_cb_safaris_island | Cahora Bassa Safaris Island Lodge | lodge | [BYH 1656](https://baityourhook.com/listing/1656) | unverified | `aggregator` |
| op_niassaland | Niassaland Safaris (Tete Province) | guide | [BYH 1757](https://www.baityourhook.com/listing/1757) | unverified | `aggregator`; river tigerfish |
| op_lugenda_camp | Lugenda Wilderness Camp | camp | [Rainbow Tours](https://www.rainbowtours.co.uk/accommodation/mozambique/lugenda-wilderness-camp/) | unverified | fishing not stated |

**Hazards**

| id | kind | severity | text | source | flags |
|---|---|---|---|---|---|
| hz_mz_niassa_advisory | security | block | Travel advisory: insurgency risk in Cabo Delgado and northern Niassa. Check current government travel advice before planning. | Part I (FCDO); E1 | confirm the Lugenda reach against the blocked districts |

---

### 13.12 Angola (inland)

Build: phase 3 (`AO` status `phase3`); E2 has only the saltwater `ao_coast` region. **No inland `Water` records.** Add one line to the Angola country card: "Inland: no fly fishing operators found. The upper Cuando (Kwando) and Cubango hold tigerfish, but no fly fishery is documented." The Kwanza tarpon fishery is estuarine/coastal and belongs to `ao_coast`.

**Table A**

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **country card only** |||||||||
| ao_unsourced | Not yet covered: upper Cuando/Kwando and Cubango (southeast) | — | tigerfish (ecological presence only) | `UUUUUUUUUUUU` | no inland fly operators, regulations or seasons found | — | tbd | [NGOWP fish report](https://res.cloudinary.com/wild-bird-trust/image/upload/v1621515738/trust/NGOWP_FISH_LR_EN_6d4021f734.pdf) (fish survey, not angling; not fetched); [BYH tigerfish offers](https://www.baityourhook.com/fly-fishing-offers-for-tigerfish) (no inland Angola offers) |

**Closed seasons and key rules**
- None found. Show "No information yet" for inland Angola.
- Other sources, not fetched: [FishingBooker "Linecasters – Angola"](https://fishingbooker.com/charters/view/13963) (probably coastal); [IOL 2010](https://iol.co.za/travel/2010-12-28-something-fishy-holds-hope-for-angola-tourism/) (`old-source`).
- Security and landmine risk in the southeast were not researched. Add a Part I check before any inland Angola content ships.

### Waters: East Africa and the Horn (13.13–13.18)

Table format and codes as E3.1 and Part E (prec `R F V T E tbd`; months Part C; ev `s` / `i`). Build rules for these sections:
- Freshwater only. Saltwater regions (`ke_coast`, `sd_nubian`) are built from the saltwater notes (R6, R7), not here.
- Every `E` pin: `pPrecision:'estimate'`, `pSource:'estimate'`, `pConfidence:'low'`, dashed ring; verify in §4.6.
- `flags:` text in a row maps to `Water.flags`. `status:` in a row maps to `Water.status` (default `unverified` outside SA unless stated `active`).
- **region-fit**: the water sits outside the E2 region's name/area. Attach it to the region shown; log in REPORT.md; OWNER decides whether to add a region.
- `lastVerified:'2026-11-29'` on every record. No fee, date or species beyond what the row states.
- New species keys used here (define in Part F; scientific names as given): `nile_perch` (*Lates niloticus*), `tigerfish` (*H. vittatus*), `tiger_forskahlii` (*H. forskahlii*), `blue_tigerfish` (*H. tanzaniae*), `goliath_tigerfish` (*H. goliath*), `tilapia` (generic), `catfish` (generic), `lungfish` (marbled lungfish). Existing: `rainbow_trout`, `brown_trout`, `trout`, `largemouth_bass`.

### 13.13 Kenya

**Build:** phase 2 · `status:'phase2'` · advisory **partial/warn**: FCDO against all travel to Mandera, parts of Wajir, most of Garissa, Lamu County except Lamu and Manda islands; all but essential to Moyale Town + 5 km (updated 6 Nov 2026). Turkana, Marsabit, Baringo, Laikipia not named ([FCDO Kenya](https://www.gov.uk/foreign-travel-advice/kenya)). No freshwater water below sits in a named zone.

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **ke_highlands** (trout introduced 1905; wild and protected in the parks) |||||||||
| kffc_mathioya | Northern Mathioya, Gichugi, Southern Mathioya (KFFC camps, Murang'a County) | stream | rainbow_trout, brown_trout (split per river not confirmed) | `PPGWWWGPPGWG` i | Kenya Fly Fishers' Club (founded 1919): Northern and Southern hutted camps; members fish year-round; guests only with a Full Member (max 2 guests/member, 10 guest-days/guest/yr); Murang'a County licence required for all (members' subs cover it; Camp Headman arranges for non-members, small fee); fees not published; banda cancel <7 days = 100%; contact info@kenyaflyfishersclub.com, +254 722 78 77 25. Blog: Mathioya is a large clear stream, small dries or weighted nymphs, no 4x4. `status: active` (club) | [36.95,-0.70] | E | [KFFC](https://kenyaflyfishersclub.com/membership/); [Into Fly Fishing](https://intoflyfishing.com/fly-fishing-kenya/) |
| aberdare_moorland | Chania, Gura, Amboni (Aberdare NP moorland, above the treeline) | stream | brown_trout, rainbow_trout | `PPGWWWGPPGWG` i | KWS park entry (non-resident adult US$70/day, LN 160/2025) + sport-fishing fee (see rules: **conflict**); 4x4; wildlife main hazard; KWS "Fishing Lodge House 1 (Satima)" bookable (rates not retrieved); day tours: African Spice Safaris. Flies: Adams, elk hair caddis, tungsten hare's ear, pheasant tail | [36.70,-0.40] | E | Into Fly Fishing; [KWS reservations](https://reservations.kws.go.ke/mbugani-homes/fishing-lodge-guest-house-satima); [African Spice Safaris](https://africanspicesafaris.com/tour/1-day-fishing-tour-aberdare-national-park) |
| ragati | Ragati River (Ragati Conservancy, Mt Kenya foothills) | stream | rainbow_trout (to 4 lb) | `PPGWWWGPPGWG` i | private conservancy, guided ("only true trout fly guiding company in Kenya" per blog; also runs Turkana trips); ~15 km of water; 4x4; URL and rates not retrieved. Flies: small black tungsten nymphs; olive streamer in big pools. `flags: unverified` | [37.15,-0.35] | E | Into Fly Fishing |
| nithi | Nithi River (SE moorlands, Mt Kenya NP, Chogoria Gate) | stream | brown_trout (wild; only species) | `PPGWWWGPPGWG` i | KWS entry + fee; 4x4; open, easy water; zebra and buffalo. Flies: Adams, tungsten hare's ear | [37.45,-0.18] | E | Into Fly Fishing |
| kazita | Kazita (northern Mt Kenya NP, near Rutundu) | stream | trout | `PPGWWWGPPGWG` i | KWS / lodge; small technical gorge; roll and bow-and-arrow casts. Flies: small black weighted nymphs | [37.50,-0.05] | E | Into Fly Fishing |
| rutundu | Lake Rutundu | lake | rainbow_trout, brown_trout (occasional) | `PPGWWWGPPGWG` i | lodge guests only (Rutundu Log Cabins; own site not confirmed); fished from the lodge boat; 4x4 | [37.4642,-0.0419] | F | Into Fly Fishing; [Timbuktu](https://www.timbuktutravel.com/lodge/rutundu-log-cabins); [GeoNames Rutundu](https://www.geonames.org/search.html?q=Rutundu&country=KE) |
| lake_alice | Lake Alice (~1 h hike from Rutundu car park) | lake | trout | `PPGWWWGPPGWG` i | hike-in from lodge; very clear; sight-fish dries on the shallow NW edge, strip streamers on the deeper east side. Flies: Viva #10–12, egg-sucking leech #8–10, white moth #12–14 (mornings), elk hair caddis, stimulator | [37.49,-0.06] | E | Into Fly Fishing |
| lake_ellis | Lake Ellis (eastern Mt Kenya, Chogoria Gate) | lake | rainbow_trout (8 lb+ reported) | `PPGWWWGPPGWG` i | KWS; 4x4. Flies: weighted zebra midge, bloodworm. 5 lb hen and 4–12 lb fish sighted (2017) `flags: old-source` (Getaway) | [37.47,-0.18] | E | Into Fly Fishing; [Getaway 2017](https://getaway.co.za/?p=15360616) |
| lake_michaelson | Lake Michaelson (~4,700 m per Getaway) | lake | trout | `PPGWWWGPPGWG` i | KWS; 1–2 day trek from Lake Ellis with camping gear; trout take most flies | [37.32,-0.155] | E | Into Fly Fishing; Getaway 2017 |
| kapolet | Kapolet River camp (Cherangani; Muruny and Chepkaitik nearby), 32 km E of Kitale | stream | rainbow_trout | `UUUUUUUUUUUU` | Kapolet Fishing Association camp; fees not stated; county licence unconfirmed; A1 Kitale–Kapenguria or C48 Kitale–Cherangani road. No season source; Mt Kenya pattern **not** applied. `flags: unverified` · **region-fit** (Cherangani, not Aberdares/Mt Kenya) | [35.25,1.04] | E | [Abiri Kenya](https://abirikenya.com/counties/trans-nzoia-county/kapolet-fishing-camp/) |
| **ke_rift** |||||||||
| naivasha | Lake Naivasha | lake | largemouth_bass | `GGGGWWGGGGGG` i | hire boat; cast to reeds and snags; county fisheries licence ~US$10 (undated blog); **large hippo population: do not walk the shoreline**. Flies: 2/0 poppers, frog patterns, Deceivers (black/purple, olive, black/red), Clousers | [36.35,-0.77] | E | Into Fly Fishing |
| turkana | Lake Turkana (Central Island, Lobolo, Kampi Turkana, Alia Bay in Sibiloi NP; South Island on request) | lake | nile_perch, tigerfish, tiger_forskahlii, tilapia, catfish | `GGGWWGGGGGGG` i | camp-based boats; ~2 days' drive from Nairobi or charter flight; must stay at a lakeside camp. Lobolo Camp (west shore) **closed Apr, May, Nov**; operating status not confirmed. Perch 20–40 lb typical, 200 lb+ recorded; large streamers on sinking lines. Permit authority unknown (Sibiloi = KWS); 1976 sport fisherman's licence, rod and line only `flags: old-source`. Ethiopian shore: FCDO 10 km border zone | Central Is. [36.04,3.50]; Lobolo [35.95,3.2] | E | Into Fly Fishing; [Safari Frank Lobolo](https://safarifrank.com/accommodation/lobolo-camp-lake-turkana/); [Karisia 2022](https://karisiawalkingsafaris.squarespace.com/about-karisia/karisia-blog/2022/3/18/fishing-opportunities-around-and-beyond-kenya); [FAOLEX ken1756](https://faolex.fao.org/docs/pdf/ken1756.pdf) |
| victoria_ke | Lake Victoria, Kenya (Rusinga Island Lodge; Mfangano Island Camp) | lake | nile_perch, tilapia | `UUUUUUUUUUUU` | lodge boats with guides (Rusinga: 6 boats, camp record 203 lb); **fly not mentioned by either lodge**; permit unknown (county). `status: unverified` (fly) · **region-fit** (not a Rift lake) | Rusinga [34.17,-0.40]; Mfangano [34.00,-0.45] | E | [KenyaSafari Rusinga](https://www.kenyasafari.com/rusinga-island-lodge-lake-victoria_activities.html); [Porini Mfangano](https://porini.com/kenya/camps-and-lodges/lake-victoria-camps/mfangano-island-camp) |

Not built (no source): Thego, Burguret, Naro Moru, Sagana, Gura outside the park; Mt Elgon (KE) and Kericho trout (historical only); Lake Baringo (omit until species confirmed).

**Months basis (ke_highlands):** Getaway 2017 dry spells Jul–early Oct and Dec–Mar `flags: old-source`; blog "Jul–Apr" (blog also says "May–June" elsewhere: **conflict**). Nov `W` (short rains) is general climate knowledge, unsourced: show Inferred pill.

**Rules (Kenya):**
- Outside parks: county recreational licence under Recreational Fisheries Regulations 2024 (LN 127/2024); amount, size/bag limits and closed seasons not in the abstract → rules chip "check". Source: [LEAP/FAOLEX LN 127/2024](https://leap.unep.org/en/countries/ke/national-legislation/fisheries-management-and-development-recreational-fisheries-0). confidence medium.
- Parks (Aberdare, Mt Kenya): adult entry KSh 800 / KSh 1,100 / US$70 / US$40 (Aberdare) and US$30 African citizen (Mt Kenya). Sport-fishing per line KSh 1,500 (EA citizen/resident), US$15 (non-resident) per [KWS fee schedule Oct 2025](https://www.kws.go.ke/sites/default/files/2025-09/KWS%20Conservation%20Fee%20October%20%202025.pdf). **conflict**: [KWS LN 160/2025](https://kws.go.ke/sites/default/files/2025-09/The%20Wildlife%20Conservation%20and%20Management%20%28Access%2C%20Entry%20and%20Conservation%29%20%28Fees%29%20Regulations%202025%20%28Legal%20Notice%20No.%20160%20of%202025%29.pdf) lists no angling fee (only an MPA boat anchoring fee). Show both with `conflict`; older "$10 at the gate" figure superseded.
- eCitizen/KeFS fees (KES 1,000/2,000 daily) from FishingWorldGuide: `aggregator`, do **not** show.
- Closed season: none found for trout or lakes. Operator closure only (Lobolo Apr, May, Nov → `X` in UI note, not a legal closure).
- Hazards (`wildlife`, warn): leopard, buffalo, elephant, hyena on Mt Kenya/Aberdares; altitude sunburn, sub-zero nights, roads impassable after heavy rain (Getaway 2017); hippo at Naivasha.

### 13.14 Tanzania

**Build:** phase 3 · `status:'phase3'` · advisory: none listed in E1; FCDO Tanzania not fetched in these notes → show "Check current travel advice".

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **tz_kilombero** |||||||||
| mnyera | Mnyera River (Dhala Camp) | river | blue_tigerfish, catfish | `UUUUUUUGPPGU` s (peak i) | **fly only**; African Waters (own URL not retrieved; book via agents, e.g. Aardvark McLeod, +44 1980 847389); 16-week season ~1 Aug–mid-Nov; 7 beats in strict rotation, max 8 rods/week, each beat fished once or twice per 7 days; drift from 16 ft boats, wading uncommon; charter flight from Dar es Salaam; "The Rapids" (upper Mnyera) is a multi-km hike with an armed game scout. Fish 15–19 lb routine, 20 lb+ each season; most 5–10 lb. Tackle: 9 wt, intermediate and fast-sink predator lines, 50 lb wire. Flies: large black Whistlers, Clousers, Puglisi baitfish, ~8 in weighted streamers. Hazards: hippo, Nile crocodile, buffalo, elephant. Permit bundled by operator (unknown). `status: active` | [36.2833,-8.6000] | F (GeoNames stream point; may not be the camp) | [Yellow Dog](https://www.yellowdogflyfishing.com/destinations/african-waters-tigerfishing/); [Far Bank 2025](https://farbank.com/blogs/fly-water-travel/tanzania-destination-report-a-tarpon-a-tiger-and-a-bag-of-knives); [Aardvark McLeod](https://www.aardvarkmcleod.com/tanzania-tigerfish/) (dates `old-source`); [GeoNames Mnyera](https://www.geonames.org/search.html?q=Mnyera&country=TZ) |
| ruhudji | Ruhudji River (Samaki Camp; headwater waters add ~30 km) | river | blue_tigerfish, catfish | `UUUUUUUGPPGU` s (peak i) | as Mnyera (same operator, rotation and rod cap); more remote; guests swap camps midweek (~2 h Land Cruiser + 30 min boat). Vundu on fly: The Mission names the Kilombero River (Majestic Rivers); link to African Waters unverified | [36.2,-8.9] | E | Yellow Dog; Far Bank 2025; [The Mission vundu](https://themissionflymag.com/massive-slappers-vundu-on-fly/) |
| **tz_nyerere** |||||||||
| lake_nyerere | Lake Nyerere (Rufiji reservoir at Stiegler's Gorge, Nyerere NP north) | reservoir | tigerfish (to 30 lb, local reports) | `UUUUUUGGGGUU` s | 7 nights / 6 days, 10 anglers, aluminium boats; Dar → 45–50 min light aircraft → 45–60 min drive; camp name, flies, cost not stated; malaria area; permit unknown (park) | [37.85,-7.8] | E | [Aardvark Lake Nyerere](https://www.aardvarkmcleod.com/destination/tanzania-lake-nyerere/) |
| rufiji_camps | Rufiji River safari camps (Roho ya Selous, Asilia) | river | tigerfish | `UUUUUUUUUUUU` | camp activity; **strict catch and release**; months not stated; permit unknown | [38.2,-7.75] | E | [Asilia](https://www.asiliaafrica.com/experiences/fishing-safaris/) |
| usangu | Usangu wetlands (Usangu Expedition Camp, Ruaha NP) | lake (wetland) | unspecified | `UUUUUGGGUUUU` s | seasonal boating and fishing Jun–Aug, catch and release; species not stated. `flags: unverified` · **region-fit** (Ruaha, not Nyerere) | [34.2,-8.4] | E | Asilia |
| **tz_lakes** |||||||||
| rubondo | Rubondo Island, Lake Victoria (Rubondo Island Camp, Asilia) | lake | nile_perch, tilapia | `UUUUUUUUUUUU` | guided boats; fly and rules not stated; 2022 fact sheet unreadable | [31.85,-2.30] | E | Asilia; [wetu fact sheet 2022](https://wetu.com/Resources//32676/rubondo-island-camp_fishing-fact-sheet-2022.pdf) |
| kipili | Lake Tanganyika at Kipili (Lake Shore Lodge) | lake | tigerfish (species assumed *H. vittatus*, unconfirmed) | `UGGGGGGGGGGG` s | lodge season mid-Feb–mid-Dec; beach or boat in the bay; **tag and release** requested; Auric Air to Kipili airstrip (US$95 pp one way from Dar). Lake Tanganyika annual ban applies in TZ (dates unknown; see rules). Note: E2 `tz_lakes` code `GGGGGGGGGGGU` does not match the lodge season; set region code to `UGGGGGGGGGGG` | [30.60,-7.43] | E | [Safari Frank Lake Shore](https://safarifrank.com/accommodation/lake-shore/); [Auric Air](https://auricair.com/Destinations/Lake-Tanganyika_Kipili-Airstrip) |
| **tz_kili** |||||||||
| kili_streams | Kilimanjaro foothill streams (unnamed; "near Arusha") | stream | rainbow_trout (wild, tiny: 4–6 in) | `UUUUUUUUUUUU` | reopened 2021 after a long ban; single licensed guide (Dom Lever), licence covers up to the park boundary only; **no fishing inside the park**; indicator + two nymphs or small dries, barbless, release | [37.2,-3.2] | E | [Captain Experiences 2023](https://captainexperiences.com/blog/part-5-fishing-for-rainbow-trout-in-the-shadow-of-kili) |

Not built (no fly source): Lake Tanganyika yellowbelly/lake salmon, Mahale/Kigoma; Mt Meru, Usambara, Kitulo, Mufindi/Njombe trout.

**Rules (Tanzania):**
- National sport-fishing licence: none found. Fisheries Regulations 2009 (GN 308/2009) and 2018 amendment (GN 468/2018, export/import fees only) checked. confidence none → "rules not yet verified – contact lodge/operator". Sources: [FAOLEX tan215481](https://faolex.fao.org/docs/pdf/tan215481.pdf); [LEAP GN 308/2009](https://leap.unep.org/en/akn/tz/act/gn/2009/308/eng%402009-08-28).
- Kilombero: operator rules (fly only, rotation, 8 rods/week); permits bundled (TAWA/WMA fees unknown).
- Lake Tanganyika: Lake Tanganyika Authority annual ban since 2023; Tanzania implements; dates and effect on sport fishing not stated → `season.rule` text only, no `X` months; confidence low. Source: [Daily Maverick / ISS, 7 Aug 2025](https://www.dailymaverick.co.za/article/2025-08-07-overfishing-forces-zambias-third-lake-tanganyika-fishing-ban).
- Kilimanjaro NP: no fishing inside the park (Captain Experiences 2023).

### 13.15 Uganda

**Build:** phase 3 · `status:'phase3'` · advisory: none listed in E1; FCDO Uganda not fetched in these notes → "Check current travel advice".

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **ug_murchison** |||||||||
| murchison_nile | Victoria Nile below Murchison Falls (eddies below Baker's Rock, the Ledge, Devil's Cauldron) | river | nile_perch | `TTTTTTTTTTTT` i | bank or guided boat; UWA sport-fishing permit US$50/1 day, US$150/4 days, US$300/yr (EAC citizens and work-permit residents), EAC UGX 20,000/day; excludes park entry; tariff Jul 2024–Jun 2026 (likely **expired**). Lure/bait dominant; fly possible: 97 cm (~15 kg) on a big grey baitfish fished deep; Di5 too light, use lead-core; hooked fish run for the main current. Hazards: steep slippery gorge, unfenced camp, hippos. Months unknown: keep `T` until verified (dry-season claim unsourced). Tigerfish presence not sourced: omit. No C&R, slot or size rule found | falls [31.68,2.28]; Paraa [31.57,2.28] | E | [UWA tariff 2024–26 (3rd-party copy)](https://kabiza.com/wp-content/uploads/2025/02/uwa-Tariff-July-2024-June-2026.pdf); [UWA 2022–24](https://ugandawildlife.org/wp-content/uploads/2024/05/UWA-Conservation-Tariff-2022-to-2024.pdf); [The Mission Murchison](https://themissionflymag.com/murchison-falls/) |
| lake_mburo | Lake Mburo NP (designated site) | lake | tilapia (unsourced) | `UUUUUUUUUUUU` | UWA permit US$15/1 day, US$25/4 days + entry; no fly evidence. `status: unverified` · **region-fit** | [30.95,-0.62] | E | UWA tariff 2024–26 |
| kazinga_qenp | Kazinga Channel, Queen Elizabeth NP | river (channel) | unknown | `UUUUUUUUUUUU` | UWA permit US$15/1 day, US$25/4 days (**conflict**: fees summary says FNR US$20, FR US$15/day); no fly evidence. `status: unverified` · **region-fit** | [29.90,-0.17] | E | UWA tariff 2024–26 |
| jinja_victoria | Victoria Nile at Jinja and Lake Victoria (UG) | river + lake | nile_perch, tilapia (general knowledge, unverified) | `UUUUUUUUUUUU` | charters (Kwezi Outdoors listed on FishingBooker, not fetched); licence regime unknown. `status: unverified`, `flags: aggregator` · **region-fit** | [33.20,0.42] | E | [FishingBooker Kwezi](https://fishingbooker.com/charters/view/33770) |

Not built: Rwenzori and Mt Elgon (UG) trout (no fishery confirmed; [Sipi River page](https://www.insidemountelgonnationalpark.com/sipi-river/) shows none); Lake Albert (no source).

**Rules (Uganda):**
- UWA per-park permits as rows above; show "tariff period Jul 2024–Jun 2026; confirm current tariff with UWA" + `expired` pill. New tariffs took effect 1 Jul 2024 ([UWA news](https://ugandawildlife.org/news/changes-in-uwa-fees-for-tourism-services/)); no successor found. confidence high (as dated).
- Non-park recreational licence under the new Fisheries Act: not found.
- Mukene 14-days-a-month rule (Nov 2026) is commercial only: do not show ([AllAfrica](https://allafrica.com/stories/202611100516.html)).

### 13.16 Rwanda and Burundi

**Build:** info / phase 3 · country card only (E2: no water cards) · advisory: FCDO not fetched for either → "Check current travel advice".

| iso2 | Country card line | Evidence | sources |
|---|---|---|---|
| RW | No fly fishery found. Casual lake fishing: Akagera NP Lake Ihema (tilapia; Nile perch per source, unverified) and Lake Shakani (tilapia, catfish; C&R, keep 1; Shakani Campsite), park fishing permit on top of entry (fee unknown); Lake Muhazi (~40 min from Kigali: marbled lungfish, Nile tilapia, blue-spotted tilapia, catfish); Lake Kivu boat hire at Rubavu, Karongi, Rusizi. No trout in Nyungwe or the volcano streams in any source. | one tour-operator blog; no fly, trout or Nyungwe mention. **Do not show** its Lake Kivu "Nile perch and tigerfish" claim (likely erroneous; FishBase not checked) | [Bujuku Eco Tours](https://bujukuecotours.com/where-to-go-fishing-in-rwanda/) |
| BI | No recreational or fly fishing found (Lake Tanganyika at Bujumbura; Rusizi River). Burundi reportedly has not implemented the Lake Tanganyika annual ban. | searches found no sources | [Daily Maverick / ISS 2025](https://www.dailymaverick.co.za/article/2025-08-07-overfishing-forces-zambias-third-lake-tanganyika-fishing-ban) |

### 13.17 Ethiopia

**Build:** phase 3 · `status:'phase3'` · advisory **block** (FCDO, updated 26 Nov 2026): against all travel to all of Amhara (Lake Tana, Bahir Dar), Gambela, West/East/Kellem/Horo Gudru Wollega, parts of West and North Shewa, and within 10 km of the South Sudan and Kenya borders (incl. Lake Turkana shores, lower Omo delta); all but essential to East Shewa, West Guji, Guji, East Borena, Arsi. Bale and Gamo (Arba Minch) not named; demonstrations noted in Bale ([FCDO Ethiopia](https://gov.uk/foreign-travel-advice/ethiopia/regional-risks)).

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **et_bale** (Web and Danka stocked 1967 by Kenyan anglers and Peace Corps; club to 1975) |||||||||
| web_river | Web (Webb) River gorge, Bale Mountains NP (~3,000 m) | stream | rainbow_trout (12–20 in, to 3 lb+) | `PPGUUWWWWPPP` i | 45-min walk from Dinsho, ~300 ft descent; Addis ~250 km (~6 h); **catch and release only in the park; fines from ETB 1,000**; guide Taha Adem (retired park staff, described as the only person allowed to guide in the park; status since 2019 unknown); Goba guides not permitted in the park; Dinsho pension ~ETB 200/night (2019). Slowly stripped nymphs (~10–12 fish in 5 h). Guided 3-day tour listed on Clicatour (`aggregator`). Park fee: no official figure. `flags: old-source` | [39.78,7.10] | E | [Long Live the Sar 2019](https://longlivethesar.blogspot.com/2019/03/fishing-in-bale-mountains.html); [Clicatour](https://www.clicatour.com/en/excursion/etiopia/ethiopii/bale-mountains-3-days-guided-fly-fishing-tour-1772499655) |
| danka_shaya | Danka and Shaya rivers, Bale | stream | rainbow_trout (Danka stocked 1967) | `PPGUUWWWWPPP` i | guided, as Web; no reliable Shaya source; AI-assisted claim of browns and 1–5 kg fish **conflicts** with the 2019 first-hand report: do not show. `flags: unverified, aggregator` | [39.8,7.0] | E | Long Live the Sar 2019; [FishingWorldGuide Ethiopia (AI-assisted)](https://www.fishingworldguide.com/en/blog/fishing-in-ethiopia) |
| **et_rift** |||||||||
| lake_chamo | Lake Chamo (Arba Minch) | lake | nile_perch, tilapia, catfish | `GGGUUUUUUGGG` s | boat tours; trolling deep plugs or livebait dominant; **no first-hand fly reports**; dry season Oct–Mar; crocodile, hippo, malaria; permit unknown (regional). `status: unverified`, `flags: aggregator` | [37.56,5.85] | E | FishingWorldGuide Ethiopia (AI-assisted) |
| lake_abaya | Lake Abaya (turbid) | lake | nile_perch | `GGGUUUUUUGGG` s | boat; AI-assisted source only. `status: unverified`, `flags: aggregator` | [37.85,6.3] | E | FishingWorldGuide Ethiopia (AI-assisted) |
| lower_omo | Lower Omo River (Omorate / Jinka) | river | tigerfish (to 8 kg), nile_perch | `UUUUUUUUUUUU` | raft expeditions; AI-assisted source only; **block hazard** where within 10 km of the Kenya/South Sudan border (lower Omo delta): hide unless "Show advisory areas". `status: unverified`, `flags: aggregator` · **region-fit** (river, not a Rift lake) | [36.0,5.5] | E | FishingWorldGuide Ethiopia (AI-assisted); FCDO Ethiopia |

Not built: Lake Tana (catfish, tilapia, *Labeobarbus*; no fly evidence; **FCDO against all travel**, Amhara).

**Rules (Ethiopia):**
- Bale NP: C&R only, no killing, fines from ETB 1,000 (2019 report, `old-source`).
- Licence/park fee: no official EWCA or BMNP figure. AI-assisted figures (park permit ~ETB 1,200; 30-day licence ETB 2,500–4,000 from regional agricultural offices): `aggregator`, **do not show**. Rules card: "rules not yet verified – contact park/guide". confidence none.
- Closed season: none found.

### 13.18 Sudan, South Sudan and the Horn

**Build:** info / phase 3 · no freshwater water cards. Sudan's saltwater region `sd_nubian` is built from the saltwater notes, not here.

| iso2 | Country card line (freshwater) | Advisory | Evidence | sources |
|---|---|---|---|---|
| SS | No organised or commercial fly fishing. White Nile: Nile perch and tigerfish present (FishBase not checked); no operators; do not present as bookable. | **block**: FCDO against all travel (updated 25 Aug 2026; Ebola entry update) | only an AI-assisted aggregator page (not fetched); Pulitzer piece is commercial sector; no 2023–26 angling reports; no licensing authority identified | [FCDO South Sudan](https://www.gov.uk/foreign-travel-advice/south-sudan); [Pulitzer Center](https://pulitzercenter.org/stories/fledgling-fishing-sector-south-sudan-growing-threatened-lack-policies) |
| SD | No organised inland fly fishing (Nile). | **block**: FCDO against all travel (military conflict), except all but essential for the Hala'ib Triangle and Bir Tawil (updated 11 May 2026; current at 29 Nov 2026) | no operators or reports found | [FCDO Sudan](https://www.gov.uk/foreign-travel-advice/sudan) |
| ER | No freshwater fly fishing. | not fetched | no angling sources (one combined query only); no permanent large rivers except seasonal/border rivers (general geography, unsourced) | — (absence of evidence) |
| DJ | No freshwater fly fishing. | not fetched | no angling sources; notable inland waters hypersaline (Lac Assal, Lac Abbé; general geography, unsourced) | — (absence of evidence) |
| SO | No freshwater fly fishing. | not fetched | FAO 2005: ~250 t freshwater fish in civil-war-era artisanal catch; no inland stock research since the 1970s–80s; recreational fishing not mentioned `flags: old-source` | [FAO Somalia profile 2005](https://www.fao.org/fishery/docs/DOCUMENT/fcp/en/FI_CP_SO.pdf) |

### Waters: North, West and Central Africa (13.19–13.22)

Same table format, codes and build rules as 13.13 (see the header of `C2_waters_east_north_west_1.md`: `E` pins dashed, `flags:`/`status:` mapping, **region-fit**, `lastVerified:'2026-11-29'`). Saltwater regions (`ma_atlantic`, `ga_loango`, `ao_coast`, Western Sahara) are built from the saltwater notes (R8, R9), not here.
- More new species keys (define in Part F): `barbel` (Morocco, species not given), `pike` (*Esox lucius*), `dades_trout` (*Salmo multipunctata*, CR), `vundu`, `bagrus_bayad`, `labeobarbus` (genus-level, unconfirmed), `labeobarbus_cardozoi`, `brachyalestes_kingsleyae`, `african_pike_lineatus` (*Hepsetus lineatus*). Existing: `carp`.

### 13.19 Morocco

**Build:** phase 3 · `status:'phase3'` · advisory: none in E1; FCDO Morocco not fetched in these notes → "Check current travel advice". Rules card links to ANEF; dates come from the annual arrêté (do not hard-code beyond what is below).

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **ma_atlas** (mostly stocked or Atlantic-lineage brown trout; fry from the Azrou hatchery) |||||||||
| ifrane_streams | Ifrane streams (Oued Tizguit area) | stream | brown_trout | `XXGPPGTTGXXX` i | ANEF permit; day pass ~100 DH arranged the day before via hotel, tourist office or City Hall (Azrou/Ifrane), show to wardens (`unverified`, undated). **Oued Zaouia d'Ifrane + tributary Oued Zaghroun = permanent reserve, no fishing** (2017-18). Fri–Sun and holidays only on Group 1 waters (2017-18; 2026 unconfirmed) | [-5.11,33.53] | E | [Morocco.com](https://www.morocco.com/blog/the-middle-atlas-cedars-monkeys-trout-trekking-unknown-morocco/); [FAOLEX arrêté 2017-18](https://faolex.fao.org/docs/pdf/Mor179485.pdf) |
| azrou_streams | Azrou cedar-forest streams | stream | brown_trout, rainbow_trout | `XXGPPGTTGXXX` i | ANEF permit; best water often needs a hike, guide helps with access across village land. Guide: Karim Boutellaka (Azrou), profiled by The Mission (contact/URL not verified). `flags: unverified` | [-5.22,33.43] (Azrou town) | E | [City Tours Morocco](https://citytoursmorocco.com/morocco-fishing-guide); [The Mission](https://themissionflymag.com/morocco-fly-fishinkarim-boutellaka-high-fives/) |
| amghass | Amghass (Aghmas) permit lakes near Azrou: I (bait/lure, Sun + holidays, mornings, 8 trout), II (lures, barbless single hook, No-Kill), **III (fly only, barbless, No-Kill)** | stillwater | brown_trout, rainbow_trout | `TTGPPGXXGGTT` i | special permit 150 DH/day + No-Kill permit 50 DH (**2017-18 fees: do not show**); Amghass III open daily except Jul–Aug; boats and live bait banned; waders allowed for fly fishers only. The Mission's guide lists a C&R rainbow lake near Azrou open almost year-round (likely this; unconfirmed). `flags: old-source` | — | tbd (location unknown) | FAOLEX 2017-18; The Mission; [TripAdvisor ~2013](https://www.tripadvisor.com/ShowTopic-g293734-i9196-k6240893-One_day_fly_fishing_trout_excursion_from_Marrakech-Marrakech_Marrakech_Safi.html) (`old-source`) |
| oum_er_rbia | Upper Oum Er-Rbia (sources, Khénifra NP) | river | brown_trout, barbel, rainbow_trout (80,000 stocked 2022, title only) | `XXGPPGTTGXXX` i | ANEF permit; national trout opener held here 23 Feb 2025 (~450 anglers); The Mission guide: fastest and clearest water | [-5.4,33.0] | E | [GreenTimes 2025](https://greentimes.ma/blog/2025/02/24/beni-mellal-khenifra-ouverture-de-la-saison-de-la-peche-2025-2026/); City Tours Morocco; The Mission; [Le Matin 2022](https://lematin.ma/express/2022/implantation-80000-truites-arc-ciel-eaux-loum-er-rbia/379119.html) |
| aguelmam_azigza | Aguelmam Azigza (Khénifra) | lake | unknown | `XXXXUUUUUUUU` s | Group 3 natural lake: mid-May–31 Dec, Fri–Sun and holidays (2017-18, `old-source`); ANEF permit; species list not found | [-5.4467,32.9742] | F | FAOLEX 2017-18; [GeoNames Azigza](https://www.geonames.org/search.html?q=Azigza&country=MA) |
| lac_tislit | Lac Tislit (Imilchil) | lake | unknown | `XXXXUUUUUUUU` s | as Azigza (Group 3, 2017-18). **region-fit** (High Atlas) | [-5.6358,32.1961] | F | FAOLEX 2017-18; [GeoNames Tislit](https://www.geonames.org/search.html?q=Tislit&country=MA) |
| nfis_ouirgane | Nfis River at Ouirgane (~1 h from Marrakech) | river | trout | `XXGPPGTTGXXX` i | forum tip only; season group not confirmed (Group 1 dates assumed); no fly guide known in Marrakech (2013). `flags: old-source, unverified` · **region-fit** (High Atlas) | [-8.08,31.17] | E | TripAdvisor ~2013 |
| bin_el_ouidane | Bin El Ouidane reservoir (Azilal / Beni Mellal) | reservoir | largemouth_bass, pike, carp | `UUXXGPTTPPPU` i | non-trout species open from 10 May in lakes and reservoirs (2025-26); tourism page "best Mar–Jun, Sep–Nov" **conflicts** with the 10 May opening; 2017-18 reservoirs open daily into Feb. Shore, boat (dam rental from 500 MAD/day + licence) or kayak; guides from 500 MAD/day (none named); licence in Beni Mellal or online (`unverified`). Early morning, late afternoon. **region-fit** (warm-water) | [-6.45,32.12] | E | City Tours Morocco; [Aujourd'hui le Maroc 2025](https://aujourdhui.ma/societe/ouverture-de-la-peche-a-la-truite-pour-la-saison-2025-2026) |
| **ma_atlas: conservation-only** (`status:'conservation-only'`; no pin, no Fish here, no Recommend; awareness card only) |||||||||
| dades_trout | Dades and M'Goun headwaters (N'Ougouni, Aflafal, Imigmar; 2,150–2,375 m; ~22 km, Draa basin) | stream | dades_trout | `XXXXXXXXXXXX` s | **do not promote** (ethical closure). Critically Endangered; threats: water diversion, siltation, climate change, stocking of other lineages and rainbows. Flyfish Journal: "Ice Age" brown trout canyon near Ait Attou Ou Moussa, "the most endangered native trout on the African continent" (same or separate population unconfirmed) | — | tbd | [Clavero et al., Oryx](https://www.cambridge.org/core/journals/oryx/article/nowhere-to-swim-to-climate-change-and-conservation-of-the-relict-dades-trout-salmo-multipunctata-in-the-high-atlas-mountains-morocco/D1268F95CC1C61398687B1CE4FE1330E); [Flyfish Journal](https://theflyfishjournal.com/blogs/13-3-issue-features/morocco) |
| lake_isli | Lac d'Isli (*S. viridis*, green trout) | lake | — | `XXXXXXXXXXXX` s | **permanent reserve, no fishing** (2017-18). **conflict**: The Mission's guide profile lists Lake Isli among his waters. Show closed | — | tbd | FAOLEX 2017-18; Oryx; The Mission |
| lake_ifni | Lake Ifni (*S. akairos*, High Atlas) | lake | — | `XXXXXXXXXXXX` s | relict endemic; conservation awareness only; no fishing rule found | — | tbd | Oryx |

Not built: Ain Leuh and Al Massira (no source for species or season); Ouandrass and Draa (named only in The Mission's guide profile as endemic-trout waters: treat as conservation-only if added). Aguelmane Sidi Ali's *S. pallaryi* is extinct.

**Months basis (ma_atlas):** openers 23 Feb 2025, 8 Mar 2026 (Mar `G`, cold high water); Apr–May `P` (April evening mayfly and caddis, 2013 forum; Mar–May recommendation); Jul–Aug `T` (low warm water; fish streams above 2,000 m); Group 1 closed 1 Oct (2017-18) → Oct–Dec `X` on rivers. **conflict**: tourism page says Sep–Nov best; confirm the close date in the current arrêté. confidence low–medium.

**Rules (Morocco):**
- Authority: ANEF (replaced the Haut Commissariat aux Eaux et Forêts). Annual arrêté sets quotas, minimum sizes and open periods. 2026-27 inland season opened Sun 8 Mar 2026; 56 No-Kill sites (51 + 5 new); 26.7 M fry stocked the previous season. Sources: [Hespress FR, 7 Mar 2026](https://fr.hespress.com/465056-peche-continentale-ouverture-officielle-de-la-saison-2026-2027-dimanche-8-mars.html); [Maroc.ma, 9 Mar 2026](https://www.maroc.ma/fr/actualites/peche-continentale-ouverture-officielle-de-la-saison-2026-2027); [TelQuel](https://telquel.ma/instant-t/2026/03/07/peche-continentale-la-saison-2026-2027-souvre-ce-dimanche-8-mars_1977902/). confidence medium.
- Trout limit: max 8 per day, each over 24 cm (2025-26; 2026-27 values not obtained). Source: Aujourd'hui le Maroc 2025.
- Licences: Decree 2.23.968 (BO 7506, reported 18 May 2026): commercial, recreational and under-18 educational categories, issued per season; concessions 3 or 5 years by tender; fees not given ([Le Matin, 18 May 2026](https://lematin.ma/economie/lacs-barrages-oueds-le-maroc-reforme-la-peche-en-eaux-continentales/346409/amp)). **Show no fee** until the arrêté is obtained (2017-18 DH fees `old-source`; "from 100 MAD" `unverified`).
- 2017-18 structure (`old-source`, show as "historic rule, confirm"): Group 1 salmonid waters 12 Mar–1 Oct, Fri/Sat/Sun and holidays only; live bait and salmonid flesh banned; Group 3 natural lakes mid-May–31 Dec; permanent reserves Oued Zaouia d'Ifrane, Oued Zaghroun, Lac d'Isli; annual reserves on parts of Oued Ouaoumana and Oued Bou Regreg; combined bag 20 (max 8 trout, 2 pike, 10 black bass, 2 zander); minimum sizes trout 22 cm (now >24 cm), black bass 25, pike 55, zander 30, perch 20 cm; black bass compulsory release at Moulay Abdallah, Youssef Ben Tachfine, Ahl Souss, Igouzoulene, Sidi Abderrahmane, Oued Massa.
- No-Kill list (56 sites): not found → ask ANEF or the Fédération marocaine de la pêche écologique (30+ associations; framework agreement with ANEF encourages release).

### 13.20 Egypt (Lake Nasser)

**Build:** phase 3 · `status:'phase3'` · advisory **partial**: FCDO against all travel within 20 km of the Libya border and North Sinai; Aswan and Lake Nasser not listed ([Time Out summary of FCDO, 15 Jul 2026](https://www.timeout.com/uk/news/uk-do-not-travel-countries-full-list-summer-2026-071526)).

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **eg_nasser** |||||||||
| lake_nasser | Lake Nasser (live-aboard from Aswan) | reservoir | nile_perch, tiger_forskahlii, tilapia, vundu, bagrus_bayad | `TTPPPGGGGTTT` i | operator only: African Angler (Aswan; tim@african-angler.net; 5n/6d safaris, 7/8-day packages, short fly safaris from 2 nights, private charter with mother ship, day trips 07:30–16:30 any day; prices on request; site © 2007–2020 `old-source`); vessel "Nubiana" named by Memphis Tours. **No closed season; catch and release** (guides may keep small fish to eat); permit ~€50 usually in the package; passport copies 14 days before; issuer unknown. Perch 10–40 lb typical, fly record 67 lb; tigers 2–4 lb, to 16 lb (Aardvark: a "good" tiger is 5–6 lb, wary). Mar–Sep perch shallow (10–20 ft) after spawning tilapia; Oct–Feb deeper; big fish spawn Jan/Feb. **conflict**: African Angler stresses sight casting; Aardvark says fish structure, change sink rates with depth. Hazards: Nile crocodiles, desert heat and sun; heavy commercial netting noted. Tackle: no source (Part G) | [31.867,22.50] (High Dam [32.88,23.97] E) | F (lake centroid) | [African Angler](https://www.african-angler.net/fly-fishing-for-nile-perch); [Memphis Tours](https://www.memphistours.com/egypt/lake-nasser-fishing); [Aardvark Nasser](https://www.aardvarkmcleod.com/fishing-in-the-desert-lake-nasser-experience-by-alex-mcleod/); [Wikipedia Lake Nasser](https://en.wikipedia.org/wiki/Lake_Nasser) |

Other operators (existence only, not fetched; Part J `unverified`): [Adventure Fishing EU](https://adventurefishing.eu/egypt---lake-nasser), [World Sportfishing](https://www.worldsportfishing.com/egypt), [Victoria Travel](https://www.victoriatravel-eg.com/about-lake-nasser/), [Fly Fishers Republic](http://www.flyfishersrepublic.com/destinations/nile-perch-fly-fishing-lake-nasser/) (fetch failed).

Not built: the Nile around Cairo or Luxor (no evidence of organised fly fishing).

**Months basis:** Memphis Tours seasonality; Jan–Feb `T` (deep, spawning), Mar–May `P` (shallow, before peak heat; inference), Jun–Sep `G` (Jul–Aug extreme heat; inference), Oct–Dec `T` (deeper).

**Rules (Egypt):** no closed season; C&R; permit ~€50 via operator (authority unknown; Lake Nasser Development Authority likely, `unverified`). confidence low. Source: Memphis Tours (undated, © 2026).

### 13.21 Congo Basin (DRC, Republic of Congo, CAR)

**Build:** phase 3 (expedition) · `status:'phase3'` · every water card shows an "Expedition-grade: low fly success; bait and lure dominant" pill.
- **DRC** advisory **warn/block** (FCDO, updated 8 Oct 2026, current 28 Nov 2026): against all travel within 50 km of the CAR border, Haut-Uélé, Ituri, North and South Kivu, Maniema, Tanganyika, Haut-Lomami, Kwamouth territory (Mai-Ndombe); all but essential to N'djili and Kimbanseke districts (Kinshasa), Bangoka airport (Kisangani), N1 Menkao–Kenge road. Time Out summary also lists Kasaï Oriental. Health: Ebola (Bundibugyo) outbreak, WHO PHEIC 17 May 2026; some countries screen travellers from DRC ([FCDO DRC](https://www.gov.uk/foreign-travel-advice/democratic-republic-of-the-congo)).
- **RoC** advisory **partial**: against all travel within 50 km of the CAR border in Likouala (Odzala, Conkouati and Brazzaville not named).
- **CAR** advisory **block**: against all travel except to Bangui ([FCDO CAR](https://www.gov.uk/foreign-travel-advice/central-african-republic)).

| id | Water | type | species | months (ev) | access, permit, rules | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|
| **congo_basin** |||||||||
| congo_kinshasa | Congo River, Kinshasa area (DRC) | river | goliath_tigerfish, vundu | `UUUUUUGGGGGU` s | Goliath Tiger Fishing ("Michel And Guides Black River"); best Jul–Nov; main method live bait under a float; fly offered in quieter sections: 9 ft 10/11 wt, intermediate and sinking lines, 40 lb single-strand wire, ~6 in silver/red or silver/green flies; £2,200–2,550 pp/week (undated); basic tents; visa needs proof of US$1,500 for repatriation; **yellow fever vaccination mandatory**; operator arranges visitor permits (no licence body found). Hazards: Ebola, Kinshasa district advisory. `flags: unverified` (page undated) | [15.31,-4.32] | E (town) | [goliathtigerfishing.com](https://www.goliathtigerfishing.com/expeditions/kinshasa-dcr-congo/); FCDO DRC |
| congo_brazzaville | Congo River via Brazzaville (RoC) | river | goliath_tigerfish | `UUUUUGGGUUUU` s | Bucket List Fishing Trips: Jun–Aug, "Bait, Spinning, Fly Fishing"; US$4,900 for 7 nights / 6 days at a riverside lodge; local outfitter not named (page updated 13 Aug 2026). Also listed (not fetched): Congo Tigerfishing | [15.28,-4.27] | E (town) | [Bucket List Fishing Trips](https://bucketlistfishingtrips.com/destinations/africa/congo-river-goliath-tigerfish/); [Congo Tigerfishing](https://congotigerfishing.com/) |
| congo_tributary_2024 | Unnamed Congo River tributary, "halfway up the Congo", RoC ("Cape to Congo Fly Fishing tour", 2024) | river | goliath_tigerfish, tigerfish | `UUUUUUUUUUUU` | 30 ft dugout; 10 and 12 wt, sinking line, 50 lb leader, heavy wire, bespoke goliath flies; brush flies for *H. vittatus*. Result: 3 goliaths lost (one 40 lb+ broke the fly line), 1 vittatus landed. Trip month not stated | — | tbd | [Flylords, 5 Nov 2024](https://flylordsmag.com/exploring-the-congo-for-goliath-tigerfish/) |
| odzala_rivers | Lekoli and Mambili rivers, Odzala-Kokoua NP (RoC) | river | goliath_tigerfish (bait only), tigerfish, labeobarbus | `UUUUUUUUUUUU` | Tourette Fishing, guide Rob Scott (2014; current status unknown); ~14 h by road from Brazzaville; goliaths (~13 kg) only on live bait, author doubted fly targeting; *H. vittatus* and a 5.4 kg yellowfish on fly: 9 wt 300-grain, then floating lines, long leaders, weighted #2 Swamp Donkeys and Clousers in dark natural colours; trip at lowest water (month not given). Hazards: biting flies, river blindness, Ebola region, dangerous roads, log jams, storms. `flags: old-source` | [14.9,0.8] | E | [The Mission 2014](https://themissionflymag.com/a-goliath-african-pygmies-and-an-arm-full-of-rods/) |
| conkouati_rivers | Jungle rivers near Conkouati-Douli NP (coastal north RoC, near the Gabon border) | stream | labeobarbus_cardozoi, brachyalestes_kingsleyae, african_pike_lineatus | `UUUUUUUUUUUU` | survey trip, no operator (published 2 Feb 2026); rocky rivers 1–5 m wide reached by boat from estuarine lakes; 8 wt; flies: Game Changers, NYAPs, brush flies, Flashback Hare's Ear, PTN, GRHE, Royal Coachman, tungsten caddis with PTN hotspot dropper. Hazards: forest elephants, gorillas, border gear inspections. `status: unverified` · **region-fit** (coastal, not goliath water) | — | tbd | [The Mission, 2 Feb 2026](https://themissionflymag.com/soul-science-congo-fly-fishing/) |
| chinko_vovodo | Vovodo River near the Chinko confluence, Chinko Reserve (CAR) | river | goliath_tigerfish | `UGUUUUUUUUUU` s | **block** advisory (outside Bangui): hide unless "Show advisory areas"; only as an African Parks–sanctioned expedition; **killing fish prohibited in the reserve**. Goliath on fly Feb 2021 (dry season): 10 wt, 600-grain sink-tip, ~3 in tan streamer with large eyes, barbless; fly camp run by Ed Ghaui (2021). No roads; emergency landing on the supply flight reported. Also listed (not fetched): World Fishing Trips. `flags: old-source` | [23.5,6.5] (very approximate) | E | [IGFA, 28 May 2021](https://igfa.org/2021/05/28/david-and-goliath-an-angling-adventure-beyond-compare/); [World Fishing Trips](https://www.worldfishing-trips.com/trips/goliath-tiger-fishing-expedition/); FCDO CAR |

Not built: Lualaba, Kisangani (Bangoka airport advisory), Kinshasa rapids (no fly sources); "Mobula" expeditions (not found).

**Rules (Congo Basin):** no primary licence or permit body identified for DRC or RoC (operators arrange visitor permits); CAR Chinko: no-kill reserve rule (IGFA 2021). Closed seasons: none found. confidence none → "rules not yet verified – contact operator".

### 13.22 Other West, Central and North African countries

**Build:** info / phase 3 · country card only, no water cards · weak negatives say "No organised freshwater fly fishing found" (not "none exists"). Advisories from [Time Out summary of FCDO, 15 Jul 2026](https://www.timeout.com/uk/news/uk-do-not-travel-countries-full-list-summer-2026-071526) unless stated.

| iso2 | Country card line (freshwater) | Advisory | Evidence (strength) | sources |
|---|---|---|---|---|
| GA | No organised freshwater fly fishing (Ogooué, Ivindo); fly trips are surf and estuary (built from the saltwater notes). | not on the FCDO list | Aardvark Gabon trip is saltwater, no tigerfish or pike (2017, `old-source`); Loango "sports fishing" tours not fetched (medium) | [Aardvark Gabon](https://www.aardvarkmcleod.com/gabon-fly-fishing-in-the-jungle/); [Gabon Travel and Tours](https://gabontravelandtours.com/tours/fishing-adventure-at-loango-national-park/) |
| CM | No freshwater fly fishing found; Bamenda highlands trout unverified (and North-West region under an all-travel warning). *H. brevis* and *H. forskahlii* occur in Cameroon rivers. E1's "capitaine" combo trip comes from the saltwater notes, not covered here. | **block**: Bakassi, parts of Far-North, North-West, South-West; within 40 km of the CAR, Chad and Nigeria borders | no source found (medium) | Time Out / FCDO; [Aardvark tigerfish tips](https://www.aardvarkmcleod.com/tigerfish-top-tips/) |
| GQ | No freshwater angling evidence. E1 status `not-researched` stands. | not on the FCDO list | none found (weak) | — |
| DZ | No fishery. *Salmo macrostigma* (coastal mountains, "of uncertain validity"): conservation awareness only. | partial: within 30 km of the Libya, Mauritania, Mali, Niger and Tunisia borders | no fly source (medium) | [Clavero et al., Oryx](https://www.cambridge.org/core/journals/oryx/article/nowhere-to-swim-to-climate-change-and-conservation-of-the-relict-dades-trout-salmo-multipunctata-in-the-high-atlas-mountains-morocco/D1268F95CC1C61398687B1CE4FE1330E) |
| TN | No fly operator found. | partial: parts of the west and south | none found (weak) | Time Out / FCDO |
| LY | No fly operator found. | **block**: all except Tripoli, Benghazi, Misrata (all but essential there) | none found (weak) | Time Out / FCDO |
| ML | No fly fishery found. | **block**: whole country | none found (weak) | Time Out / FCDO |
| TD | Not researched (E1); no fly evidence in the general search. | **block**: northern provinces, Kanem, Lake Chad region, within 30 km of borders | none found (weak) | Time Out / FCDO |
| NG | Not researched (E1); no fly evidence in the general search. | **block**: Borno, Yobe, Adamawa, Gombe, Kaduna, Katsina, Zamfara; riverine areas of Delta, Bayelsa, Rivers, Akwa Ibom, Cross River | none found (weak) | Time Out / FCDO |
| CI | No fly evidence. | partial: within 40 km of the Burkina Faso and Mali borders | none found (weak) | Time Out / FCDO |
| GH | No fly evidence. Lake Volta holds Nile perch, tigerfish and tilapia-type species, but no fly operator or report found. | not on the FCDO list | no country-specific search run (weak) | Time Out / FCDO |
| SN, GM, GN, SL, LR | No organised freshwater fly fishing found (Niger and Gambia rivers: no fly operators or reports). Saltwater content (SN, SL) comes from the saltwater notes. GM and GN keep E1 `not-researched`. | not on the FCDO list | no country-specific searches for SN, GM, GN, SL (weak) | Time Out / FCDO |

Not covered by these notes (keep E1 status; freshwater "No information yet"): MR, GW, CV, ST, AO (freshwater), EH, TG, BJ, NE, BF. FCDO advisories for NE and BF were not fetched.

**Conventions for 13.23–13.35 (saltwater and estuary waters)**

- Columns and codes are the same as 13.1: Part C month codes (`P G T W X U`), ev `s` (sourced season statement) or `i` (inferred), precision `R F V T E tbd`, `p:[lon,lat]`.
- Extra columns: **tide / moon** (the input for `ConditionRule`), **season, price** (per week unless stated, in the sourced currency and year; never convert), **operatorIds**.
- `$` with no currency code in a source = `USD (assumed)`. Store `currency:'USD', flags:['conflict']` with a note.
- If a row has `status:'unverified'`, show the Unverified pill. If it has `flags:['aggregator']`, show "Low-confidence source".
- E2 info-only countries (GW, SL, SN, CV, ST, MR, CM, ER, DJ, SO): store their rows as `Water` so the country card can list "Known waters". **Do not draw pins** for them.
- Coordinates come from `coordinates_and_sa_gaps.md` when it has the point. Every other point is an `E` estimate from general geography: show the dashed ring and verify it in §4.6.
- Regulation, hazard and operator ids first appear in these sections. Add each to `regulations.js`, `hazards.js` and `operators.js` if Parts H, I and J do not already have it, and merge duplicates by name.
- Saltwater months rate the **fly** fishery. If a source covers only conventional tackle, use `U` or `T` and the flag `fly-unverified` (a new flag value; add it to the `flags` enum).

**New species keys used below (add to Part F; give `sci` only where a source gives it):**
`triggerfish` (generic, where the source does not name the species), `greenspot_trevally`, `bonefish` (do not hard-code *Albula vulpes* for the Indian Ocean: FOSAF uses it, but *A. glossodonta* is unverified general knowledge), `indo_pacific_permit` (*Trachinotus blochii*, from IGFA and Reef Life Survey titles), `milkfish` (*Chanos chanos*), `yellowmargin_trigger`, `titan_trigger`, `picasso_trigger`, `bumphead` (*Bolbometopon muricatum*, IUCN VU in a 2012 press release), `queenfish` (needlescale, *Scomberoides tol*; venomous anal spines), `bigeye_trevally` (*Caranx sexfasciatus*), `ladyfish`, `king_mackerel`, `queen_mackerel`, `couta`, `cobia`, `crimson_snapper`, `bohar_snapper`, `mangrove_snapper`, `dogtooth_tuna`, `grouper`, `sailfish`, `black_marlin`, `white_marlin`, `marlin`, `dorado`, `wahoo`, `bonito`, `tarpon` (Atlantic, *Megalops atlanticus*, IUCN VU; assessment year unverified), `african_threadfin` (giant African threadfin), `jack_crevalle`, `longfin_jack`, `cubera_snapper`, `brown_snapper`, `guinean_barracuda`, `barracuda`, `senegalese_kob`, `meagre` (*Argyrosomus regius*), `gilthead_bream`, `ray`, `kob` (generic *Argyrosomus*, used where the source does not say dusky or silver), `geelbek`, `wc_steenbras` (west coast steenbras), `galjoen`, `blacktail`, `snoek`, `bronze_whaler`, `captain_fish`, `guitarfish`. 13.1 already defines `gt`, `garrick` (= leerfish, *Lichia amia*), `spotted_grunter`, `dusky_kob`, `elf` (= bluefish, *Pomatomus saltatrix*), `brassy_kingfish`, `bluefin_trevally`, `white_steenbras`, `yellowtail` and `yellowfin_tuna`.

---

### 13.23 South Africa coast and estuaries (additions to 13.1)

Build: phase 1 · ZA `live` · advisory: none on the coast (FMD alerts are inland). Add the new rows to the region named in each row. Do not re-add any 13.1 row; apply the amendments below to the existing rows instead.

**New waters**

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mtentu | za_sunshine_coast (OWNER: about 400 km from the region centre; consider a new `za_wild_coast`) | Mtentu estuary (Wild Coast) | estuary | gt | `UUUUUUUUUUUU` | — | — | Only source is paywalled ("unexplained GT behaviour"). `za_dffe_marine_permit`. status `unverified` | — | [30.05,-31.24] | E | [The Mission 2022](https://themissionflymag.com/south-african-giant-trevally/) |
| durban_umgeni | za_kzn_coast | Durban harbour and Umgeni mouth | estuary | garrick, gt | `UUUUUUUUUUUU` | — | — | Conventional catch reports only (ECR titles, not fetched). flags `fly-unverified`. Harbour point [31.03,-29.87] E is the same as kzn_surf_garrick, so pin the Umgeni mouth | — | [31.04,-29.81] | E | [ECR Durban harbour garrick](https://www.ecr.co.za/news/sport/garrick-biting-in-durban-harbour/) |
| strandfontein_fb | za_west_overberg | Strandfontein Beach (False Bay) | surf | kob, geelbek | `GGUUUUUUUUUG` i | — | summer | West of Agulhas: kob 5 at 50 cm, geelbek 2 at 60 cm (`za_mlra_annex7`). MPA status not checked | — | [18.56,-34.09] | E | [FOSAF offshore (undated)](https://fosaf.co.za/guide-offshore-saltwater.php) |

**Amendments to 13.1 rows** (append; keep the existing text)

| 13.1 id | Add | Source |
|---|---|---|
| kosi_bay | access: you need a bait licence to pump sand prawns (50/day). Gates 06:00–18:00. About 5 h from Durban. Reception +27 (0)35 592 0236. Launch register and SAMSA boat rules. Without a 4x4 permit, Kosi Mouth is about a 2 km guided walk; 4x4 permits for the Mouth, Bhanga Nek and Black Rock are first come, first served at reception. Ezemvelo overnight fishing R240 (minimum 2 people, by prior arrangement; 2025/26 tariff, **expired** 31 Oct 2026). iSimangaliso does not accept the Rhino Club card for angling access (Sep 2023). desc: a GT of about 30 kg was taken on live bait during a run in the lakes (undated; release urged). About 300 gill nets (about 23 km) were removed in the past year, and Dr Scotty Kyle says catch rates are unsustainable. operatorIds `[]` (no fly guide found) | [KZN Wildlife Kosi](https://kznwildlife.com/ecotourism-home/item/kosi-bay.html); [EKZNW 2025/26](https://drakensberghikes.com/images/downloads/EKZNW_2025_2026.pdf); [Zululand Observer 2023](https://citizen.co.za/zululand-observer/news-headlines/local-news/2023/09/26/anglers-decry-isimangaliso-decision-over-ezemvelo-rhino-card); [ECR](https://www.ecr.co.za/news/sport/big-gt-action-kosi-bay/); [Daily Maverick 2026](https://www.dailymaverick.co.za/article/2026-08-17-gill-nets-galore-in-kosi-lakes-despite-illegal-fishing-clampdown/) |
| maputaland_surf | name: `Rocktail Bay, Mabibi and Sodwana surf`. towns: Sodwana [32.68,-27.54] E. desc: Andy Coetzee pioneered the Kosi–Sodwana GT fishery (no URL). An adult GT aggregation of about 5,000 fish forms once a year in southern Mozambique (time, moon and place not given). tide: low light and strong tides are best, and rough surf from strong wind has worked. The rule "GT on a rising tide at new/full moon springs" is **not** confirmed: evidence `anecdotal` | The Mission 2022; [FOSAF onshore](https://fosaf.co.za/guide-onshore-saltwater.php) |
| kzn_surf_garrick | best: garrick on a rocky point on a low pushing tide, early and late; they follow the sardine run. Elf on a low pushing tide, early and late; schools arrive in May and move south in December. **Conflict:** FOSAF says elf close Sep–Nov; use DFFE 1 Oct–30 Nov | FOSAF onshore; [DFFE 2025](https://www.gov.za/news/media-statements/forestry-fisheries-and-environment-clarifies-seasonal-closure-shad-south) |
| st_lucia | sources: add the KZN Wildlife St Lucia Estuary page (not fetched). Keep `UUUUUUUUUUUU` and "Check iSimangaliso rules" | [KZN Wildlife St Lucia](https://kznwildlife.com/ecotourism-home/item/st-lucia-estuary.html) |
| keurbooms | desc: 12 sessions (Sep–Oct 2026) gave 24 grunter, 14 garrick, 17 southern mullet, 3 Cape stumpnose and 1 white steenbras; floods filled the channels. tide: the garrick came at the drop-off once the tide was right | [FOSAF Garden Route](https://www.fosaf.org.za/report-garden-route.php) |
| knysna | desc: grunter tail at dusk and first light but are hard to target in murky, weedy water; a juvenile garrick took a Spookvlieg. operatorIds `op_adventure_on_fly`. Charter: 6 h, start times follow the tides, rods and flies included; ZAR 4,450 pp (FAQ) vs USD 513 per boat (widget), **conflict**; local licence required; C&R allowed | FOSAF Garden Route; [FishingBooker 30688](https://fishingbooker.com/charters/view/30688) |
| swartvlei | operatorIds `op_mavungana`, `op_adventure_on_fly`. desc: a kob on a 5 wt with 4 lb tippet; strong white steenbras recruitment and a steenbras on a crab pattern (2026). Tactics: poppers against structure for garrick; sinking lines down drop-offs (one is 12 m); 6–7 wt for grunter with small unweighted flies and extra-long thin leaders. topFlies: Ryan's Hi Vis Orange Iron Man, Ryan's Grunter Micro Flexo | FOSAF Garden Route; [Mavungana estuary](https://www.flyfishing.co.za/pages/estaury-sightfishing-on-the-garden-route) |
| breede | operatorIds `op_flydotfish` (status `unverified`). desc: in 2026 the kob were mostly small, some 60–70 cm; water close to 20 °C and murky after wind; Jared Odell took grunter and steenbras on dry flies in September. Kob also take the Sponge Bob Slider on an intermediate line (5–10 s countdown, slow strip; 2013) | FOSAF Garden Route; [Flydotfish 2019](https://flydotfish.com/?p=485); [The Mission 2013](https://themissionflymag.com/dusky-kob-and-the-sponge-bob-slider/) |
| kowie | operatorIds `op_tokoloshi`. USD 655 for a 1-night trip for 2 (conflicts with the GBP FAQ). The guide also runs the Fish River | [FishingBooker 15507](https://fishingbooker.com/charters/view/15507) |
| kenton_blind | towns: Kariega mouth [26.68,-33.68] E, Bushmans mouth [26.66,-33.69] E (red tide in Jul 2015). topFlies: White Fritz (fast near the top or very slow near the bottom), GRHE, Clousers, Deceivers, Crazy Charlies, Salty Buggers. Tackle: 5 and 9 wt, plus a 4 wt with 6 lb tippet | [Fish The Fly 2015](https://fishthefly.co.za/?p=560) |
| langebaan | rules: MPA proclaimed by GN R1429 (GG 21948, 29 Dec 2000) under MLRA s43. Northern boundary runs from Leentjiesklip No.2 (S33°03.707′) to Salamander Point (S33°04.323′ E017°59.795′); geofence the restricted and sanctuary zones as no-fishing. Kob west of Agulhas: 5 at 50 cm. Species: sight-cast guitarfish too. operatorIds `op_fly_fish_cape_town` (package: guide, permits, reserve entry, lunch, tackle; price on request) | [Wikipedia](https://en.wikipedia.org/wiki/Langebaan_Lagoon); [sa-venues](https://www.sa-venues.com/things-to-do/westerncape/fly-fish-cape-town/); [acts.co.za Annex 7](https://source.acts.co.za/marine-living-resources-act-1998/r1111_annexure_7__recreational.php) |
| de_mond | operatorIds `op_fly_fish_cape_town` (poppers, sliders, technical flats stalking; wading only). access: no cast-netting; reserve office 087 087 3931, reservations 087 087 8250 | sa-venues; [CapeNature De Mond](https://capenature.co.za/uploads/files/Cape-Nature-De-Mond-V1-08.04.24.pdf) |
| klein_river | hazard: the mouth breached naturally in 2025 (headline only) | [CapeNature 2025](https://www.capenature.co.za/news/2025/rivers-watersheds-and-the-klein-estuary-a-2025-natural-breach-event) |
| cape_offshore | best: WC offshore Mar–May and Oct–Dec; some years yellowfin in January; snoek Jun–Sep. desc: an unnamed Hout Bay charter "regularly" lands tuna on fly (yellowfin of 80 kg and 76 kg on fly). Access from Hout Bay [18.35,-34.05] E, Simon's Town, Gordon's Bay; book Cape Charter Boat Association members. FishingBooker Cape Point yellowtail charters are not verified for fly | FOSAF offshore; [FishingBooker 42365](https://fishingbooker.com/charters/view/42365) |

**Not added (no fly source found; do not create cards):** Sundays, Gamtoos, Gourits (FOSAF "no fishing reported", Sep–Oct 2026), Duiwenhoks, Berg River/Velddrif (EMP draft 2021 not read), Olifants mouth, Saldanha, Kleinmond, Bot River.

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_mavungana | Mavungana Flyfishing CC (Dullstroom) | guide | info@flyfishing.co.za · +27 13 254 0270 | flyfishing.co.za | active | Swartvlei guide with 20+ years on the system; also runs a central Angola surf tarpon trip (13.31) |
| op_adventure_on_fly | Adventure On Fly (Capt. Chris Wood, Thesen Island, Knysna) | guide | via FishingBooker | fishingbooker.com/charters/view/30688 | active | Season 1 Sep–15 May. **Not Namibian** (correction) |
| op_tokoloshi | Tokoloshi Expeditions (Ralph Kirsten) | guide | via FishingBooker | fishingbooker.com/charters/view/15507 | active | Conventional with a fly option; fly gear included |
| op_fly_fish_cape_town | Fly Fish Cape Town (Graeme Field) | guide | +27 (0)82 379 0349 | — | unverified | Listing undated; no website |
| op_flydotfish | Flydotfish (Karoolskraal camps, Breede) | camp | — | flydotfish.com | unverified | Page 2019; private water; groups of 3–6; tackle not included |

**Rules and permits**

| id | Issuer | Rule (user-facing) | Confidence · flags | Source |
|---|---|---|---|---|
| za_dffe_marine_permit | DFFE | A personal recreational permit is required for all marine and estuary angling. Buy it at the Post Office or online at fishing.dffe.gov.za (Oct 2023; iOS download reportedly fails, so use Chrome on Windows or Android). A digital copy on your phone is accepted. Draft fees from 1 Apr 2025: R76/yr, R50 for 4 weeks, R8 application, vessel R96/yr or R55 short-term, CPI-adjusted each year for 5 years. A charter page (Oct 2026) quotes R79/yr and R56/month online, R100/R130 through charters. Show "price as shown in the portal"; do not hard-code | medium · `draft`, `conflict` | [GN 5928 GG 52199](https://www.gov.za/sites/default/files/gcis_document/202503/52199gon5928.pdf); [The Atlantic Drift](https://www.theatlanticdrift.co.za/guides/fishing-permit); [CapeNature De Mond](https://capenature.co.za/uploads/files/Cape-Nature-De-Mond-V1-08.04.24.pdf) |
| za_mlra_annex7 | DFFE (MLRA R1111 Annexure 7; last amendment shown R.959, 23 Nov 2012) | The only binding recreational limits: DFFE **withdrew its brochure in January 2024**. Size / bag per person per day: garrick 70 cm / 2 · kob **west of Agulhas** 50 / 5 · kob in estuaries and from the shore **east of Agulhas** 60 / 1 · kob from a boat at sea, Agulhas–Umtamvuna 50 / 5 (only 1 over 110 cm) · elf 30 / 4 · yellowtail none / 10 · white steenbras 60 / 1 · galjoen 35 / 2 · spotted grunter 40 / 5 · geelbek 60 / 2 · white stumpnose (size not listed) / 10 · raggedtooth, spotted gully shark, striped catshark 1 each. DFFE will align conflicting Annexure 2 and 7 provisions | high · — | [acts.co.za Annex 7](https://source.acts.co.za/marine-living-resources-act-1998/r1111_annexure_7__recreational.php); [DFFE 12 Sep 2025](https://www.gov.za/news/media-statements/forestry-fisheries-and-environment-clarifies-seasonal-closure-shad-south) |
| za_linefish_old | ORI/Oritag summary (2017/18 brochure era) | Show only with "verify": kingfishes (*Caranx*, *Carangoides*) 5/day with no minimum size (Annexure 10 has no kingfish entry; GT is not listed separately) · kob from a boat in KZN 40 cm / 5 (1 over 110 cm) · silver kob 50 / 5 · billfish 5/day · overall 10 fish per person per day; unlisted species 10/day · recreational species may not be sold (garrick and grunter are recreational-only) · spearfishing permit holders may not fish in estuaries · keep head and tail on landed fish | low · `old` | [ORI linefish regs](https://www.oritag.org.za/Content/UserContent/documents/Linefishing-regs-for-the-smart-phone-interactive.pdf); [acts.co.za Annex 10](https://www.acts.co.za/marine-living-resources-act-1998/r1111_annexure_10__size_and_ma.php) |
| za_elf_closure | DFFE | Elf (shad) closed **1 Oct–30 Nov**: you may not catch, possess, transport or sell them. Gate: `elf` = `X` in Oct and Nov in every ZA water. FOSAF's "KZN Sep–Nov" conflicts; DFFE wins | high · — | DFFE 12 Sep 2025 |
| za_galjoen_closure | DFFE (Annexure 7) | Galjoen closed 15 Oct to the last day of February. Gate it | high · — | acts.co.za Annex 7 |
| za_kosi_rules | Ezemvelo KZN Wildlife | The 13.1 kosi_bay access text plus the amendment above, as one rules card | medium · undated page | KZN Wildlife Kosi |
| za_langebaan_mpa | SANParks / DFFE | Fishing only in the northern controlled zone. The restricted zone is no-fishing (non-powered vessels only) and the southern sanctuary is closed to all access. A 2026–2030 management plan was drafted (comment closed 6 Jul 2026), so zoning may change: show a "zoning under review" banner | medium · zone lines from Wikipedia | Wikipedia; [GN 7558](https://www.gov.za/sites/default/files/gcis_document/202606/54783gon7558.pdf) |
| za_demond_reserve | CapeNature | No angling 17:00–07:30. Gates 07:30–16:00. No bait collecting or cast-netting. Recreational permit required. East of Agulhas: kob 1 at 60 cm | high · file dated 8 Apr 2024 | CapeNature De Mond |
| za_sanparks_fishing | SANParks | Fishing permits are sold at Addo Elephant, Agulhas, Bontebok, Ai-Ais/Richtersveld and West Coast NPs; no fees or rules are published. Tsitsikamma MPA was rezoned so that local Tsitsikamma residents may fish 20% of the coastline. Treat it as closed to visitors until confirmed (inferred) | low · — | [SANParks fishing](https://www.sanparks.org/travel/plan/what-to-do/activities/fishing) |

Conservation note (card text): WWF-SASSI has species pages (not fetched). ORI runs Oritag tagging (programme not researched). Kosi Bay encourages tag-and-release.

---

### 13.24 Mozambique coast

Build: phase 3 · MZ `phase3` · advisory: **block** for Cabo Delgado (`hz_mz_cabo_delgado`); warn for Nampula's Memba and Eráti only; the inland Niassa block (Mecula, Marrupa) is in Part I. Region `mz_coast`, plus `mz_north` for the Quirimbas. Fly on this coast is an add-on to conventional and popper trips. No dedicated flats fly operator was found.

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| bazaruto | mz_coast | Bazaruto Archipelago (incl. Benguerra) | reef, flats, bluewater | gt, queenfish, king_mackerel, queen_mackerel, barracuda, bonito, crimson_snapper, sailfish, marlin, bonefish | `UGGGGGUUGGGG` s (operator windows 2024) | — | FishBazaruto 2024 windows 1 Feb–25 Mar, 17 Apr–30 Jun, 1 Sep–20 Dec. 6 nights / 4 fishing days USD 2,920 pp (4 sharing) to USD 6,903 (single). Benguerra Lodge from USD 920 pp per night (2023). Reef fly better in summer; fast-sinking lines over reefs 10–40 m | `mz_bazaruto_np`. **Bonefish ("some of the world's most giant") and permit: reported, no fly operator or catch verified** | op_fishbazaruto, op_benguerra, op_aardvark_mcleod | [35.4500,-21.7500] | F | [FishBazaruto 2024 PDF](https://thesardine.co.za/wp-content/uploads/2024/01/FishBazaruto.com-2024-Packages-SADEC.pdf); [Aardvark Benguerra](https://www.aardvarkmcleod.com/destination/benguerra-lodge/); [Wikipedia](https://en.wikipedia.org/wiki/Bazaruto_Archipelago); [Sportquest MZ](https://www.sportquestholidays.com/destinations/mozambique-fishing/) |
| pomene | mz_coast | Pomene Reserve | surf, reef (boat and shore) | gt, queenfish, ladyfish, bonefish | `UUPPPPPGGGUU` s | — | Mar–Oct, peak Mar–Jul (whole coast). 4 anglers a week. Price not shown | Billed as the "GT capital of Mozambique". Park rules not found | op_sportquest | [35.58,-22.90] | E | Sportquest MZ (undated) |
| baboon_point | mz_coast | Baboon Point | surf | gt, queenfish, king_mackerel | `UUPPPPPGGGUU` i | — | Shore GTs (one over 50 lb), from reviews | location not given | op_sportquest | — | tbd | Sportquest MZ |
| barra_inhambane | mz_coast | Barra (Inhambane) estuary channel and reef | estuary, reef | queen_mackerel, sailfish, marlin, cobia, couta, gt | `GGGGUUUUUGGG` s | The outgoing tide pulls bait to ambush points; couta feed as the flood starts | Best Oct–Apr ("the hotter months") | Fly mentioned only in passing. flags `fly-unverified`, `old-source` (2016, mod. 2019) | — | [35.52,-23.79] | E | [The Sardine News](https://thesardine.co.za/?p=9095) |
| ponta_do_ouro | mz_coast | Ponta do Ouro Partial Marine Reserve (Maputo NP) | surf, reef | — | `UUUUUUUUUUUU` | — | — | `mz_maputo_np_licence`. Gaf Adventures charter (search title only; fly not verified). status `unverified` | op_gaf_adventures | [32.89,-26.84] | E | [Parque Maputo rates](https://parquemaputo.gov.mz/en/the-park/rates-and-fees); [FishingBooker 11578](https://fishingbooker.com/charters/view/11578) |
| quirimbas | mz_north | Quirimbas (Ibo) | bluewater | black_marlin | `UUUUUUUUUUUU` | — | — | **Blocked** (`hz_mz_cabo_delgado`): no booking CTA | — | [40.60,-12.35] | E | Sportquest MZ; [FCDO](https://www.gov.uk/foreign-travel-advice/mozambique/warnings-and-insurance) |

**Not added:** Tofo, Inhaca, Ilha de Moçambique (no fly source; Ilha is not under an FCDO "against travel" warning). Southern Mozambique GT aggregation: no time or moon sourced, so no water.

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_fishbazaruto | FishBazaruto (Capt. Duarte Rato; from Anantara Bazaruto) | guide | +258 84 639 0466 | fishbazaruto.com | active | Fly is an option alongside GT popping, jigging and light tackle; park fishing licences not included |
| op_benguerra | Benguerra Lodge | lodge | via agent | aardvarkmcleod.com/destination/benguerra-lodge/ | active | Fly targets named are mackerels, barracuda, bonito and crimson snapper |
| op_sportquest | Sportquest Holidays (UK) | agent | — | sportquestholidays.com | active | Also sells Sudan, Madagascar, Angola and Namibia trips |
| op_aardvark_mcleod | Aardvark McLeod (UK) | agent | +44 (0)1980 847389 (Charlotte Chilcott, Gabon) | aardvarkmcleod.com | active | Used in 13.24–13.34 |
| op_gaf_adventures | Gaf Adventures (Ponta do Ouro) | guide | via FishingBooker | fishingbooker.com/charters/view/11578 | unverified | Not fetched |

**Rules and permits**

| id | Issuer | Rule | Confidence · flags | Source |
|---|---|---|---|---|
| mz_maputo_np_licence | Parque Nacional de Maputo (Decreto 82/2021) | Surface fishing licence, nationals and foreign residents / foreigners: daily 400 / 1,600 MT · weekly 800 / 3,300 MT · monthly 1,200 / 4,900 MT · annual 1,600 MT / not listed. Capture Pass 1,000 MT. Park entry per day: 400 MT nationals, 600 MT SADC, 900 MT others. Spearfishing has its own tiers | high · page modified 4 Aug 2026 | Parque Maputo rates |
| mz_bazaruto_np | Bazaruto Archipelago NP | Park fee USD 15 pp per stay (operator quote). The park also charges an entry tax (per person per day), boat tax, dive tax and a **sport fishing tax per person per month** (amounts not shown). No fishing or harvesting in Total Protection zones (red markers) | medium · amounts missing | [African Parks Bazaruto](https://www.africanparks.org/node/940); FishBazaruto 2024 |
| mz_national_licence | unknown (likely Ministry of the Sea / ADNAP) | Show "national recreational licence: not verified; ask your operator" | none | [MZ High Commission UK (not fetched)](https://mozambiquehighcommission.org.uk/fishing-in-mozambique.html) |
| hz_mz_cabo_delgado (hazard) | UK FCDO (updated 20 Aug 2026; current at 15 Nov 2026) | Against all travel to Cabo Delgado, except Palma town and the area around Pemba and Afungi (all but essential travel). Ibo and the Quirimbas are inside the province: severity `block` (reading of the text) | high | FCDO |
| hz_mz_nampula (hazard) | UK FCDO | Against all travel to Memba and Eráti districts only. severity `warn` | high | FCDO |

### 13.25 Tanzania and Kenya coast

Build: phase 2 (KE `ke_coast`) / phase 3 (TZ, info) · advisory: KE partial (north-east counties, Part I; Lamu coverage not checked); TZ none fetched. Kenya's fly product is **billfish on fly, teased up and switched from boats**. No flats fly operator was found in Kenya or Tanzania.

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| watamu | ke_coast | Watamu: the Banks (just north of the hotel) and the Rips (16–22 miles out) | bluewater, reef | sailfish, marlin, gt, bluefin_trevally, barracuda, king_mackerel, dorado, bonito | `PPPGGGGGTTGG` i | — | Fishable all 12 months (Hemingways). FishPal: best mid-Dec to late Mar. Sailfish: Feb–Apr "great"; Jan, May–Aug, Nov–Dec "good"; Sep–Oct "not ideal" (aggregator). 20–33 ft boats, 06:30 to 16:00–17:00, 20 guests; price by room and season | `ke_kws_mpa_anchoring`, `ke_county_licence`. Sailfish on fly documented in Feb 2001: 30 kg released, fish teased up, a 12 wt judged too soft to set the hook. Kingfish on fly in the estuary | op_hemingways, op_aardvark_mcleod | [40.02,-3.35] | E | [Aardvark Hemingways (2023)](https://www.aardvarkmcleod.com/destination/hemingways-watamu-kenya); [FishPal](https://fishpal.com/International/Kenya/whenwheretofish.html); [Captain Experiences (agg)](https://captainexperiences.com/locations/kenya/watamu/seasonality); [Johan Marais](https://www.johanmarais.co.za/posts/20220603-fly-fishing-in-watamu) |
| malindi | ke_coast | Malindi (inshore; marlin at the Rips about 30 km out) | bluewater | sailfish, marlin | `GGGGGGPPPPPP` s | — | Best Jul to mid-Dec; sailfish close inshore all year | No fly mention. flags `fly-unverified` | — | [40.12,-3.22] | E | FishPal |
| manda_bay | ke_coast | Manda Bay, Lamu (North Kenya Banks) | bluewater | sailfish, marlin | `GPPUUUGGGPPG` s | — | Sailfish prime Oct–Nov; marlin Feb–Mar; Lamu best Jul–Mar (FishPal). 2026: deep-sea USD 650 for 6 h, USD 1,000 for 10 h; rooms from USD 300 per night sharing | Boat *Cheza* carries fly rods; "a team effort"; billfish released | op_manda_bay | [40.95,-2.25] | E | [Where Wise Men Fish](https://www.wherewisemenfish.com/holidays/manda-bay-resort/s19924/); FishPal |
| zanzibar | — (TZ info card) | Zanzibar and Pemba charters | bluewater | — | `UUUUUUUUUUUU` | — | — | Conventional charters only (Panamwe Tours & Safari, Zanzibar Game Fishing Safari; titles only). status `unverified`, flags `fly-unverified`. No pin | — | [39.20,-6.16] | E | [FishingBooker 11055](https://fishingbooker.com/charters/view/11055) |

**Not added:** Lamu flats, Pemba Channel, Mafia Island Marine Park, Dar es Salaam (no fly source). Somalia: `excluded`; card text "No known recreational fly fishery".

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_hemingways | Hemingways Watamu | lodge | via agent | aardvarkmcleod.com/destination/hemingways-watamu-kenya | active | Page modified 26 Jun 2023 |
| op_manda_bay | Manda Bay Resort (boat *Cheza*) | lodge | via agent | wherewisemenfish.com | active | Billfish on fly; 2026 rates |

**Rules and permits**

| id | Issuer | Rule | Confidence · flags | Source |
|---|---|---|---|---|
| ke_kws_mpa_anchoring | KWS (LN 160 of 2025, 22 Sep 2025) | No angling fee. Sport-fishing boats anchoring in marine protected areas pay KSh 5,000 / 7,000 / 12,000 per month by boat length | high | [KWS LN 160/2025](https://kws.go.ke/sites/default/files/2025-09/The%20Wildlife%20Conservation%20and%20Management%20%28Access%2C%20Entry%20and%20Conservation%29%20%28Fees%29%20Regulations%202025%20%28Legal%20Notice%20No.%20160%20of%202025%29.pdf) |
| ke_county_licence | County governments (LN 127/2024) | A recreational fishing licence with a fee to the county; amount unknown. Billfish catch and release is encouraged | medium · amount missing | [LEAP/FAOLEX](https://leap.unep.org/en/countries/ke/national-legislation/fisheries-management-and-development-recreational-fisheries-0) |
| tz_marine_parks_fees | Marine Parks and Reserves Unit (GN 496B, 2021) | User fees exist; not fetched. No sport-fishing licence fee found in GN 308/2009 or GN 468/2018. Show "rules not yet verified; contact your lodge" | none · `old` | [GN 496B PDF](https://www.marineparks.go.tz/uploads/documents/sw-1684767301-GN%20-%20496B%20THE%20MARINE%20PARKS%20AND%20RESERVES%20(USER%20FEES)%20(AMENDEMENT)%202021.pdf); [LEAP GN 308/2009](https://leap.unep.org/en/akn/tz/act/gn/2009/308/eng%402009-08-28) |

---

### 13.26 Seychelles

Build: phase 2 · SC `phase2` · advisory: none. Region `sc_outer_atolls`. Book through an all-inclusive weekly package only (operator or agent): there is no DIY access, because flights and permissions run through the operator. Rebrand any "Alphonse Fishing Co" text as **Blue Safari Fly Fishing** (alphonsefishingco.com redirects there). Prices are per angler per week from Aardvark's 2026–27 page; `$` has no currency code (USD assumed) and not every price block is labelled with a year. Add the compulsory conservation donation (`sc_conservation_donation`). Months show operator seasons: `G` = in season, `P` only where a source says "best", `U` = operator not running.

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| alphonse | sc_outer_atolls | Alphonse / St François Atoll | flats, lagoon, surf, bluewater | bonefish, milkfish, indo_pacific_permit, gt | `GGGGGTTTTGGG` s (conflict) | Milkfish: dropping tides. Permit: neaps; wading sessions of 4–7 h are set by the tide (2021). GT: up onto the flats on the rising tide, at channels and reef edges on the falling tide | NW season early Oct to end May (12 rods). SE season Jun–Sep (6 rods; SE trades, "slightly windier"). Aardvark Explorer season 1 May–30 Sep 2026 and 15 May–11 Sep 2027 (**conflict** with Jun–Sep). Beach Bungalow $13,656 (single room); Beach Villa $17,856 shared / $25,906 single | Charter flight from Mahé; 2 anglers per guide and skiff. Research partner: BTT acoustic telemetry of GT and milkfish, more than 1,400 GTs PIT-tagged since 2018, plus a two-year shark-tagging project. Alphonse guides created the Alphlexo Crab around 2016. `sc_no_rec_licence`, `sc_idc_caps`, `sc_conservation_donation` | op_blue_safari, op_aardvark_mcleod, op_yellow_dog | [52.7333,-7.0000] (airstrip [52.7269,-7.0044]) | F | [Blue Safari](https://bluesafariflyfishing.com/experience/); [Aardvark 2026-27](https://www.aardvarkmcleod.com/seychelles-alphonse-farquhar-availability-2026-27/); [IGFA 2021](https://igfa.org/?p=55484); [BTT 2024](https://bonefishtarpontrust.org/blog/2024-08-20-blue-safari-seychelles-renews-support-of-bonefish-tarpon-trust-as-gold-partner); [GeoNames](https://www.geonames.org/search.html?q=Alphonse&country=SC) |
| farquhar | sc_outer_atolls | Farquhar Atoll | flats, surf, lagoon, reef edge | bumphead, gt, bonefish, indo_pacific_permit, triggerfish, milkfish, bluefin_trevally, barracuda | `UGGGUUUUUGGG` s (conflict) | Bonefishing good on both neaps and springs | Oct to early Dec, then Feb to late Apr (Blue Safari). FOSAF: Nov to mid-Dec and mid-Feb to mid-Apr. 2022 sheet: Sep to early May, with Jun–Aug unfishable in the SE monsoon (`old`). 10 anglers, twin share, 2:1 guiding; 2026 sold out. $14,976 shared / $22,326 single | GTs take young sooty terns off the beach. Strict C&R (`sc_strict_cnr`). IDC cap 10 | op_blue_safari, op_aardvark_mcleod | [51.1667,-10.1667] | F | Blue Safari; Aardvark 2026-27; [Farquhar sheet May 2025](https://alphonsefishingco.com/wp-content/uploads/2025/05/Farquhar-Fishing-Fact-Sheet.pdf); [FOSAF onshore](https://fosaf.co.za/guide-onshore-saltwater.php); [GeoNames atolls](https://www.geonames.org/search.html?q=atoll&country=SC) |
| providence | sc_outer_atolls | Providence Atoll (liveaboard *Maya's Dugong*) | flats, reef | gt, bumphead, bonefish | `GGGGUUUUUGGG` s (conflict) | — | Oct to early Dec, then Jan to mid-Apr (Blue Safari); FOSAF gives Nov to mid-Dec and mid-Feb to mid-Apr. $15,500 shared plus a $2,500 single supplement | The largest Seychelles atoll (3x Cosmoledo). The IGFA all-tackle bumphead record (46.35 kg) was caught here in 2019. Strict C&R | op_blue_safari, op_aardvark_mcleod | [50.9167,-9.3333] | F | Blue Safari; Aardvark 2026-27; [FlyCastaway bumphead](https://www.flycastaway.com/?p=12134); GeoNames atolls |
| cosmoledo | sc_outer_atolls | Cosmoledo Atoll | flats, lagoon, channels | bonefish, indo_pacific_permit, triggerfish, gt, bluefin_trevally, milkfish | `GGGGUUUUUUGG` s | — | End Nov to end Apr (moved to avoid the red crabs). 12 anglers a week in eco-lodge cabins (IDC cap 8 in 2024, **conflict**). $19,145 shared / $24,185 single | Large GT numbers. Strict C&R | op_blue_safari, op_aardvark_mcleod | [47.5833,-9.7167] | F | Blue Safari; Aardvark 2026-27; [SNA 2024](https://m.seychellesnewsagency.com/view_news.php?id=20383) |
| astove | sc_outer_atolls | Astove Atoll | lagoon flats, drop-offs | gt | `GPPUUUUUUUUU` s | — | Mid-Jan to end Mar ("best time for weather and fishing"). 6 anglers in a rebuilt coral house (IDC cap 4 in 2024, **conflict**). $17,370 (single room) | A shallow lagoon with one small entrance, ringed by sheer drop-offs; big GTs that "don't come along often". Strict C&R | op_blue_safari, op_aardvark_mcleod | [47.7500,-10.1000] (airfield [47.7497,-10.0614]) | F | Blue Safari; Aardvark 2026-27; [Aardvark tag page](https://www.aardvarkmcleod.com/tag/indo-pacific-permit) |
| poivre | sc_outer_atolls | Poivre (Amirantes) | wading flats | indo_pacific_permit | `GGGGUUUUUGGG` s | Permit: neaps | Amirantes trips Oct–Apr, depending on the vessel *Quo Vadis* | Key permit water (2021). Strict C&R in the Amirantes | op_blue_safari | [53.3167,-5.7667] | F | IGFA 2021; Blue Safari; [GeoNames](https://www.geonames.org/search.html?q=Poivre&country=SC) |
| desroches | sc_outer_atolls | Desroches (Amirantes) | flats | indo_pacific_permit | `UUUUUUUUUUUU` | — | — | Named as a permit destination (2021). Current access not confirmed: status `unverified` | — | [53.6833,-5.6833] (resort [53.6506,-5.6978]) | F | IGFA 2021; [GeoNames](https://www.geonames.org/search.html?q=Desroches&country=SC) |
| platte | sc_outer_atolls | Platte Island | flats | indo_pacific_permit | `GGGGUUUUUGGG` s | Permit: neaps | Oct–Apr | Blue Safari names Platte with Alphonse and the Amirantes as best for permit. Strict C&R | op_blue_safari | [55.38,-5.86] | E | Blue Safari; [Blue Safari permit](https://bluesafariflyfishing.com/our-species/indo-pacific-permit/) |
| st_joseph | sc_outer_atolls | St Joseph Atoll and D'Arros (Amirantes) | lagoon | gt | `UUUUUUUUUUUU` | — | — | status `conservation-only`. GT nursery: juveniles stay at St Joseph and adults range over the whole Amirantes Bank (88 receivers, fish tagged from 2016). SOSF recommends no GT fishing in St Joseph's Zone 2, or catch and release only. Access not confirmed. Show a "Research site" badge | — | [53.33,-5.43] | E | [SOSF 2021](https://saveourseas.com/three-years-of-tracking-trevally-what-did-we-find/) |

Moon: Aardvark tags some weeks with full and new moon dates (for example Cosmoledo 17–24 Dec 2026, FM 24 Dec), but no source explains a moon effect. Add **no** Seychelles moon rule.

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_blue_safari | Blue Safari Fly Fishing (formerly Alphonse Fishing Co) | lodge | reservations@bluesafariflyfishing.com · +248 422 9705 | bluesafariflyfishing.com | active | Alphonse Group, Cosmoledo, Astove, Farquhar, Providence, the Amirantes and Platte. BTT Gold partner. Free rental outfits: 9/10/11/12 wt T&T rods with Shilton reels and 300 yd of braid; bring your own lines. Broken rods cost USD 100/150/250 by brand. A single skiff costs extra (max 2 a day). Cancellation: 10% if more than 180 days out, 50% at 180–90 days, 100% inside 90 days. Inter-island baggage: 15 kg checked plus 5 kg carry-on; luggage storage on Mahé |
| op_yellow_dog | Yellow Dog Flyfishing Adventures | agent | — | yellowdogflyfishing.com | active | Seychelles availability page (not fetched) |

**Rules and permits**

| id | Issuer | Rule | Confidence · flags | Source |
|---|---|---|---|---|
| sc_no_rec_licence | Seychelles Fisheries Authority | There was no recreational licensing scheme as of May 2024; the SFA planned a framework by end-2024. New laws: SFA Act 2024 (Act 7), the Fisheries and Aquaculture Act no. 3 of 2025, and the Marine Spatial Plan Regulations 2025 (SI 18). Their recreational provisions were not reviewed. Card text: "No angler licence known (May 2024); law changed 2024–25; your operator handles permissions" | low · `old` | SNA 2024; [Act 7/2024](https://www.gazette.sc/sites/default/files/2024-07/Act%207%20-%202024%20-%20Seychelles%20Fisheries%20Authority%20Act%202024.pdf); [Act 3/2025](https://leap.unep.org/en/countries/sc/national-legislation/fisheries-and-aquaculture-act-no-3-2025) |
| sc_si14_2026 | Gazette, SI 14 of 2026 (made 9 Mar, gazetted 16 Mar 2026) | Nine Restricted Fishing Zones: Mahé Plateau, Platte, Coetivy, Fortune Bank, Amirantes, Alphonse, Farquhar/Providence, Cosmoledo/Astove and Aldabra/Assomption. They ban tuna-licensed local, Seychelles-registered industrial and foreign/JV vessels. The SI says nothing about recreational fishing, fly fishing or C&R. Do **not** show it as an angler restriction | high | [SI 14 2026](https://www.gazette.sc/sites/default/files/2026-03/SI%2014%202026%20-%20Fisheries%20and%20Aquaculture%20%28Designation%20of%20Restricted%20Fishing%20Zones%29%20Regulations%202026.pdf) |
| sc_idc_caps | IDC | Angler caps per island: Alphonse 12, Farquhar 10, Cosmoledo 8, Astove 4, with rotating lagoon sectors (2024) | medium · `conflict` (operator capacities differ) | SNA 2024 |
| sc_conservation_donation | Blue Safari | Compulsory: USD 210 a week (USD 30 a night) to the Alphonse Foundation and the Island Conservation Society. The May 2025 Farquhar sheet names the Alphonse Foundation only, with children 0–17 exempt (**conflict**). 2022 sheet: USD 175 a week to the ICS, plus 15% VAT (`old`) | medium · `conflict` | Blue Safari; Farquhar sheet 2025; [Farquhar sheet 2022](https://alphonsefishingco.com/wp-content/uploads/2022/11/Farquhar-FISHING-Fact-Sheet.pdf) |
| sc_strict_cnr | Blue Safari (per BTT) | Strict catch and release at Cosmoledo, Astove, Farquhar, Providence, the Amirantes and Platte. Post-release studies show "high resilience" of GTs and bonefish with best-practice handling. Alphonse is not named: do not claim C&R there | medium | BTT 2024 |
| sc_bumphead_status | IUCN (press release, 18 Jul 2012) | Bumphead parrotfish: Vulnerable; card text "release all". No national bumphead law found | low · `old` | [IUCN 2012](https://www.iucn.org/content/latest-iucn-red-list-assessment-finds-parrotfish-and-surgeonfish-facing-heightened-risk-localized-extinction) |

---

### 13.27 Mauritius (St Brandon) and other Indian Ocean islands

Build: phase 2 · MU `phase2` · advisory: none. Region `mu_st_brandon`. Réunion, Comoros and Mayotte are `info` only: card text "No known fly fishery (no source found)", with no waters.

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| st_brandon | mu_st_brandon | St Brandon (Cargados Carajos Shoals) | flats | bonefish, indo_pacific_permit, bluefin_trevally | `UUUGGGUUGGGG` s (conflict) | Bonefish move onto the flats with the tide; high tide brings large schools; present closer in skinny water. Spring tides allowed many skinny-water sessions (Sep 2025) | FlyCastaway gives Apr–Jun (2023) and Sep–Nov (Sep 2025 report). FOSAF gives early Oct to mid-Dec and early Apr to end May (avoiding cyclones). Price not found | Fly stations on L'île du Sud, Île Raphael and L'Île Coco. Bonefish average 5–6 lb, 10 lb fish are regular, 17.5 lb best (2023). Opening week Sep 2025: 38 bonefish (best 10 lb); permit tailing but none landed; bluefin hooked, none landed; gusty wind. Handling: quick photo, unhook, revive; no formal C&R policy (2023). `mu_st_brandon_rules` | op_flycastaway | [59.6333,-16.6333]; towns Raphael [59.6167,-16.4500], Coco [59.5000,-16.8167] | F | [FlyCastaway 2023](https://www.flycastaway.com/fly-fishing-for-bonefish-in-seychelles-and-st-brandons-atoll/); [FlyCastaway Sep 2025](https://www.flycastaway.com/?p=15975); FOSAF onshore; [GeoNames](https://www.geonames.org/search.html?q=Cargados&country=MU); [Wikipedia](https://en.wikipedia.org/wiki/Cargados_Carajos) |

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_flycastaway | FlyCastaway | lodge | info@flycastaway.com | flycastaway.com | active | Prices, boat transfer and lodge details not in the fetched pages |

**Rules:** `mu_st_brandon_rules`: Mauritius rules for St Brandon not found. Card text: "Rules not yet verified; your operator handles permissions." Confidence `none`.

---

### 13.28 Madagascar

Build: phase 3 · MG `phase3` · advisory: none fetched. Region `mg_north`. Label: **"Bluewater and reef fly from boats; flats unverified."** All fly evidence is old (2013).

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| nosy_be | mg_north | Nosy Be and the north-west archipelagos (incl. Sakatia) | bluewater, reef | gt, sailfish, marlin, king_mackerel, bluefin_trevally, yellowfin_tuna, greenspot_trevally | `WWGPPPPGGGGG` s | — | Season about 15 Mar to 15 Jan, peak Apr–Jul. GT best late Mar and Apr. Sailfish and marlin peak in Apr and Jul. Jan to early Mar difficult (rains). A hotel blog also calls Feb–Mar poor and Apr–Jul the billfish peak. Liveaboard catamaran reached via Addis Ababa to Nosy Be, then speedboat. Price not shown | Sportquest lists popper, lure, jig and trolling only. Fly trip (2013, `old-source`), from a Sakatia lodge aboard the catamaran *Now Now* (guides Brandon and Jason): 9 and 11 wt, and a 12 wt with sinking line; heavy Clousers, poppers, and a pink "fat boy" that took a GT; a sailfish teaser. `mg_rules_unknown` | op_ross_johnson, op_sportquest | [48.27,-13.33] | E | [Sportquest MG](https://www.sportquestholidays.com/destinations/madagascar-fishing); [Aardvark 2013](https://www.aardvarkmcleod.com/madagascar-clare-carter-reports-back); [Constance](https://www.constancehotels.com/it/blog/activities-sports/a-guide-to-fishing-in-madagascar/) |
| mitsio | mg_north | Mitsio Islands (Mitsio Fishing Lodge) | reef | — | `UUUUUUUUUUUU` | — | — | Site not fetched. status `unverified`. No pin until verified | op_mitsio_lodge | [48.60,-12.90] | E | [Mitsio Fishing Lodge](https://dawid-vandermerwe-madagascat.squarespace.com/mitsio-fishing-lodge) |

**Not added:** Barren Isles, Andavadoaka, Anakao, Diego Suarez / Emerald Sea, and Nosy Ankao (Miavana's fishing PDF was not fetched).

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_ross_johnson | Ross Johnson liveaboard catamaran (sold by Sportquest) | guide | via op_sportquest | sportquestholidays.com/destinations/madagascar-fishing | active | Conventional methods listed |
| op_mitsio_lodge | Mitsio Fishing Lodge | lodge | — | dawid-vandermerwe-madagascat.squarespace.com | unverified | Not fetched |

**Rules:** `mg_rules_unknown`: issuer, fees and rules are unknown, including Barren Isles MPA rules. Card text: "Rules not yet verified; contact your lodge." Confidence `none`.

### 13.29 Red Sea (Sudan, Egypt, Eritrea, Djibouti)

Build: phase 3 · SD `phase3`, EG `phase3` (Red Sea exploratory), ER and DJ `info` · advisory: SD **block** (`hz_sd_all_travel`): show the advisory banner in place of a booking CTA. EG partial (Libya border, N Sinai; Part I). ER access warning (`hz_er_access`). DJ not fetched. Egypt's Red Sea, Eritrea and Djibouti get **country-card text only, with no waters**. Egypt's documented fly fishery is Lake Nasser (freshwater).

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| nubian_flats | sd_nubian | Nubian Flats (Port Sudan liveaboards; a northern trip and a longer southern trip) | flats, reef | yellowmargin_trigger, titan_trigger, picasso_trigger, bluefin_trevally, gt, barracuda, bonefish, milkfish, bohar_snapper, mangrove_snapper, indo_pacific_permit, dogtooth_tuna, grouper, bumphead | `UGPPPGUUUUUU` s | Triggers are most catchable as the tide starts to push, when they tail | Sportquest: Feb–Jun, peak Mar–May. Aardvark (mod. 27 Jan 2026): Mar–Jun, with tenders from Mar to late Jun. Avoid the July and September rains and the extreme heat. *Scuba Libre*: 6 guests, €3,500 (period not stated), two panga tenders. Visa about £35 plus a yellow fever certificate. Route: London–Dubai–Port Sudan (about 8 h of flying); Sportquest overnights in Dubai, then about 3 h by road to the marina | Wading over sharp, uneven coral. Bonefish and permit are "tricky". Fishing sites are not named in the sources (Aardvark refers to two operating areas). Dungonab Bay–Mukkawar Island NP rules not found. Hazards `hz_sd_all_travel`, `hz_sd_coral` | op_tourettes, op_sportquest, op_aardvark_mcleod, op_african_waters | [37.1592,20.9047] (Mohammed Qol, reference only; Dungonab Bay [37.1833,21.0000] F) | V | [Aardvark Nubian Flats](https://aardvarkmcleod.com/destination/nubian-flats-sudan-fishing); [Sportquest Sudan](https://www.sportquestholidays.com/destinations/sudan-fishing/); [Fly Fisherman 2025](https://www.flyfisherman.com/editorial/chasing-triggerfish-on-the-nubian-flats/368456); [Aardvark triggers](https://www.aardvarkmcleod.com/pulling-the-trigger-catching-triggerfish-on-the-fly/); [GeoNames](https://www.geonames.org/search.html?q=Mohammed+Qol&country=SD); [Wikipedia Dungonab](https://en.wikipedia.org/wiki/Dungonab_Bay) |

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_tourettes | Tourette's Fishing (head guide Stuart Harley) | guide | — | — | active | Runs the Sudan programme from the *Scuba Libre*, a 60 ft steel-hull catamaran; handles visas |
| op_african_waters | African Waters | guide | — | — | active | Sportquest's Sudan partner; the Flyfish Journal names it as the Sette Cama camp (13.30); runs a Cameroon–Gabon combo (freshwater leg) |

**Rules, permits, hazards**

| id | Issuer | Rule / text | Confidence · flags | Source |
|---|---|---|---|---|
| hz_sd_all_travel (hazard, `block`) | UK FCDO; US State Dept | FCDO advises against all travel to Sudan. Port Sudan is the only civilian airport with international flights, and it was hit by drone attacks in early May 2025. The US lists Sudan at Level 4, "Do Not Travel". Aardvark (Jan 2026) calls Port Sudan "far removed" and relaxed: **conflict**, so the advisory wins. Card text: Global Rescue cover and a satellite messenger were carried on the 2025 trip | high | Sportquest Sudan; Fly Fisherman 2025; Aardvark |
| hz_sd_coral (hazard, `warn`) | — | Sharp coral wading. Trigger teeth cut fingers and flies, and triggers can cut a 1/0 hook in half. Fish wedge into coral | high | Fly Fisherman 2025; Sportquest |
| sd_dungonab_np | — | Rules not found. "Rules not yet verified; your operator handles permissions" | none | — |
| eg_red_sea_rules | FishingBooker guide (Oct 2023, updated 8 Jan 2026) | A licence is needed to fish from a boat. "No licence from shore" is disputed by a reader comment. Fishing is forbidden in Sharm El-Sheikh, many areas are marine parks, and shark fishing is prohibited. Wadi el Gemal and protectorate rules not found | low · `aggregator`, `conflict` | [FishingBooker Egypt](https://fishingbooker.com/blog/?p=55706) |
| hz_er_access (hazard, `warn`) | Fishing World Guide (10 Jun 2026) | Dahlak requires a special permit from the Ministry in Asmara or authorised Massawa partners; it cannot be bought on arrival. Security clearance is often needed in "strategically sensitive zones". Foreign vessels are under naval oversight, and undocumented vessels are escorted to port. "No established sport fishing industry", with virtually no charters. Season is given as Oct–May in the text and Oct–Apr in the metadata (**conflict**). The article's 10–12 wt fly claim is itself unsourced | low · `aggregator` | [Fishing World Guide Eritrea](https://www.fishingworldguide.com/en/blog/fishing-in-eritrea) |

**Country-card text:** EG Red Sea: "Exploratory; conventional charters. Red Sea species include GT, yellowfin, dogtooth, sailfish and bohar; Hurghada is best Jan–Mar. No fly operator verified (Marsa Alam, Wadi Lahami, Hamata, Zabargad, St John's)." DJ and SO: "No known fly fishery (no source found)." Saudi Arabia's Farasan Banks GT fishery is outside Africa: do not add it.

---

### 13.30 Gabon

Build: phase 3 · GA `phase3` · advisory: not fetched (Part I); health hazard `hz_ga_health` (`warn`). Region `ga_loango`. This is the only verified Atlantic-Africa saltwater destination with a fly-specific product sold by agents. Every tarpon row carries `tarpon_iucn_cnr`.

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sette_cama | ga_loango | Sette Cama: Ndogo lagoon and mouth, south edge of Loango NP | surf, estuary, lagoon | tarpon, cubera_snapper, brown_snapper, african_threadfin, senegalese_kob, longfin_jack, jack_crevalle, guinean_barracuda | `GGGGUUUUGGGG` s | Only ideal tidal coefficients suit fly. Night sessions about 20:00–02:00; morning lagoon sessions start 05:00–07:00 depending on the tide. Fish switch on at dusk; headlamps spook them. 2026 opening week: mullet schools pushed onto the beach and tarpon followed them into the surf | Sep–Apr (rainy season). FWT 2026/27: **US$6,700 pp, 7 nights / 6.5 days**, double occupancy; a 3-night safari add-on is about US$5,000. Excluded: international air, Libreville hotel, tackle, park fees, gratuities; e-visa included. Aardvark dates: 2026 1–10 Oct; 2027 14–21 Jan (1 spot), 18–25 Mar (full), 10–17 Dec (full) | No wadable flats. Wade the surf and mouth, mostly at night, blind casting. In the lagoon, 2 anglers per 18 ft panga. Lagoon runs take 15–60 min; the mouth is about 25 min by boat. Capacity 8 anglers, usually 2 guides. Route: Libreville overnight, about 30 min charter to Gamba, 15 min drive to the Ndogo lagoon, then about 40 min by boat. Allow 30+ days for the visa. Tarpon estimated up to 200 lb; also striped and Guinean snapper and bull sharks. `ga_licence_via_operator`, `ga_park_fees` | op_sette_cama_lodge, op_african_waters, op_fly_water_travel, op_aardvark_mcleod | [9.7539,-2.5258] (airstrip [9.7669,-2.5331]) | V | [FWT Sette Cama](https://farbank.com/products/fly-water-travel-sette-cama); [Aardvark 2026/27](https://www.aardvarkmcleod.com/sette-cama-2026-and-2027-availability/); [Flyfish Journal](https://theflyfishjournal.com/blogs/exclusives/gabon-jungle-flyfishing); [Aardvark tag](https://www.aardvarkmcleod.com/tag/gabon); [GeoNames](https://www.geonames.org/search.html?q=Sette+Cama&country=GA) |
| port_gentil | ga_loango | Port-Gentil and the Ogooué Delta edge | flats, surf, estuary, lagoon | tarpon, longfin_jack, jack_crevalle, african_threadfin, cubera_snapper, guinean_barracuda | `GGGGGUUUUGGG` s (conflict) | Daily plans are made the night before around "peak tidal windows". Sight fishing at close range to rolling and laid-up tarpon in shallow water | Oct–May (Aardvark). FWT gives Oct–May in one place and Sep–Apr in another (**conflict**). FWT 2026: **US$7,950 pp, 7 nights / 6 days**, or US$5,100 for 4 nights / 3.5 days, including Libreville–Port-Gentil flights, park fees and the fishing licence. Aardvark dates: 13–20 Dec 2026 (5 rods); 2027 16–20 Jan, 30 Mar–5 Apr, 28 Nov–3 Dec (sold), 13–21 Dec; 2028 11–20 Jan, 13–18 Feb | 21 ft skiffs with trolling motors, plus the beach and river mouths. Maximum 6 anglers, 2 per skiff with 1 guide. Hotel Mandji (90 rooms), a short walk from the marina. Tarpon 40 to over 200 lb | op_fly_water_travel, op_aardvark_mcleod | [8.7830,-0.7170] | T | [Aardvark Port Gentil (mod. 9 Nov 2026)](https://www.aardvarkmcleod.com/port-gentil-tarpon/); [FWT Port Gentil](https://farbank.com/products/fly-water-travel-port-gentil-tarpon-experience); [Wikipedia](https://en.wikipedia.org/wiki/Port-Gentil) |
| iguela | ga_loango | Iguéla Lagoon (Loango NP) | lagoon | tarpon, cubera_snapper | `UUUUUUUUUUUU` | — | — | Tarpon schools reported; no operator named. status `unverified`, flags `aggregator` | — | [9.35,-1.95] | E | [FishingWorldGuide Gabon (low)](https://www.fishingworldguide.com/en/gabon) |

**Not added:** Mayumba (only Likwale Lodge accommodation found) and Conkouati-Douli in Republic of Congo (no operator).

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_sette_cama_lodge | Sette Cama Lodge | lodge | via agents | farbank.com/products/fly-water-travel-sette-cama | active | It is **unverified** whether this is the same operation as the "African Waters camp" (head guide Teddy Coulter) |
| op_fly_water_travel | Fly Water Travel (sold through farbank.com) | agent | — | farbank.com | active | Sette Cama and Port-Gentil; historically booked the Bijagós (13.33) |

**Rules, permits, hazards**

| id | Issuer | Rule / text | Confidence · flags | Source |
|---|---|---|---|---|
| ga_licence_via_operator | (aggregator) | A licence is required. It is included in the lodge price and issued only through licensed operators. Fishing is mainly in the buffer zones of Loango and Sette Cama. **Tarpon and endangered species: mandatory C&R in national parks.** No general closed season. Declare fishing gear on arrival. Primary texts not read: arrêté 013/MAEPA (8 Oct 2019) and the 2008 Ndogo Lagoon management plan. ANPN rules and fees not obtained | low · `aggregator` | FishingWorldGuide Gabon; [LEAP arrêté 013](https://leap.unep.org/en/countries/ga/national-legislation/arrete-ndeg-013maepasgdgpa-du-08102019-portant-reglementation-de); [CARPE 2008](https://carpe.umd.edu/sites/default/files/publications/2010005_MP_NdogoLagoon_ManagementPlan_2008.pdf) |
| ga_park_fees | Fly Water Travel | Park fees are extra at Sette Cama and included at Port-Gentil | high | FWT Sette Cama; FWT Port Gentil |
| tarpon_iucn_cnr | IUCN (via Wikipedia) | Atlantic tarpon: **Vulnerable** (assessment year not confirmed). Default card text for every tarpon water (GA, AO, GW, SL, SN): "IUCN Vulnerable: catch and release". The "Senegal to Congo" range text looks too narrow, because tarpon are fished in Guinea-Bissau, Sierra Leone and Angola | medium | [Wikipedia Atlantic tarpon](https://en.wikipedia.org/wiki/Atlantic_tarpon) |
| hz_ga_health (hazard, `warn`) | Fly Water Travel | Yellow fever vaccine at least 14 days before entry; antimalarials; Global Rescue membership required by the trip; medical clearance for anglers 65+. Night surf wading with bull sharks; night boat runs without modern navigation; lightning; about 150 in of rain a year; snakes, elephants and hippos; limited cell service | high | FWT Sette Cama |

---

### 13.31 Angola coast

Build: phase 3 · AO `phase3` · advisory: not fetched (Part I). Region `ao_coast`. The Kwanza is sold lure-first. The only fly-only product is the Mavungana surf trip (location not published).

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| kwanza_mouth | ao_coast | Kwanza (Cuanza) River mouth: Kwanza Tarpon Lodge | estuary, surf, bluewater | tarpon, african_threadfin, jack_crevalle, cubera_snapper, sailfish, marlin | `GPPPGPPGTTGG` s | — | Tarpon Nov–Apr, best Feb–Apr (10–270 lb, average 40 lb). Threadfin May–Aug, best Jun–Jul (20–120 lb, average 35 lb). Jack crevalle all year (10–65 lb, average 24 lb). Cubera Nov–Apr, best Feb–Apr. Offshore sailfish and marlin Nov–Apr, best Feb–Mar. Sep–Oct are jacks only, so `T`. **£4,563 (Oct–Nov 2026) to £5,017 (Jan 2027) for 8 days**, twin share, 2 anglers per boat; includes flights, transfers and the licence; ATOL-bonded; visa excluded. About 1.5 h from Luanda airport. Days 2–4 river and inshore, days 5–6 offshore | "Guides can accommodate fly fishing"; lure and popper are primary: flags `fly-unverified`. `ao_licence_via_lodge`, `tarpon_iucn_cnr`. Other listings (Kwanza Fishing Charters; Linecasters – Angola) unverified | op_kwanza_tarpon_lodge, op_sportquest | [13.1500,-9.3500] | F | [Sportquest Kwanza](https://www.sportquestholidays.com/tour/kwanza-tarpon-lodge-angola); [Wikipedia Cuanza](https://en.wikipedia.org/wiki/Cuanza_River); [FishingBooker AO](https://fishingbooker.com/destinations/country/ao) |
| ao_central_surf | ao_coast | Central Angola surf tarpon (river-mouth estuary; exact site not published) | surf, estuary | tarpon, jack_crevalle, cubera_snapper | `UUUUUUUUUUUU` | Success depends on fresh water pushing out through the mouth, the tide, the moon phase and onshore ocean conditions. The operator calls the fishing hard | Months and price not stated (image filenames suggest April 2024: inference only, do not use) | Fly only. Cast from the beach to rolling tarpon of 2–42 lb; bonus jacks, snapper and grunter. The operator says it has "exclusively secured" the prime fly window. Kit: Owner AKI hooks (sizes not given); Airflo Superflo Ridge 2.0 Flats clear-tip line. `tarpon_iucn_cnr` | op_mavungana | — | tbd | [Mavungana Angola](https://www.flyfishing.co.za/pages/saltwater-surf-fishing-in-central-angola) |

**Not added:** Flamingo Lodge, south of Namibe ([11.95,-15.8] E, low). Nine bungalows, sea fishing by boat ("bring your own rod") and low-tide trips to the Tigres lagoons. The page names no species and does not mention fly.

**Operators**

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_kwanza_tarpon_lodge | Kwanza Tarpon Lodge (sold exclusively by Sportquest) | lodge | via op_sportquest | sportquestholidays.com/tour/kwanza-tarpon-lodge-angola | active | Lure and popper first |

**Rules:** `ao_licence_via_lodge`: the fishing licence is included in the Kwanza package; visa excluded "if required". No Angolan recreational licence details found. Card text: "Licence via your operator." Confidence `medium` (operator source).

---

### 13.32 Namibia coast

Build: phase 2 · NA `phase2` · advisory: none. Region `na_coast`. Tier: **DIY / exploratory fly.** No dedicated saltwater fly operator was verified; every guide found uses conventional tackle. Two corrections to earlier notes: "Adventure On Fly" is in Knysna (13.23), and "Gert Van der Walt" fishes spinning only. **Never show sharks on fly:** the shark fishery is bait cast or drone-dropped beyond 250 m. Months follow "best Nov–Mar, all species year-round" (a 2022 source) and are inferred for fly. Gate kob through `na_kob_closure_pelican`.

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pelican_point | na_coast | Pelican Point and Walvis Bay lagoon | surf, lagoon | kob, wc_steenbras, galjoen, blacktail | `GGGTTTTTTTGG` i | — | Galjoen better in winter, when cold fronts bring rough water | **No kob harvest Jan–Mar** in the Pelican Point area (22°53.934′S to beacon SV1 at 23°19.216′S, out to 2 nm); the Paaltjies–Sandwich Harbour area is also referenced. Walvis Bay lagoon is a Ramsar site; its angling rules were not found. `na_mfmr_permit`, `na_limits` | — | [14.43,-22.88] (lagoon [14.47,-22.98]) | E | [Windhoek Express 2024](https://we.com.na/rep-agrimonitor/lets-go-fishing-but-know-the-rules2024-10-22137201); [Gondwana 2022](https://gondwana-collection.com/blog/angling-in-namibia) |
| swakopmund | na_coast | Swakopmund beaches (Mile 4, Northern Beach, Mole Head to the Jetty, north side of the Jetty) | surf | kob, wc_steenbras, galjoen | `GGGTTTTTTTGG` i | — | — | `na_swakop_municipal`: angle only at the listed spots | — | [14.52,-22.63] (Mile 4) | E | [GN 337 of 2024](https://www.lac.org.na/laws/2024/8397.pdf) |
| dorob_marks | na_coast | Dorob NP marks to Henties Bay (Mile 8, Windpomp 14, Wlotzkasbaken, Bennie se Rooi Lorrie, Sarah se Gat, Mile 72, Mile 108) | surf | kob, wc_steenbras, galjoen, blacktail | `GGGTTTTTTTGG` i | — | Guided shore fishing (conventional): US$200 pp for 9 h, or US$400 private for 2, licence and permits included. Bronze whaler trips (no fly): Oct–Apr, peak Nov–Feb, £3,648 (Oct–Nov 2026) to £4,122 (Jul 2028) for 8 days | Dorob NP access rules not verified. flags `fly-unverified` | op_henties_shore, op_fishermans_guesthouse | [14.28,-22.12] (Henties Bay) | E | Gondwana 2022; [FishingBooker 51888](https://fishingbooker.com/charters/view/51888); [Sportquest bronze whaler](https://www.sportquestholidays.com/tour/bronze-whaler-shark-fishing-namibia) |
| skeleton_coast_park | na_coast | Skeleton Coast Park: Terrace Bay and Torra Bay | surf | kob, wc_steenbras | `GGGTTTTTTTGG` i | — | Spinning-only guide: US$375–510 pp per day on 3-day trips; pickup at Walvis Bay airport; about 3 h from Swakopmund | Park access permits not verified. flags `fly-unverified` | op_gert_vdw | [13.03,-19.99] (Torra Bay [13.23,-20.33]) | E | Gondwana 2022; [FishingBooker 14400](https://fishingbooker.com/charters/view/14400) |

**Not added:** Lüderitz (no angling information found). Namibian garrick on fly: no evidence (only the species range).

**Operators** (all conventional; show "No fly" on the card)

| id | name | kind | contact | url | status | note |
|---|---|---|---|---|---|---|
| op_henties_shore | Henties Bay Guided Shore Fishing (Skeleton Coast Fishing Adventures & Tours; Capt. Willem Slabbert; Jakkalsputz) | guide | via FishingBooker | fishingbooker.com/charters/view/51888 | active | Shore and 4x4 only |
| op_gert_vdw | Gert Van der Walt – Skeleton Island (Terrace Bay) | guide | via FishingBooker | fishingbooker.com/charters/view/14400 | active | Spinning only (**not** a fly operator) |
| op_fishermans_guesthouse | Fisherman's Guesthouse, Henties Bay (Louis and Anneke Fenaux; sold by Sportquest) | lodge | via op_sportquest | sportquestholidays.com | active | 14 ft rods, multipliers, drone-dropped baits |

**Rules and permits**

| id | Issuer | Rule | Confidence · flags | Source |
|---|---|---|---|---|
| na_mfmr_permit | MFMR (Marine Resources Act 27 of 2000; regulations GN 241 of 2001) | A recreational permit is required, for 1 month or 1 year. Fees are not published online. Last verifiable change (2017): N$50 a day or N$1,500 per person per month, up from N$14 a month; registered subsistence anglers are exempt. A headline (undated) says permits are no longer issued over weekends and public holidays: confirm. Enquiries +264-61-205 3911, MFMRenquiries@mfmr.gov.na. Card text: "Buy an MFMR recreational permit (daily or monthly)"; link MFMR and show no fee | medium · `old` (fee) | WE 2024; [MFMR angling](https://mfmr.gov.na/angling); [Namibian Sun 2017](https://namibiansun.com/news/daily-fishing-permits-available); [NamibLII GN 241](https://namiblii.org/akn/na/act/gn/2001/241/eng@2017-11-15); [NBC](https://nbcnews.na/news/no-angling-permits-issued-over-weekends-and-public-holidays-anymore.15173) |
| na_limits | MFMR (as reported Oct 2024) | Daily bag: blacktail, galjoen, kob and west coast steenbras 10 combined; shark 1; snoek 20. Minimum sizes: kob 40 cm, steenbras 40 cm, galjoen 30 cm, blacktail 25 cm. No more than 2 kob over 70 cm and 2 steenbras over 65 cm a day. Great white is the main legally protected shark | medium | WE 2024; [The Namibian (undated)](https://www.namibian.com.na/guardians-of-the-deep-namibias-sharks-and-rays/) |
| na_kob_closure_pelican | MFMR | No kob harvest Jan–Mar in the Pelican Point area (bounds in the row). Gate: `kob` = `X` Jan–Mar on `pelican_point` | medium | WE 2024 |
| na_swakop_municipal | Swakopmund (GN 337 of 2024, GG 8397, 19 Jul 2024) | Angling only at Mile 4, the Northern Beach Area, between Mole Head and the Jetty, and on the north side of the Jetty. No angling from the Mole or in bathing areas. Leave no bait, hooks or offal on the beach. Fine up to N$1,000 and/or 2 years | high | GN 337 of 2024 |
| na_rec_areas_old | (2006 article) | Recreational areas: Terrace and Torra Bay; Ugab River to Walvis Bay; Pelican Point to Sandwich Harbour; southern limit of Diaz to Grosse Bucht; Pomona Island to the Orange River. Do not publish until verified | low · `old` | [New Era 2006](https://neweralive.na/?p=88287) |

### 13.33 West Africa coast (Guinea-Bissau Bijagós, Senegal, Sierra Leone, Cape Verde and others)

Build: phase 3 · GW, SL, SN, CV, ST, MR, CM `info` (E2): **store the rows, draw no pins** · GH, LR, CI `info` (weak negatives) · GM, GN, TG, BJ, NG, GQ `not-researched` · advisories not fetched for this section (CM and NG blocks are in E1 and Part I). No current (2023+) fly operator or fly trip report was found anywhere in this section. Every row has status `unverified` and carries `tarpon_iucn_cnr` where tarpon are listed.

| id | country | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| bijagos | GW | Bijagós Archipelago (Bubaque, Rubane, Orango, João Vieira, Acanda) | channels, plateaus | tarpon, jack_crevalle, barracuda, cubera_snapper, african_threadfin, guitarfish | `GGPPPWWWWWGG` s (aggregator) | Tides average about 8 ft, with strong current. Tarpon hold on plateaus and channels under 15 ft deep (2007) | Tarpon Nov–May, peak Mar–May; the Jun–Oct rains are "difficult". The 2007 lodge season was mid-Oct–May | Historic lodge: Africa Bijagos Tarpon Club (formerly Club Acaja, part-owned by Patrick Sebile), with 11 rooms, up to 22 anglers, about 3 h by open boat. Its technique was **bait** (dead 7 in mullet under a float). Claimed average tarpon over 200 lb, 237 lb best, 1.15 hookups a day; booked via Fly Water Travel / Lure and Feather Co (2007, `old-source`). Current lodgings, fishing style unverified: Ponta Anchaca (Rubane), Bob Fishing Club Bijagos (Bubaque), "World Sport Fishing" (Max). A 12 wt is recommended (aggregator). Captain fish in the Rio Geba. `gw_bijagos` | — | Bubaque [-15.83,11.28]; Rubane [-15.80,11.30]; Orango [-16.10,11.10]; João Vieira [-15.63,11.03] | E | [Salt Water Sportsman 2007](https://www.saltwatersportsman.com/?p=48672); [FishingWorldGuide GW (low)](https://www.fishingworldguide.com/en/guinea-bissau) |
| sherbro | SL | Sherbro Island and Bonthe estuary | estuary | tarpon | `GPPWPUUUUUGG` s (aggregator) | — | Dry season (about Nov–Apr) best; tarpon peak Feb–May; wet May/Jun–Oct. April is `W` because of a possible one-month closure (`sl_fisheries`) | Fly history only: Pierre Affre, Billy Pate, Tom Gibson and Brian O'Keefe fished tarpon on fly here in April 1992, and a record was set. The aggregator page does not mention fly. Named (non-fly) operators: Bonthe Holiday Village, Silver Fish Lodge, West Africa Hunting and Fishing Co. | — | [-12.60,7.53] (Bonthe [-12.50,7.53]) | E | [Flyfish Journal "Sierra Leone"](https://theflyfishjournal.com/blogs/12-3-issue-features/sierra-leone); [FishingWorldGuide SL (low)](https://www.fishingworldguide.com/en/blog/fishing-in-sierra-leone); [Fambul](https://fambul.com/directory/bontheholidayvillage) |
| turtle_islands | SL | Turtle Islands sandbanks | flats | bonefish | `GGGGUUUUUUGG` i (aggregator) | — | Dry season | Bonefish and snapper reported; no fly source. Banana Islands (Banana Island Divers, Daltons Banana Guesthouse) are named with no fishing detail | — | [-13.00,7.60] (Banana Is. [-13.20,8.12]) | E | FishingWorldGuide SL (low) |
| casamance | SN | Casamance | estuary | tarpon | `GGGGGUUUUUGG` s (aggregator) | — | Nov–May | Billed as a "tarpon hotspot". No fly mention. `sn_permit` | — | [-16.75,12.55] | E | [FishingWorldGuide SN (low)](https://www.fishingworldguide.com/en/senegal) |
| sine_saloum | SN | Sine-Saloum delta mangroves | estuary | captain_fish, barracuda | `UUUUUUUUUUUU` | — | — | Conventional charter listing (Téranga Sénégal / Jean-Philippe). No fly mention | — | [-16.60,13.85] | E | FishingWorldGuide SN (low); [TomsCatch](https://www.tomscatch.com/us/fishing-charter-in-sine-saloum-delta) |
| saint_louis_sn | SN | Saint-Louis | surf, estuary | barracuda | `UUUUUUUUUUUU` | — | — | "Big barracuda". No fly mention | — | [-16.50,16.03] | E | FishingWorldGuide SN (low) |

**Rules and permits**

| id | Issuer | Rule | Confidence · flags | Source |
|---|---|---|---|---|
| gw_bijagos | (aggregator) | The Bijagós is a UNESCO Biosphere Reserve. A licence is required and is supplied through operators. Tarpon C&R is mandatory at lodges. Dynamite fishing is banned. No formal closed season for sport anglers | low · `aggregator` | FishingWorldGuide GW |
| sl_fisheries | (aggregator citing the Fisheries and Aquaculture Regulations 2019, reg. 11(1)(a)(iv)) | Fishing from a vessel needs a Director of Fisheries licence; shore fishing generally needs no permit. The Ministry may set a one-month closed season, usually in April. Yellow fever vaccination is mandatory | low · `aggregator` | FishingWorldGuide SL |
| sn_permit | Direction des Pêches Maritimes (aggregator) | Sportfishing permit 10–30 USD, usually included in charters | low · `aggregator` | FishingWorldGuide SN |
| mr_banc_darguin | IUCN World Heritage Outlook (finalised 11 Oct 2025) | Card text: "Protected: fishing reserved for the Imraguen (exclusive access since 1976); motorised boats banned. Not a sport-fishing destination." Shark and ray fishing banned in 2020. Amateur fishing is a pressure that "needs to be controlled". The Cap Blanc Satellite Reserve (Nouadhibou) is part of the park. No explicit "recreational fishing prohibited" text from the park authority (inferred) | medium | [IUCN WHO Banc d'Arguin](https://worldheritageoutlook.iucn.org/node/1036) |

**Country-card text (no waters)**

| iso2 | Text | Source |
|---|---|---|
| CV | Conventional bottom-fishing and big-game charters only (Boa Vista, Sal, e.g. OnBarco, Boat Trips & Fishing); no fly operator found | [FishingBooker Boa Vista](https://fishingbooker.com/destinations/region/cv/boa-vista) |
| ST | Blue marlin (conventional) at Bom Bom, Príncipe. No fly evidence; bonefish and GT claims unsupported | [Marlin Magazine](https://www.marlinmag.com/bom-bom-principe-blue-marlin-fishing) |
| CM | The African Waters Cameroon–Gabon combo exists, but its Cameroon leg looks freshwater (capitaine; unconfirmed). No Kribi or Douala coastal fly evidence. Cross-list it as freshwater | [Yellow Dog part one](https://www.yellowdogflyfishing.com/articles/trip-report-part-one-gabon-cameroon-jungle-fly-fishing-combo-trip-with-african-waters/) |
| MR | Banc d'Arguin text above. Nouadhibou outside the park: no operator found | IUCN WHO |
| GH, LR, CI | "No fly fishing evidence found (weak negative)" | FishingWorldGuide titles only |
| GM, GN, TG, BJ, NG, GQ, CD coast | "No information yet" (not searched individually) | — |
| CG | Conkouati-Douli: no tarpon operator found | — |

---

### 13.34 Morocco and Mediterranean coast

Build: phase 3 · MA `phase3`, EH `phase3` via `ma_atlantic` (country tag EH) · advisory: EH **block** east of the Berm (`hz_eh_berm`); Dakhla `warn`. **Mediterranean** (MA, TN, EG, LY, DZ): no African fly operator was found; seasons for bluefish, leerfish, little tunny and bonito were not researched; European bass on fly in Morocco has no source. So there are no Mediterranean waters: card text "No known fly operator."

| id | region | Water | type | species | months (ev) | tide / moon | season, price | access, permit, rules | operatorIds | `p:[lon,lat]` | prec | sources |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mohammedia | ma_atlantic | Mohammedia offshore (north of Casablanca) | bluewater | white_marlin | `UUUUUUUPPUUU` s | — | Peak mid-Aug to end Sep: 5–20 white marlin raised a day. 2025: any 7 days between 16 Aug and 25 Sep; €5,002 for 4 anglers or €6,762 for 3 (the unit is not stated: show as quoted). Courses for 2–4 anglers | 40 ft boat *One More* (skipper Marco), guide Jamie Melvin. Fly rod rental, teasing tackle, 20 lb tippet in shock leaders. `ma_marine_licence` | op_aardvark_mcleod | [-7.39,33.69] | E | [Aardvark billfish Morocco (mod. 13 May 2026)](https://www.aardvarkmcleod.com/billfish-on-the-fly-morocco/) |
| dakhla | ma_atlantic (EH) | Dakhla lagoon and southern surf beaches (N'Tirift, by 4x4) | lagoon, flats, surf | garrick, meagre, barracuda, gilthead_bream, ray | `GGGGGWWWWGGG` s (aggregator) | Rays are sight-fished on the spring flats | Oct–May; Jun–Sep has strong afternoon winds and sandstorms. A dedicated fly day costs about 1,200 MAD pp | The lagoon is about 30 km long, under 1 m to 15–20 m deep. Leerfish 15+ kg; meagre from the southern surf; offshore bonito, tuna and billfish. Operators reportedly carry 8–10 wt rods with floating or intermediate lines, and a 7 wt for rays. No companies named. `eh_dakhla_licence`, `hz_eh_berm`, `hz_eh_medical` | — | [-15.85,23.75] | E | [FishingWorldGuide EH (low)](https://www.fishingworldguide.com/en/blog/fishing-in-western-sahara) |

**Rules, permits, hazards**

| id | Issuer | Rule / text | Confidence · flags | Source |
|---|---|---|---|---|
| ma_marine_licence | — | No Moroccan marine recreational licence source found (ANEF rules in Part H cover inland waters only). Card text: "Licence via your charter; not verified" | none | — |
| eh_dakhla_licence | (aggregator) | No licence for shore fishing on foot. Charter guests are covered by the operator. Your own or a rented boat needs a recreational licence (Law 15-12, cited inconsistently). Confirm with the Délégation des Pêches Maritimes, Dakhla | low · `aggregator`, `conflict` | FishingWorldGuide EH |
| hz_eh_berm (hazard, `block` east of the Berm; `warn` for Dakhla) | UK FCDO (via aggregator) | FCDO advises against all travel east of the Berm and recommends careful risk assessment for Dakhla. Verify at gov.uk before release | medium · `aggregator` | FishingWorldGuide EH |
| hz_eh_medical (hazard, `info`) | (aggregator) | Medical care is basic; serious emergencies are evacuated to Agadir or Casablanca | low | FishingWorldGuide EH |

---

### 13.35 Saltwater tackle and leader specs by species

Store each row in `tackle.js` as `tackle_<species>` with a `variant` and the source. Show the variants as tabs on the species card. **Never convert units:** keep lb, kg, yd and m as sourced. "—" means not sourced: show "Not sourced" and do not fill in a value.

| tackleId · variant | Rod | Line, backing | Leader | Bite / shock tippet | Hooks | Flies (as sourced) | Source |
|---|---|---|---|---|---|---|---|
| tackle_gt · flats_yd | 9 ft 11 wt for most flats; 12 wt for the biggest fish, boats and structure; 10 wt for smaller fish | GT tropical floating; about 300 yd of backing | Straight, untapered 8–9 ft of 80/100/130 lb mono or fluoro (150 lb rarely) | None: no wire, no class tippet | 4/0–8/0 (Two Tone Brushy, GT Brushy Profile 6/0) | Brush flies, Bucktail Deceivers (Popovics' Beast Fleye), GT Sempers, poppers (NYAP, Flymen Double Barrel). Improved Homer Rhode loop; hard strip-set with the rod tip low | [Yellow Dog GT (upd. 17 Nov 2026)](https://www.yellowdogflyfishing.com/blogs/back-stage-pass/guide-fly-fishing-giant-trevally) |
| tackle_gt · flats_aardvark | 9 ft 12 wt (11 wt on white sand or in lagoons) | Tropical line with ≥50 lb core and 50 lb+ braided loops; ≥300 yd of 80 lb gel-spun with a double-looped Bimini | 8–9 ft of 130 lb (1 mm) soft mono; 80 or 60 lb on white sand | — | 6/0–8/0 Gamakatsu SL12S | GT Tan Brush, GT Black Brush, Olive Semper, Black & Purple Semper. Perfection loop or Improved Homer Rhode to the fly | [Aardvark GT 2023](https://www.aardvarkmcleod.com/giant-trevally-how-to-catch-on-the-fly-2023/) |
| tackle_gt · seychelles | 9 ft 11–12 wt | Optional 500–700 grain sinking line | Tippet 80–130 lb | — | 5/0–8/0 baitfish flies imitating 4–8 in prey | — | [Yellow Dog Seychelles gear](https://www.yellowdogflyfishing.com/blogs/back-stage-pass/seychelles-fly-fishing-gear-guide-everything-you-need) |
| tackle_gt · farquhar | 2 × 9 ft 12 wt (also for bluefin, barracuda, bluewater) | WF tropical floating; 300 m of 80 lb braid | 130 lb Shilton mono | — | 5/0–8/0 | GT Brush Fly 5/0 (tan/black), Flaming Lamborghini 6/0, GT Bucktail Deceiver 8/0, GT Barrel Popper 8/0 | [Farquhar sheet May 2025](https://alphonsefishingco.com/wp-content/uploads/2025/05/Farquhar-Fishing-Fact-Sheet.pdf) |
| tackle_gt · sa_surf | 12 wt | 20 kg intermediate (5–6 cm/s) or sinking (13–15 cm/s); ≥200 m of 25 kg backing | 1 m of 18 kg mono | 60 cm of 50 kg bite tippet | 6/0–10/0 | Sin Profiles, Sempers, poppers, gurglers (grey, olive, purple/black, orange/yellow, chartreuse). Atolls (FOSAF): floating or intermediate-tip line, single 50 kg mono leader | [FOSAF onshore](https://fosaf.co.za/guide-onshore-saltwater.php) |
| tackle_bonefish · flycastaway | 9 ft 9 wt fast | 9 wt tropical; 250+ yd of 50 lb gel-spun | 9 ft 16 lb fluoro (heavier in the Seychelles) | — | — | Merkin, fleeing crabs, spawning shrimp, Gotchas, with weed guards (drab, white, tan); small chartreuse Pillow Talks in warm water | [FlyCastaway 2023](https://www.flycastaway.com/fly-fishing-for-bonefish-in-seychelles-and-st-brandons-atoll/) |
| tackle_bonefish · yd | 9 ft 9 wt | 200–250 yd of 30–50 lb backing | 9–10 ft, 16 lb | Tippet 15–16 lb (16 or 20 lb in the leader guide) | Shrimp #8 | — | Yellow Dog Seychelles gear; [Yellow Dog leaders](https://www.yellowdogflyfishing.com/blogs/back-stage-pass/fly-fishing-saltwater-leader-tippet-guide) |
| tackle_bonefish · fosaf | 8–9 wt | — | 6–10 kg fluoro | — | #4–8 | Gotchas, Puffs, Bitters, Crazy Charlies, crabs | FOSAF onshore |
| tackle_bonefish · farquhar | 2 × 9 ft 9 wt (shared with permit) | 200–300 m of 50 lb braid | Tippets 15/20/25/30 lb fluoro (sheet-wide) | — | #6–#8 | Gotcha #6, Golden Knight #6, Pillow Talk #6, Fleeing Crab #8 (the sheet does not map flies to species) | Farquhar sheet 2025 |
| tackle_permit · yd | 9–10 wt | — | 10–12 ft, 12 lb | Tippet 12/16/20 lb (15–16 lb in the gear guide) | #2–#6 shrimp and crab (some #8) | — | Yellow Dog leaders; Yellow Dog Seychelles gear |
| tackle_permit · blue_safari | 8–9 wt | Tropical floating; 300 yd of 50 lb backing | — | — | — | Alphlexo Crab, Fleeing Crab (barred tan/white, orange legs), Spawning Shrimp | [Blue Safari permit](https://bluesafariflyfishing.com/our-species/indo-pacific-permit/) |
| tackle_permit · farquhar | 9 ft 9 wt | 200–300 m of 50 lb braid | — | — | #2, 1/0 | James's Sand Prawn #2, Spawning Shrimp #2, Alphlexo Crab #2 (white/tan/olive), Bedhead Shrimp #2, Fishient Crab 1/0 | Farquhar sheet 2025 |
| tackle_milkfish · yd | 10 wt | — | — (leader length not sourced) | Tippet 25–40 lb | — | Milkfish Snack | Yellow Dog Seychelles gear |
| tackle_milkfish · blue_safari | 9–10 wt (Farquhar: 9 ft 10 wt) | Tropical floating; 300 yd of 50 lb backing (Farquhar: 300 m of 50 lb braid) | — | — | #2 | Milkydream Chartreuse #2; Wayne's Milky Magic | [Blue Safari milkfish](https://bluesafariflyfishing.com/our-species/milkfish/); Farquhar sheet 2025 |
| tackle_triggerfish · yd | 9–10 wt | — | 10–12 ft, 20 lb fluoro | Tippet 20–25 lb (gear guide also lists 25–40 lb) | #2–#8 | — | Yellow Dog leaders; Yellow Dog Seychelles gear |
| tackle_triggerfish · aardvark | 9 wt (sometimes 8 wt); Farquhar 9 ft 10 wt | Farquhar: 300 m of 50 lb braid | 12 ft tapered, 16–20 lb | — | Strong, light hooks with a weed guard | Itchy Trigger, EP Spawning Shrimp, Gumby crab (deeper water) | [Aardvark triggers](https://www.aardvarkmcleod.com/pulling-the-trigger-catching-triggerfish-on-the-fly/); Farquhar sheet 2025 |
| tackle_triggerfish · sudan | — | — | — | — | Heavy-wire hooks with lead eyes (triggers can cut a 1/0 in half) | Turneffe Crab, Puglisi Spawning Shrimp, matched to the bottom (cream/tan on light sand). FOSAF: crabs in tan, orange or olive on bonefish tackle | [Fly Fisherman 2025](https://www.flyfisherman.com/editorial/chasing-triggerfish-on-the-nubian-flats/368456); FOSAF onshore |
| tackle_bumphead · flycastaway | 9 ft 10 wt | Tropical line; 250 yd of 60 lb braid; drag about 60% of the leader's breaking strain | 9 ft 25–30 lb fluoro; Perfection Loop at the leader end, Improved Homer Rhode to the fly | Tippet 25–40 lb (Yellow Dog) | #2 Gamakatsu SL12S | Merkin and Flexo crabs with weed guards (orange, white, tan). Fish them static, at least 4 ft in front of the lead fish | [FlyCastaway bumphead](https://www.flycastaway.com/?p=12134); Yellow Dog Seychelles gear |
| tackle_garrick · fosaf | Surf 9–12 wt; estuary 6–8 wt | Intermediate (surf); intermediate or floating (estuary) | — | — | #2–6/0 (surf #2/0–6/0; estuary #2–1/0) | Surf: deep-profile Clousers and Sempers (grey, white, light olive, shrimp). Estuary: Clousers, Salty Buggers, Crazy Charlies, Gotchas, poppers, small flippers (about 10 × 6 mm) | FOSAF onshore |
| tackle_garrick · fishthefly | Estuary 4–5 wt; surf, rocks and boat 7–9 wt | Floating, intermediate and sinking | — | — | 1/0 Clouser (FOSAF Garden Route 2026) | Fritz, Salty Bugger, Clouser, popper, Flipper, Hot Flash Minnow, Deceiver. Short, jerky, fast stop-start retrieve. Dakhla leerfish (low confidence): 8–10 wt, floating or intermediate | [Fish The Fly 2015](https://fishthefly.co.za/?p=114); [FOSAF Garden Route](https://www.fosaf.org.za/report-garden-route.php); FishingWorldGuide EH |
| tackle_kob · fosaf | 8–9 wt | Intermediate or slow sink | 8–12 kg | — | #1/0–6/0 | Big, dark, water-pushing flies (Red Knights, Sempers, Whistlers, Clousers), retrieved very slowly. Sponge Bob Slider on floating or intermediate line (2013). Wit Kat Swimming Prawn for night estuary kob (size not shown). Anecdote: a Swartvlei kob on a 5 wt and 4 lb tippet (2026) | FOSAF onshore; [The Mission 2013](https://themissionflymag.com/dusky-kob-and-the-sponge-bob-slider/); [Mavungana fly box](https://www.flyfishing.co.za/blogs/the-guides-fly-box); FOSAF Garden Route |
| tackle_spotted_grunter · mavungana | 7–8 wt (Garden Route guide: 6–7 wt) | Floating (Royal Wulff Bermuda Triangle) | Fluoro, 12 lb tippet; extra-long thin leaders (Garden Route) | — | — (show "small unweighted prawns; sizes unverified") | Old School Deerhair Prawn (wind or swell), Foam-headed Floating Prawn (calm), slow-sinking articulated prawn. Anecdote: a 74 cm grunter on 6 lb tippet (Goukou, 2026) | [Mavungana grunter 2023](https://www.flyfishing.co.za/blogs/saltwater-1/all-you-need-to-catch-spotted-grunter-on-fly); [Mavungana estuary](https://www.flyfishing.co.za/pages/estaury-sightfishing-on-the-garden-route); FOSAF Garden Route |
| tackle_kingfish · fosaf (brassy_kingfish, bluefin_trevally, bigeye_trevally, queenfish) | 8–9 wt; 12 wt for bluefin over 60 cm; queenfish 8 wt | Intermediate or sinking; 100 m of 14 kg Dacron | 1 m of 10–12.5 kg mono (queenfish 8–10 kg) | — | Brassy and bluefin #1/0–2/0; bluefin over 60 cm #6/0 Sempers; queenfish #1–1/0; bigeye #2 Salty Bugger | Brassy: Clousers (orange/yellow, grey/white, chartreuse/white), poppers and gurglers. Bluefin: translucent synthetic Clousers, smaller if they refuse. Bigeye: dark flies, Red Knights, Whistlers. Queenfish: Clousers in translucent grey, olive or shrimp. Farquhar puts bluefin on the 12 wt GT setup | FOSAF onshore; Farquhar sheet 2025 |
| tackle_tarpon · sette_cama | Surf 12 wt fast; lagoon 10 wt (9–12 wt overall) | Surf: full-sinking intermediate. Lagoon: floating and full-sinking intermediate. A line with a ~50 lb core broke on a fish | — (no African source gives leader strength) | — | 2/0–4/0 Gamakatsu SC15 | Black and tan brush flies at night; mullet and sardine baitfish; weedless flies by mangroves; black, black/purple, white, red. Bijagós and Gabon general (low confidence): 12 wt; 10–12 wt | [FWT Sette Cama](https://farbank.com/products/fly-water-travel-sette-cama); [Flyfish Journal](https://theflyfishjournal.com/blogs/exclusives/gabon-jungle-flyfishing); FishingWorldGuide GW, GA |
| tackle_tarpon · yd_leader | — | — | Adult: 4–5 ft of 60 lb nylon butt, 2.5–3 ft of 40 lb, 2.5–3 ft of 16 lb class. Juvenile: straight or tapered with 16–20 lb class | Adult: 1–1.5 ft of 60 lb fluoro shock. Juvenile: 30 lb shock. IGFA: class tippet at least 15 in and no more than 20 lb; shock no longer than 12 in | — | Angola surf kit: Owner AKI hooks (size not given), Airflo Superflo Ridge 2.0 Flats clear tip | Yellow Dog leaders; [Mavungana Angola](https://www.flyfishing.co.za/pages/saltwater-surf-fishing-in-central-angola) |
| tackle_african_threadfin · — | — | — | — | — | — | No species spec sourced. Show the destination spec (`tackle_tarpon · sette_cama`) labelled "Destination tackle; threadfin spec not sourced" | — |
| tackle_jacks · yd (jack_crevalle, longfin_jack) | — | — | Straight 8–9 ft of 80/100/130 lb (rarely 150), no class tippet | — | — (Sette Cama fly box uses 2/0–4/0 SC15) | Large sardine and mullet patterns for jacks and snapper (Sette Cama) | Yellow Dog leaders; FWT Sette Cama |
| tackle_barracuda · yd | Farquhar: 12 wt group | Farquhar: 300 m of 80 lb braid | 6–8 ft of 30 lb | 1–1.5 ft of 40 lb wire | — | — | Yellow Dog leaders; Farquhar sheet 2025 |
| tackle_elf · midcurrent (bluefish) | 8–10 wt | — | — | 2–4 in of wire (No. 3 single-strand, about 30 lb, up to No. 7; or 13–90 lb coated; or 15–100 lb nickel-titanium), **or** 50–80 lb hard mono (40 lb minimum). Fish over about 8 lb: No. 3 single-strand or 30–40 lb coated wire. Fluoro is not a bite tippet | — | Surf Candy, Lefty's Deceiver, Clouser, poppers. Source is partly templated: corroborate | [MidCurrent 6 Jul 2026](https://midcurrent.com/v2/how-to-rig-for-bluefish-wire-vs-heavy-mono-bite-tippet-2026/) |
| tackle_elf · fosaf | 8 wt | Intermediate or slow sink | 8–10 kg | Circle hooks let you skip the wire | #1–2/0 | Clousers, squid patterns and poppers (white, chartreuse, orange, grey); synthetics for durability | FOSAF onshore |
| tackle_sailfish · (sailfish, white_marlin) | A 12 wt was "not firm enough to set a hook" in a sailfish (2001, `anecdotal`) | — | Morocco white marlin: 20 lb tippet in shock leaders | — (class and bite tippet specs and the Bimini set-up not sourced) | 8/0 | Cam Seglar Sailfish Tube Tandem 8/0. Fish are teased up to the boat (Kenya, Morocco, Madagascar) | Farquhar sheet 2025; [Johan Marais](https://www.johanmarais.co.za/posts/20220603-fly-fishing-in-watamu); [Aardvark Morocco](https://www.aardvarkmcleod.com/billfish-on-the-fly-morocco/) |

**Not sourced (show "Not sourced"):** hook sizes for grunter prawns, garrick Fritz and Deceivers, threadfin, jacks and elf; leader specs for garrick and threadfin; milkfish leader length; sailfish class and bite tippet; FG knot; crimp sizes; species-specific tackle for *C. sexfasciatus* and *C. melampygus* beyond FOSAF.

---

## 14. Species and scoring rules

Parts B and E call this content "Part F" (species keys, scoring engine, R-E rules). §15 is "Part G" (tackle matrix). Same thing; use these sections.

**Files**
```
src/data/africa/species.js   (14.1, Part C Species shape)
src/data/africa/rules.js     (14.2, Part C ConditionRule shape + fields added below)
src/data/africa/hatch.js     (14.3)
src/data/africa/flies.js     (15.1, Part C Fly shape)
src/data/africa/tackle.js    (15.2, 15.3)
src/data/africa/sources.js   (14.0)
src/core/scoring-generic.js  (14.2 engine)
```

**Rules for every table in §14–15**
- Cell `—` or "not sourced" = no data. Render "Not documented". **Never fill it from memory.**
- `[gk]` = general knowledge, not verified in research. Ship with flag `gk-verify` and no "Sourced" pill.
- `(title)` after a source = only the search-result title was seen. Do not quote it as fact; show it as "further reading" only.
- Flags: `unverified` (claim not confirmed), `conflict` (sources disagree; show both values), `old-source` (pre-2023), `aggregator` (aggregator or commercial blog), `title-only`, `gk-verify`, `name-conflict`, `no-profile` (hide the species card; name may appear in water lists), `iucn-missing`.
- `sources:[]` holds ids from 14.0. Copy URLs exactly.
- Species keys below match the keys already used in Part E (`rainbow_trout`, `yf_smallmouth`, `gt`, `dusky_kob`, ...). Do not rename.

### 14.0 Source registry (`sources.js`)

| id | url | kind | note |
|---|---|---|---|
| fosaf_trout | https://fosaf.co.za/guide-trout.php | club | FOSAF species guide |
| fosaf_yf | https://fosaf.co.za/guide-yellowfish.php | club | |
| fosaf_tiger | https://fosaf.co.za/guide-tigerfish.php | club | |
| fosaf_bass | https://fosaf.co.za/guide-bass.php | club | |
| fosaf_salt | https://fosaf.co.za/guide-onshore-saltwater.php | club | |
| fosaf_fotm470 | https://fosaf.co.za/read-FOTM-470.php | club | Carp Devil, carp rules |
| fosaf_news | https://www.fosaf.org.za/news-general.php | club | trout NEMBA status (Part D D5.5) |
| fosaf_sdrak | https://fosaf.co.za/report-southern-drakensberg.php | club | Nov 2026 report, heat stress |
| sanbi_yflm | https://speciesstatus.sanbi.org/assessment/last-assessment/91/ | official | largemouth yellowfish Red List |
| cib_shelton | https://blogs.sun.ac.za/cib/temperature-influence-impacts-of-invasive-fish-in-cape-fold-ecoregions-rivers/ | research | Shelton 2018 blog |
| roux2018 | https://koedoe.co.za/index.php/koedoe/article/view/1397/2151 | research | Roux, Steyn, Hay & Wagenaar 2018, *Koedoe* 60(1):1397 |
| sos_daly | https://saveourseas.com/travelling-trevallies/ | research | summary of Daly et al. 2019 |
| meps_daly | https://int-res.com/abstracts/meps/v621/p185-197 | research | Daly et al. 2019, *MEPS* 621:185–197 (title) |
| bms_gt2021 | https://www.ingentaconnect.com/content/10.5343/bms.2021.0039 | research | Red Sea GT aggregations (title) |
| tr_walsh | https://troutresource.com/2022/02/12/why-barometric-pressure-is-not-a-useful-guide-for-trout-fishing | media | opinion |
| vanderweyst2014 | https://faculty.bemidjistate.edu/ahafs/wp-content/uploads/sites/2/2024/10/2014-VanderWeyst-D.-The-effect-of-barometric-pressure-on-feeding-activity-of-yellow-perch.pdf | research | (title) |
| fb_nileperch | https://www.fishbase.org/summary/347 | research | FishBase |
| fb_clarias | https://fishbase.org/summary/1934 | research | FishBase |
| fb_spellegrini | https://fishbase.se/summary/68960 | research | (title) |
| fb_sviridis | https://fishbase.net.br/summary/68117 | research | (title) |
| fb_sjallae | https://www.fishbase.se/summary/5362 | research | (title) |
| fb_srobustus | https://www.fishbase.org/summary/2383 | research | (title) |
| wiki_goliath | https://en.wikipedia.org/wiki/Goliath_tigerfish | media | |
| wiki_lakesalmon | https://en.wikipedia.org/wiki/Lake_salmon | media | |
| wiki_kafuepike | https://en.wikipedia.org/wiki/Kafue_pike | media | |
| wiki_klink | https://en.wikipedia.org/wiki/Klinkhammer | media | (title) |
| namibian_nembwe | https://namibian.org/nature-wildlife/freshwater-fish/cichliformes/nembwe | media | |
| shamvura | https://shamvuracamp.blogspot.com/p/fishing_23.html | operator | Okavango, Namibia |
| fishingbooker_jozini | https://fishingbooker.com/blog/tiger-fishing-south-africa-lake-jozini/ | aggregator | commercial blog, medium |
| aardvark_tiger_tips | https://www.aardvarkmcleod.com/tigerfish-top-tips/ | operator | |
| aardvark_tiger_when | https://aardvarkmcleod.com/in-pursuit-of-african-tigers-a-short-summary-of-when-to-go | operator | |
| aardvark_okavango | https://aardvarkmcleod.com/botswana-okavango-catfish-run | operator | |
| aardvark_gt | https://www.aardvarkmcleod.com/giant-trevally-how-to-catch-on-the-fly-2023/ | operator | |
| aardvark_gabon | https://www.aardvarkmcleod.com/port-gentil-tarpon/ | operator | |
| aardvark_trigger | https://www.aardvarkmcleod.com/pulling-the-trigger-catching-triggerfish-on-the-fly/ | operator | |
| aardvark_nasser | https://www.aardvarkmcleod.com/fishing-in-the-desert-lake-nasser-experience-by-alex-mcleod/ | operator | trip report |
| flycastaway_bone | https://www.flycastaway.com/fly-fishing-for-bonefish-in-seychelles-and-st-brandons-atoll/ | operator | |
| flycastaway_bump | https://www.flycastaway.com/?p=12134 | operator | bumphead |
| globalrescue | https://www.globalrescue.com/common/blog/detail/fishing-guide-bonefish-giant-trevally-triggerfish-africa/ | media | |
| bluesafari_milk | https://bluesafariflyfishing.com/our-species/milkfish/ | operator | Blue Safari (formerly Alphonse Fishing Co.) |
| bluesafari_permit | https://bluesafariflyfishing.com/our-species/indo-pacific-permit/ | operator | |
| igfa_permit | https://igfa.org/?p=55484 | official | (title) |
| rls_permit | https://reeflifesurvey.com/species/trachinotus-blochii/ | research | (title) |
| scrfa_bump | https://www.scrfa.org/spawning-aggregation-behavior-and-reproductive-ecology-of-the-giant-bumphead-parrotfish/ | research | (title) |
| ce_watamu | https://captainexperiences.com/locations/kenya/watamu/seasonality | aggregator | |
| marais_watamu | https://www.johanmarais.co.za/posts/20220603-fly-fishing-in-watamu | media | Feb 2001 trip, old |
| marlin_kenya | https://www.marlinmag.com/?p=50706 | media | (title) |
| ffsa_grunter | https://www.flyfishing.co.za/blogs/saltwater-1/all-you-need-to-catch-spotted-grunter-on-fly | operator | Fly Fishing SA blog |
| mission_vundu | https://themissionflymag.com/massive-slappers-vundu-on-fly/ | media | |
| mission_murchison | https://themissionflymag.com/murchison-falls/ | media | trip report |
| mission_morocco | https://themissionflymag.com/morocco-fly-fishinkarim-boutellaka-high-fives/ | media | |
| mission_ninja | https://themissionflymag.com/the-ninja-roach/ | media | |
| mission_rab | https://themissionflymag.com/south-african-fishing-flies-the-ddd-and-rab/ | media | (Part D) |
| midcurrent_np | https://midcurrent.com/?p=1359 | media | Nile perch anecdote |
| midcurrent_booby | https://midcurrent.com/?p=1648 | media | |
| ffj_morocco | https://theflyfishjournal.com/blogs/13-3-issue-features/morocco | media | paywalled after intro |
| lematin_oer | https://lematin.ma/express/2022/implantation-80000-truites-arc-ciel-eaux-loum-er-rbia/379119.html | media | (title) |
| mwn_morocco | https://www.moroccoworldnews.com/2026/03/281874/morocco-launches-2026-2027-inland-fishing-season-with-focus-on-sustainability/ | media | fetch failed; season unverified |
| iff_kenya | https://intoflyfishing.com/fly-fishing-kenya/ | media | 2025-era guide |
| dm_ddd | https://www.dailymaverick.co.za/article/2022-06-27-time-and-ties-wait-for-no-fisherman-the-lure-that-tells-the-story-of-fly-fishing | media | |
| fish4flies_wk | https://www.fish4flies.com/Lures/Fry-and-Small-Fish-Patterns/Walkers-Killer | shop | |
| ftf_wk | https://fishthefly.co.za/?p=54 | media | Fish the Fly SA |
| ftf_mrs | https://fishthefly.co.za/?p=1021 | media | |
| ftf_carp | https://fishthefly.co.za/?p=1446 | media | |
| mav_red_damsel | https://www.flyfishing.co.za/products/red-eye-damsel-olive | shop | Mavungana |
| mav_red_damsel_brown | https://www.flyfishing.co.za/products/red-eye-damsel-brown | shop | (title) |
| ffsa_avalon_shrimp | https://www.flyfishing.co.za/products/avalon-shrimp | shop | (title) |
| ffsa_booby | https://www.flyfishing.co.za/products/booby-yellow | shop | (title) |
| ffsa_tiger_brush | https://www.flyfishing.co.za/products/tigerfish-brush-fly-olive | shop | (title) |
| tacklewest_flashy | https://www.tacklewest.com.au/products/manic-flashy-profile-4-0 | shop | (title) |
| yellowdog_tiger | https://yellowdogflyfishing.com/collections/tigerfish-flies | shop | (title) |
| ffm_avalon | https://www.flyfisherman.com/editorial/avalon-permit-fly/151697 | media | article by Hans van Klinken |
| gff_blackdeath | https://globalflyfisher.com/node/54029 | media | |
| gff_nedbank | https://globalflyfisher.com/node/39576 | media | Nedbank guide review |
| sws_toad | https://www.saltwatersportsman.com/?p=53562 | media | |
| cff_whistler | https://calflyfisher.com/tips-and-techniques/the-history-of-the-whistler/ | media | |
| cff_gurgler | https://calflyfisher.com/?p=7884 | media | |
| czn_klink | https://czechnymph.com/en/fly-fishing-articles/flies-for-fly-fishing/10-the-arising-of-the-klinkhamer-special | media | van Klinken's own article |
| ffts_czech | https://flyfishingthesierra.com/czechnymph.htm | media | |
| fs_wire | https://www.floridasportsman.com/editorial/wire-leaders-fly-fishing/400529 | media | |
| sa_fig8 | https://scientificanglers.com/product/figure-8-leader/ | shop | (title) |
| wta_herbst | https://wildtrout.co.za/index.php/eastern-cape-highlands/insects-flies-in-the-eastern-cape-highlands | club | Ed Herbst, WTA |
| cps_smalblaar | https://www.piscator.co.za/CPS2/streams/smalblaar/ | club | |
| cps_holsloot | https://www.piscator.co.za/CPS2/streams/holsloot/ | club | |
| ukzn_cahill | https://researchspace.ukzn.ac.za/bitstream/10413/10086/1/Cahill_Conor_2004.pdf | research | (title); follow-up lead |

### 14.1 Species (`species.js`)

Two tables keyed by `key`. 14.1a fills `sci, kind, distribution, thermal, feeding, seasons`. 14.1b fills `status, legal, handling, records, flags, sources`. Temperatures are water °C.

#### 14.1a Biology

**Freshwater**

| key | common | sci | distribution in Africa | temp: optimum / stress (°C) | feeding behaviour | spawning / season |
|---|---|---|---|---|---|---|
| rainbow_trout | Rainbow trout | *Oncorhynchus mykiss* | SA montane zones only: Mpumalanga Highlands, Drakensberg incl. Lesotho/Maloti, W Cape Fold Belt. Drakensberg streams ≥90% of SA trout water. KZN from ~1 500–1 600 m; Mooi >1 800 m; EC Drakensberg to ~2 600 m. Most SA dams stocked with triploid (sterile) fish. Kenya: introduced 1905, now wild (Aberdares: Chania, Amboni, Gura, Mathioya; Mt Kenya: Ragati; Lake Ellis 8 lb+). Morocco: 80 000 stocked in Oum Er Rbia 2022 (title) | opt 13–16; CTM 24–26 (some survived ~30). Near CTM in dams: moves deep or to a cold inlet | Summer dams: shallows at night, deeper as day heats; dawn best. Food in 14.3 | Spawns from mid-winter. Dam fish with no feeder stream mill at inlets/gravel, reabsorb eggs or milt, lose condition |
| brown_trout | Brown trout | *Salmo trutta* | Self-sustaining populations mostly in a few KZN and W Cape rivers. Kenya: Nithi (wild browns only); stream browns typically to 2 lb | opt 8–18; CTM 23.5–26.7 | As rainbow | Spawns in autumn |
| atlas_trout | Atlas (Moroccan) native trout | *Salmo* spp.; FishBase lists *S. pellegrini* and *S. viridis* (Green trout) (pages not fetched) | Atlas Mountains. Remnant "Ice Age" population in a canyon near Ait Attou Ou Moussa. Guide-named waters: Oum Er-Rbia, Draa, Ouandrass (High Atlas, endemic), Lake Isli (green trout) | — | — | — |
| yf_smallmouth | Orange-Vaal smallmouth yellowfish | *Labeobarbus aeneus* | Orange-Vaal; introduced to Gouritz, Kei, Great Fish. Thrives in Sterkfontein Dam. To 50 cm, 7 kg | — (see R-Y3) | Shrimp, dragon/damsel nymphs, minnows, crabs; forages in small schools; big fish in deep pools; feeds near bottom | Spawns Nov–Jan in gravel riffles <30 cm deep. Best Oct, Apr–May |
| yf_largemouth | Orange-Vaal largemouth yellowfish | *L. kimberleyensis* | Endemic to Orange-Senqu/Vaal; area of occupancy 96 km². To 100 cm, 22 kg | — | Apex predator; hunts in pods of 4–10 along structure; moves 4–6 km (once >20 km) | Males mature ~6 y, females ~8; slow growth, low fecundity, recent recruitment failure. Caught May–Sep (rivers low, clear). Riet River, Van der Kloof Dam fish well all year |
| yf_natal | KZN yellowfish ("scaly") | *L. natalensis* | Mkuze to Mtamvuna; shares headwater streams with trout in summer. ≥70 cm, 4 kg | — ; moves to riffles and glides from late Sep | Omnivore: insects, crabs, tadpoles, small fish, algae. Overwinters in deep pools | Matures ~4 y / 30 cm FL. Upstream spawning run in summer. Best Mar–Oct; high turbid water Oct–Mar; tailwaters extend the season |
| yf_clanwilliam | Clanwilliam yellowfish | *L. capensis* | Olifants-Doring system only. Declined after smallmouth bass introduced (1930s) | — | — | Nov = key spawning month (do not fish). Best spring and autumn, rivers slightly high and settled. Poor after cold fronts. Avoid mid-May to early Aug |
| yf_largescale | Lowveld largescale yellowfish | *L. marequensis* | Warmer reaches below ~600 m: Limpopo, Nkomati, Phongolo. To 47 cm, 6 kg | — | Strong preference for bloodworms. Sight-fished in clear sandy pools; dawn and late-afternoon hatches. "Often the hardest yellowfish to catch on fly" | — |
| yf_smallscale | Bushveld smallscale yellowfish | *L. polylepis* | Cooler reaches above ~600 m. To 46 cm, 6.8 kg. Upper Phongolo gives winter trophies | moves into faster water as temp rises to ~20 | Mayflies, caddis, stoneflies, midges, shrimp, odonate nymphs. Schools in big pools in winter | Spawns in riffles late spring–summer. Best Sep, Apr–May |
| yf_upper_zambezi | Upper Zambezi yellowfish | *L. codringtonii* | Upper Zambezi, fast water over cobble. To 3.2 kg | — | — | Season "likely Jun–Nov, strongest Jun–Aug" (hedged). Poorly documented on fly |
| sawfin | Clanwilliam sawfin | *Barbus serra* | Cape (system not stated in notes) | — | — | Do not fish in Nov |
| whitefish | Berg-Breede whitefish | *Barbus andrewi* | Cape (system not stated in notes) | — | — | Do not fish in Nov |
| tigerfish | Tigerfish | *Hydrocynus vittatus* | Endemic to Africa; 2nd largest of 5 *Hydrocynus*. Zambezi, Okavango, Limpopo, Nkomati, Phongolo; Kariba, Cahora Bassa, Jozini. SA: lower Phongolo, Usutu, Nkomati (Kruger rivers effectively closed to visitors). Lake Nasser "tigerfish" good at 5–6 lb (species not stated) | Movement (telemetry, Incomati): little/none <24; longest moves >24. Active Nov–Apr, less active May–Oct. Mean Jul min ~18, ~24 by Oct, summer peaks 29–31. **Lethal:** sudden drops <16; die-off at 14.5 (Piet Grobler Dam); 27→18 in 4 h transport killed almost all | Warm, oxygenated water; avoids stagnant backwaters. Rivers: current lines, drop-offs, reverse currents, bends, confluences, islands, undercut banks, structure. Lakes: inlets, river mouths, drowned trees, weedbeds, rocky outcrops, drop-offs. Prey to 40% body length; loose groups of similar size; follows the swing, hits as line straightens; frenzies at birds, catfish runs, floodplain "dribbles" | Spawns Oct–Feb, tied to flow spikes, not temperature. Males seldom >50 cm, mature 2–3 y (30–40 cm); big fish mostly female. ~20 cm yr 1, ~30 cm yr 2; >60 cm may be 8–9 y. System calendars: 14.2.5 |
| goliath_tiger | Goliath tigerfish | *H. goliath* | Congo basin (Lualaba, Lake Upemba), Lake Tanganyika | — | Highly oxygenated fast water; hunts from calm eddies in rapids | — |
| hydrocynus_other | Other tigerfish | *H. tanzaniae*, *H. brevis*, *H. forskahlii* | *H. tanzaniae*: Tanzanian rivers (large-growing). *H. brevis*, *H. forskahlii*: rivers such as Cameroon's | — | — | — |
| mpasa | Mpasa (lake salmon) | *Opsaridium microlepis* | Endemic to Lake Malawi (MW, MZ, TZ); runs up Bua, North Rukuru, Linthipe. To 4 kg, 47 cm | — | Adults pelagic, eat usipa (*Engraulicypris sardella*). Run tributaries in the rainy season, mainly at night | Same page gives spawning May–Oct, which conflicts with the rainy-season run |
| african_pike | African pike (Kafue pike) | *Hepsetus cuvieri* (**not** *H. odoe*; *H. odoe* = West/Central Africa) | Quanza, Cunene, Okavango, upper Zambezi, Kafue, southern Congo (Kasai, lower Luapula). Max 37 cm SL | — | Ambush predator of floodplain swamps and lagoons. Rarely hooked on the Okavango (Namibia) | Guarded floating bubblenest in summer |
| nembwe | Nembwe | *Serranochromis* sp. (Namibian.org gives *S. robustus* and *S. jallae*; FishBase titles *S. jallae* "Nembwe", *S. robustus* "Yellow-belly bream") | Okavango/Zambezi. Big fish in deep main channels, permanent lagoons, some secondary channels. To 450 mm, 3.5 kg; 2 kg is excellent | — | Juvenile fish and minnows; adults favour squeakers; ambushes prey | Breeds in summer on vegetated edges. Okavango bream best Jun–Aug (cooler, falling river) |
| threespot_tilapia | Threespot tilapia | — | Okavango | — | Mostly vegetarian; takes predatory tackle during a predatory phase lasting some months | Rarely >2.5 kg |
| okavango_largemouth | Thin-faced and humpback largemouth (2 species) | — | Okavango | — | — | Often reach 3.5 kg |
| largemouth_bass | Largemouth bass | *Micropterus salmoides* | Alien. Introduced 1928 (Jonkershoek); now in all nine SA provinces | — | Most active early morning and late afternoon in warm months; winter: slow, near bottom; takes on the drop | Spawns late spring (Oct); males guard nests |
| smallmouth_bass | Smallmouth bass | *Micropterus dolomieu* | Alien. Introduced 1933; best in fynbos rivers (Breede, Olifants-Doring, Berg, Gourits) | Summer: holds below the thermocline, 2–3 m down | As largemouth | Spawns 2–3 weeks before largemouth; males guard nests |
| carp | Common carp | *Cyprinus carpio* [gk] | Alien. SA dam shallows and deep river pools | — | Opportunistic: crustaceans, insects, plants. Keen eyesight; subtle takes. Rising water pushes it into the "gassy margins" to feed hard | — |
| sharptooth_catfish | Sharptooth catfish ("barbel") | *Clarias gariepinus* | Range not in notes. Okavango catfish run late Aug–early Nov | 8–35 = **survival range, not a feeding optimum**. Air-breathing | Omnivore, mainly a predator of crustaceans, insects, fish; feeds at night. Quiet, vegetated, muddy shallows, also rapids. Okavango fish typically 6–10 kg; runs flush baitfish and tigers follow | Spawns in the rainy season on flooded plains (lateral migration). Max 170 cm, 60 kg; lives 15 y |
| vundu | Vundu | *Heterobranchus longifilis* [gk] | Most sub-Saharan systems. Top pick: Kilombero River (TZ). Reader report: Zambezi near Tete. Literature to 1.5 m, 55 kg (author calls local stories exaggerated); lives >12 y | — | Scavenger and apex predator; finds prey with barbels; seen hunting yellowfish in shallows and rapids; sits ~30 m deep in lakes; hybridises with sharptooth catfish | — |
| nile_perch | Nile perch | *Lates niloticus* | Native: Nile, Niger, Senegal, Volta, Chad, Congo basins; Lakes Albert, Turkana, Tana. On fly: Murchison Falls (UG), Lake Nasser (EG). Max 200 cm TL, 200 kg; Lake Albert 180 cm, 164 kg; common 100 cm SL | not given | Demersal 10–60 m; adults deep, juveniles shallow. Adults eat fish (clupeids, *Alestes*); juveniles planktivorous. Ambush predator: fish structure. Murchison: eddies and slack water below Baker's Rock, the Ledge, Devil's Cauldron; hooked fish run for the main current, may jump | Matures ~75.7 cm |

**Saltwater**

| key | common | sci | distribution in Africa | temp | feeding behaviour | spawning / season |
|---|---|---|---|---|---|---|
| garrick | Garrick (leervis) | *Lichia amia* | SA. KZN surf Jun–Nov; follows sardine runs; estuaries | — | Surf: early/late day, rocky point, low pushing tide. Estuary: drop-offs near the mouth on a pushing tide, or drains into the channel on a dropping tide | — |
| dusky_kob | Dusky kob | *Argyrosomus japonicus* | SA estuaries; rarely on fly in surf | — | Night, estuary mouths and lower reaches, 2–3 d after neaps, pushing tide. Fish <60 cm more common upstream at sunset/early evening | — |
| elf | Elf (shad) | *Pomatomus saltatrix* | KZN: schools arrive May, move south Dec | — | Low pushing tide, early and late in the day | Spawns Sep–Nov (KZN closed) |
| gt | Giant trevally (GT) | *Caranx ignobilis* | SA surf (Oct–Apr, peak Feb); Ponta do Ouro (MZ) summer aggregations, some fish travel up to 633 km from SA; Indian Ocean atolls | — ; Ponta do Ouro aggregations track **rising** sea temperature | Opportunistic, rarely selective: fish, crustaceans, squid, birds, small turtles. IO flats fish 70–130 cm; >100 cm = flats trophy. SA surf: low light, strong tides; rough wind-blown surf has worked | Ponta do Ouro: aggregations in the full-moon period, more by day, recur each summer with site fidelity, likely spawning |
| brassy_kingfish | Brassy kingfish | *Caranx papuensis* | SA; most common kingfish on fly; most numerous Oct–Mar | — | Best 3 d before to 3 d after spring tide; flood tide triggers estuary feeding | — |
| bigeye_trevally | Bigeye trevally | *Caranx sexfasciatus* | SA, summer | — | Dark flies by day | — |
| bluefin_trevally | Bluefin trevally | *Caranx melampygus* | SA | — | If fish follow and refuse, go smaller | — |
| queenfish | Needlescale queenfish | *Scomberoides tol* | SA surf and open estuaries, late spring–early autumn | — | Feeds near the surface | — |
| ladyfish | Ladyfish | — | SA estuary mouths | prefers warm water | Night, pushing tide, 2–4 d after neaps | — |
| spotted_grunter | Spotted grunter | *Pomadasys commersonnii* [gk] | Breede River mud banks; W and S Cape estuaries | — | Target tailing fish; cast beside, not on, them | — |
| river_snapper | River snapper | — | SA (onshore guide) | — | Dark flies at night | — |
| bonefish | Bonefish (Indian Ocean) | *Albula glossodonta* [gk]. FOSAF labels flats bonefish *A. vulpes*: **do not hard-code *A. vulpes* for the Indian Ocean** | Seychelles (Alphonse, Farquhar, Providence), St Brandon's. Typically 4–6 lb; St Brandon's avg 5–6 lb, regular 10 lb, 17.5 lb landed 2023 (another source: Alphonse/St Brandon's avg 6–7 lb) | — | Crustaceans, small fish, worms, snails, molluscs. Onto flats on the incoming tide, off on the ebb; large schools at the high part of the tide; singles/doubles in ~6 in of water | Atoll seasons: 14.2 R-S1b |
| milkfish | Milkfish | *Chanos chanos* | Alphonse (where milkfish on fly was developed), Cosmoledo, Providence: shallow flats, channels, offshore scumlines. Largest catch 118 cm, avg 90 cm | — | Grazes algae (with copepods in it); best on dropping tides; find feeding fish first | Matures 5–10 y; lives to 15 |
| permit | Indo-Pacific permit | *Trachinotus blochii* (IGFA, RLS: title) | Alphonse, Amirantes, Platte. White sand, turtle grass, coral flats; often with feeding stingrays. Largest 82 cm, avg 40 cm | — | Feeds longer on the flats on neaps | Matures 2–3 y |
| trigger_titan | Titan (moustache, giant) triggerfish | — | Nubian Flats (SD; ten shots a session not uncommon); Seychelles atolls | — | Reef edges, white holes, broken coral; crustaceans. Tails as the tide starts to push. ID: large orange tail, black band, flat spade end. Small mouth, sharp eyes, erratic | — |
| trigger_yellowmargin | Yellowmargin ("peach face") triggerfish | — | As titan | — | As titan. ID: crescent tail outlined in yellow | — |
| bumphead | Bumphead parrotfish | *Bolbometopon muricatum* [gk] | Seychelles: Farquhar, Providence. Common 80–110 cm | — | Schools of 10–30 over hard-bottom flats; soft coral, crustaceans. **Will not chase a moving fly** | Slow-growing, lives to 40 y. Spawning aggregations: scrfa_bump (title) |
| tarpon | Atlantic tarpon | — | Gabon, Port Gentil. Season Oct–May; 40 lb to >200 lb | — | — | — |
| sailfish | Sailfish | — | Kenya, Watamu: Feb–Apr great; Jan, May–Aug, Nov–Dec good; Sep–Oct not ideal | — | Teased up to the fly | — |

**No-profile species** (`flags:['no-profile']`; names only, hide species card): jack crevalle, longfin jacks, giant African threadfin, cubera snapper, Guinean barracuda (aardvark_gabon list), great barracuda, labeo/mudfish, estuary river bream, river perch, blacktail (flies only, fosaf_salt). Part E keys not covered by these notes (`white_steenbras, yellowtail, yellowfin_tuna, sand_shark, cape_moony, bluegill`): create stubs with `no-profile` unless another part profiles them.

#### 14.1b Status, legal, handling, records, flags

- `legal[].flag` values from Part C: `mandatory-cnr | kill-in-rivers | closed-season | protected`. Add `do-not-fish-month` (ethical, spawning) with `months` = 12-char code using `X` for the month.
- Records: show exactly as sourced, with source and "verify with IGFA / SADSAA" where flagged. Never call a figure a world record unless the source does.
- Every species card shows the "Rules change. Check local rules." banner (Part H).

| key | status (IUCN / national) | legal flags | C&R and handling | records / sizes (source) | flags | sources |
|---|---|---|---|---|---|---|
| rainbow_trout | IUCN — . SA: NEMBA 2020 Category 2, implementation suspended pending ministerial task team (as at Nov 2026) | closed seasons per water (Part H) | Within ~2 °C of CTM: stress warning (R-Tr1d). In heat, fish go deeper and some anglers avoid stillwaters to avoid stressing fish | — | | fosaf_trout, fosaf_news, fosaf_sdrak, cib_shelton, iff_kenya, lematin_oer |
| brown_trout | As rainbow | per water | As rainbow | — | | fosaf_trout, fosaf_news |
| atlas_trout | "Most endangered native trout on the African continent" (media). IUCN not fetched | Morocco 2026–27 season not verified | — | — | unverified, iucn-missing | ffj_morocco, fb_spellegrini, fb_sviridis, mission_morocco, mwn_morocco |
| yf_smallmouth | LC (FOSAF) | — | — | SA record 7.837 kg (fosaf_yf) | | fosaf_yf |
| yf_largemouth | **NT** (SANBI, B2b(ii,iii,v)). **TOPS** | `mandatory-cnr` scope ZA | C&R only. Threats: pollution, weirs, siltation of spawning beds, hybridisation with smallmouth, carp | SA record 22.2 kg (fosaf_yf) | | sanbi_yflm, fosaf_yf |
| yf_natal | LC | — | — | SA record 4.628 kg (fosaf_yf) | | fosaf_yf |
| yf_clanwilliam | **VU** (FOSAF; current SANBI may differ) | `mandatory-cnr`; `do-not-fish-month` Nov | C&R only; no fishing in Nov | SA angling record 5.679 kg; largest recorded 98.7 cm, 10.66 kg (fosaf_yf) | unverified (status) | fosaf_yf |
| yf_largescale | LC | — | — | SA record 5.75 kg (fosaf_yf) | | fosaf_yf |
| yf_smallscale | LC | — | — | SA record 6.18 kg (fosaf_yf) | | fosaf_yf |
| yf_upper_zambezi | LC | — | — | to 3.2 kg | | fosaf_yf |
| sawfin | **EN** | `mandatory-cnr`; `do-not-fish-month` Nov | C&R only | — | | fosaf_yf |
| whitefish | **EN** | `mandatory-cnr`; `do-not-fish-month` Nov | C&R only | — | | fosaf_yf |
| tigerfish | IUCN not found | Jozini: harvest often prohibited → treat as C&R (`mandatory-cnr` scope water `jozini`, confidence medium). Kruger rivers effectively closed to visiting anglers | Side pressure, rod low, to limit jumps; net in the middle of the boat. Do not target <16 °C or after a sudden drop (R-T6c) | No record sourced. Most fly fish 1–3 kg; >8 kg on fly most seasons; ~15 kg on bait/lures (fosaf_tiger). Jozini avg ~1 kg, 4 kg+ trophy (fishingbooker_jozini). Okavango NA: 2 kg worthwhile, 6–7 kg ultimate (shamvura) | iucn-missing; aggregator (Jozini) | fosaf_tiger, roux2018, fishingbooker_jozini, shamvura, aardvark_tiger_tips |
| goliath_tiger | LC (2010) | — | — | Largest recorded 70 kg; max ~2 m. **Do not show** the page's "average ~1.5 m / 50 kg" (looks inflated) | conflict | wiki_goliath |
| hydrocynus_other | — | — | — | — | no-profile | aardvark_tiger_tips |
| mpasa | **Conflict:** IUCN VU (Wikipedia) vs EN (earlier brief). Check the current Red List before shipping | — | Threats: weirs and gill nets blocking runs, siltation, water abstraction | to 4 kg, 47 cm | conflict | wiki_lakesalmon |
| african_pike | LC (2020) | — | — | max 37 cm SL | data fix: *H. cuvieri* | wiki_kafuepike, shamvura |
| nembwe | — | — | — | to 3.5 kg; 2 kg excellent (shamvura) | name-conflict, iucn-missing | namibian_nembwe, fb_sjallae, fb_srobustus, shamvura |
| threespot_tilapia | — | — | — | rarely >2.5 kg | iucn-missing | shamvura |
| okavango_largemouth | — | — | — | often 3.5 kg | iucn-missing | shamvura |
| largemouth_bass | Alien. 2014 alien species regulations: stocking into new waters prohibited | `kill-in-rivers` scope ZA (FOSAF advice); release allowed in recognised bass dams and farm dams | Rivers: kill. Dams: release allowed | SA record 4.5 kg (fosaf_bass) | | fosaf_bass |
| smallmouth_bass | As largemouth | `kill-in-rivers` | As largemouth | SA record 2.8 kg (fosaf_bass) | | fosaf_bass |
| carp | Alien. SA legal status not sourced | — ("verify local rules") | Swift, firm strike sets the hook in the top lip | — | unverified (legal) | ftf_carp, fosaf_fotm470 |
| sharptooth_catfish | LC (2018) | — | — | max 170 cm, 60 kg | | fb_clarias |
| vundu | — | — | — | literature to 1.5 m, 55 kg | gk-verify (sci), iucn-missing | mission_vundu |
| nile_perch | LC (15 May 2019). FishBase: potential pest, adverse impacts where introduced | — | Hazards (Part I): Murchison steep slippery gorge, unfenced camp, hippos; Lake Nasser crocodiles | max 200 cm / 200 kg; Lake Albert 164 kg (fb_nileperch). Fly: 97 cm (~15 kg) at Murchison (mission_murchison); Nasser gear fish >100 lb, fly smaller (aardvark_nasser) | | fb_nileperch, mission_murchison, aardvark_nasser, midcurrent_np |
| garrick | — | — | — | SA record 32.2 kg (fosaf_salt) | iucn-missing | fosaf_salt |
| dusky_kob | — | — | — | SA record 73.5 kg (fosaf_salt) | iucn-missing | fosaf_salt |
| elf | — | `closed-season` scope ZA-KZN, `closedMonths:'Sep–Nov'` (spawning) | — | — | iucn-missing | fosaf_salt |
| gt | IUCN not found. Daly et al. recommend 1 GT per person per day and a closed season during aggregations (**recommendation, not law**) | — | Show the Daly recommendation as advice on Ponta do Ouro waters | IGFA all-tackle: **conflict** 72.80 kg (aardvark_gt, likely current) vs 66 kg (fosaf_salt). Show 72.80 kg + "verify with IGFA" | conflict, iucn-missing | fosaf_salt, aardvark_gt, sos_daly, meps_daly, bms_gt2021, globalrescue |
| brassy_kingfish | — | — | — | IGFA record 4.4 kg (fosaf_salt) | iucn-missing | fosaf_salt |
| bigeye_trevally | — | — | — | IGFA record 14.3 kg (fosaf_salt) | iucn-missing | fosaf_salt |
| bluefin_trevally | — | — | — | SA 8.8 kg; IGFA 12 kg (fosaf_salt) | iucn-missing | fosaf_salt |
| queenfish | — | — | **Anal spines are venomous**: handle with care | — | iucn-missing | fosaf_salt |
| ladyfish | — | — | — | — | iucn-missing | fosaf_salt |
| spotted_grunter | — | — | — | — | gk-verify (sci) | ffsa_grunter |
| river_snapper | — | — | — | — | no-profile | fosaf_salt |
| bonefish | IUCN unverified | — | — | All-tackle world record 8.61 kg (19 lb), caught off South Africa (flycastaway_bone). St Brandon's 17.5 lb (2023) | gk-verify (sci), iucn-missing | flycastaway_bone, globalrescue, fosaf_salt |
| milkfish | IUCN not found | — | — | Largest catch 118 cm (bluesafari_milk) | iucn-missing | bluesafari_milk |
| permit | IUCN not found | — | — | Largest catch 82 cm (bluesafari_permit) | iucn-missing | bluesafari_permit, igfa_permit, rls_permit |
| trigger_titan | IUCN not sourced | — | **They bite**: handle carefully. They dive for coral holes: side strain | — | iucn-missing | aardvark_trigger |
| trigger_yellowmargin | IUCN not sourced | — | As titan | — | iucn-missing | aardvark_trigger |
| bumphead | IUCN not given | — | Drag ~60% of leader max | IGFA all-tackle 46.35 kg, Providence 2019 (flycastaway_bump) | gk-verify (sci), iucn-missing | flycastaway_bump, scrfa_bump |
| tarpon | — | — | — | 40 lb to >200 lb, Port Gentil | iucn-missing | aardvark_gabon |
| sailfish | — | — | Released after ~40 min fight (single 2001 report) | ~30 kg fish (marais_watamu) | old-source, aggregator (seasons) | ce_watamu, marais_watamu, marlin_kenya |

### 14.2 Scoring engine (extends v19 `scoreRules`)

#### 14.2.1 Routing and invariants
- `scoreAny(fly, ctx, water)` is the only entry point used by Recommend.
- **Legacy venue** (`water.legacyKey` set, or a v19 venue value): base = `REGIONS[legacyKey].scoreRules(fly.key, ctx)`, copied exactly from v19. Then add only rules with `legacySafe:true` (they read new ctx fields only). Thermal welfare rules run as **warnings only** on legacy venues, because v19 already reads `ctx.temp`.
- **Any other water**: base = Part C generic formula (affinity × month multiplier + tagFit), then all applicable rules.
- **Invariant (unit test):** with every new ctx field `null`, `scoreAny` returns exactly the v19 score for every legacy region, venue and fly. Snapshot all combinations of the v19 dropdowns once from the extracted v19 code; compare.
- Gates (legal closure, `mandatory-cnr` is not a gate, welfare do-not-target, yellowfish visibility) run before scoring. A gated species is removed from `target`; if no species is left, return `null` and show the reason (Part B B5.3 fallback).
- Never score a rule whose input is `null`. Missing input = rule silent, not negative.
- v19 `pressure` stays in legacy `scoreRules` untouched. The generic engine gives pressure **zero weight** (R-G1). List in REPORT.md how many v19 rules read `ctx.pressure` (OWNER decision; do not change them).

#### 14.2.2 New ctx inputs

Show each control only for water types where a rule uses it (tide for `estuary|lagoon|flats|surf|reef|bluewater`; flow for `river|tailwater|stream`). All optional; default `null` ("Don't know").

| field | values | UI | derivation / notes |
|---|---|---|---|
| `waterTemp` | number °C | number input, "Water temp °C" | Do not auto-fill from Open-Meteo air temperature. If v19 `ctx.temp` is water temp (check the v19 form label), prefill from it on non-legacy waters |
| `waterTempDrop24h` | number °C | optional, "Dropped since yesterday" | used by R-T6c |
| `clarityCm` | number cm | number input, "Visibility (cm)" | v19 `clarity` enum stays. Do not convert the enum to cm |
| `flowTrend` | `rising|stable|falling|flood` | segmented | rivers and floodplains |
| `flowM3s` | number | only on Vaal waters | R-Y1c |
| `rainDaysAgo` | integer days since heavy rain | number | R-Y1b |
| `tide` | `low|rising|high|falling` | segmented, labels "Low, Pushing (rising), High, Dropping (falling)" | "pushing" = rising in FOSAF wording |
| `tideRange` | `spring|neap|mid` | auto from moon, user can override | see `tideFromMoon` below |
| `daysAfterNeap`, `daysFromSpring` | number | derived | from moon age |
| `moon` | v19 `getMoonPhase()` result | existing moon line | keep v19 function |
| `wind` | `calm|breeze|strong` | v19 wind control if present, else segmented | |
| `windHours` | number | "Wind blowing for (h)" | R-Tr2 |
| `seaTempTrend` | `rising|stable|falling` | segmented, saltwater only | R-S4b |
| `coldFrontDaysAgo` | integer | number | R-Y4c |
| `sky` | `overcast|bright|rain` | derived from v19 `weather` / `WMO_CODES` | map in code; record mapping in REPORT.md |
| `lowLight` | boolean | derived from v19 `tod` (`getTimeOfDay`) dawn/dusk/night values | record mapping in REPORT.md |

`tideFromMoon(age)`: springs near new and full moon, neaps near first and last quarter. Moon age in days from `getMoonPhase`; synodic month 29.53 d. `daysAfterNeap = (age − 7.38 + 29.53) % 14.77`; `daysFromSpring = min(age % 14.77, 14.77 − age % 14.77)`. **[gk] astronomical approximation; real tidal lag varies by coast.** Label "approx." and let the user override `tideRange`.

Water model additions: `system` on Water (`upper_zambezi|middle_zambezi|lower_zambezi|okavango_bw|okavango_na|jozini|incomati|vaal|null`) and `kind` already on Region. Rules match `system` where listed.

#### 14.2.3 Evidence tags and weights

Extends Part C `Evidence` with `opinion`.

| tag | meaning | weight | cap per rule |
|---|---|---|---|
| `evidence-based` | peer-reviewed / telemetry / database (Roux 2018, Daly 2019, FishBase) | 1.0 | none |
| `guide-consensus` | published guide or operator rule (FOSAF, Aardvark, Blue Safari, FlyCastaway, CPS, WTA) | 0.8 | none |
| `inferred` | researcher-derived band or mapping from a sourced fact | 0.6 | ±5 |
| `anecdotal` | single trip report, commercial blog, forum, unconfirmed | 0.4 | ±3 |
| `opinion` | single-author argument with no named studies | 0 | 0 (display only) |

Show the tag on every "Why this fly" reason line ("Sourced: FOSAF", "Inferred", "Anecdotal"). `opinion` rules appear only as info text.

#### 14.2.4 Engine shape

```js
// src/core/scoring-generic.js  (ES2019)
const W   = { 'evidence-based':1, 'guide-consensus':0.8, 'inferred':0.6, 'anecdotal':0.4, 'opinion':0 };
const CAP = { 'evidence-based':Infinity, 'guide-consensus':Infinity, 'inferred':5, 'anecdotal':3, 'opinion':0 };
const clamp = (v, c) => Math.max(-c, Math.min(c, v));

function scoreAny(fly, ctx, water) {
  ctx = withDerived(ctx);                          // tideFromMoon, sky, lowLight; unknowns stay null
  const legacy = !!water.legacyKey;
  let target = openSpecies(water, ctx);            // Part H legal gates
  const notes = [];
  for (const g of RULES.filter(r => r.effect.gate)) {        // welfare / fishability gates
    if (inputsKnown(g, ctx) && g.when(ctx, water)) {
      target = target.filter(s => !g.species.includes(s));
      notes.push({ id:g.id, kind:'gate', text:g.note, evidence:g.evidence });
    }
  }
  if (!target.length) return { score:null, notes };

  let score = legacy
    ? REGIONS[water.legacyKey].scoreRules(fly.key, ctx)       // v19, unchanged
    : genericBase(fly, ctx, water, target);                   // Part C formula

  for (const r of RULES) {
    if (r.effect.gate || !inputsKnown(r, ctx)) continue;      // null input = silent
    if (legacy && !r.legacySafe) continue;
    if (!r.species.some(s => s === '*' || target.includes(s))) continue;
    if (r.system && r.system !== water.system) continue;
    if (!r.when(ctx, water, fly)) continue;
    let d = r.effect.delta || 0;
    for (const t of fly.tags || []) d += (r.effect.tagDelta || {})[t] || 0;
    d += (r.effect.flyDelta || {})[fly.key] || 0;               // named-fly boosts
    d = clamp(d * W[r.evidence], CAP[r.evidence]);
    if (r.effect.warnOnly && legacy) d = 0;
    score += d;
    if (d || r.effect.advice) notes.push({ id:r.id, d, text:r.effect.advice || r.note, evidence:r.evidence });
  }
  return { score: Math.round(score * 10) / 10, notes };
}
// ConditionRule adds: legacySafe:boolean, system?:string, inputs:['waterTemp',...],
// effect:{ gate?:true, delta?:n, tagDelta?:{deep:+5}, flyDelta?:{glo_bug:+6}, advice?:'text', warnOnly?:true }
```

Deltas below are tunable defaults on the v19 score scale (confidence ≥60 Very high). The **direction and the condition** come from the source; the **size** is a design default. Keep them in `rules.js`, not in code.

#### 14.2.5 Tigerfish system calendars (prior for `water.months`; live flow overrides)

| system | poor / flood | best | notes | sources |
|---|---|---|---|---|
| upper_zambezi | Nov–Mar rainy season, muddy, "effectively closed" for fly; Mar–Apr poorest (FOSAF) | **Jun prime** (sight fishing to baitballs); May receding pulls baitfish into channels; Jul quality up, numbers may drop; Aug receding, catfish run begins; Sep–Oct lowest water; Sep–Nov catfish run | FOSAF: Jun–Nov popular; upper river Jun–Aug; "cooler months becoming more productive" | aardvark_tiger_when, fosaf_tiger |
| middle_zambezi | Mar–Apr (floods) | Aug–Dec consistently good; from Sep until rains | | aardvark_tiger_when, fosaf_tiger |
| lower_zambezi | Mar–Apr (floods) | late Aug–mid Nov: water recedes, clears, warms → aggressive pre-spawn feeding in shallows | | aardvark_tiger_when, fosaf_tiger |
| okavango_bw | Apr–May (flood; Panhandle peak) | Aug–Nov; catfish run late Aug–early Nov, Oct–Nov most productive | Run triggered by receding floodwater flushing baitfish off the floodplain; catfish first, tigers follow in main channel and deep floodplain edges | fosaf_tiger, aardvark_okavango |
| okavango_na | Nov–Feb rising, murky, fish dispersed | Mar–May receding (predators on fry leaving floodplains); Jun–Aug cooler, dropping, best for bream | Varies yearly with Angolan rain | shamvura |
| jozini | autumn: lake murkiest (river below dam stays clear) | from Oct: fish run upstream to faster water to spawn; strongest fly bite | Winter: low, clear, cool, sight casting, fish sluggish. Summer: active, low visibility, rain | fishingbooker_jozini (aggregator) |
| incomati | — | Nov–Apr active (movement) | May–Oct less active | roux2018 |

#### 14.2.6 Rule list (`rules.js`)

Columns: `legacy` = `legacySafe` (Y = `legacySafe:true`, runs on v19 venues; W = `legacySafe:true, warnOnly:true`, text only on v19 venues; N = `legacySafe:false`, non-legacy waters only). Gates run everywhere. `yf_*` = all yellowfish keys. "murky" = the murkiest v19 `clarity` option; "clear" = the clearest. Tag names: 15.1 notes.

**Global**

| id | species | condition (`when`) | effect | evidence | legacy | source | note |
|---|---|---|---|---|---|---|---|
| R-G1 | * | any `pressure` value | delta 0. Info: "Pressure itself has no proven direct effect on trout. The weather that comes with it does: wind, cloud, rain, temperature." | opinion | Y | tr_walsh | Author names none of his "20 papers". Yellow-perch thesis not read (vanderweyst2014). Score `wind`, `sky`, `waterTemp`, `flowTrend` instead |
| R-G2 | * | `pressure==='Post storm'` and `flowTrend==null` | advice: "Storms can wash food in and colour the water. Set flow and visibility for a better pick." | opinion | Y | tr_walsh | no delta |

**Trout** (`rainbow_trout`, `brown_trout`)

| id | species | condition | effect | evidence | legacy | source | note |
|---|---|---|---|---|---|---|---|
| R-Tr1a | rainbow_trout | `waterTemp` 13–16 | +8 | guide-consensus | N | fosaf_trout | FOSAF summary of thermal data |
| R-Tr1b | brown_trout | `waterTemp` 8–18 | +8 | guide-consensus | N | fosaf_trout | |
| R-Tr1c | rainbow 17–21; brown 19–21 | `waterTemp` in band | −4; tagDelta {deep:+4}; advice "Fish deep, at dawn, or near a cold inlet" | inferred | N | fosaf_trout | bands interpolated; "seek depth or cold inlet near CTM" is sourced |
| R-Tr1d | rainbow ≥22; brown ≥21.5 | `waterTemp` | −15, warnOnly; banner "Close to the critical maximum (rainbow CTM 24–26 °C, brown 23.5–26.7 °C). Avoid targeting trout; if you fish, land and release fast." | inferred | W | fosaf_trout, fosaf_sdrak | CTM sourced; 2 °C margin inferred |
| R-Tr2a | trout | stillwater, `wind==='breeze'` | +3; advice "A breeze oxygenates and concentrates food on the ripple/flat seam" | guide-consensus | Y | fosaf_trout | |
| R-Tr2b | trout | stillwater, wind not calm, `windHours`<2 | advice "Wind just started: fish the leeward shore, where terrestrials first touch the water" | guide-consensus | Y | fosaf_trout | 2 h cut-off inferred |
| R-Tr2c | trout | stillwater, `windHours`≥3 | advice "After hours of wind: fish the windward shore. Cast into the wind along the clear/coloured line (drowned insects collect there)" | guide-consensus | Y | fosaf_trout | "several hours" = 3 h, inferred |
| R-Tr2d | trout | stillwater, `wind==='strong'` | −5 | guide-consensus | Y | fosaf_trout | |
| R-Tr3a | trout | `sky==='overcast'`, daytime | +4 | guide-consensus | N | fosaf_trout | medium |
| R-Tr3b | trout | `sky==='bright'` | −3 | guide-consensus | N | fosaf_trout | bright light = cautious fish |
| R-Tr4a | trout | stillwater, summer: dawn / midday | +6 / −4 | guide-consensus | N | fosaf_trout | |
| R-Tr4b | trout | spring, late afternoon or dusk | tagDelta {surface:+4} | guide-consensus | N | fosaf_trout | |
| R-Tr4c | trout | autumn | tagDelta {terrestrial:+4, ant:+2, baitfish:+3} | guide-consensus | N | fosaf_trout | winged ants; minnows mass in shallows |
| R-Tr4d | trout | stillwater | advice "Shallows under 60–70 cm along weed edges and drop-offs" | guide-consensus | Y | fosaf_trout | |
| R-Tr4e | trout | river, dusk | advice "Pool tail-outs are most active at dusk" | guide-consensus | Y | fosaf_trout | |
| R-Tr5 | rainbow_trout | stillwater, winter | flyDelta {glo_bug:+6}; advice "Ripe fish mill at inlets and gravel" | guide-consensus | N | fosaf_trout | rainbows spawn mid-winter; browns autumn |

**Tigerfish** (rivers and lakes; never legacy)

| id | species | condition | effect | evidence | source | note |
|---|---|---|---|---|---|---|
| R-T1 | tigerfish | `clarity` murky | −12 rivers; −6 lakes | guide-consensus | fosaf_tiger, aardvark_tiger_when | lakes less affected by rain. No cm threshold sourced: do not use `clarityCm` |
| R-T2a | tigerfish | `flowTrend==='falling'` | +8 | guide-consensus | aardvark_tiger_when, aardvark_okavango, fosaf_tiger | receding water concentrates baitfish |
| R-T2b | tigerfish | `flowTrend` rising or flood | −12 | guide-consensus | same | |
| R-T3 | tigerfish | `system==='okavango_bw'`; Sep–Oct / Aug, Nov | tagDelta {baitfish:+6} / {baitfish:+3}; advice "Main channel and deep floodplain edges; follow the catfish run" | guide-consensus | fosaf_tiger, aardvark_okavango | Oct–Nov most productive (FOSAF) |
| R-T4 | tigerfish | `system==='jozini'`, Oct–Nov | +6 | anecdotal | fishingbooker_jozini | upstream spawning run, strongest fly bite |
| R-T5 | tigerfish | always | advice "Finish every retrieve and skate the fly at the end. Strikes often come on the 2nd or 3rd attempt. Move on after 15–20 min without action; at floodplain dribbles, pause and return. Strip-strike with the rod low." | guide-consensus | fosaf_tiger, aardvark_tiger_tips | |
| R-T6a | tigerfish | `waterTemp`≥24 | +6 | evidence-based | roux2018 | measures movement, not feeding |
| R-T6b | tigerfish | 18 ≤ `waterTemp` < 24 | −4; tagDelta {deep:+3}; advice "Fish slow and deep" | evidence-based | roux2018 | low movement <24 sourced; "slow and deep" inferred |
| R-T6c | tigerfish | `waterTemp`<16 | **gate**: "Do not target. Sudden drops below 16 °C have killed tigerfish." | evidence-based | roux2018 | die-offs <16 °C and at 14.5 °C |
| R-T6d | tigerfish | 16 ≤ `waterTemp` < 18 | −8; warning "Near the lethal cold range" | inferred | roux2018 | band between sourced 16 and 18 |
| R-T6e | tigerfish | `waterTempDrop24h`≥5 and `waterTemp`<20 | warning "Sudden cold drop: stress risk" | inferred | roux2018 | 5 °C cut-off is a design default (source: 27→18 °C in 4 h killed transported fish) |

**Yellowfish**

| id | species | condition | effect | evidence | legacy | source | note |
|---|---|---|---|---|---|---|---|
| R-Y1a | yf_* | `clarityCm`<15 | **gate**: "Unfishable: visibility under 15 cm" | guide-consensus | Y | fosaf_yf | |
| R-Y1b | yf_* | `system==='vaal'`, `rainDaysAgo`<14, `clarityCm==null` | −8; advice "Vaal clarity usually recovers about 14 days after heavy rain" | guide-consensus | Y | fosaf_yf | |
| R-Y1c | yf_* | `system==='vaal'`, `flowM3s`>30 | −10; advice "Above ~30 m³/s fishing and wading are difficult" | guide-consensus | Y | fosaf_yf | |
| R-Y2 | yf_* | always | tagDelta {deep:+5}; advice "Depth matters more than pattern. Fish close to the bottom." | guide-consensus | N | fosaf_yf | |
| R-Y3 | yf_smallscale, yf_natal | `waterTemp`≥20, or yf_natal from late Sep | advice "Fish have moved from pools into faster water: riffles and glides" | guide-consensus | Y | fosaf_yf | |
| R-Y4a | yf_smallmouth | Oct, Apr, May | +5 | guide-consensus | N | fosaf_yf | spawns Nov–Jan on riffles |
| R-Y4b | yf_largemouth | May–Sep | +5 | guide-consensus | N | fosaf_yf | low clear rivers |
| R-Y4c | yf_natal | Mar–Oct / Oct–Mar with `flowTrend` rising or flood | +4 / −6 | guide-consensus | N | fosaf_yf | replaces v19 "Scalies Jun–Aug" (Part D D2.1) |
| R-Y4d | yf_clanwilliam, sawfin, whitefish | Nov | **gate** (`do-not-fish-month`): "Spawning month: do not fish" | guide-consensus | Y | fosaf_yf | |
| R-Y4e | yf_clanwilliam | mid-May to early Aug (Jun, Jul full; May, Aug half) | −8 / −4 | guide-consensus | N | fosaf_yf | |
| R-Y4f | yf_clanwilliam | `coldFrontDaysAgo`≤3 | −8 | guide-consensus | Y | fosaf_yf | only sourced cold-front rule; 3-day window inferred |
| R-Y4g | yf_clanwilliam | spring or autumn, `flowTrend` stable or falling | +4 | guide-consensus | N | fosaf_yf | "slightly high and settled" |
| R-Y4h | yf_smallscale | Sep, Apr, May | +5 | guide-consensus | N | fosaf_yf | |
| R-Y5 | yf_largescale | `clarity` murky / `lowLight` | −8 / tagDelta {surface:+4} | guide-consensus | N | fosaf_yf | sight fishing needs clear water; dawn and late-afternoon hatches |
| R-Y6a | yf_largemouth | `clarity` murky / clear | tagDelta {bulky:+4} / {dark:+3} | guide-consensus | N | fosaf_yf | bulky flies in murky; black/olive strip patterns in clear |
| R-Y6b | yf_smallscale | `lowLight` / winter | tagDelta {flash:+3} / {deep:+3} | guide-consensus | N | fosaf_yf | |
| R-Y6c | yf_natal | always | advice "Fly size matters more here: #12–16" | guide-consensus | Y | fosaf_yf | |

**Other freshwater**

| id | species | condition | effect | evidence | source | note |
|---|---|---|---|---|---|---|
| R-B1a | largemouth_bass, smallmouth_bass | Oct–Mar: `lowLight` / midday | +6 / −5 | guide-consensus | fosaf_bass | |
| R-B1b | bass | winter | tagDelta {deep:+3}; advice "Fish slowly near the bottom; takes come on the drop" | guide-consensus | fosaf_bass | |
| R-B2 | largemouth_bass | `lowLight` | tagDelta {surface:+5} | guide-consensus | fosaf_bass | poppers in low light |
| R-B3 | bass | `water.type==='river'` | advice "FOSAF: kill bass caught in rivers" | guide-consensus | fosaf_bass | legal flag display |
| R-B4 | smallmouth_bass | summer | tagDelta {deep:+3}; advice "Below the thermocline, 2–3 m" | guide-consensus | fosaf_bass | |
| R-C1 | carp | `flowTrend` rising | +6; advice "Fish the margins: carp feed hard and are less wary" | guide-consensus | fosaf_fotm470 | medium |
| R-C2 | carp | `clarity` murky | flyDelta {carp_fritz:+4}; advice "Drag-drop; add a bright green or black/red Carp Fritz above the point fly" | guide-consensus | fosaf_fotm470 | |
| R-C3 | carp | `clarity` clear | advice "Sight fish: cast just behind, or just in front at the edge of the sight-line, or dip within a rod's length" | guide-consensus | ftf_carp, fosaf_fotm470 | |
| R-CF1 | sharptooth_catfish | night or dusk | +4 | evidence-based | fb_clarias | feeds at night |
| R-V1 | vundu | lake or reservoir | −5; advice "Fish rivers. Slap the fly on the surface repeatedly where fish hunt." | anecdotal | mission_vundu | |
| R-NP1 | nile_perch | always | tagDelta {deep:+5}; advice "Fish structure, eddies and slack water. Change sink rate with depth; Di5 was too light at Murchison (lead-core suggested)." | anecdotal | mission_murchison, aardvark_nasser | |
| R-BR1 | nembwe, threespot_tilapia, okavango_largemouth | `system` okavango_*, Jun–Aug | +5 | guide-consensus | shamvura | cooler, falling river |
| R-MP1 | mpasa | always | advice "Runs up tributaries in the rainy season, mainly at night" | anecdotal | wiki_lakesalmon | no angling timing sourced: no delta |

**Saltwater** (tide inputs required; silent if `tide` null)

| id | species | condition | effect | evidence | source | note |
|---|---|---|---|---|---|---|
| R-S1a | bonefish | `tide` rising / high / falling | +10 / +4 / −6; advice: high = "schools on the top of the tide; singles in ~6 in of water", falling = "fish leave on the ebb" | guide-consensus | flycastaway_bone | |
| R-S1b | bonefish | water.months prior | Alphonse Oct–end Apr; Farquhar, Providence Nov–mid Dec and mid Feb–mid Apr; St Brandon's early Oct–mid Dec and early Apr–end May (cyclones) | guide-consensus | fosaf_salt | put on the water rows (Part E) |
| R-S2 | milkfish | `tide==='falling'` (spring or neap) | +10 | guide-consensus | bluesafari_milk | food concentrates on the drop; find feeding fish first |
| R-S3 | permit | `tideRange==='neap'` | +8; advice "Look for feeding stingrays" | guide-consensus | bluesafari_permit | no spring penalty sourced |
| R-S4a | gt | ZA surf: Oct–Apr / Feb; `lowLight`; `tideRange==='spring'` | +4 / +8; +5; +4 | guide-consensus | fosaf_salt | "rough surf from strong wind has worked": no wind penalty |
| R-S4b | gt | ZA KZN or MZ south surf/estuary (Ponta do Ouro area), summer, full moon ±3 d, `seaTempTrend==='rising'` | +6; advice "GT aggregate here around the full moon in summer. Researchers recommend one GT per person per day." | evidence-based | sos_daly, meps_daly | presence, not catch rate |
| R-S4c | gt | atoll flats, `tide` rising, `tideRange==='spring'` | +2 | anecdotal | globalrescue | not confirmed by any source; keep tiny |
| R-S5a | brassy_kingfish | `daysFromSpring`≤3; estuary + `tide` rising | +8; +4 | guide-consensus | fosaf_salt | |
| R-S5b | dusky_kob | estuary: night +3, `tide` rising +3, `daysAfterNeap` 2–3 +4 | additive | guide-consensus | fosaf_salt | fish <60 cm upstream at sunset/early evening (advice) |
| R-S5c | ladyfish | night, `tide` rising, `daysAfterNeap` 2–4 | +8 | guide-consensus | fosaf_salt | |
| R-S5d | garrick | KZN surf Jun–Nov, `tide` low or rising, `lowLight` / estuary rising / estuary falling | +8 / advice "drop-offs near the mouth" / +3, advice "drains into the channel" | guide-consensus | fosaf_salt | follows sardine runs |
| R-S5e | elf | `tide` low or rising, `lowLight` | +6 | guide-consensus | fosaf_salt | KZN Sep–Nov closure is a Part H gate |
| R-S5f | queenfish | late spring to early autumn | tagDelta {surface:+3} | guide-consensus | fosaf_salt | month mapping via `getTempSeason` |
| R-S6 | spotted_grunter | `wind==='calm'` / wind or swell | flyDelta {foam_prawn:+5} / {deerhair_prawn:+5}; advice "If fish follow the deerhair and refuse, switch to the foam prawn. If they ignore topwater, use the articulated slow-sinking prawn. Cast beside tailing fish, not on them." | guide-consensus | ffsa_grunter | medium |
| R-S7a | tarpon | water.months prior Oct–May (Port Gentil) | — | guide-consensus | aardvark_gabon | |
| R-S7b | tarpon | `sky==='overcast'` | flyDelta {black_death:+4} | anecdotal | gff_blackdeath | US source; African use undocumented |
| R-S7c | tarpon | always | advice "Lazy, following fish: Toad on a slow strip" | anecdotal | sws_toad | |
| R-S8 | trigger_titan, trigger_yellowmargin | `tide` rising (start of push) | +8; advice "Wait for the tail, cast ahead of the head. Long slow strip when the tail drops. Short, sharp strip-strike, never a trout strike; keep stripping and set on each new tension." | guide-consensus | aardvark_trigger | |
| R-S9 | bumphead | always | tagDelta {static:+5}; advice "Land the fly at least 4 ft in front, let it settle, keep it still; strip-set when the fish moves off" | guide-consensus | flycastaway_bump | tides matter, no specifics: no tide rule |
| R-S10 | sailfish | water.months prior (Watamu) `GPPPGGGGTTGG` (great = P, good = G, not ideal = T) | advice "Fish are teased up to the fly" | anecdotal | ce_watamu, marais_watamu | aggregator months |
| R-S11 | bigeye_trevally | daytime | tagDelta {dark:+3} | guide-consensus | fosaf_salt | |
| R-S12 | bluefin_trevally | always | advice "If fish follow and refuse, go smaller" | guide-consensus | fosaf_salt | |

**Eastern Cape terrestrials** (Part B "R-E1 to R-E4"; Learn card + non-legacy EC waters; not legacy-safe)

| id | species | condition | effect | evidence | source |
|---|---|---|---|---|---|
| R-E1a | trout | EC Highlands, Oct–Nov | tagDelta {beetle:+5} | guide-consensus | wta_herbst |
| R-E1b | trout | EC Highlands, Feb–Apr | tagDelta {beetle:+3} | inferred ("late summer and autumn" → Feb–Apr) | wta_herbst |
| R-E2 | trout | EC Highlands, Dec–Feb | tagDelta {ant:+5}; advice "Sunken ants are more visible to fish than floating ones" | inferred ("midsummer" → Dec–Feb) | wta_herbst |
| R-E3 | trout | EC Highlands, Apr–May, after ~10:00 | tagDelta {hopper:+5} | guide-consensus | wta_herbst |
| R-E4 | trout | EC Highlands, dusk | flyDelta {cdc_and_elk:+4, elk_caddis:+4}; advice "Caddis hatch at twilight and skitter: twitch the dry" | guide-consensus | wta_herbst |

**No rule (do not invent):** barometric pressure for any species beyond R-G1; GT moon effects on atoll catch rates; tigerfish feeding vs temperature (only movement); cold fronts on bass or SA yellowfish other than Clanwilliam; Nile perch, goliath tiger, mpasa, vundu temperatures; triggerfish and bumphead temperature.

#### 14.2.7 Tests (`tests/scoring-generic.spec.ts`)
- Legacy invariant: all v19 dropdown combinations × all v19 flies, new ctx fields null → identical to v19.
- Tigerfish water, `waterTemp:15` → tigerfish gated; note R-T6c shown; `score:null` if tigerfish is the only species.
- Yellowfish water, `clarityCm:10` → yf gated (R-Y1a). `clarityCm:null` → no gate.
- Bonefish flat: crab fly score with `tide:'rising'` > `tide:'falling'`.
- `opinion` rule changes nothing; an `anecdotal` rule never moves a score by more than 3; `inferred` never more than 5.
- Clanwilliam water in November → gated even when other inputs are ideal.

### 14.3 Hatch and food calendar (`hatch.js`)

- Only sourced items. Seasons use v19 `getTempSeason` month mapping (do not hard-code a new mapping).
- `H` = high/peak, `M` = present/medium, `·` = not stated by the source (not "absent").
- Legacy regions keep the v19 hatch tables with the Part D fixes. Items below feed the Learn entomology tab, fly `when` text and R-E rules; they **do not** generate new month ratings for legacy regions.
- Regions not listed with data → `hatch` rows `r:'unknown'`, UI text "No hatch data for this area. Not rated."

#### 14.3a Eastern Cape Highlands (Rhodes, Barkly East; `ec` + new EC waters) — source wta_herbst (Ed Herbst, WTA)

| food | J | F | M | A | M | J | J | A | S | O | N | D | flies | evidence / notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Beetle (bronze-green chrysomelid on weeping willows) | · | M | M | M | · | · | · | · | · | H | H | · | Bushwhack Beetle (Herbst), green foam beetle, coch_y_bondhu | Oct–Nov sourced; Feb–Apr inferred from "late summer and autumn". Source does **not** support Dec–Jan. Trout take beetles even during heavy mayfly/caddis hatches |
| Ant | H | H | · | · | · | · | · | · | · | · | · | H | winged ant (unique_hair_ant), sunken ant | "midsummer" → Dec–Feb inferred. Ants 6× more often than hoppers in Jeff Morgan's month-long stomach study |
| Hopper | · | · | · | H | H | · | · | · | · | · | · | · | hopper | full size before first frosts; fish after ~10 am. Sourced |
| Caddis (*Cheumatopsyche afia*) | · | · | · | · | · | · | · | · | · | · | · | · | #16 CDC and Elk | months not stated. Larva, pupa, adult all matter; colour varies widely; twilight hatches; twitch the dry |
| Mayfly nymphs (*Baetis harrisoni*; "*Demoreptus natatensis*") | · | · | · | · | · | · | · | · | · | · | · | · | PTN, GRHE, small dark nymph | months not stated; "year-round baseline" is inferred. All four nymph types present. Main trout food; dead-drift under a yarn indicator. Name probably *D. natalensis*: unverified |
| Blackfly larvae (*Simulium*) | · | · | · | · | · | · | · | · | · | · | · | · | — | among the most important mountain-stream foods. Bell River stomach: 17 *Baetis* nymphs, 9 *Simulium* larvae |
| "Angler's curse" (Herbst: "*Tricorythidae discolor*", probably *Tricorythus discolor*, unverified; FOSAF: Caenidae) | · | · | · | · | · | · | · | · | · | · | · | · | Caenis spinner #18–22 | clouds over dams and slow silty sections. **Family conflict: show the common name only** |

Not covered by the source: stoneflies, midges, damselflies.

#### 14.3b SA stillwaters (generic; applies to trout dams in every SA region) — fosaf_trout; damsel timing mav_red_damsel

Presence and season are sourced; the H/M grade is inferred from the wording.

| food | summer | autumn | winter | spring | flies | notes |
|---|---|---|---|---|---|---|
| Chironomids (midges) | H | M | M | M | buzzer, shipmans_buzzer, palomino_midge, bloodworm, griffiths_gnat, cdc_once_and_away | most of the invertebrate mass in dams. Pupal shucks on shorelines early mornings in Mpumalanga summers. Winter hatches less prolific |
| Caenis ("angler's curse") spinner falls | H | · | · | · | caenis_spinner #18–22 | dense swarms and spinner falls in summer trigger feeding frenzies. Most abundant dam mayfly; larger mayflies sparse. Dawn timing = inferred |
| Dragonfly and damselfly nymphs | M | M | M | M | damsel, red_eyed_damsel, papa_roach, ninja_roach, woolly_bugger | present all year. Damsels stay in weed beds and reeds until early summer, then active; Red-eyed Damsel "in summer when the weeds are green" |
| Winged ants | · | H | · | · | winged ant, good_doctors_beetle | autumn |
| Minnows | · | H | · | · | zonker, minnow, woolly_bugger | mass in autumn shallows |
| Midges and mayflies on mild days | · | · | M | · | small nymphs, CDC | mild winter days |
| Rainbow spawning activity | · | · | H | · | glo_bug | ripe fish mill at inlets and gravel (R-Tr5) |

#### 14.3c SA streams (generic) — fosaf_trout
- Headwaters: flattened mayfly nymphs, rock-attaching caddis, blackfly, net-winged midges, terrestrials.
- Middle reaches: mayflies (Baetids common), caddis, dragonflies, midges, minnows, crabs, frogs.
- Spring: peak insect activity late afternoon and dusk. Autumn: terrestrials peak; winged ants matter.
- Summer: fish dawn; fish go deep by day.
- W Cape rivers run full in spring after winter rain; other regions low and stable in spring.

#### 14.3d Western Cape streams (`cape`)
| water | food | timing | source |
|---|---|---|---|
| Smalblaar | Leptophlebiidae and *Baetis* hatches; nymphing gives way to dries | late spring | cps_smalblaar |
| Holsloot | imitate small caddis, dark *Baetis*, chrysomelid beetles | not stated | cps_holsloot |

#### 14.3e Yellowfish rivers — fosaf_yf (no months)
- yf_smallscale: mayflies, caddisflies, stoneflies, midges, shrimp, odonate nymphs.
- yf_largescale: bloodworms (chironomid larvae); dawn and late-afternoon hatches give dry-fly chances.
- yf_smallmouth: shrimp, dragon/damsel nymphs, minnows, crabs.

#### 14.3f No data: do not show a hatch rating
| region | what exists | UI |
|---|---|---|
| KZN Drakensberg and Midlands | nothing region-specific; 14.3b/c generic apply | keep v19 table; no "Sourced" pill |
| Mpumalanga / Dullstroom | only the summer chironomid-shuck note (14.3b) | keep v19 table; no "Sourced" pill |
| Lesotho, Free State, Zimbabwe Nyanga, Malawi (Nyika, Zomba), Ethiopia, Tanzania | none | "No hatch data. Not rated." |
| Kenya | fly list only: dries Parachute Adams, Elk Hair Caddis, White Moth, Stimulator, Hopper; nymphs Prince, GRHE, Zebra Midge, Blood Worm, Perdigon; wets Mrs Simpson, Coachman (iff_kenya) | "Local fly list" card, no rating |
| Morocco (Middle and High Atlas) | none sourced. A pre-2023 forum post mentions April evening mayfly and caddis ([TripAdvisor](https://www.tripadvisor.com/ShowTopic-g293734-i9196-k6240893-One_day_fly_fishing_trout_excursion_from_Marrakech-Marrakech_Marrakech_Safi.html), anecdotal, old-source) | "No hatch data. Not rated." |
| Tigerfish, saltwater, bass and carp waters | not insect-driven | use 14.2.5 calendars and tide/flow rules; hide the hatch tab |

Follow-up sources (not consulted; list in REPORT.md): Ed Herbst and Tom Sutcliffe writings; WRC *Freshwater Invertebrates of Southern Africa*; *Nedbank Guide to Flyfishing in Southern Africa* (gff_nedbank); Cahill 2004 thesis (ukzn_cahill).

## 15. Fly library and tackle

### 15.1 Fly pattern library (`flies.js`)

- Shape: Part C `Fly`. New fields: `species`, `tags`, `origin`, `originConfidence`, `sources`, `flags`, plus `hooks`, `colours`, `how` (render as `tip`).
- Build `why` / `tip` / `when` text **only** from the cells below. Do not add claims.
- v19 flies keep their v19 text in legacy regions. For non-legacy regions, `flies.js` holds one shared entry per key (same key as v19 where marked "v19").
- `originConfidence`: `high` (primary or authoritative source), `medium` (single secondary source), `low` / `unknown`. `[gk]` origins ship as `low` with flag `gk-verify`.
- Types: Part C set plus `egg` (Glo Bug; show under the Nymph filter) and `algae` (milkfish flies; show under Crab and shrimp, label "Algae fly").
- **Tags** (used by 14.2 `tagDelta`): `clear murky lowlight surface deep static bulky dark flash natural baitfish terrestrial beetle ant hopper tide-rising tide-falling weedless calm wind`.

#### 15.1a Corrections to v19 fly data (append to Part D as D7)

| # | Path | Old | New | Source |
|---|---|---|---|---|
| D7.1 | every v19 fly `ddd.name` | `DDD (Deerhair Dry)` | `DDD (Duckworth's Dargle Delight)` (same as D1.15, D2.7; apply in every region and in `FLY_WIKI` display text) | dm_ddd |
| D7.2 | v19 fly `klinkhammer.name` (all regions) | `Klinkhammer` | `Klinkhåmer Special`. Keep the key `klinkhammer`, rig text and the `FLY_WIKI` lookup title "Klinkhammer" (Wikipedia page title) so the image lookup still works | czn_klink, wiki_klink |
| D7.3 | any v19 text giving Walker's Killer an originator | (match: originator text) | "Lionel Walker, South Africa, 1950s (single secondary source)" (= D5.6). Confidence medium | ftf_wk, fish4flies_wk |
| D7.4 | any v19 text linking Papa Roach to carp | (match) | remove. The Papa Roach link to carp is **unverified**; the source (mission_ninja) does not mention carp | mission_ninja |
| D7.5 | any v19 text giving Mrs Simpson an originator | (match) | "originator unknown" (= D5.6) | ftf_mrs |
| D7.6 | RAB date | (match: `1965`) | remove the date; keep "Tony Biggs's pattern" (= D3.11) | mission_rab, dm_ddd |
| D7.7 | southern African pike label anywhere | `Hepsetus odoe` | `Hepsetus cuvieri` | wiki_kafuepike |

If no v19 text matches D7.3–D7.5 or D7.7, record "no match" in REPORT.md (not a STOP).

#### 15.1b v19 patterns: add fields only (no text change)

| key (v19) | add `species` | add data (source) | origin (conf) | sources |
|---|---|---|---|---|
| ddd | rainbow_trout, brown_trout, yf_clanwilliam | dam dry searcher, "often with a bloodworm dropper"; #10–12 for Clanwilliam, "rarely needed"; tags surface | Tom Sutcliffe; named partly after Bill Duckworth, who fished it on Dargle-area (KZN) dams; traditionally klipspringer hair; "arguably South Africa's best-known dry fly" (high) | dm_ddd, fosaf_trout, fosaf_yf |
| rab | trout | headwater dry #12–20 | "one of the new SA flies of the 1960s–70s" (dm_ddd names no designer). Tony Biggs (mission_rab). Date unverified (medium) | dm_ddd, mission_rab, fosaf_trout |
| walkers_killer | trout, smallmouth_bass | dressing: longshank #4–10, black thread, black squirrel tail, red/scarlet chenille body, wing of 3 sets of mottled partridge hackle each side. First tied for big SA trout; now used on stillwaters worldwide, especially UK | Lionel Walker, SA, 1950s (medium). NZ-born claim: unverified user comment | ftf_wk, fish4flies_wk, fosaf_bass |
| mrs_simpson | trout, smallmouth_bass | wet fly, streamer and attractor "very similar to the Walker's Killer"; dams and lakes for trout, bass and barbel; big pool trout #2–8; Kenya "classic" | unknown ("many originators"); named after Wallis Simpson | ftf_mrs, fosaf_trout, fosaf_bass, iff_kenya |
| klinkhammer | trout | display name Klinkhåmer Special. Fast, broken water; hangs below the film "like an iceberg"; most fish hooked in the upper lip. Curved Partridge grub hook; later #10, big versions #4 and #2. Peacock herl thorax outfished the original; yellow, white and black bodies each worked on different days. Imitates an emerging large caseless caddis. Tags surface | Hans van Klinken, 1984, Norway (Glomma River, grayling and whitefish); first called "L.T. Caddis"; name by Hans de Groot ~winter 1986/87 (high) | czn_klink, fosaf_trout |
| hares_ear | trout, yf_natal, yf_clanwilliam | GRHE #10–18; black/olive #12–16 for KZN yf; Kenya | — | fosaf_trout, fosaf_yf, iff_kenya |
| pheasant_tail | trout | PTN #10–18, headwaters and dams | Frank Sawyer [gk] (low) | fosaf_trout |
| copper_john | yf_natal | black/olive #12–16 for KZN yf | John Barr [gk] (low) | fosaf_yf |
| woolly_black, woolly_olive, woolly_bugger_black, woolly_bugger_olive | trout, yf_smallmouth, yf_largemouth, yf_smallscale | dams #8–12 (dragon/damsel); big pool trout #2–8; yf streamers #6–8 black or olive; deep in winter for smallscale; tags deep, dark | Russell Blessing [gk] (low) | fosaf_trout, fosaf_yf |
| elk_caddis, stimulator | trout | headwater dries #12–20; Kenya dries | — | fosaf_trout, iff_kenya |
| parachute_adams, bwo | trout | middle reaches; PA on Kenya list | — | fosaf_trout, iff_kenya |
| griffiths_gnat | trout | stillwater #14–20 | — | fosaf_trout |
| san_juan | trout | stillwater #8–12 | — | fosaf_trout |
| buzzer | trout | #12–18 (sometimes #8) | — | fosaf_trout |
| damsel, damsel_nymph | trout, smallmouth_bass | beadhead damsel for smallmouth bass #6–10 | — | fosaf_bass |
| zebra_midge | trout | Kenya nymph list | — | iff_kenya |
| unique_hair_ant | trout | winged ants important in autumn (FOSAF); EC midsummer ants, sunken ants more visible (Herbst); tags ant, terrestrial | — | fosaf_trout, wta_herbst |
| foam_beetle, coch_y_bondhu | trout | EC beetle Oct–Nov, late summer and autumn (not Dec–Jan); `when` fixed by D1.7, D1.8; tags beetle, terrestrial | — | wta_herbst |
| hopper, foam_hopper, eds_hopper | trout, yf_clanwilliam | EC Apr–May after ~10 am; Clanwilliam #10–12 "rarely needed"; tags hopper, terrestrial | — | wta_herbst, fosaf_yf |
| soft_hackle | trout | partridge spiders #12–18, headwaters | — | fosaf_trout |
| small_dark_nymph, scaly_nymph | trout, yf_natal | small dark Baetid nymphs, middle reaches | — | fosaf_trout |
| bead_caddis_pupa | trout, yf_smallmouth | tandem caddis pupa rig #10 + #14 for smallmouth yf | — | fosaf_yf |

#### 15.1c New patterns

**Trout, yellowfish, bass, carp**

| key | name | type | hooks | colours | species | tags / conditions | how to fish | origin (conf) | flags | sources |
|---|---|---|---|---|---|---|---|---|---|---|
| cdc_and_elk | CDC and Elk | dry | #16 (Herbst); headwater band #12–20 | — | trout | surface, lowlight; twilight caddis | twitch: adult caddis skitter | — | | wta_herbst, fosaf_trout |
| mayfly_spinner | Mayfly Spinner | dry | #12–20 | — | trout | surface; headwaters | — | — | | fosaf_trout |
| humpy | Humpy | dry | #12–20 | — | trout | surface; headwaters | — | — | | fosaf_trout |
| caenis_spinner | Caenis spinner | dry | #18–22 | — | trout | surface, calm; summer dam spinner falls | — | — | | fosaf_trout |
| goddard_caddis | Goddard Caddis | dry | — | — | yf_smallmouth | surface; when fish surface-feed | — | — | | fosaf_yf |
| white_moth | White Moth | dry | — | white | trout | Kenya dry list | — | — | | iff_kenya |
| bushwhack_beetle | Bushwhack Beetle | dry | — | — | trout | beetle, terrestrial; EC Oct–Nov, willow banks | — | Ed Herbst (high) | | wta_herbst |
| good_doctors_beetle | Good Doctor's Beetle | dry | — | — | trout | beetle, terrestrial; stillwater | — | — | | fosaf_trout |
| cdc_once_and_away | CDC Once-and-Away | emerger | #14–20 | — | trout | surface, calm; stillwater | — | — | | fosaf_trout |
| zak_nymph | Zak Nymph | nymph | #10–18; #12–14 Clanwilliam and sawfin | — | trout, yf_clanwilliam, sawfin | natural; headwaters, dams | — | not found (unknown) | | fosaf_trout, fosaf_yf |
| flashback_nymph | Flashback nymph | nymph | #10–18; #12–16 KZN yf | black, olive | trout, yf_natal | flash | — | — | | fosaf_trout, fosaf_yf |
| red_fox_squirrel | Red Fox-Squirrel nymph | nymph | #10–18 | — | trout | stillwater | — | — | | fosaf_trout |
| green_rockworm | Green Rockworm | nymph | — | green | trout | middle reaches | — | — | | fosaf_trout |
| sparkle_pupa | Sparkle Pupa | nymph | — | — | trout | middle reaches | — | — | | fosaf_trout |
| caddis_pupa | Caddis pupa | nymph | #10–14; tandem #10 + #14 for smallmouth yf | — | trout, yf_smallmouth | deep | tandem rig for smallmouth | — | | fosaf_trout, fosaf_yf |
| cased_caddis | Cased Caddis | nymph | #10–14 | — | trout | deep; stillwater | — | — | | fosaf_trout |
| caddis_larva | Caddis larva | nymph | — | mustard, olive, green | yf_smallscale, yf_natal | deep | — | — | | fosaf_yf |
| bloodworm | Bloodworm | nymph | #10–16 | red | trout, yf_largescale, yf_natal, carp | deep; bead-head for KZN yf; largescale with a small dark mayfly nymph | under a dry (DDD) on dams | — | | fosaf_trout, fosaf_yf, ftf_carp, iff_kenya |
| shipmans_buzzer | Shipman's Buzzer | nymph | #12–14 | — | trout | stillwater | — | — | | fosaf_trout |
| palomino_midge | Palomino Midge Pupa | nymph | #16–20 | — | trout | stillwater | — | — | | fosaf_trout |
| perdigon | Perdigon | nymph | — | — | trout | deep | — | not sourced (Spanish competition nymph [gk]) | gk-verify | iff_kenya |
| prince_nymph | Prince Nymph | nymph | — | — | trout | Kenya list | — | — | | iff_kenya |
| czech_nymph | Czech nymph | nymph | — | — | trout | deep; fast riffles | short line, dead-drift close to the bottom in fast water | technique: Poles, 1984, Dunajec River (Poland v Czechoslovakia); Czechs developed it late 1980s, world titles 1990, 1994, 1996. Heavily leaded, sparse dubbing, thin shellback; >100 variants; imitates caddis larvae and scuds (high) | | ffts_czech |
| hydropsyche_larva | Hydropsyche-type caddis larva | nymph | — | hare's fur body (early Polish pattern) | trout | deep; fast water | as Czech nymph | early Polish pattern (ffts_czech). SA relevance: most common EC caddis *Cheumatopsyche afia* (wta_herbst); family placement Hydropsychidae [gk]. No named SA pattern found | gk-verify | ffts_czech, wta_herbst |
| dragon_nymph | Dragonfly nymph | nymph | #6 beadhead (bass start fly) | — | largemouth_bass, yf_largescale, yf_smallscale, yf_smallmouth | deep; twitched on sand (largescale); deep in winter (smallscale) | — | — | | fosaf_bass, fosaf_yf |
| red_eyed_damsel | Red-eyed Damsel | nymph | #8–16 | olive; brown (title) | trout, carp | natural; stillwater spring–summer, weed edges, cruising fish shallow to mid-depth | floating or intermediate line in summer when weeds are green | Hugh Huntley, South Africa (high) | | mav_red_damsel, mav_red_damsel_brown, ftf_carp |
| papa_roach | Papa Roach | nymph | — | — | trout | deep; big stillwater trout | — | Herman Botes (high) | **carp link unverified** (source does not mention carp) | mission_ninja |
| ninja_roach | Ninja Roach | nymph | #10–6 straight short shank | natural olives and browns; all black with red eyes; white/chartreuse ("Cat's Whisper"); orange/pink ("Dutch Flicka") | trout | deep; rides level; eyes are a key trigger; fish often take from below | heavier dumbbell eyes for deep/fast water, lighter for shallow/slow; one reader: floating line, long leader | Fred Davis, adapted from Papa Roach (high). Dressing: large dumbbell eye; zonker-strip tail and top body over dubbed underbody; Silli legs; Clear Cure Goo | | mission_ninja |
| glo_bug | Glo Bug | egg (new type) | — | — | rainbow_trout | winter spawning activity, inlets | — | — | | fosaf_trout |
| woolly_worm | Woolly Worm | streamer | #2–8 | — | trout | deep; big pools | — | — | | fosaf_trout |
| leech | Leech / Bugger styles | streamer | #2–12 | — | trout | deep; stillwater | — | — | | fosaf_trout |
| zonker | Zonker | streamer | — | — | trout | baitfish; stillwater | — | — | | fosaf_trout, fosaf_tiger |
| minnow | Minnow patterns | streamer | #2–8 trout; #6–8 yf | — | trout, yf_smallmouth | baitfish; autumn shallows | — | — | | fosaf_trout, fosaf_yf |
| strip_leech | Strip Leech | streamer | #6–8 (yf); #2–8 (bass) | black, black-and-olive | yf_smallmouth, yf_largemouth, largemouth_bass | dark, clear (largemouth yf) | — | — | | fosaf_yf, fosaf_bass |
| strip_dragon | Strip Dragon | streamer | #6–8 | black/olive | yf_smallmouth, yf_largemouth | clear | — | — | | fosaf_yf |
| strip_minnow | Strip Minnow | streamer | — | — | yf_largemouth | baitfish, clear | — | — | | fosaf_yf |
| msp | MSP | streamer | — | — | yf_largemouth | clear | — | name only | unverified (meaning of name) | fosaf_yf |
| waterdog | Waterdog | streamer | — | — | yf_largemouth | clear; on top at times | — | — | | fosaf_yf |
| dahlberg_diver | Dahlberg Diver | popper | — | — | yf_largemouth | surface; at times | — | — | | fosaf_yf |
| muddler_minnow | Muddler Minnow | streamer | #2–8 | — | largemouth_bass | baitfish | — | — | | fosaf_bass |
| frog | Frog patterns | popper | #2–8 | — | largemouth_bass | surface, lowlight | — | — | | fosaf_bass |
| bass_popper | Popper | popper | — | — | largemouth_bass | surface, lowlight | — | — | | fosaf_bass |
| coachman | Coachman | wet | — | — | trout | Kenya "classic" | — | — | | iff_kenya |
| booby | Booby | streamer | — | yellow (title) | trout | deep; stillwater | fast-sinking line pulls it down; foam eyes lift it | not stated (Gordon Fraser is a common claim, unconfirmed) (unknown) | | midcurrent_booby, ffsa_booby |
| carp_devil | Carp Devil | nymph | #8 Grip 14731 extra-heavy | kelly green ice chenille body, split red micro-chenille tail | carp | deep; large bead-chain eyes or tungsten dumbbell | dip or drag-drop (R-C2, R-C3) | Terry Babich (high) | | fosaf_fotm470 |
| carp_fritz | Carp Fritz | nymph | — | bright green; black/red | carp | murky (as dropper above point fly) | drag-drop in dirty water | Sean Mills (carp on fly since 1990s); ranked best carp fly by Fish the Fly (high) | | ftf_carp, fosaf_fotm470 |
| orange_hotspot_nymph | Orange Hotspot Nymph | nymph | — | orange hotspot | carp | — | — | — | | ftf_carp |

**Tigerfish and other predators**

General (fosaf_tiger): most current tiger flies #1–#4; traditionally #2–2/0 and larger. Colours: traditional hot (red, orange, yellow); now also olive, purple, grey, white, blue, chartreuse; **black effective**; **yellow eyes on upside-down patterns are good triggers**. Carry spares (fishingbooker_jozini).

| key | name | type | hooks | colours | species | tags | how to fish | origin (conf) | flags | sources |
|---|---|---|---|---|---|---|---|---|---|---|
| mickey_finn | Mickey Finn | streamer | #1–#4 | hot (red/yellow) | tigerfish | flash | R-T5 | — | | fosaf_tiger |
| kasai_tiger | Kasai Tiger | streamer | #1–#4 | — | tigerfish | baitfish | R-T5 | Congo-basin origin suggested by name: unverified | unverified | fosaf_tiger |
| deceiver | Lefty's Deceiver | baitfish | #1–#4 | assorted | tigerfish | baitfish | R-T5 | Lefty Kreh [gk] (low) | gk-verify | fosaf_tiger, fishingbooker_jozini |
| whistler | Whistler | streamer | not given | orig. white with red stripe; red/white/grizzly, yellow/red/grizzly, black/grizzly; >20 variants | tigerfish, dusky_kob, bigeye_trevally | bulky, murky (water-pushing) | weight-forward jig: dips and dives | Dan Blanton, 1964, striped bass, San Francisco Bay; bead-chain or Real Eyes, red chenille gill collar, 3-hackle collar, bucktail or synthetic wing, Flashabou tail; >400 species caught (high) | | cff_whistler, fosaf_tiger, fosaf_salt |
| flipper | Flipper | streamer | #1–#4; small ~10 × 6 mm (garrick estuary) | — | tigerfish, garrick | — | R-T5 | — | | fosaf_tiger, fosaf_salt |
| clouser | Clouser Minnow | baitfish | tiger #1–#4 (small bead-chain eyes); garrick 2/0–6/0 surf, #2–1/0 estuary; kingfish 1/0–2/0; queenfish #1–1/0; elf #1–2/0 | tiger assorted; brassy: orange/yellow, grey/white, chartreuse/white; queenfish translucent grey, olive, shrimp; elf white, chartreuse, orange, grey; garrick surf grey, white, light olive, shrimp | tigerfish, garrick, brassy_kingfish, bluefin_trevally, queenfish, elf, dusky_kob | baitfish, deep | deep-profile in surf (garrick); translucent synthetic for bluefin to 60 cm | Bob Clouser [gk] (low) | gk-verify | fosaf_tiger, fosaf_salt, fishingbooker_jozini |
| sf_minnow | SF Minnow series | baitfish | #1–#4 | — | tigerfish | baitfish | R-T5 | link to Steve Farrar's SF Blend **not confirmed** | unverified | fosaf_tiger |
| tiger_brush_fly | Tigerfish Brush Fly (olive) | baitfish | — | olive | tigerfish | — | — | not known | title-only | ffsa_tiger_brush |
| flashy_profile | Flashy Profile Fly (Manic) | baitfish | 4/0 listed | — | tigerfish | flash | — | not known | title-only | tacklewest_flashy, yellowdog_tiger |
| perch_baitfish | Large grey baitfish | baitfish | — | grey | nile_perch | deep | fished deep on heavy sink line (R-NP1) | — | anecdotal | mission_murchison |
| vundu_bulky | Large bulky fly | streamer | — | — | vundu | surface, bulky | slap on the surface repeatedly (R-V1) | — | anecdotal | mission_vundu |

**Saltwater**

| key | name | type | hooks | colours | species | tags | how to fish | origin (conf) | flags | sources |
|---|---|---|---|---|---|---|---|---|---|---|
| gt_brush_fly | GT Brush Fly (tan, black) | baitfish | #6/0–8/0 Gamakatsu SL12S | tan; black | gt | baitfish | GT retrieve (15.2b) | — | | aardvark_gt |
| semper | Semper | baitfish | flats #6/0–8/0 SL12S; SA surf 6/0–10/0; garrick 2/0–6/0; kob 1/0–6/0; bluefin #6/0 | olive; black & purple; garrick grey/white/light olive/shrimp | gt, garrick, dusky_kob, bluefin_trevally | baitfish, deep | — | — | | aardvark_gt, fosaf_salt |
| sin_profile | Sin Profile | baitfish | 6/0–10/0 | — | gt | baitfish | SA surf | — | | fosaf_salt |
| gt_popper | Popper (salt) | popper | — | grey, olive, purple/black, orange/yellow, chartreuse | gt, brassy_kingfish, elf | surface | — | — | | fosaf_salt |
| gurgler | Gurgler | popper | example Gamakatsu B10S #1; open | open | gt, brassy_kingfish, largemouth_bass | surface | "pop it hard" or twitch | Jack Gartside; reversed front cone by Bruce Waechtler; year not given (medium). Dressing: 2–3 mm foam back strip, craft-fur tail with Flashabou, UV chenille body | | cff_gurgler, fosaf_salt |
| red_knight | Red Knight | streamer | 1/0–6/0 (kob) | dark | dusky_kob, bigeye_trevally | dark, bulky | very slow retrieve (kob) | — | | fosaf_salt |
| salty_bugger | Salty Bugger | streamer | #2–1/0 (garrick); small #2 (bigeye by day) | — | garrick, bigeye_trevally | — | — | — | | fosaf_salt |
| squid | Squid patterns | baitfish | #1–2/0 | white, chartreuse, orange, grey | elf | — | synthetics for durability | — | | fosaf_salt |
| crazy_charlie | Crazy Charlie | shrimp | bonefish #4–8; garrick estuary #2–1/0; estuary bream #4–1/0 | brown, olive, grey, tan (estuary) | bonefish, garrick, estuary bream group | weedless | takes often on the drop (estuary) | Bob Nauheim [gk] (low) | gk-verify | fosaf_salt |
| gotcha | Gotcha | shrimp | #4–8 | drab, white, tan | bonefish, garrick | weedless | bonefish retrieve (15.2b) | Jim McVay [gk] (low) | gk-verify | flycastaway_bone, fosaf_salt |
| puff | Puff | shrimp | #4–8 | — | bonefish | — | — | — | | fosaf_salt |
| bitter | Bitter | shrimp | #4–8 | — | bonefish | — | — | — | | fosaf_salt |
| pillow_talk | Pillow Talk (small) | shrimp | small | chartreuse | bonefish | warmer water | — | — | | flycastaway_bone |
| spawning_shrimp | Spawning Shrimp / EP Spawning Shrimp | shrimp | — (one of the biggest bonefish flies) | — | bonefish, permit, trigger_titan, trigger_yellowmargin | weedless | bigger flies expected to produce bigger fish | EP brand = Enrico Puglisi [gk] | gk-verify (EP) | bluesafari_permit, flycastaway_bone, aardvark_trigger |
| merkin | Merkin crab | crab | #2 Gamakatsu SL12S (bumphead) | orange, white, tan | bonefish, bumphead | weedless, static | static for bumphead (R-S9) | Del Brown (named in Toad lineage, sws_toad) (medium) | | flycastaway_bone, flycastaway_bump, sws_toad |
| fleeing_crab | Fleeing Crab | crab | various sizes and weights | most commonly barred tan and white, orange rubber legs | bonefish, permit | weedless | — | Alphonse guides [gk], least certain (low) | gk-verify | bluesafari_permit, flycastaway_bone |
| alphlexo_crab | Alphlexo Crab | crab | — | — | permit | — | "extremely realistic in size, colour and texture" | — | | bluesafari_permit |
| flexo_crab | Flexo crab | crab | #2 Gamakatsu SL12S | orange, white, tan | bumphead | weedless, static | R-S9 | — | | flycastaway_bump |
| avalon | Avalon | shrimp | Tiemco 811S **#2 only** (balance depends on hook and material lengths) | tan, orange legs, fluorescent orange head | permit (African use undocumented: mapping to IO permit is inferred) | deep; current | sinks fast, rides hook-up at any speed; beads may "clack"; delta claws stop it rolling; no retrieve given | Mauro Ginevri (Italian, b. 1963); finalised 26 Apr 2009, tested Cayo Largo, Cuba; beaded-keel idea from a customer's fly (2007); 134 Cuban permit. Dressing: 3 mm dumbbell; keel 20 lb hard mono with four 2.8 mm beads; Arctic fox mouth; Krystal Flash antennae; barred rubber legs; pearl Diamond Braid shellback over marabou; zonker delta-wing claws (high) | inferred (Africa) | ffm_avalon, ffsa_avalon_shrimp |
| milky_dream | Milky Dream | algae (new type) | — | olive, green, chartreuse body; optional crystal or UV flash (copepods); pink chenille wraps at head | milkfish | tide-falling | find feeding fish first (R-S2) | — | | bluesafari_milk |
| waynes_milky_magic | Wayne's Milky Magic ("the milkman") | algae (new type) | — | — | milkfish | tide-falling | chenille suggests crustacean egg sacs in algae | Wayne Haselau (high) | | bluesafari_milk |
| itchy_trigger | Itchy Trigger | shrimp | light fly, strong hook | — | trigger_titan, trigger_yellowmargin | weedless, tide-rising | R-S8 | — | | aardvark_trigger |
| gumby_crab | Gumby crab (small) | crab | light fly, strong hook | — | trigger_titan, trigger_yellowmargin | weedless, deep (deeper water) | R-S8 | — | | aardvark_trigger |
| salt_crab | Crab patterns (generic) | crab | estuary #4–1/0 | tan, orange, olive (trigger); brown, olive, grey, tan (estuary) | trigger_titan, trigger_yellowmargin, estuary bream group | weedless | trigger: position upcurrent, wait for fish feeding head-down | — | | fosaf_salt |
| black_death | Black Death | streamer | Gamakatsu CS15 #1/0–4/0 | black and red | tarpon | dark, lowlight; "especially on dark days" | — | dressing credited to Piscator Flies; no individual named (medium). Black 210D thread; black Nyat hair tail tied far back; red Flashabou; red rabbit zonker collar; silver/white eyes with black pupil under UV head | African use undocumented | gff_blackdeath |
| tarpon_toad | Tarpon Toad | streamer | #8–8/0 | Hoover's favourite: chartreuse body, yellow collar, chartreuse tail | tarpon | suspends high, sinks slowly | **strip slowly**; for lazy, following fish ("baitfish don't bounce") | Gary Merriman (Fish Hawk, Atlanta); Capt. Tim Hoover swapped rabbit tail for marabou. Lineage: Del Brown's Merkin → Harry Spear's Tasty Toad → Toad (high). Rabbit or marabou tail, marabou collar, flat poly-yarn body, plastic eyes | African use undocumented | sws_toad |
| deerhair_prawn | Old School Deerhair Prawn ("turd fly") | shrimp | — | — | spotted_grunter | surface, wind | the opener; use in wind and swell | — | | ffsa_grunter |
| foam_prawn | Foam-headed Floating Prawn | shrimp | — | — | spotted_grunter | surface, calm | suspends near-vertical; calm, or fish follow the deerhair but refuse | — | | ffsa_grunter |
| articulated_prawn | Articulated slow-sinking prawn | shrimp | — | — | spotted_grunter | deep | when fish ignore topwater | — | | ffsa_grunter |

**Not in the library (no source; do not create):** Crease fly (Joe Blados presumed, not sourced), Tiger Fly, Tiger Shark, EP Baitfish as a named African pattern, a named SA Hydropsyche pattern. Also unsourced: Perdigon origin, Booby originator, Zak originator, Whistler hook sizes, Gurgler year, Black Death / Toad African use, dressings for any pattern not given above.

### 15.2 Tackle matrix (`tackle.js`)

- Read-only "Tackle card" on species and water detail (Part B, B5.7–B5.11 note). Not wired into the rig builder. v19 `TIPPET_DATA`, `TIPPET_INFO` and tippet logic stay unchanged.
- Shape:
```js
Tackle = { id:'tackle_tiger', species:['tigerfish'], context:'big rivers',
  rod:'', line:'', leader:'', tippet:'', wire:'', backing:'', hooks:'',
  notes:'', evidence:'guide-consensus', flags:[], sources:['fosaf_tiger'] }
```
- `—` = not sourced: render "Not documented". Do not fill from the v19 tippet table.

#### 15.2a Freshwater

| id | species | context | rod | line | leader | tippet / wire | hooks | notes | sources |
|---|---|---|---|---|---|---|---|---|---|
| tackle_trout_headwater | rainbow_trout, brown_trout | headwaters | ≤3 wt (2 wt common in W Cape); overline by 1 | floating DT | 2–3 m; about 2 m of line out | — | #12–20 | | fosaf_trout |
| tackle_trout_middle | rainbow_trout, brown_trout | middle reaches | 3–4 wt (5 wt formerly) | floating; sinking for deep turbid pools | 2 m level leader on sinking line | — | — | | fosaf_trout |
| tackle_trout_dam | rainbow_trout, brown_trout | dams | 4–5 wt, ≥2.7 m | WF floating main line; intermediate and sinkers to type 5 | ~4 m on floating or intermediate in cool months; 2 m on sinkers | — | #8–22 | | fosaf_trout |
| tackle_yf_smallmouth | yf_smallmouth | rivers | 5 wt covers most | floating, intermediate, sinking | — | — | #6–14 | | fosaf_yf |
| tackle_yf_largemouth | yf_largemouth | deep / shallows | 6–8 wt deep; 5–6 wt shallows | intermediate or sinking; floating | 3 m (floating); 1–1.5 m (sinking) | — | streamers | | fosaf_yf |
| tackle_yf_largescale | yf_largescale | sandy pools | — | DT floating for roll casts | 3–4 m | 3X–4X | bloodworms, small nymphs | | fosaf_yf |
| tackle_yf_clanwilliam | yf_clanwilliam | Olifants-Doring | 7–8 wt | drab floater; clear intermediate (fish are line-flash shy) | 4 m | 3X–4X fluorocarbon | #6–14 | | fosaf_yf |
| tackle_tiger | tigerfish | big rivers, lakes | 7–9 wt (5/6 wt "severely tested"); 8 wt at Jozini | **extra-fast sinking (~12–18 cm/s)** on big rivers; intermediate or floating for shallows, late-season rapids, surface flies | ~2.7 m, shortened to ~1 m in strong current; short, robust (long tapers add nothing) | **~10 cm knottable wire trace**; "wireless" option = dulled 12–16 kg mono | #1–#4 (traditionally #2–2/0 and larger) | backing 100–150 m of 9–14 kg; check loop-to-loop knots after each fish | fosaf_tiger, fishingbooker_jozini, aardvark_tiger_tips |
| tackle_okavango | tigerfish, nembwe, sharptooth_catfish | Okavango | #9 rod suggested | — | — | steel trace essential (tigers everywhere); bream 4–5 kg tippet in weedy water; catfish 8–12 kg | — | | shamvura, fosaf_tiger |
| tackle_lmb | largemouth_bass | dams, structure | ≥7 wt near structure | floating, intermediate, sinking | 2.5–3 m (surface); ~1 m (subsurface) | ≥5 kg near cover | #2–8 | start: #6 beadhead dragon nymph or Strip Leech | fosaf_bass |
| tackle_smb | smallmouth_bass | rivers | 5–6 wt | — | — | 3–4 kg (not tippet-shy) | #6–10 | | fosaf_bass |
| tackle_carp | carp | dam margins | 10 ft+ rod for dipping | — | — | — | Carp Devil #8 | | fosaf_fotm470 |
| tackle_vundu | vundu | rivers | 9 wt | sinking line or 300 gr head | 35–40 lb | no wire mentioned | large bulky flies | evidence anecdotal | mission_vundu |
| tackle_nile_perch | nile_perch | gorge eddies, lake structure | — | Di5 too light for Murchison current; lead-core suggested; change sink rates with depth (Nasser) | — | — | big grey baitfish | evidence anecdotal | mission_murchison, aardvark_nasser |

Not sourced (no card): goliath tiger (notes guess "10–12 wt and heavy wire": unverified, do not show), mpasa, African pike, Nile perch rod and leader, yf_natal and yf_smallscale rods.

#### 15.2b Saltwater (same notes; for Part G cards)

| id | species | rod | line / backing | leader / bite tippet | hooks | sources |
|---|---|---|---|---|---|---|
| tackle_gt_flats | gt | 9 ft 12 wt (11 wt on white sand or lagoon) | tropical line, ≥50 lb core, 50 lb+ braided loops; reel ≥300 yd of 80 lb gel-spun, double-looped Bimini in the backing | 8–9 ft of 130 lb (1 mm) soft mono; 80 or 60 lb on white sand; Perfection loop or improved Homer Rhode to the fly | #6/0–8/0 | aardvark_gt |
| tackle_gt_surf | gt | 12 wt | 20 kg intermediate (5–6 cm/s) or sinking (13–15 cm/s); ≥200 m of 25 kg backing | 1 m of 18 kg mono + 60 cm of 50 kg bite tippet | 6/0–10/0 | fosaf_salt |
| tackle_gt_atoll_fosaf | gt | — | floating, or floating with intermediate tip | single 50 kg mono leader | — | fosaf_salt |
| tackle_bonefish | bonefish | 9 ft 9 wt fast (FOSAF: 8–9 wt) | tropical floating; ≥250 yd of 50 lb backing | 9 ft 16 lb fluoro taper (heavier in Seychelles); FOSAF 6–10 kg fluoro | #4–8, weed guards | flycastaway_bone, fosaf_salt |
| tackle_permit | permit | 8–9 wt | tropical floating; 300 yd of 50 lb | — | crabs, shrimp | bluesafari_permit |
| tackle_milkfish | milkfish | 9–10 wt | tropical floating; 300 yd of 50 lb | — | algae flies | bluesafari_milk |
| tackle_trigger | trigger_titan, trigger_yellowmargin | 9 wt (sometimes 8 wt); FOSAF: bonefish tackle | — | 12 ft tapered, 16–20 lb | light flies, strong hook, weed guard | aardvark_trigger, fosaf_salt |
| tackle_bumphead | bumphead | 9 ft 10 wt | tropical line; 250 yd of 60 lb braid | 9 ft 25–30 lb fluoro; Perfection Loop at leader end, Improved Homer Rhode to fly; drag ~60% of leader max | #2 Gamakatsu SL12S, weed guard | flycastaway_bump |
| tackle_garrick | garrick | surf 9–12 wt; estuary 6–8 wt | intermediate (surf); intermediate or floating (estuary) | — | #2–6/0 | fosaf_salt |
| tackle_kob | dusky_kob | 8–9 wt | intermediate or slow sink | 8–12 kg | #1/0–6/0 | fosaf_salt |
| tackle_kingfish | brassy_kingfish, bluefin_trevally | 8–9 wt (12 wt for bluefin >60 cm) | intermediate or sinking; 100 m of 14 kg Dacron | 1 m of 10–12.5 kg mono | #1/0–2/0 | fosaf_salt |
| tackle_elf_queen | elf, queenfish | 8 wt | intermediate or slow sink | 8–10 kg; circle hooks allow skipping wire (elf) | #1–2/0 | fosaf_salt |
| tackle_river_snapper | river_snapper | 8–10 wt | intermediate | 12.5–15 kg | dark flies at night | fosaf_salt |
| tackle_grunter | spotted_grunter | 7–8 wt | floating (heavy head) | fluorocarbon, 12 lb tippet | prawns | ffsa_grunter |
| tackle_sailfish | sailfish | 12 wt judged "not firm enough" to set a hook (2001 report) | — | class and bite tippet not sourced | — | marais_watamu |

Not sourced: tarpon (Gabon), barracuda, threadfin tackle; FG knot; sailfish Bimini/class-tippet set-up; crimp sizes.

#### 15.2c Technique notes (tackle card footer)

| species | note | source |
|---|---|---|
| tigerfish | **Strip-strike firmly, rod low and pointed at the fish; a trout lift pulls the fly away.** Side pressure, rod low, to limit jumps. Net in the middle of the boat | aardvark_tiger_tips, fosaf_tiger |
| gt | Lead by ~15 ft. When the fish is ~5 ft from the fly, one medium-to-long strip; if it reacts, long strips until tight. Match strip speed to fish speed | aardvark_gt |
| bonefish | Lead 2–4 ft; let the fly sink to the bottom; slow-to-medium retrieve, slower on follows; strip-strike; light-to-medium drag. Casts of 40–60 ft usually enough | flycastaway_bone |
| triggerfish | Position upcurrent; wait for fish feeding head-down. Never a trout strike | fosaf_salt, aardvark_trigger |
| bumphead | Approach head-on; fly ≥4 ft in front; static; strip-set as the fish moves off | flycastaway_bump |
| carp | Dipping: stalk within a rod's length, drop the fly ~5 cm from the mouth. Drag-drop: cast beyond, drag onto the mouth (wary fish, dirty water). Swift, firm strike | fosaf_fotm470 |
| kob | Big dark water-pushing flies, retrieved very slowly | fosaf_salt |

### 15.3 Wire and bite-tippet knots (`tackle.js` → `KNOTS`)

| id | material | connection | knot | notes | evidence | source |
|---|---|---|---|---|---|---|
| k_haywire | single-strand stainless (No. 2 ≈ 27 lb) | to fly or swivel | **Haywire twist** | cheap, thin; kinks and breaks at kinks; keep short for casting; slow, needs practice | guide-consensus | fs_wire |
| k_albright_wire | single-strand or titanium wire | to mono | **Albright special** | | guide-consensus | fs_wire |
| k_fig8_coated | plastic-coated 7-strand cable | to fly | **Figure-eight** or **snell**, then **melt-the-plastic** finish | finish: 5 tag wraps + a few loose wraps, heat with a lighter until the coating melts. Doesn't kink; more visible; teeth tear the coating and let salt in | guide-consensus | fs_wire |
| k_49strand | uncoated 49-strand cable | — | not stated | big-game standard; rinse in fresh water | guide-consensus | fs_wire |
| k_tieable | tie-able coated wire (Surflon, Tyger Wire) | any | same knots as nylon or fluorocarbon | suits occasional use; author doubtful for big game | guide-consensus | fs_wire |
| k_titanium | titanium wire | hook / line | **clinch** to hook; **Albright** to line; knot, don't crimp | stretches and recovers: helps hooksets, resists bite-offs | guide-consensus | fs_wire |
| k_prebuilt | pre-built knottable leader (e.g. Scientific Anglers Absolute Predator Figure 8) | — | — | product exists | guide-consensus | fs_wire, sa_fig8 (title) |
| k_fluoro_bite | heavy fluoro bite tippet 25–30 lb (bumphead) | fly line / fly | loop-to-loop; **Perfection Loop** at leader end; **Improved Homer Rhode** to fly | | guide-consensus | flycastaway_bump |
| k_gt_mono | 130 lb soft mono (GT flats) | fly / backing | **Perfection loop** or **improved Homer Rhode** to the fly; **double-looped Bimini** in the backing | aardvark spells "Homer Rhodes"; display "Homer Rhode" (FlyCastaway spelling) | guide-consensus | aardvark_gt |
| k_tiger_loops | tigerfish leader | fly line | loop-to-loop | check after each fish | guide-consensus | fosaf_tiger |
| k_tiger_rec | tigerfish ~10 cm knottable wire | fly / leader | **figure-eight** to fly; **Albright** (or a tie-able-wire mono knot) to leader | pairing taken from a US article; no African source names a tiger wire knot | inferred | fs_wire, fosaf_tiger |
| k_single_rec | single-strand wire (barracuda, goliath tiger) | fly | **haywire twist** | species mapping inferred | inferred | fs_wire |

Vundu: 35–40 lb leader, no wire mentioned (mission_vundu). Not sourced: FG knot, Bimini or double-loop class tippet for sailfish, crimp sizes.

---

> **Cross-reference note.** Parts B, C and E cite regulation cards as "Part H", hazards as "Part I", operators as "Part J" and the legal and data-licence material as "Part K". In this brief those are §16 (Part H), §17 (Part I), §18 (Part J) and §19–20 (Part K). Resolve every such reference to the section here.

## 16. Regulations

Load into `src/data/africa/regulations.js` using the Part C `Regulation` shape. Unless a row says otherwise:
- `lastVerified: '2026-11-29'`.
- `sourceDate` is the date shown in the cost or source cell.
- Flags: `expired`, `draft`, `aggregator` (AI-assisted or listing site, figures hidden in UI), `old` (source before 2023), `conflict` (two sources disagree; store both values), `unverified` (single non-official source), `nodata` (nothing found). `conf:` is the Part C `confidence`.
- NEW optional field `validTo:'YYYY-MM-DD'`. At build time, if `validTo` is before the build date, add `expired` automatically and log it in REPORT.md.
- Money is stored as `{price, currency, period, sourceDate}`. Never convert currencies.

### 16.1a South Africa: national rules

| id | jurisdiction | FW issuer | marine issuer | how to buy + link | cost (date) | closed seasons | bag / size | C&R / fly / barbless | protected-area layer | lastVerified | source | flags |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| za_dffe_marine | ZA national, marine and estuary | — | DFFE | Online at fishing.dffe.gov.za (portal since Oct 2023) or any Post Office. Permit is personal; a digital copy on a phone is accepted. Portal download reportedly fails on iPhone/iPad/Mac, so suggest Chrome on Windows or Android. Crayfish needs a separate permit | **Draft** GN 5928, GG 52199 (28 Feb 2025, effective 1 Apr 2025, CPI-indexed for 5 years): annual R76, 4-week R50, application R8, vessel add-on R96 (annual) / R55 (short-term). **Operator page (1 Oct 2026):** R79/yr and R56/month online; charter-sold R130 / R100 | per `za_mlra_ann7` | per `za_mlra_ann7`. ORI summary (old): 10 fish/person/day across species; unlisted species 10/day; recreational species may not be sold; head and tail intact | — | SANParks and Ezemvelo rows below | 2026-11-29 | [GG 52199](https://www.gov.za/sites/default/files/gcis_document/202503/52199gon5928.pdf); [The Atlantic Drift](https://www.theatlanticdrift.co.za/guides/fishing-permit); [Maritime Review](https://maritimereview.co.za/Articles/ArtMID/397/ArticleID/136/Online-permit-portal-streamlines-recreational-fishing); [ORI](https://www.oritag.org.za/Content/UserContent/documents/Linefishing-regs-for-the-smart-phone-interactive.pdf) | draft, conflict, conf:medium |
| za_mlra_ann7 | ZA national, marine recreational limits | — | DFFE (MLRA) | n/a | n/a | Elf/shad 1 Oct–30 Nov (no catch, possession, transport or sale). Galjoen 15 Oct–last day of Feb | Table 16.1b | Garrick and spotted grunter are recreational-only (no sale) | MPAs (Langebaan, Tsitsikamma) below | 2026-11-29 | [MLRA Annexure 7](https://source.acts.co.za/marine-living-resources-act-1998/r1111_annexure_7__recreational.php); [DFFE, 12 Sep 2025](https://www.gov.za/news/media-statements/forestry-fisheries-and-environment-clarifies-seasonal-closure-shad-south) | conf:high (Ann7 last amended R.959, 23 Nov 2012) |
| za_nemba_fish | ZA national, alien fish | DFFE (NEMBA) | — | n/a | n/a | — | — | Table 16.1c | Bass and carp categories differ inside protected areas | 2026-11-29 | [NEMBA lists 2020](https://www.capetown.gov.za/_documents/resource.capetown.gov.za/documentcentre/Documents/Procedures,%20guidelines%20and%20regulations/NEMBA-Invasive-Species-List.pdf); [FOSAF news](https://www.fosaf.org.za/news-general.php) | conf:high (lists), medium (suspension status) |
| za_dws_waterworks | ZA national, state dams | DWS | — | n/a | n/a | — | — | — | DWS proposed regulations for state-managed waterworks (Notice 7002, 16 Jan 2026) may affect angling on state dams. Details not fetched | 2026-11-29 | [FOSAF news, 14 Apr 2026](https://www.fosaf.org.za/news-general.php) | draft, unverified, conf:low |

**Legal-basis note for every marine card:** DFFE withdrew its recreational fishing brochure in January 2024 and says the MLRA Regulations are the only binding instrument ([DFFE, 12 Sep 2025](https://www.gov.za/news/media-statements/forestry-fisheries-and-environment-clarifies-seasonal-closure-shad-south)). DFFE also says it will align conflicting Annexure 2 and Annexure 7 provisions. Cite Annexure 7, never the old brochure.

### 16.1b MLRA Annexure 7 recreational limits (load as `za_mlra_ann7.limits.table`)

| species key | Species | Min size | Bag/person/day | Closed season / note | Source | flags |
|---|---|---|---|---|---|---|
| garrick | Garrick / leervis (*Lichia amia*) | 70 cm | 2 | — | Ann7 | — |
| kob_dusky (west) | Kob, **west of Cape Agulhas** (all West Coast and Cape entries) | 50 cm | 5 | — | Ann7 | — |
| kob_dusky (east shore) | Kob, estuaries and shore **east of Cape Agulhas** (applies to De Mond and all Garden Route, EC and KZN estuaries) | 60 cm | 1 | — | Ann7 | — |
| kob_dusky (boat) | Kob from a boat at sea, Cape Agulhas to Umtamvuna | 50 cm | 5 | only 1 over 110 cm | Ann7 | — |
| kob_dusky (KZN boat) | Kob from a boat at sea, KZN | 40 cm | 5 | only 1 over 110 cm | ORI summary | old |
| elf | Elf / shad (*Pomatomus saltatrix*) | 30 cm | 4 | **closed 1 Oct–30 Nov** | Ann7; DFFE 2025 | — |
| yellowtail | Cape yellowtail (*Seriola lalandi*) | none | 10 | — | Ann7 | — |
| white_steenbras | White steenbras | 60 cm | 1 | — | Ann7 | — |
| galjoen | Galjoen | 35 cm | 2 | **closed 15 Oct–last day of Feb** | Ann7 | — |
| spotted_grunter | Spotted grunter (*Pomadasys commersonnii*) | 40 cm | 5 | — | Ann7 | — |
| geelbek | Geelbek | 60 cm | 2 | — | Ann7 | — |
| white_stumpnose | White stumpnose | Ann7: not listed; ORI: 25 cm | 10 | — | Ann7; ORI | conflict |
| sharks | Raggedtooth, spotted gully shark, striped catshark | none | 1 each | ORI: unlisted sharks and rays 1 | Ann7; ORI | — |
| kingfish | Kingfishes (*Caranx*, *Carangoides*; includes GT) | none | 5 | No separate GT listing found | ORI summary only | old, unverified |
| billfish | Billfish | — | 5 | — | ORI summary only | old |

Base sizes in Annexure 10, Regulation 25 (no amendment date shown): garrick 70 cm, kob 40 cm, spotted grunter 40 cm, elf 30 cm, white steenbras 60 cm ([Annexure 10](https://www.acts.co.za/marine-living-resources-act-1998/r1111_annexure_10__size_and_ma.php)). Where Annexure 7 is stricter, show the Annexure 7 value.

**UI:** every elf entry gets a closed-season alert for 1 Oct–30 Nov. Every galjoen entry gets one for 15 Oct–end Feb. Every garrick entry shows "Keep: 2 a day, 70 cm minimum". The kob card picks the row from a per-water field `kobZone:'west'|'east'`. Default it from position: `water.p[0] < 20.0` → `west`, otherwise `east` (Cape Agulhas is at about 20.0°E; general geography, not from the research). Known values: Langebaan, Berg, Olifants, Klein River `west`; De Mond and every Garden Route, Eastern Cape and KZN estuary `east`. Log any water within 0.1° of 20.0°E for manual check.

### 16.1c NEMBA 2020 alien and invasive fish (GN 1003, GG 43726, 18 Sep 2020, List 7)

| species key | Status | App wording | flags |
|---|---|---|---|
| rainbow_trout, brown_trout | Category 2. Everyone is exempt from a permit for restricted activities (b) and (j) in Notice 1. Implementation of the trout listing suspended from 1 Mar 2021 pending a Ministerial Task Team (met FOSAF and the Northern Trout Association 20 Nov 2023; FOSAF still on the team 14 Aug 2024). FOSAF won in the High Court (Sep 2021, notices inadequate under NEMBA s100). Leave to appeal refused by the High Court (Sep 2022) and SCA (5 Feb 2023); the Constitutional Court refused the Minister leave to appeal (FOSAF post 2 Jun 2023). No 2025–26 change on FOSAF's news page | Use D5.5 text: "Rainbow and brown trout are listed as Category 2 under the 2020 NEMBA lists, with implementation of the listing suspended pending a ministerial task team (status as at Nov 2026)." Never say "legal" or "invasive" | conflict (WTA page dated 6 Oct 2026 says judgment delivered "this morning"; treat as re-post) |
| largemouth_bass | Category 2 in protected areas (national parks, provincial reserves, mountain catchment areas, forestry reserves). Category 3 in rivers, wetlands, lakes and estuaries where it occurs. Not listed in dams. Release into rivers, wetlands, lakes and estuaries prohibited | "Do not release bass into rivers, wetlands, lakes or estuaries." | — |
| smallmouth_bass | Category 1b in protected areas. Category 2 for release into dams in discrete catchments where it occurs. Category 3 in rivers, wetlands, lakes and estuaries | same as above | — |
| spotted_bass | Category not extracted | show "Category: check NEMBA list" | nodata |
| carp | 1b in protected areas; 2 or 3 elsewhere | FOSAF advises catching and preferably killing carp, bass and grass carp ([FOSAF yellowfish](https://fosaf.co.za/guide-yellowfish.php)) | — |

Context row for the Learn screen (do not gate on it): Phakisa Agreement (2014) said trout "would not be listed where they already occur in SA" ([FOSAF, Ilan Lax](https://www.fosaf.org.za/read-Current-356.php)). Sources: [NEMBA lists](https://www.capetown.gov.za/_documents/resource.capetown.gov.za/documentcentre/Documents/Procedures,%20guidelines%20and%20regulations/NEMBA-Invasive-Species-List.pdf); [FOSAF news](https://www.fosaf.org.za/news-general.php); [WTA summary](https://wildtrout.co.za/very-brief-summary-of-the-judgment-in-fosaf-vs-the-minister-of-environmental-affairs/); [FOSAF Chair Report 2024](https://fosaf.org.za/documents/FOSAF%20Chair%20Report%202024.pdf).

### 16.1d South Africa: provinces, parks and access bodies

| id | jurisdiction | FW issuer | marine issuer | how to buy + link | cost (date) | closed seasons | bag / size | C&R / fly / barbless | protected-area layer | lastVerified | source | flags |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| za_wc_capenature_licence | ZA/WC | CapeNature (s53 Nature Conservation Ordinance) | DFFE | Email the form plus proof of bank deposit (EFT) to permits.fax@capenature.co.za; 2–5 working days; no online purchase; EFT is hard for foreigners. Needed by anglers over 6 on public waters (rivers, state dams), not on private farm dams. [CapeNature](https://www.capenature.co.za/permits/angling-licences) | R45 (licence page, undated). The 2026/27 fee schedule has no angling-licence line (only live-fish permit code 1065: R150, R200 from 1 Apr 2026) | No trout closed season on CapeNature pages or the 2013 Code of Practice | CoP 2013: max 2 rods/lines, max 2 hooks each | Barbless singles recommended. Indigenous fish must be released in rivers and public dams. Clanwilliam yellowfish, sawfin and whitefish: mandatory C&R | CapeNature also issues a separate recreational fishing permit for its own sites (Cederberg, Breede). Jonkershoek: "special use permits" for anything but hiking; fishing not confirmed | 2026-11-29 | [CapeNature](https://www.capenature.co.za/recreational-fishing-permit-dams-and-rivers); [fees 2026/27](https://www.capenature.co.za/uploads/files/Administration-Licence-and-Permit-Fee-2026-2027.pdf); [CoP 2013](https://www.capenature.co.za/uploads/files/Code-of-Practice-for-Freshwater-Recreational-Angling-in-the-Western-Cape.pdf); [FOSAF yellowfish](https://fosaf.co.za/guide-yellowfish.php) | conflict (R45 vs fee schedule), conf:high |
| za_wc_cps | ZA/WC club:CPS (Smalblaar, Molenaars, Elandspad, Witte, Holsloot, Jan du Toits, Lakenvlei) | CPS + CapeNature licence | — | Book in advance with CPS (members and non-members); CPS gives the Holsloot gate code on booking. Lakenvlei: FOSAF says members only; shop says permanent and temporary membership. [CPS](https://www.piscator.co.za/CPS2/) | Rod fees not found | **1 Sep–31 May (CPS rule; confirm on the CPS Rules page)** | Strict no-take on CPS streams | Smalblaar: barbless, C&R, no take. Elandspad: fly only, barbless, no take | Smalblaar managed jointly with CapeNature | 2026-11-29 | [CPS Smalblaar](https://www.piscator.co.za/CPS2/streams/smalblaar/); [CPS Elandspad](https://www.piscator.co.za/CPS2/streams/elandspad/); [CPS Holsloot](https://www.piscator.co.za/CPS2/streams/holsloot/); [The Mission](https://themissionflymag.com/fishing-permits-and-licenses/) | unverified (season), conflict (Lakenvlei), conf:medium |
| za_wc_de_mond | ZA/WC park:De Mond NR | — | DFFE permit (Post Office) | At any Post Office | DFFE permit | Angling not allowed 17h00–07h30; gates 07h30–16h00 | Kob: east-of-Agulhas row (60 cm, 1) | No bait collection or cast-netting in the estuary | Reserve office 087 087 3931; reservations 087 087 8250 | 2026-11-29 | [CapeNature De Mond (08.04.24)](https://capenature.co.za/uploads/files/Cape-Nature-De-Mond-V1-08.04.24.pdf) | conf:high |
| za_wc_langebaan | ZA/WC park:West Coast NP (Langebaan Lagoon MPA) | — | DFFE | DFFE permit; SANParks park entry | not found | — | Kob: west row (50 cm, 5) | Northern controlled zone: recreational fishing allowed. Restricted zone: **no fishing**. Southern sanctuary zone: closed to all access | MPA (GN R1429, GG 21948, 29 Dec 2000). 2026–2030 management plan in draft (comment closed 6 Jul 2026), so zoning may change | 2026-11-29 | [Wikipedia](https://en.wikipedia.org/wiki/Langebaan_Lagoon); [GG 54783](https://www.gov.za/sites/default/files/gcis_document/202606/54783gon7558.pdf) | unverified (zones from Wikipedia), conf:medium |
| za_wc_klein_river | ZA/WC Klein River estuary | — | DFFE | DFFE permit | DFFE permit | — | — | — | Flyloops says "Permit required: No". **Do not publish.** National permit applies | 2026-11-29 | [Flyloops](https://flyloops.net/venue/klein-river-lagoon-stanford); [CapeNature](https://capenature.co.za/uploads/files/Cape-Nature-De-Mond-V1-08.04.24.pdf) | conflict, aggregator |
| za_kzn_ezemvelo | ZA/KZN park:uKhahlamba-Drakensberg reserves | Ezemvelo KZN Wildlife (reserve permit, not a provincial licence) | — | At the reserve office or reception. Lotheni: pay at reception | **Trout R180/day** (same in all seasons) at scheduled waters: Cobham, Didima, Garden Castle, Giant's Castle, Injisuthi, Kamberg, Lotheni, Royal Natal (Mahai/Rugged Glen), Vergelegen. Highmoor dam R180/day. Overnight-guest rod fee R180 at Kamberg, Lotheni (Simes Cottage), Vergelegen. 7-day guest concession R650 Kamberg; R600 Lotheni, Royal Natal, Vergelegen. Tariff valid 1 Nov 2025–31 Oct 2026 (`validTo:'2026-10-31'`) | KZN trout rivers closed in winter (reported 17 Jul 2026; dates not found). Stillwaters open. Highmoor stated "1 Mar–31 Jun and 1 Sep–31 Dec" (impossible date) | Scheduled waters bag 10. Highmoor bag 2. Overnight-guest rod fee bag 2 | Lotheni: only "recognised trout fishing tackle and techniques" | No provincial freshwater licence line in the tariff. KZN licences "have fallen into disuse" (The Mission, Aug 2025). Midmar and Albert Falls charge day tickets. Boat registration R460/yr (R230 after 1 Jun) at Midmar, Wagendrift | 2026-11-29 | [EKZNW tariff 2025/26 (3rd-party copy)](https://drakensberghikes.com/images/downloads/EKZNW_2025_2026.pdf); [The Witness](https://witness.co.za/news/kzn/2026/07/17/analysis-winter-conditions-bring-opportunities-for-midlands-anglers/); [Pathfinda Highmoor](https://pathfinda.com/af/ukhahlamba-drakensberg-park/highmoor-nature-reserve); [KZN Wildlife Lotheni](https://kznwildlife.com/ecotourism-home/item/lotheni-nature-reserve.html); [The Mission](https://themissionflymag.com/fishing-permits-and-licenses/) | **expired**, conflict (Highmoor dates), conf:medium |
| za_kzn_kosi | ZA/KZN park:Kosi Bay (iSimangaliso / Maputaland Marine Reserve) | — | DFFE permit, from the Post Office or Manguzi Post Office (not the Kosi office) | Post Office. Boats: Sheltered Waters Skipper's Ticket, launch register, SAMSA rules. 4x4 access to Kosi Mouth, Bhanga Nek, Black Rock by permit at reception | Overnight fishing R240 (min 2 people, by arrangement; expired EKZNW tariff). Bait licence for sand prawns, 50/day | — | DFFE limits (east-shore kob row) | Spearfishing banned in the lake system incl. Kosi Mouth. Boat angling on the lake only, own boat. Shore angling only from the campsite. **No fishing in the Marine Sanctuary between Beacon 8 and Beacon 9.** Tag and release encouraged. Do not visit traditional fish traps without community consent | Ezemvelo Rhino Club card not accepted by iSimangaliso for angling (Sep 2023). Reception +27 (0)35 592 0236; gates 06:00–18:00 | 2026-11-29 | [KZN Wildlife Kosi Bay](https://kznwildlife.com/ecotourism-home/item/kosi-bay.html); [EKZNW tariff](https://drakensberghikes.com/images/downloads/EKZNW_2025_2026.pdf); [Zululand Observer 2023](https://citizen.co.za/zululand-observer/news-headlines/local-news/2023/09/26/anglers-decry-isimangaliso-decision-over-ezemvelo-rhino-card) | expired (fee), conf:high (rules) |
| za_kzn_other | ZA/KZN other Ezemvelo fees | Ezemvelo | — | At reserve | Overnight fishing R140 Chelmsford, R110 Umlalazi (2025/26) | — | — | — | — | 2026-11-29 | [EKZNW tariff](https://drakensberghikes.com/images/downloads/EKZNW_2025_2026.pdf) | expired |
| za_mp_mtpa | ZA/MP | MTPA (Mpumalanga Nature Conservation Act 10 of 1998) | — | At MTPA reserves | Tariff from 1 Nov 2023, "adjusted annually" (`validTo:'2024-10-31'`): Sterkspruit NR "Day Fisherman" R40/person; boat launching R180/boat at all MTPA dams; Loskop R180 listed "per person" (inconsistent); slaughter trout R39/kg. **No angler licence line** | unknown | unknown | unknown | Since Mar 2022 MTPA issues monthly (not annual) trout permits to producers and stocked venues; venues may not apply more than a month ahead | 2026-11-29 | [MTPA tariffs 2023-24 (3rd-party copy)](https://www.citizen.co.za/lowvelder/wp-content/uploads/sites/44/2023/11/MTPA-General-Schedule-of-Tariffs-2023-2024-31-10-2023-_-approved.pdf); [Daily Maverick 2022](https://www.dailymaverick.co.za/article/2022-05-02-mpumalangas-new-trout-permit-policy-spawns-huge-obstacles/); [lawlibrary](https://lawlibrary.org.za/akn/za-mp/act/on/1999/2) | **expired**, old, conflict, conf:low |
| za_mp_private | ZA/MP private venues (Dullstroom, Lydenburg) | Venue | — | Laverpa: book at the Mavungana centre; key against a cash deposit. Highland Run: estate. Dullstroom Dam NR sells temporary licences | Laverpa R390 pp, 07:00–17:00 (undated). Highland Run R75 road levy | Bird of Prey trophy dam closes end Sep, reopens Jun | Highland Run 6-fish bag. Elandskloof Trout Farm 2-fish bag | Laverpa C&R only, 10 rods/day. Highland Run fly rods only, C&R encouraged, beats of 4–5 rods. Elandskloof promotes C&R | — | 2026-11-29 | [Mavungana Laverpa](https://flyfishing.co.za/pages/laverpa-car); [SA-Venues Highland Run](https://www.sa-venues.com/visit/highlandrun); [BaitYourHook Elandskloof](https://www.baityourhook.com/listing/1551); [Lekkeslaap](https://www.lekkeslaap.co.za/attractions/dullstroom-dam-nature-reserve); [FOSAF Mpumalanga](https://www.fosaf.org.za/report-mpumalanga.php) | unverified (Laverpa price undated), aggregator (Elandskloof) |
| za_ec_wta | ZA/EC club:WTA (Rhodes: Bell, Bokspruit, Riflespruit, Sterkspruit, Kraai) | WTA (provincial licence body unknown; aggregator names ECPTA) | — | One-day permit from the Rhodes Info Centre (Muller Street; cell/WhatsApp 061 586 8671 or 045 971 9003). Show the permit on the dashboard. Catch return required. What3Words point per beat. [WTA guidelines](https://www.wildtrout.co.za/index.php/wta-home/guidelines-for-arranging-fishing-on-wta-waters) | not found | **Open all year since 2011**, except the Willow Stream (Balloch) brown-trout section, closed Jun–Aug. Beats harmed by winter fishing can be closed | — | Mostly C&R | Strict FMD precautions (Nov 2026; §17) | 2026-11-29 | [WTA winter fishing](https://wildtrout.co.za/index.php/wta-home/winter-fishing); [FOSAF NE Cape](https://fosaf.co.za/report-north-east-cape.php); [FlyLoops](https://flyloops.net/articles/fly-fishing-places/the-complete-guide-to-fly-fishing-in-south-africa) | conf:high (WTA), aggregator (ECPTA) |
| za_ec_ne_cape_clubs | ZA/EC club:Barkly East Angling Society, Maclear FFC | Clubs | — | Barkly East tickets from Andrew Clark (084 516 6471); Maclear day tickets from Dean Naude (063 469 7264) | Barkly East club ticket R150 (FOSAF, 13 Nov 2026) | — | — | — | Vehicles disinfected at the Matla Energy fuel station (FMD) | 2026-11-29 | [FOSAF NE Cape](https://fosaf.co.za/report-north-east-cape.php) | conf:medium |
| za_ec_karnmelk | ZA/EC club:Karnmelkspruit FFA (Lady Grey) | Association via riparian owners (Glen Doone, Kantienpoort, Karnmelkspruit River Resort, Lammergeier Highlands Reserve, Lupela Lodge; Majuba for the Kraai) | — | Permit from the owner; stay on your beat | not found | — | 1–2 fish for the table at times; fish of 1.5 lb and over must go back | Fly tackle only, barbless, C&R; no pets | — | 2026-11-29 | [ladygrey.co.za](https://www.ladygrey.co.za/?p=1788) | unverified, conf:medium |
| za_fs | ZA/FS | Free State licence exists (8,256 sold 2013; 7,710 in 2014). Issuer name and fee not found. Vaal: Gauteng or Free State licence by bank (aggregator) | — | not found | not found | not found | not found | Vaal access: private landowners only | Sterkfontein, Ash River: venue/operator rules | 2026-11-29 | [Water SA 2017](https://watersa.net/article/download/10618/16072/65544); [FlyLoops](https://flyloops.net/articles/species/yellowfish-on-the-fly-the-complete-guide) | old, aggregator, nodata |
| za_gp, za_lp, za_nc, za_nw | ZA/GP, LP, NC, NW | Not found. Aggregator names Gauteng DARD and Limpopo LEDET | — | not found | not found | not found | not found | — | — | 2026-11-29 | [FlyLoops](https://flyloops.net/articles/fly-fishing-places/the-complete-guide-to-fly-fishing-in-south-africa) | aggregator, nodata |
| za_sanparks | ZA park:SANParks | SANParks | SANParks (MPAs) | Permits at Addo Elephant, Agulhas, Bontebok, \|Ai-\|Ais/Richtersveld and West Coast NPs (The Mission also names Mokala) | not published | not published | not published | not published | Tsitsikamma MPA: 20% of coastline rezoned for local Tsitsikamma residents only | 2026-11-29 | [SANParks fishing](https://www.sanparks.org/travel/plan/what-to-do/activities/fishing); [The Mission](https://themissionflymag.com/fishing-permits-and-licenses/) | nodata (fees), conf:medium |

Venue and club waters whose rules sit on the water record (E3) rather than here: Kamberg, Highmoor, Lotheni, Giant's Castle (link to `za_kzn_ezemvelo`); CPS streams (`za_wc_cps`); WTA beats (`za_ec_wta`); Laverpa, Highland Run, Elandskloof (`za_mp_private`); Kosi Bay (`za_kzn_kosi`).

### 16.1e Other countries

| id | jurisdiction | FW issuer | marine issuer | how to buy + link | cost (date) | closed seasons | bag / size | C&R / fly / barbless | protected-area layer | lastVerified | source | flags |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ls_national | LS | Issuer unknown (aggregator: Ministry of Forestry). Legal basis Fresh-water Fish Regulations No. 112 of 1951 | — | Lodges (Motebong sells the licence) | Motebong (undated): M50/month, M200/year, valid rivers and dams nationwide. Aggregators: LSL 50–100; LSL 50–240/day site-specific | Motebong: river trout closed May–Aug; river yellowfish closed Nov–Jan; dams open. Aggregators: trout closed 1 May–31 Aug, or Jun–Aug. **Conflicts with Makhangoa selling yellowfish 15 Nov–10 Mar** | Motebong: 4 fish/day on dams. Aggregator: 5–10/day | Aggregator: fly only on most rivers, barbless | Chief's permission in remote areas (aggregator) | 2026-11-29 | [Motebong](https://motebong.com/news/licensed-fishing); [LEAP 1951 regs](https://leap.unep.org/en/countries/ls/national-legislation/fresh-water-fish-regulations-no-112-1951); [FWG Lesotho](https://www.fishingworldguide.com/en/lesotho) | conflict, old, unverified, aggregator, conf:low |
| ls_bokong | LS Bokong (Makhangoa Community Camp) | Camp (Fishery Management Plan) | — | Package only; licence and community levies included | in package (§18) | Yellowfish 15 Nov 2026–10 Mar 2027; autumn trout 10 Mar–1 May 2027; same pattern 2027/28 (yellowfish from 20 Nov 2027) | — | Fly only, strict C&R, beat rotation; exclusive access | — | 2026-11-29 | [Aardvark McLeod](https://www.aardvarkmcleod.com/lesotho-makhangoa-community-camp-availability/); [Aardvark](https://aardvarkmcleod.com/lesotho-makangoa-yellowfish-fishing) | conf:medium |
| ls_katse | LS Katse Dam | LHDA (LHWP (Reservoirs) Fishing Regulations) | — | LHDA office | M100 for two weeks, M200 for a month (Apr 2025 report) | — | 4 fish per household per day; nets restricted; commercial fishing prohibited | — | Article covers local subsistence fishers; not confirmed for visiting anglers | 2026-11-29 | [GroundUp/EWN 2025](https://www.ewn.co.za/2025/04/22/fight-over-fish-in-lesotho-s-katse-dam) | unverified, conf:low |
| na_inland | NA inland | MFMR (Inland Fisheries Resources Act 1 of 2003; GN 118/2003, amended GN 12/2004, GN 80/2006) | — | Any MFMR office; online not found. Carry the licence while fishing | Monthly licence N$14.20 (Namibians, permanent residents), N$28.40 (others) [2004]. Charter boat N$50/yr; competition N$200 | **Zambezi and Chobe 1 Dec–28 Feb** (GG 15 Dec 2016, Notices 296–298); Kavango not included. Other seasons by signs of the traditional authority or regional council | 10 fish/day any species, max **2 tigerfish**; tigerfish min **30 cm** | Max 2 rods, 2 hooks per line. Monofilament nets banned | Kasaya Channel Fisheries Reserve (Impalila Conservancy): C&R angling, no netting, daily conservancy fee (amount unknown) | 2026-11-29 | [LAC regs](https://www.lac.org.na/laws/annoREG/Inland%20Fisheries%20Resources%20Act%201%20of%202003-Regulations%202003-118.pdf); [NACSO 2017](https://nacso.org.na/news/2017/01/government-gazette-review-on-inland-fisheries); [NamibLII consolidated 2017](https://namiblii.org/akn/na/act/gn/2003/118/eng@2017-11-15/source) | old, conf:medium-high |
| na_marine | NA marine | — | MFMR (Marine Resources Act 27 of 2000; GN 241 of 2001) | MFMR (+264-61-205 3911, MFMRenquiries@mfmr.gov.na); guided trips include permits. Link [MFMR angling](https://mfmr.gov.na/angling); show no fee until re-verified | 2017: N$50/day or N$1,500/person/month (was N$14/month); permits for 1 month or 1 year (2024) | Kob: no harvest Jan–Mar in the Pelican Point area (22°53.934′S to beacon SV1 at 23°19.216′S, out to 2 nm) | Blacktail, galjoen, kob, west coast steenbras 10 combined; shark 1; snoek 20. Min: kob 40 cm, steenbras 40 cm, galjoen 30 cm, blacktail 25 cm. Max 2 kob over 70 cm and 2 steenbras over 65 cm a day. 2017: 10 fish/day | Shore anglers may keep 1 shark/day; great white protected | Swakopmund GN 337/2024: angling only at Mile 4, Northern Beach Area, Mole Head–Jetty and the jetty's north side; not from the Mole or bathing areas; fine up to N$1,000 and/or 2 years | 2026-11-29 | [Windhoek Express, 22 Oct 2024](https://we.com.na/rep-agrimonitor/lets-go-fishing-but-know-the-rules2024-10-22137201); [Namibian Sun 2017](https://namibiansun.com/news/daily-fishing-permits-available); [LAC GN 337/2024](https://www.lac.org.na/laws/2024/8397.pdf); [The Namibian](https://www.namibian.com.na/guardians-of-the-deep-namibias-sharks-and-rays/) | old (fee), conf:medium |
| bw_dwnp | BW | DWNP (Fish Protection Regulations 2016, SI 16 of 2016) | — | Any DWNP office; ~2 hours; **no online**. Age 18+; Omang or passport; lodge letter for lodge waters; Water Utilities Corporation permit for dams. dwnp@gov.bw, +267 3971405. [gov.bw](https://www.gov.bw/index.php/tourism/recreational-fishing-licence?page=0) | Schedule 2 (amount not found) | **Open 1 Mar–31 Dec; fishing 1 Jan–end Feb is an offence** (reg. 12) | not found | **Statutory C&R** (reg. 16(4)(a)); single rod, line or hook (16(4)(b)) | Regulations do not apply inside game reserves and national parks (reg. 3) or private waters (16(3)) | 2026-11-29 | [Botswana Laws](https://botswanalaws.com/consolidated-statutes/subsidiary-legislation/fish-protection-subsidiary-legislation); [LEAP SI 16/2016](https://leap.unep.org/en/countries/bw/national-legislation/fish-protection-regulations-2016-si-no-16-2016) | conf:high (rules), nodata (fee) |
| zm_national | ZM | Ministry of Fisheries and Livestock (fees: SI 59/2008, SI 17/2023; SI 7/2026 subject unchecked) | — | not found (aggregator: Dept of Fisheries or lodges, no online) | Aggregator: ZMW 50–100 | **Ban 1 Dec–28 Feb** on major rivers, lakes and swamps incl. Zambezi, Kafue, Chambishi, Lunga, Luapula: "all kinds of fishing activities" (confirmed 2024/25). Sport-angling exemption not stated, so gate as closed. Lake Tanganyika has its own annual ban (dates unknown) | not found | Zambia Tourism: angling strictly C&R; season 1 Mar–30 Nov | DNPW park angling K42/person/day (citizens, residents), US$30 (non-residents). Park entry Lower Zambezi K55.60 / US$20 (residents, SADC) / US$25 (international); Kafue K44.80 / US$15 / US$20 (2025, non-government portal) | 2026-11-29 | [Zambia Monitor, 3 Dec 2024](https://www.zambiamonitor.com/zambia-enforces-annual-fishing-ban-to-protect-aquatic-resources/); [Zambia Tourism](https://www.zambiatourism.com/holidays/fishing/); [zambiatourism.com fees](https://www.zambiatourism.com/park-entry-fees/); [LEAP SI 17/2023](https://leap.unep.org/en/countries/zm/national-legislation/fisheries-fisheries-licence-fees-amendment-regulations-2023-si-17); [ZambiaLII SI 7/2026](https://media.zambialii.org/media/legislation/45822/source_file/0ee2dd105ea0aa5d/zm-act-si-2026-7-publication-document.pdf) | unverified (fees), aggregator, conf:medium |
| zw_zimparks | ZW | ZimParks (Tariff of Fees By-laws 2019 exist, not read); Binga/Nyaminyami RDCs may issue Kariba permits (aggregator) | — | ZimParks offices and gates | 2023 rates (no validity dates): Ume/Sanyati fishing included in conservation fee US$15 (Zimbabwean) / US$20 (SADC) / US$25 (international) per day; public fishing at ZimParks Gardens US$5/person/day. Aggregator 2026: day rod US$10–20, Kariba conservation US$10/day | No official closed season found; aggregator: tigerfishing year-round | Aggregator: 5 fish/day; 2 rods, 3 hooks each; wire traces for tigerfish | Vundu protected, C&R only; most Zambezi/Kariba sport fishing C&R (2019) | VAT applied to Victoria Falls entry fees (Feb 2026, title only) | 2026-11-29 | [ZimParks 2023 rates](https://www.zimparks.org.zw/wp-content/uploads/2024/04/2023-ZIMPARKS-RATES-1.pdf); [FWG Zimbabwe](https://www.fishingworldguide.com/en/blog/fishing-in-zimbabwe); [Wild Zambezi 2019](https://www.wildzambezi.com/articles/2019/09/06/fishing-the-zambezi-where-to-catch-the-action); [ATTA](https://atta.travel/resource/zimparks-lifts-victoria-falls-entry-fees-as-vat-takes-effect.html) | old, aggregator, conf:low-medium |
| zw_nyanga | ZW Nyanga NP | ZimParks | — | Park entry | Entry includes a fishing licence for open waters; Lake Gulliver and Purdon Dam need a separate **US$20** licence (undated) | **Conflict:** "November to end of May" (undated) vs closed 1 Jul, reopen 1 Oct (2017) | — | — | Browns and brook trout only in Gulliver and Purdon | 2026-11-29 | [zimfieldguide](https://zimfieldguide.com/manicaland/nyanga-national-park); [Manica Post 2017](https://www.manicapost.co.zw/?p=41757) | conflict, old, conf:low |
| mw_national | MW | Dept of Fisheries (aggregator also names the Angling Society of Malawi) | — | not found | Aggregator: ~MWK 45,000/yr; 30-day MWK 18,000–25,000; trout MWK 10,000–15,000/week | **Lake Malawi 1 Nov–31 Dec** for small-scale fisheries (hook-and-line exemption not stated). Mbenje Island: 4-month customary ban | not found | Aggregator: Nyika highland trout fly-only, single hook | DNPW permits (Lake Malawi NP, Nyika) not found | 2026-11-29 | [Africanews, 24 Dec 2025](https://www.africanews.com/2025/12/24/lake-malawis-mbenje-island-protects-vital-fish-stocks-with-annual-fishing-ban/); [FWG Malawi](https://www.fishingworldguide.com/en/blog/fishing-in-malawi) | aggregator, conf:low |
| mz_maputo_np | MZ park:Maputo NP (incl. Ponta do Ouro Partial Marine Reserve) | Park (Decreto 82/2021, 15 Oct 2021) | Park | At the park. [Rates](https://parquemaputo.gov.mz/en/the-park/rates-and-fees) | Surface fishing, nationals and foreign residents / foreigners: daily 400 / 1,600 MT; weekly 800 / 3,300 MT; monthly 1,200 / 4,900 MT; annual 1,600 MT / not listed. Spearfishing daily 500 / 1,600 MT. Capture Pass 1,000 MT. Entry/day 400 (nationals), 600 (SADC), 900 (others) MT. Page modified 4 Aug 2026 | — | — | — | — | 2026-11-29 | [PNM](https://parquemaputo.gov.mz/en/the-park/rates-and-fees) | conf:high |
| mz_bazaruto | MZ park:Bazaruto Archipelago NP | Park | Park | Via operator or park | Sport Fishing Tax per person per month (amount not shown). FishBazaruto: National Park Reserve Fee USD 15/person/stay (2024); park fishing licences excluded from its price | — | — | "Total Protection" zones (red markers): no fishing or harvesting | Entry, boat and dive taxes also charged | 2026-11-29 | [African Parks](https://www.africanparks.org/node/940); [FishBazaruto 2024 PDF](https://thesardine.co.za/wp-content/uploads/2024/01/FishBazaruto.com-2024-Packages-SADEC.pdf) | nodata (tax), conf:medium |
| mz_national | MZ national | not found | not found (likely Ministry of the Sea / ADNAP; unverified) | not found | not found | not found | not found | — | — | 2026-11-29 | — | nodata |
| sz_national | SZ | not found | — | — | — | — | — | — | ENTC (Malolotja), Big Game Parks: not found | 2026-11-29 | [BaitYourHook](https://www.baityourhook.com/fishing-in-eswatini) | aggregator, nodata |
| ke_county | KE outside parks | County governments (Recreational Fisheries Regulations, LN 127 of 2024: licence, vessel registration, sport fishing clubs) | same | County fisheries offices. KFFC rivers: Murang'a County licence (members' subscription covers it; Camp Headman can arrange for non-members for a small fee) | Amount not in the regulation abstract. Naivasha county licence about US$10 (undated blog). Aggregator (KeFS via eCitizen: KES 1,000/2,000 daily, 30,000/60,000 annual) looks wrong; do not show | not found | not found | — | Lake Turkana: sport fisherman's licence under 1976 regs, rod and line only | 2026-11-29 | [LEAP LN 127/2024](https://leap.unep.org/en/countries/ke/national-legislation/fisheries-management-and-development-recreational-fisheries-0); [KFFC](https://kenyaflyfishersclub.com/membership/); [intoflyfishing](https://intoflyfishing.com/fly-fishing-kenya/); [FAOLEX ken1756](https://faolex.fao.org/docs/pdf/ken1756.pdf) | nodata (fee), aggregator, old, conf:medium |
| ke_kws | KE park:KWS (Aberdare, Mt Kenya, MPAs) | KWS | KWS (MPAs) | At the park | **Sport fishing per line:** KSh 1,500 (EA citizens, residents), US$15 (African citizens, non-residents) (KWS Conservation Fee, Oct 2025). Adult entry/day: Aberdare KSh 800 / KSh 1,100 / US$70 (non-resident) / US$40 (African citizen); Mt Kenya same but US$30 for African citizens. MPA sport-fishing boat anchoring KSh 5,000 / 7,000 / 12,000 per month by boat length (LN 160/2025) | not found | not found | — | Per-line fee conflicts with a reading of LN 160/2025 that lists no angling fee; keep both, show the Oct 2025 schedule figure with a conflict pill | 2026-11-29 | [KWS Conservation Fee Oct 2025](https://www.kws.go.ke/sites/default/files/2025-09/KWS%20Conservation%20Fee%20October%20%202025.pdf); [KWS LN 160/2025](https://kws.go.ke/sites/default/files/2025-09/The%20Wildlife%20Conservation%20and%20Management%20%28Access%2C%20Entry%20and%20Conservation%29%20%28Fees%29%20Regulations%202025%20%28Legal%20Notice%20No.%20160%20of%202025%29.pdf) | conflict, conf:medium |
| ug_uwa | UG park:UWA | UWA | — | Park / UWA. [UWA](https://ugandawildlife.org/news/changes-in-uwa-fees-for-tourism-services/) | Tariff Jul 2024–Jun 2026 (`validTo:'2026-06-30'`): Murchison Falls US$50/1 day, US$150/4 days, US$300/yr (MFNP only; EAC citizens and work-permit residents). Lake Mburo and Queen Elizabeth US$15/1 day, US$25/4 days. EAC citizens UGX 20,000/day, UGX 60,000/4 days. Excludes park entry. Same QENP doc also lists US$20 (FNR) / US$15 (FR) | not found | not found | not found | "Tariff fees are subject to change without prior notice" | 2026-11-29 | [UWA tariff 2024–26 (3rd-party copy)](https://kabiza.com/wp-content/uploads/2025/02/uwa-Tariff-July-2024-June-2026.pdf); [UWA 2022–24](https://ugandawildlife.org/wp-content/uploads/2024/05/UWA-Conservation-Tariff-2022-to-2024.pdf) | **expired**, conflict (QENP), conf:high |
| tz_national | TZ | not found (GN 308/2009 and GN 468/2018 checked; 2018 covers export/import fees only) | Marine Parks and Reserves (User Fees) (Amendment) Regs 2021 (GN 496B) exist, not read | not found | not found | Lake Tanganyika annual ban implemented (dates unknown) | not found | — | TANAPA, TAWA, WMA fees not found | 2026-11-29 | [FAOLEX tan215481](https://faolex.fao.org/docs/pdf/tan215481.pdf); [Marine Parks TZ](https://www.marineparks.go.tz/uploads/documents/sw-1684767301-GN%20-%20496B%20THE%20MARINE%20PARKS%20AND%20RESERVES%20(USER%20FEES)%20(AMENDEMENT)%202021.pdf); [Daily Maverick/ISS 2025](https://www.dailymaverick.co.za/article/2025-08-07-overfishing-forces-zambias-third-lake-tanganyika-fishing-ban) | nodata, old |
| tz_kili | TZ Kilimanjaro foothills | Guide's licence (single licence holder, outside the park) | — | Guided only | not found | Fishing banned most of last century; reopened 2021 | — | Barbless, release | **No fishing inside the national park** | 2026-11-29 | [Captain Experiences, 31 Jul 2023](https://captainexperiences.com/blog/part-5-fishing-for-rainbow-trout-in-the-shadow-of-kili) | unverified |
| et_bale | ET Bale Mountains NP | EWCA / park (no official source) | — | Park-arranged guide | Aggregator: EWCA permit ~ETB 1,200 plus 30-day licence ETB 2,500–4,000 | not found | **No fish may be kept in the NP**; fines from ETB 1,000 (2019) | C&R mandatory in the park | — | 2026-11-29 | [Long Live the Sar, 2019](https://longlivethesar.blogspot.com/2019/03/fishing-in-bale-mountains.html); [FWG Ethiopia](https://www.fishingworldguide.com/en/blog/fishing-in-ethiopia) | old, aggregator, conf:low |
| sc_national | SC | — | Seychelles Fisheries Authority (SFA Act 2024; Fisheries and Aquaculture Act No. 3 of 2025; recreational provisions not reviewed) | Via operator package | **No recreational licensing scheme** (May 2024; framework planned for end-2024) | Operators close southern atolls in the SE trades | — | Strict C&R at Cosmoledo, Astove, Farquhar, Providence, Amirantes, Platte (BTT, Aug 2024) | IDC angler caps: Alphonse 12, Farquhar 10, Cosmoledo 8, Astove 4 (2024), with rotating lagoon sectors. Aardvark lists Astove 6 and Cosmoledo 12. SI 14 of 2026 (Restricted Fishing Zones) bans tuna-licensed, industrial and foreign vessels in 9 zones; silent on recreational fishing. Marine Spatial Plan Regs 2025 (SI 18/2025) exist | 2026-11-29 | [SNA, 6 May 2024](https://m.seychellesnewsagency.com/view_news.php?id=20383); [SFA Act 2024](https://www.gazette.sc/sites/default/files/2024-07/Act%207%20-%202024%20-%20Seychelles%20Fisheries%20Authority%20Act%202024.pdf); [LEAP Act 3/2025](https://leap.unep.org/en/countries/sc/national-legislation/fisheries-and-aquaculture-act-no-3-2025); [SI 14/2026](https://www.gazette.sc/sites/default/files/2026-03/SI%2014%202026%20-%20Fisheries%20and%20Aquaculture%20%28Designation%20of%20Restricted%20Fishing%20Zones%29%20Regulations%202026.pdf); [BTT](https://bonefishtarpontrust.org/blog/2024-08-20-blue-safari-seychelles-renews-support-of-bonefish-tarpon-trust-as-gold-partner) | conflict (caps), unverified (post-2025 law), conf:medium |
| sc_conservation_fee | SC Blue Safari atolls | — | Operator | In package | Compulsory conservation donation **USD 210/week (USD 30/night)** to the Alphonse Foundation and Island Conservation Society. Farquhar sheet (May 2025): USD 30/person/night to the Alphonse Foundation, children 0–17 exempt. Older Farquhar sheet (2022): US$175/week (US$25/day) to ICS; 15% VAT | — | — | — | — | 2026-11-29 | [Blue Safari](https://bluesafariflyfishing.com/experience/); [Farquhar sheet 2025](https://alphonsefishingco.com/wp-content/uploads/2025/05/Farquhar-Fishing-Fact-Sheet.pdf); [Farquhar sheet 2022](https://alphonsefishingco.com/wp-content/uploads/2022/11/Farquhar-FISHING-Fact-Sheet.pdf) | conflict (recipient), conf:high |
| mu_st_brandon | MU St Brandon | — | not found | Via operator | not found | — | — | No formal C&R policy stated (2023) | — | 2026-11-29 | [FlyCastaway](https://www.flycastaway.com/fly-fishing-for-bonefish-in-seychelles-and-st-brandons-atoll/) | nodata |
| ma_anef | MA inland | ANEF (annual arrêté; Decree 2.23.968 reported 18 May 2026: commercial, recreational and under-18 educational licences, issued per season; concessions 3 or 5 years by tender) | — | Eaux et Forêts offices or online (unverified commercial page); day pass via hotel, tourist office or City Hall in Azrou or Ifrane (unverified) | Current fees not found. 2017–18 (old): annual 600 DH (15+) / 80 (under 15); daily 80 (residents) / 200 (non-resident foreigners); permit water 150/day; No-Kill permit 50 | 2026–27 season opened **8 Mar 2026** (2025–26 trout opened 23 Feb 2025). Lakes and reservoirs open to non-trout species from 10 May (2025–26). 2017–18: Group 1 salmonid waters 12 Mar–1 Oct, Fri–Sun and holidays only (unconfirmed for 2026). Permanent reserves (2017–18): Oued Zaouia d'Ifrane with Oued Zaghroun; Lac d'Isli | 2025–26: max **8 trout, each over 24 cm**. 2017–18: 20 fish combined (max 8 trout, 2 pike, 10 black bass, 2 zander); black bass 25 cm, pike 55 cm, zander 30 cm, perch 20 cm | **56 No-Kill stretches** (51 + 5 new, 2026–27); list not obtained. 2017–18: Amghass III fly only, barbless, No Kill; waders only for fly fishers; live bait and salmonid flesh banned. Black bass compulsory release at Moulay Abdallah, Youssef Ben Tachfine, Ahl Souss, Igouzoulene, Sidi Abderrahmane, Oued Massa (2017–18) | Dades trout (*Salmo multipunctata*, CR): conservation only | 2026-11-29 | [Hespress, 7 Mar 2026](https://fr.hespress.com/465056-peche-continentale-ouverture-officielle-de-la-saison-2026-2027-dimanche-8-mars.html); [Maroc.ma](https://www.maroc.ma/fr/actualites/peche-continentale-ouverture-officielle-de-la-saison-2026-2027); [Aujourd'hui le Maroc](https://aujourdhui.ma/societe/ouverture-de-la-peche-a-la-truite-pour-la-saison-2025-2026); [Le Matin](https://lematin.ma/economie/lacs-barrages-oueds-le-maroc-reforme-la-peche-en-eaux-continentales/346409/amp); [FAOLEX 2017-18](https://faolex.fao.org/docs/pdf/Mor179485.pdf) | old (fees, structure), unverified, conf:medium |
| eh_dakhla | EH/MA Dakhla | — | Délégation des Pêches Maritimes, Dakhla (Law 15-12, cited inconsistently) | Confirm with the Délégation | Fly day about 1,200 MAD/person (operator price, not a fee) | — | — | — | Shore on foot: no licence. Charter guests: covered by operator. Own or rented boat: recreational licence | 2026-11-29 | [FWG Western Sahara](https://www.fishingworldguide.com/en/blog/fishing-in-western-sahara) | aggregator, conf:low |
| eg_nasser | EG Lake Nasser | Issuer unknown | — | Via operator; passport copies 14 days ahead | About €50, usually in packages | **None** | — | C&R (guides may keep small fish to eat) | — | 2026-11-29 | [Memphis Tours](https://www.memphistours.com/egypt/lake-nasser-fishing) | unverified, conf:low |
| eg_red_sea | EG Red Sea | — | not found | — | — | — | — | Shark fishing prohibited. Fishing forbidden in the Sharm El-Sheikh reserve; many areas are marine parks | Boat licence needed; shore licence disputed | 2026-11-29 | [FishingBooker Egypt](https://fishingbooker.com/blog/?p=55706) | conflict, aggregator |
| ga_national | GA | Licensed operators only (arrêté 013/MAEPA 2019 not read) | same | In lodge package; gear declared on arrival | Sette Cama: park fees excluded. Port-Gentil: park fees and licence included | No general closed season | — | **Tarpon C&R mandatory** in national parks | Fishing mainly in Loango/Sette Cama buffer zones. Ndogo Lagoon management plan (2008) not read | 2026-11-29 | [FWG Gabon](https://www.fishingworldguide.com/en/gabon); [FWT Sette Cama](https://farbank.com/products/fly-water-travel-sette-cama); [FWT Port Gentil](https://farbank.com/products/fly-water-travel-port-gentil-tarpon-experience); [LEAP arrêté](https://leap.unep.org/en/countries/ga/national-legislation/arrete-ndeg-013maepasgdgpa-du-08102019-portant-reglementation-de) | aggregator, conf:low |
| ao_operator | AO | — | not found | In the Kwanza Lodge package | in package | — | — | — | — | 2026-11-29 | [Sportquest](https://www.sportquestholidays.com/tour/kwanza-tarpon-lodge-angola) | nodata |
| gw_bijagos | GW Bijagós (UNESCO Biosphere Reserve) | — | Via operators | In package | — | No formal closed season | — | Tarpon C&R mandatory at lodges; dynamite fishing banned | — | 2026-11-29 | [FWG Guinea-Bissau](https://www.fishingworldguide.com/en/guinea-bissau) | aggregator |
| sl_national | SL | — | Director of Fisheries (vessel licence; Fisheries and Aquaculture Regs 2019, reg. 11(1)(a)(iv)) | — | — | Possible one-month closure, usually April | — | — | Shore fishing generally no permit | 2026-11-29 | [FWG Sierra Leone](https://www.fishingworldguide.com/en/blog/fishing-in-sierra-leone) | aggregator |
| sn_national | SN | — | Direction des Pêches Maritimes or charter | Charter | US$10–30 | — | — | — | — | 2026-11-29 | [FWG Senegal](https://www.fishingworldguide.com/en/senegal) | aggregator |
| mr_banc_arguin | MR Banc d'Arguin NP | — | Park | — | — | — | — | Imraguen exclusive fishing access since 1976; motorised boats banned; shark and ray fishing banned 2020 | Not a sport-fishing destination | 2026-11-29 | [IUCN WHO, 11 Oct 2025](https://worldheritageoutlook.iucn.org/node/1036) | conf:medium (inferred exclusion) |
| er_dahlak | ER Dahlak | — | Ministry, Asmara, or authorised Massawa partners | Special permit in advance; not on arrival; often security clearance | — | — | — | — | No tourist licence; naval oversight of foreign vessels | 2026-11-29 | [FWG Eritrea, 10 Jun 2026](https://www.fishingworldguide.com/en/blog/fishing-in-eritrea) | aggregator |
| rw_akagera | RW Akagera NP | Park | — | At park | Permit fee not found | — | Lake Shakani: generally C&R, may keep 1 | — | Permit on top of park entry | 2026-11-29 | [Bujuku Eco Tours](https://bujukuecotours.com/where-to-go-fishing-in-rwanda/) | unverified, nodata (fee) |
| cd_cg_cf | CD, CG, CF | not found | — | Operators arrange "visitor permits" | — | — | — | Chinko Reserve (CF): killing fish prohibited | — | 2026-11-29 | [goliathtigerfishing.com](https://www.goliathtigerfishing.com/expeditions/kinshasa-dcr-congo/); [IGFA 2021](https://igfa.org/2021/05/28/david-and-goliath-an-angling-adventure-beyond-compare/) | nodata |

Countries with no regulation data at all (load one `nodata` row each so the rules card renders the fallback): SS, SD (advisory blocks the card anyway), SO, DJ, KM, RE, YT, LR, GH, CI, DZ, TN, LY, ML and every `not-researched` country in E1.

### 16.2 UI rules for regulation cards

Applies to the Rules panel (B5.15), the country rules card (B4.4) and the region **Rules** and **Permit** chips (B5).

1. **Every card shows, always:** issuer; licence name and price with currency, period and source date; how to buy; season; limits; C&R/gear; legal basis; **Last verified {lastVerified}**; a **Source** link (opens in a new tab); and the footer line **"Confirm with the authority before you fish."** A card with no source URL fails the data test (B12.1).
2. **Pills by flag:**
   - `expired` → amber **Expired** pill and the line "This tariff ran to {validTo}. A newer one was not found." Keep the old figures, greyed.
   - `draft` → **Draft** pill and "Draft gazette figures; may differ in the portal."
   - `conflict` → **Sources differ** pill. Show both values with their sources, side by side. Never pick one silently.
   - `old` → "Source dated {year}" under the figure.
   - `aggregator` or `nodata` (and no official row for the same jurisdiction) → **hide all figures** and show "Rules not yet verified. Contact the local authority or lodge." with the source link still visible.
   - `unverified` → **Unverified** pill.
   - Confidence pill: High / Medium / Low / None from `confidence`.
3. **Closed-season gating.** `gates.isOpen(species, water, month)` reads `season.closedMonths` from every regulation in `water.regulationIds` plus the country row. Any closure wins. If only a `conflict` row closes a month, rate the month `W` and show the **check** chip, not `X`. If the closure dates are unknown (KZN trout rivers), use the Part D month ratings and show "Exact dates not published; confirm with the club or Ezemvelo."
4. **Statutory C&R badges:** Botswana (all waters outside parks), Clanwilliam yellowfish, sawfin, whitefish, largemouth yellowfish (release with care), vundu (ZW), tarpon (GA, GW), Bale NP, Seychelles atolls, CPS streams, Laverpa. Badge text: "Catch and release required" plus the source link.
5. **DFFE permit helper.** On every marine and estuary water, show "Buy your DFFE permit" linking to fishing.dffe.gov.za and "Post Office" as the alternative. Show both price sets with the conflict pill. Add the iPhone download tip. Offer to save a photo or PDF of the permit to the device only (`fg_permits` key, B3); never upload it.
6. **Kob selector** (16.1b UI note) and the **elf/galjoen** closed-season alerts are generated from the table, not hand-written per water.
7. **Lesotho conflict.** On Bokong cards, show the camp's season (yellowfish 15 Nov–10 Mar) as the operating calendar, and under Rules show the Motebong river closures with the conflict pill and "The camp holds a Fishery Management Plan for the Bokong; ask the camp which rules apply."
8. **Zambia ban.** From 1 Dec to 28 Feb, Zambian Zambezi and Kafue waters show a red **Closed: national fishing ban** banner and no Fish here button. Text: "All kinds of fishing are banned on major rivers including the Zambezi and Kafue from 1 December to 28 February. No sport-angling exemption has been published."
9. **Never** show the aggregator Kenya eCitizen fees, the Lesotho aggregator LSL figures or the Klein River "no permit" claim as figures.
10. **REPORT.md:** list every `expired`, `draft`, `conflict` and `nodata` regulation id under "Rules to re-verify", with its source URL.

## 17. Safety and hazards

Load into `src/data/africa/hazards.js` using the Part C `Hazard` shape. `lastVerified: '2026-11-29'` unless stated. `sourceDate` is the date in the "date" column. No area polygons are drawn: `scope.areas` holds the named areas as text, and `scope` also lists the E2 region keys and E3 water ids the hazard attaches to.

Type mapping to Part C `kind`: travel advisory → `advisory`; wildlife → `wildlife`; disease or vaccination → `health`; biosecurity → `biosecurity`; water state → `water`; access or zoning rule → `access`; social or enforcement → `security`.

### 17.1 Travel advisories (UK FCDO unless stated)

| id | country / area (scope) | kind | severity | user-facing text | source | date |
|---|---|---|---|---|---|---|
| hz_sd_fcdo | SD, whole country; region `sd_nubian` | advisory | block | "The UK FCDO advises against all travel to Sudan because of the military conflict (all but essential travel only for the Hala'ib Triangle and Bir Tawil). The US State Department lists Sudan as Level 4: Do Not Travel. Port Sudan airport was hit by drone attacks in May 2025." Do not show the operator line that Port Sudan is "far removed" from the security issues ([Aardvark, Jan 2026](https://aardvarkmcleod.com/destination/nubian-flats-sudan-fishing)) | [FCDO Sudan](https://www.gov.uk/foreign-travel-advice/sudan); [Fly Fisherman 2025](https://www.flyfisherman.com/editorial/chasing-triggerfish-on-the-nubian-flats/368456); [Sportquest](https://www.sportquestholidays.com/destinations/sudan-fishing/) | updated 11 May 2026; current 29 Nov 2026 |
| hz_ss_fcdo | SS, whole country | advisory | block | "The UK FCDO advises against all travel to South Sudan." | [FCDO South Sudan](https://www.gov.uk/foreign-travel-advice/south-sudan) | updated 25 Aug 2026 (Ebola entry information) |
| hz_et_block | ET: all of Amhara (Lake Tana, Bahir Dar); Gambela (Baro River); West, East, Kellem and Horo Gudru Wollega; parts of West and North Shewa; within 10 km of the South Sudan and Kenya borders, including the Lake Turkana shores (lower Omo delta) | advisory | block | "The UK FCDO advises against all travel to {area}." | [FCDO Ethiopia regional risks](https://gov.uk/foreign-travel-advice/ethiopia/regional-risks) | updated 26 Nov 2026 |
| hz_et_warn | ET: East Shewa, West Guji, Guji, East Borena, Arsi | advisory | warn | "The UK FCDO advises against all but essential travel to {area}." On `et_bale` add an info line: "Bale is not named in FCDO warnings; demonstrations have occurred there." | same | 26 Nov 2026 |
| hz_mz_cabo_delgado | MZ: Cabo Delgado; region `mz_north` (Quirimbas, Ibo, Pemba) | advisory | block | "The UK FCDO advises against all travel to Cabo Delgado, except Palma town and the area around Pemba and Afungi, where it advises against all but essential travel. Ibo and the Quirimbas are in Cabo Delgado." (Ibo/Quirimbas placement is the researchers' reading of the province-wide advice) | [FCDO Mozambique](https://www.gov.uk/foreign-travel-advice/mozambique/warnings-and-insurance) | updated 20 Aug 2026; current 15 Nov 2026 |
| hz_mz_nampula_niassa | MZ: Nampula (Memba and Eráti districts only); Niassa (Mecula and Marrupa) | advisory | block | "The UK FCDO advises against all travel to {district}." On Lugenda / Niassa Reserve waters show "Check which district you will travel through." Ilha de Moçambique is not named | same | 20 Aug 2026 |
| hz_ke_fcdo | KE: Mandera, parts of Wajir, most of Garissa, Lamu County except Lamu and Manda islands (all travel); Moyale town and 5 km around it (all but essential). Region `ke_coast` (Lamu waters) | advisory | warn (country); block (named areas) | "The UK FCDO advises against all travel to {area}. Lamu and Manda islands are excepted; check where you will stay and fish." Turkana, Marsabit (Sibiloi, Loyangalani), Baringo and Laikipia are not named | [FCDO Kenya](https://www.gov.uk/foreign-travel-advice/kenya) | updated 6 Nov 2026 |
| hz_cd_fcdo | CD: within 50 km of the CAR border; Haut-Uélé, Ituri, North and South Kivu, Maniema, Tanganyika, Haut-Lomami; Kwamouth territory (Mai-Ndombe) (all travel). N'djili and Kimbanseke districts of Kinshasa, Bangoka airport at Kisangani (drone attacks), the N1 Menkao–Kenge road (all but essential). A summary also lists Kasaï Oriental. Region `congo_basin` | advisory | block (named areas); warn (Kinshasa) | "The UK FCDO advises against travel to parts of DR Congo, including districts of Kinshasa." | [FCDO DRC](https://www.gov.uk/foreign-travel-advice/democratic-republic-of-the-congo); [Time Out summary](https://www.timeout.com/uk/news/uk-do-not-travel-countries-full-list-summer-2026-071526) | updated 8 Oct 2026; current 28 Nov 2026 |
| hz_cf_fcdo | CF: all except Bangui; Chinko Reserve | advisory | block | "The UK FCDO advises against all travel to the Central African Republic except Bangui. Chinko trips are African Parks–sanctioned expeditions only: civil strife, no roads." | [FCDO CAR](https://www.gov.uk/foreign-travel-advice/central-african-republic); [IGFA 2021](https://igfa.org/2021/05/28/david-and-goliath-an-angling-adventure-beyond-compare/) | Jul 2026 summary |
| hz_cg_likouala | CG: within 50 km of the CAR border in Likouala | advisory | warn | "The UK FCDO advises against all travel within 50 km of the CAR border in Likouala." | [Time Out summary](https://www.timeout.com/uk/news/uk-do-not-travel-countries-full-list-summer-2026-071526) | 15 Jul 2026 (secondary summary) |
| hz_cm_fcdo | CM: Bakassi Peninsula; parts of Far-North, North-West (includes Bamenda) and South-West; within 40 km of the CAR, Chad and Nigeria borders | advisory | block | "The UK FCDO advises against all travel to {area}." | same | 15 Jul 2026 (secondary) |
| hz_eg_fcdo | EG: within 20 km of the Libya border; North Sinai. Aswan and Lake Nasser not listed | advisory | info | "FCDO warnings cover the Libya border area and North Sinai, not Aswan or Lake Nasser." | same | 15 Jul 2026 (secondary) |
| hz_eh_berm | EH: east of the Berm (all travel); Dakhla (careful risk assessment). Region `ma_atlantic` (Dakhla waters) | advisory | block (east of Berm); warn (Dakhla) | "The UK FCDO advises against all travel east of the Berm in Western Sahara." | [FWG Western Sahara](https://www.fishingworldguide.com/en/blog/fishing-in-western-sahara) (aggregator; **verify on gov.uk before ship**) | 29 Jun 2026 |
| hz_ml_fcdo | ML, whole country | advisory | block | "The UK FCDO advises against all travel to Mali." | [Time Out summary](https://www.timeout.com/uk/news/uk-do-not-travel-countries-full-list-summer-2026-071526) | 15 Jul 2026 (secondary) |
| hz_ly_fcdo | LY: all except Tripoli, Benghazi, Misrata (all but essential there) | advisory | block | "The UK FCDO advises against all travel to most of Libya." | same | 15 Jul 2026 |
| hz_td_fcdo | TD: northern provinces, Kanem, Lake Chad region, within 30 km of borders | advisory | block | "The UK FCDO advises against all travel to {area}." | same | 15 Jul 2026 |
| hz_ng_fcdo | NG: Borno, Yobe, Adamawa, Gombe, Kaduna, Katsina, Zamfara; riverine areas of Delta, Bayelsa, Rivers, Akwa Ibom and Cross River states | advisory | block | same pattern | same | 15 Jul 2026 |
| hz_dz_fcdo | DZ: within 30 km of the Libya, Mauritania, Mali, Niger and Tunisia borders | advisory | warn | same pattern | same | 15 Jul 2026 |
| hz_tn_fcdo | TN: parts of the west and south | advisory | warn | same pattern | same | 15 Jul 2026 |
| hz_ci_fcdo | CI: within 40 km of the Burkina Faso and Mali borders | advisory | warn | same pattern | same | 15 Jul 2026 |
| hz_not_listed | SN, GM, GN, SL, LR, GH, GA, GQ | advisory | info | "Not on the FCDO against-travel list in the July 2026 summary. Check current advice before you travel." Country card line only; no banner | same | 15 Jul 2026 |
| hz_not_checked | SO, DJ, ER, AO, GW, MR, NE, BF; Gulf of Guinea piracy (NG coast) | advisory | info | "Travel advice for this country was not checked during research. Check [gov.uk](https://www.gov.uk/foreign-travel-advice) before you travel." | — | — |

### 17.2 Wildlife, health, biosecurity, water and access

| id | country / area (scope) | kind | severity | user-facing text | source | date |
|---|---|---|---|---|---|---|
| hz_za_kzn_fmd | ZA `kzn`: `kamberg_nr`, `giants_castle` | biosecurity | warn | "Foot-and-mouth disease: mandatory spray stations on Kamberg Road (Connington Road junction) and near the amaHlubi area on the way to Giant's Castle." (Also D2.11 notification.) | [The Witness](https://witness.co.za/news/kzn/2026/07/17/analysis-winter-conditions-bring-opportunities-for-midlands-anglers/) | 17 Jul 2026 |
| hz_za_ec_fmd | ZA `ec`: `wta_rhodes`, `willow_balloch`, `barkly_club`, `kraai_yellowfish`, `loch_ness_rhodes` | biosecurity | warn | "Strict foot-and-mouth precautions apply on WTA waters. Barkly East: vehicles must be disinfected at the Matla Energy fuel station." | [FOSAF NE Cape](https://fosaf.co.za/report-north-east-cape.php) | 13 Nov 2026 |
| hz_za_langebaan_zones | ZA `langebaan` | access | warn | "Fishing only in the northern controlled zone. No fishing in the restricted zone; the southern sanctuary is closed to all access. Zoning is under review (SANParks 2026–2030 plan)." | [Wikipedia](https://en.wikipedia.org/wiki/Langebaan_Lagoon) (verify with SANParks); [GG 54783](https://www.gov.za/sites/default/files/gcis_document/202606/54783gon7558.pdf) | 5 Jun 2026 |
| hz_za_kosi | ZA `kosi_bay` | access | warn | "No fishing in the Marine Sanctuary between Beacons 8 and 9. Shore angling only from the campsite. 4x4 access to the mouth by permit only. Gill-net pressure is high: nearly 300 nets (about 23 km) were removed in the past year. Please release kingfish (GT)." | [KZN Wildlife Kosi Bay](https://kznwildlife.com/ecotourism-home/item/kosi-bay.html); [Daily Maverick](https://www.dailymaverick.co.za/article/2026-08-17-gill-nets-galore-in-kosi-lakes-despite-illegal-fishing-clampdown/); [ECR](https://www.ecr.co.za/news/sport/big-gt-action-kosi-bay/) | 17 Aug 2026 |
| hz_za_de_mond | ZA `de_mond` | access | info | "No angling 17h00–07h30. Gates 07h30–16h00." | [CapeNature De Mond](https://capenature.co.za/uploads/files/Cape-Nature-De-Mond-V1-08.04.24.pdf) | 8 Apr 2024 |
| hz_za_klein_mouth | ZA `klein_river` | water | info | "The estuary mouth opens and closes naturally (a breach was reported in 2025). Conditions change with the mouth state." | [CapeNature news 2025](https://www.capenature.co.za/news/2025/rivers-watersheds-and-the-klein-estuary-a-2025-natural-breach-event) (headline only) | 2025 |
| hz_za_jozini_croc | ZA `jozini_dam`, `phongolo_below`; SZ `royal_jozini` | wildlife | warn | "Crocodiles are present in the dams." | [BaitYourHook eSwatini](https://www.baityourhook.com/fishing-in-eswatini) (aggregator) | page © 2026 |
| hz_ls_bokong_flood | LS `ls_highlands` | water | warn | "Storms can raise the Bokong about 6 ft overnight; it usually clears to fishable in 12–24 hours. Mountain weather; a high fitness level is needed." | [Fly Fisherman 2019](https://www.flyfisherman.com/editorial/africas-highlands-sight-fishing-in-the-tiny-kingdom-of-lesotho/364179) (old); [Aardvark](https://aardvarkmcleod.com/lesotho-makangoa-yellowfish-fishing) | 2019 |
| hz_ls_katse_social | LS `ls_highlands` (Katse Dam) | security | info | "There are reports of harsh LHDA enforcement against villagers and disputes over fish at Katse Dam (2023)." | [GroundUp/EWN](https://www.ewn.co.za/2025/04/22/fight-over-fish-in-lesotho-s-katse-dam) | 22 Apr 2025 |
| hz_zm_wildlife | ZM all regions | wildlife | warn | "Hippos and crocodiles are in nearly all Zambian waters, so wading is dangerous. Tsetse flies are present; malaria prophylaxis is advised. Boats have no shade: about 6 °C at dawn to 30 °C+ at midday." | [Zambia Tourism](https://www.zambiatourism.com/holidays/fishing/); [Pelagic Gear](https://za.pelagicgear.com/blogs/news/upper-zambezi-tigerfish-2026) | Apr 2026 |
| hz_bw_croc | BW `bw_panhandle`, `bw_chobe` | wildlife | warn | "Crocodiles are a hazard when you release fish." | [Sports Illustrated, Mar 2026](https://www.si.com/onsi/fishing/destinations/a-fly-angler-s-trip-to-the-okavango-river) | Mar 2026 |
| hz_zw_mana | ZW `zw_mana` | wildlife | warn | "National park with crocodiles, hippos and dangerous game. Fish under park rules from the bank or a guided boat." | researchers' inference (no source); keep `unverified` in data and show the Unverified pill | — |
| hz_mw_shire | MW `mw_shire` | wildlife | warn | "Boat fishing only because of crocodiles and hippos. Some pools may be closed by the wildlife authorities." | [FWG Malawi](https://www.fishingworldguide.com/en/blog/fishing-in-malawi) (aggregator) | May 2026 |
| hz_ke_naivasha | KE `ke_rift` (Naivasha) | wildlife | warn | "Large hippo population. Do not walk the shoreline." | [intoflyfishing](https://intoflyfishing.com/fly-fishing-kenya/) | undated |
| hz_ke_highlands | KE `ke_highlands` | wildlife | warn | "Leopard, buffalo, elephant and hyena in the parks; zebra and buffalo on the Nithi. Strong sun at altitude, sub-zero nights. Roads can be impassable after heavy rain; 4x4 needed for the Aberdare moorland streams." | [Getaway 2017](https://getaway.co.za/?p=15360616) (old); [intoflyfishing](https://intoflyfishing.com/fly-fishing-kenya/) | 2017; undated |
| hz_tz_kilombero | TZ `tz_kilombero` | wildlife | warn | "Hippo, Nile crocodile, buffalo and elephant. Fishing is from boats; wading is uncommon and not recommended. The Rapids hike on the upper Mnyera is done with an armed game scout." | [Fly Water Travel, 4 Feb 2025](https://farbank.com/blogs/fly-water-travel/tanzania-destination-report-a-tarpon-a-tiger-and-a-bag-of-knives); [Yellow Dog](https://www.yellowdogflyfishing.com/destinations/african-waters-tigerfishing/) | Feb 2025 |
| hz_tz_nyerere | TZ `tz_nyerere` | health | info | "Malaria area." | [Aardvark Lake Nyerere](https://www.aardvarkmcleod.com/destination/tanzania-lake-nyerere/) | — |
| hz_rw_akagera | RW (country card) | wildlife | info | "Choose spots away from hippos and crocodiles at Lake Ihema." | [Bujuku Eco Tours](https://bujukuecotours.com/where-to-go-fishing-in-rwanda/) | — |
| hz_et_rift | ET `et_rift` | wildlife | warn | "Crocodile, hippo and malaria hazards on Lakes Chamo and Abaya." | [FWG Ethiopia](https://www.fishingworldguide.com/en/blog/fishing-in-ethiopia) (aggregator) | May 2026 |
| hz_eg_nasser_croc | EG `eg_nasser` | wildlife | info | "Nile crocodiles are present on Lake Nasser." | [Memphis Tours](https://www.memphistours.com/egypt/lake-nasser-fishing) | © 2026 |
| hz_ga_sette_cama | GA `ga_loango` | health | warn | "Yellow fever vaccine at least 14 days before entry; antimalarials. The trip requires Global Rescue membership, and medical clearance for anglers 65+. Night surf wading with bull sharks; night boat runs without modern navigation; lightning; about 150 in of rain a year; snakes, elephants and hippos; limited cell service." | [FWT Sette Cama](https://farbank.com/products/fly-water-travel-sette-cama) | 2026/27 page |
| hz_congo_expedition | CD/CG `congo_basin` | health | warn | "Yellow fever vaccination is mandatory. The DRC visa needs proof of US$1,500 for repatriation. Camps are basic tents. Biting flies, river blindness, dangerous roads, log jams and storms have been reported." | [goliathtigerfishing.com](https://www.goliathtigerfishing.com/expeditions/kinshasa-dcr-congo/); [The Mission 2014](https://themissionflymag.com/a-goliath-african-pygmies-and-an-arm-full-of-rods/) (old) | undated; 2014 |
| hz_cd_ebola | CD; travellers from DRC | health | warn | "Active Ebola (Bundibugyo) outbreak; WHO declared it a public health emergency of international concern on 17 May 2026. Some countries screen travellers from DRC." | [FCDO DRC](https://www.gov.uk/foreign-travel-advice/democratic-republic-of-the-congo) | 8 Oct 2026 |
| hz_sd_coral | SD `sd_nubian` | access | info | "Wading is physically demanding over sharp, uneven coral. Triggerfish teeth cut fingers, flies and even 1/0 hooks." | [Fly Fisherman 2025](https://www.flyfisherman.com/editorial/chasing-triggerfish-on-the-nubian-flats/368456); [Sportquest](https://www.sportquestholidays.com/destinations/sudan-fishing/) | May 2025 |
| hz_sl_yf | SL (country card) | health | info | "Yellow fever vaccination is mandatory." | [FWG Sierra Leone](https://www.fishingworldguide.com/en/blog/fishing-in-sierra-leone) (aggregator) | 13 Apr 2026 |
| hz_eh_medical | EH `ma_atlantic` (Dakhla) | health | info | "Medical care is basic. Serious emergencies are evacuated to Agadir or Casablanca." | [FWG Western Sahara](https://www.fishingworldguide.com/en/blog/fishing-in-western-sahara) (aggregator) | 29 Jun 2026 |
| hz_er_access | ER (country card) | access | warn | "No tourist fishing licence and no charter operators. A special government permit from the Ministry in Asmara or an authorised Massawa partner is needed in advance, often with security clearance. Foreign vessels are under naval oversight." | [FWG Eritrea](https://www.fishingworldguide.com/en/blog/fishing-in-eritrea) (aggregator) | 10 Jun 2026 |
| hz_mr_banc_arguin | MR (country card) | access | info | "Banc d'Arguin: fishing is reserved for the Imraguen, and motorised boats are banned. Not a sport-fishing destination." | [IUCN WHO](https://worldheritageoutlook.iucn.org/node/1036) | 11 Oct 2025 |
| hz_sc_st_joseph | SC `sc_outer_atolls` (St Joseph Atoll, Amirantes) | access | info | "St Joseph Atoll is a GT nursery. Researchers recommend no GT fishing there, or catch and release only." | [SOSF 2021](https://saveourseas.com/three-years-of-tracking-trevally-what-did-we-find/) (old) | 15 Apr 2021 |

Not loaded (no source, or researcher inference only): hippos and malaria in the Okavango Panhandle; Lake Nasser summer heat; Kenton red tide (2015). Add them only when a source is found.

### 17.3 UI rules for alert banners

1. **Severity drives placement.**
   - `block`: red banner at the top of the country, region and water views it scopes, and in the Fish here sheet. On the Africa map, the country marker is muted with a warning icon and the label "Travel advisory" (B4.3). **No** Fish here, print or booking CTA for waters inside the scope. Operator cards show name and type only; contact links are hidden behind "Show contact details anyway".
   - `warn`: amber chip on the region and water card, plus a dismissible amber banner on first open in a session.
   - `info`: neutral chip on the detail card only.
2. **Area-scoped advisories** (`scope.areas` set): show the banner only on regions and waters listed in `scope`. The country card shows one amber line: "Parts of {country} are under UK travel advice: {areas}."
3. **Text pattern for every advisory banner:** "{text} Source: UK FCDO, updated {sourceDate}. Advice changes; check the current advice before you travel." plus a link to the source. Where the source is a secondary summary or an aggregator, add "(summary; check gov.uk)".
4. **Not dismissible:** `block` banners. `warn` banners can be dismissed for the session (in memory, not persisted).
5. **Ordering:** at most 3 hazard chips per card, most severe first (B5); ties by kind: advisory, health, wildlife, biosecurity, access, water, security.
6. **Never** soften an advisory with operator text, and never use the words "safe" or "no risk".
7. **Biosecurity** chips appear on every water in scope and in the region's hatch-month note for the months the source covers. Do not add NOTIFICATIONS items beyond D2.11.
8. **Phase gating:** hazards for countries hidden in the current build or launch wave stay in data but are not rendered (B12.6 text check).
9. **Tests:** every hazard has `source` (except `hz_not_checked`), `sourceDate` (except `hz_zw_mana`, `hz_not_checked`) and `severity`; Sudan renders the block banner with no Fish here or print (B12); `mz_north` renders block; `et_bale` renders the info line only.
10. **REPORT.md:** list every advisory with its source date under "Advisories to re-check before release". Flag `hz_eh_berm` (aggregator source) and all "secondary summary" rows for direct verification on gov.uk.

## 18. Operators

Load into `src/data/africa/operators.js` using the Part C `Operator` shape, plus these optional fields: `fly:true|false`, `season:''`, `booking:''`, `price:[{text, currency, sourceDate}]`, `flags:[]`. `lastVerified: '2026-11-29'`. `contact` is shown as plain text only. Never generate `mailto:` or `tel:` links for operators inside a `block` advisory scope (§17.3).

Rules:
- Only the names and URLs below. Do not add operators. Where an operator has no website of its own, `url` is empty and `sourceUrl` holds the listing or article.
- `status`: `active` if a 2024–2026 source shows it trading; otherwise `unverified`. Chelinda Camp is `closed`.
- Flags: `old` (source before 2023), `aggregator` (listing site), `unverified`, `conflict`, `no-site` (no own URL), `not-fetched` (URL found but page not read), `no-fly` (conventional tackle only; list for context, never in fly recommendations).
- An operator card shows: name, kind, waters, season, booking model, price with date, link, Last verified, and "Prices and seasons change. Confirm with the operator."

### 18.1a Operators with a URL: South Africa, Lesotho, Namibia, Botswana, Zimbabwe

| id | name | country | waters / region ids | kind | fly | season | booking model | price (date) | URL | flags |
|---|---|---|---|---|---|---|---|---|---|---|
| op_cps | Cape Piscatorial Society | ZA | `cape`, smalblaar, elandspad, witte, holsloot, `jan_du_toits`, `molenaars`, `lakenvlei` | club | yes | 1 Sep–31 May (CPS rule; confirm) | Book in advance (members and non-members) + CapeNature licence; gate code on booking (Holsloot). Tel 021 424 7725 | not found | https://www.piscator.co.za/CPS2/ | — |
| op_wta | Wild Trout Association | ZA | `ec`, `wta_rhodes`, `willow_balloch`, `loch_ness_rhodes` | association | yes | All year since 2011 (Balloch browns closed Jun–Aug) | One-day permit from the Rhodes Info Centre (Muller St; 061 586 8671 / 045 971 9003); catch return | not found | https://wildtrout.co.za | — |
| op_beas | Barkly East Angling Society | ZA | `barkly_club`, `kraai_yellowfish` | club | yes | — | Tickets via Andrew Clark (084 516 6471) | R150 club ticket (13 Nov 2026) | https://www.facebook.com/BEAnglingSociety | — |
| op_nffc | Natal Fly Fishers' Club | ZA | `kzn`, `umkomaas_scalies` | club | yes | KZN trout rivers close in winter | Membership gives access to trout and yellowfish waters incl. Umkomaas beats; works with the amaHlubi community | not found | https://www.nffc.co.za/ | unverified (site down Jul 2026) |
| op_uhtfc | Underberg-Himeville Trout Fishing Club | ZA | `umzimkhulu`, `uhtfc_dams` | club | yes | Dams open in winter | Club | not found | uhtfc.org.za (as given by FOSAF; confirm scheme) | unverified |
| op_ezemvelo | Ezemvelo KZN Wildlife | ZA | `kamberg_nr`, `highmoor`, `lotheni_nr`, `giants_castle`, `ezemvelo_other`, `kosi_bay`, `st_lucia` | authority | — | see `za_kzn_ezemvelo` | Permit at reserve office or reception | R180/day trout (2025/26, expired 31 Oct 2026) | https://www.kznwildlife.com | expired (tariff) |
| op_capenature | CapeNature | ZA | `cape`, `de_mond`, `za_cederberg` | authority | — | — | Licence by email + EFT | R45 | https://www.capenature.co.za | conflict (fee schedule) |
| op_sanparks | SANParks | ZA | `langebaan`, Tsitsikamma | authority | — | — | Park permits | not published | https://www.sanparks.org/travel/plan/what-to-do/activities/fishing | — |
| op_mavungana | Mavungana Flyfishing (John Thoabala), Dullstroom | ZA (also AO) | `dullstroom` (laverpa, day waters), `ash_river`, `swartvlei`, `breede` (Richie Wale tips), `ao_coast` | shop / guide / agent | yes | Laverpa 07:00–17:00; Garden Route estuary year-round (winter and autumn calmest); Angola months not stated | Laverpa day ticket at the centre (key against cash deposit; 10 rods/day, C&R). Ash River: claims exclusive ~10 km at the top of the river, drift boat. Garden Route: guided sight fishing. Central Angola: fly-only surf tarpon, "exclusively secured" window. info@flyfishing.co.za, +27 13 254 0270 | Laverpa R390 pp (undated); others not stated | https://www.flyfishing.co.za | conflict (Ash River exclusivity vs Ash River Outfitters) |
| op_uncharted | Uncharted Fishing (Qwantani lodge) | ZA | `jozini_dam`; also a Vaal yellowfish page | guide | yes | May–Oct; Aug–Sep ideal | Guided; park entry fees extra | not found | https://unchartedfishing.co.za | — |
| op_shayamoya | Shayamoya | ZA | `jozini_dam` | lodge | unknown | — | — | — | https://shayamoya.co.za/tiger-fishing/ | not-fetched |
| op_bushmanskloof | Bushmanskloof | ZA | `bushmanskloof` (Clanwilliam yellowfish) | lodge | yes | — | Lodge overnight required | — | https://bushmanskloof.co.za/activities/fly-fishing | not-fetched |
| op_highland_run | Highland Run (Spekboom Valley) | ZA | `dullstroom` (spekboom) | lodge | yes | — | Estate; beats of 4–5 rods swap at midday | R75 road levy; 6-fish bag | https://www.sa-venues.com/visit/highlandrun | aggregator, no-site |
| op_valley_rainbow | Valley of the Rainbow (Witpoort Farm) | ZA | `dullstroom` (rainbow_valley) | lodge | yes | — | Fly fishing estate and wilderness retreat | — | https://sa-venues.com/visit/valleyoftherainbow/map.php | aggregator, no-site |
| op_skurweberg | Skurweberg Trout Hideaway | ZA | `skurweberg` | lodge | yes | — | Private river and dam | — | https://flyloops.net/venue/skurweberg-trout-hideaway | aggregator, no-site |
| op_elandskloof | Elandskloof Trout Farm (Dullstroom) | ZA | `elandskloof_tf` | lodge | yes | — | 7 or 11 stocked dams (listing inconsistent); C&R promoted | 2-fish bag | https://www.baityourhook.com/listing/1551 | aggregator, conflict, no-site |
| op_la_ferme | La Ferme Fly Fishing (Franschhoek) | ZA | `la_ferme` | lodge | yes | C&R except in summer | Day pass, no booking; lessons bookable; 082 555 2043 | ~R100 adult, R30 child (undated) | https://wesgro.safarinow.com/destinations/franschhoek/PopularAttractions/La-Ferme-Fly-Fishing.aspx | aggregator, no-site |
| op_karnmelk | Karnmelkspruit Fly Fishing Association | ZA | `karnmelkspruit` | association | yes | — | Permit via riparian owners (Glen Doone, Kantienpoort, Karnmelkspruit River Resort, Lammergeier Highlands Reserve, Lupela Lodge) | — | https://www.ladygrey.co.za/?p=1788 | no-site |
| op_fly_fish_cape_town | Fly Fish Cape Town (Graeme Field) | ZA | `langebaan`, `de_mond` | guide | yes | — | Saltwater package incl. guide, permits, reserve fees, lunch, tackle; +27 (0)82 379 0349 | on request | https://www.sa-venues.com/things-to-do/westerncape/fly-fish-cape-town/ | unverified (undated), no-site |
| op_adventure_on_fly | Adventure On Fly (Capt. Chris Wood), Thesen Island, Knysna | ZA | `knysna`, `swartvlei` | guide | yes | 1 Sep–15 May | 6 h tide-timed charters; rods and flies included; local licence required; C&R allowed | ZAR 4,450 pp (FAQ) vs USD 513 per boat (widget) | https://fishingbooker.com/charters/view/30688 | conflict (price), aggregator, no-site |
| op_tokoloshi | Tokoloshi Expeditions (Ralph Kirsten) | ZA | `kowie` | guide | no (fly option) | — | Kowie houseboat trips; bait, lure and fly; fly gear included | USD 655, 1 night for 2 (conflicts with GBP FAQ) | https://fishingbooker.com/charters/view/15507 | conflict, aggregator, no-site |
| op_flydotfish | Flydotfish | ZA | `breede` (Karoolskraal) | camp | yes | — | Guided tented camps, groups of 3–6, priced per day; tackle not included | not stated | https://flydotfish.com/?p=485 | old (2019), unverified |
| op_makhangoa | Makhangoa Community Camp (Bokong) | LS | `ls_highlands` | camp | yes | Yellowfish 15 Nov 2026–10 Mar 2027; trout 10 Mar–1 May 2027. Motsoele Mobile Camp (14 km upriver) Mar–Apr | Package via agents; max 8 rods; 1 guide per 3 anglers; licences and community levies included; transfers from Katse excluded. Motsoele free for 4+ nights | Per person sharing, 2026/27: yellowfish 5 n US$3,490, 7 n US$4,750, 10 n US$6,720; trout 5 n US$2,620, 7 n US$3,565, 10 n US$5,040 | https://www.aardvarkmcleod.com/lesotho-makhangoa-community-camp-availability/ | no-site; in-country operator unconfirmed (Tourette Fishing leased rights in 2019; an aggregator says African Waters) |
| op_motebong | Motebong Lodge | LS | `ls_highlands` (Katse) | lodge | unknown | — | Sells national licence; aggregator says stillwater permits and trips | M50/month, M200/year licence (undated) | https://motebong.com/news/licensed-fishing | unverified |
| op_semonkong | Semonkong Lodge | LS | Maletsunyane (no E3 water) | lodge | unknown | — | Guided packages (aggregator) | — | https://semonkonglodge.com/?p=1487 | aggregator, not-fetched |
| op_ichingo | Ichingo Chobe River Lodge | NA | `na_zambezi` (Impalila, Chobe) | lodge | yes | per region | Via Aardvark | — | https://www.aardvarkmcleod.com/destination/ichingo-chobe-river-lodge-namibia/ | no-site |
| op_kaza | Kaza Safari Lodge (formerly Impalila Island Lodge) | NA | `na_zambezi` | lodge | yes | per region | Via Aardvark | — | https://www.aardvarkmcleod.com/destination/kaza-safari-lodge-zambezi-chobe-namibia-tigerfish/ | no-site |
| op_mutoya | Caprivi Mutoya Lodge | NA | `na_zambezi` | lodge | unknown | — | River and lake | — | https://www.baityourhook.com/listing/1794 | aggregator, no-site |
| op_divava | Divava (Okavango River fishing) | NA | `na_kavango` | lodge | unknown | — | — | — | https://portfoliocollection.com/activities/namibia/divundu/divava-fishing-on-the-okavango-river/ | aggregator, no-site |
| op_mahangu | Mahangu Safari Lodge | NA | `na_kavango` | lodge | unknown | — | Fishing not verified | — | https://www.expertafrica.com/namibia/caprivi-strip/mahangu-safari-lodge | unverified, no-site |
| op_henties_shore | Henties Bay Guided Shore Fishing (Skeleton Coast Fishing Adventures & Tours; Capt. Willem Slabbert) | NA | `na_coast` | guide | no | — | Shore and 4x4; licence and permits included | US$200 pp per 9 h; US$400 private for 2 | https://fishingbooker.com/charters/view/51888 | no-fly, aggregator |
| op_skeleton_island | Gert Van der Walt – Skeleton Island (Terrace Bay) | NA | `na_coast` | guide | no | — | 3-day trips; spinning only | US$375–510 pp/day | https://fishingbooker.com/charters/view/14400 | no-fly, aggregator |
| op_fishermans_gh | Fisherman's Guesthouse (Louis and Anneke Fenaux), Henties Bay, via Sportquest | NA | `na_coast` | lodge | no | Oct–Apr; bronze whaler peak Nov–Feb | 8-day packages; bait cast or drone-dropped beyond 250 m | £3,648 (Oct–Nov 2026) to £4,122 (Jul 2028) | https://www.sportquestholidays.com/tour/bronze-whaler-shark-fishing-namibia | no-fly |
| op_nxamaseri | Nxamaseri Island Lodge (run by Desert & Delta) | BW | `bw_panhandle` | lodge | yes | Tiger and barbel Mar–Apr, Aug–Dec; barbel run late Aug–early Nov; bream Apr–Aug; closed Jan–Feb | Package; charter Maun–Shakawe | From US$8,200 pps (Jun–Oct) and US$6,400 (Apr–May, Nov–Dec), 2026 | https://www.south-african-lodges.com/lodges/five-day-tiger-fishing-okavango-delta/; https://desertdelta.com/?p=4319 | — |
| op_guma | Guma Lagoon Camp (Etsha 13) | BW | `bw_panhandle` | camp | yes | Camp says year-round; legally closed Jan–Feb | Guided only; fly limited to 2 per boat; no private boats; C&R encouraged; 4x4 only | — | https://namibweb.com/guma-lagoon-camp.htm | conflict (season), aggregator |
| op_drotskys | Drotsky's Cabins (Shakawe) | BW | `bw_panhandle` | lodge | unknown | — | Fishing specifics not fetched | — | https://namibweb.com/drotskyscabins.htm | aggregator, not-fetched |
| op_nguma | Nguma Island Lodge | BW | `bw_panhandle` | lodge | unknown | — | — | — | https://namibweb.com/ngumalodge.htm | aggregator, not-fetched |
| op_lawdons | Lawdons Lodge | BW | `bw_panhandle` | lodge | unknown | — | — | — | https://portfoliocollection.com/accommodation/botswana/okavango-panhandle/lawdons-lodge/ | aggregator, not-fetched |
| op_kapinga | Adam Kapinga (guide) | BW | `bw_panhandle` | guide | yes | — | — | — | https://www.si.com/onsi/fishing/destinations/a-fly-angler-s-trip-to-the-okavango-river | no-site |
| op_sandpiper | Sandpiper Villas Chobe | BW | `bw_chobe` | lodge | unknown | — | — | — | https://www.baityourhook.com/listing/1491 | aggregator |
| op_dwnp | DWNP Botswana | BW | all BW | authority | — | Open 1 Mar–31 Dec | Licence at any DWNP office | Schedule 2 (not found) | https://www.gov.bw/index.php/tourism/recreational-fishing-licence?page=0 | — |
| op_zimparks | ZimParks | ZW | `zw_nyanga`, `zw_kariba`, `zw_mana` | authority | — | — | Stations and gates; Nyanga park lodges at Rhodes, Mare and Udu dams and Pungwe Drift | see `zw_zimparks` | https://www.zimparks.org.zw/wp-content/uploads/2024/04/2023-ZIMPARKS-RATES-1.pdf | old |

### 18.1b Operators with a URL: Zambia to Guinea-Bissau (same columns as 18.1a)

| id | name | country | waters / region ids | kind | fly | season | booking model | price (date) | URL | flags |
|---|---|---|---|---|---|---|---|---|---|---|
| op_shackletons | Shackleton's Tigerfishing Lodge (Mwandi) | ZM | `zm_upper_zambezi` | lodge | yes | Upper Zambezi peak Jun–Aug (prime Jun–Jul slots on the river sell out ~18 months ahead) | 130 km of private water; reports ~5 tigers per angler per day | — | https://za.pelagicgear.com/blogs/news/upper-zambezi-tigerfish-2026 | no-site |
| op_mutemwa | Mutemwa Lodge (Sesheke/Sioma) | ZM | `zm_upper_zambezi` | lodge | yes | per region | — | — | same | no-site |
| op_sekoma | Sekoma Island Lodge (above Victoria Falls) | ZM | `zm_upper_zambezi` | lodge | yes | per region | — | — | same | no-site |
| op_royal_zambezi | Royal Zambezi Lodge | ZM | `zm_lower_zambezi` | lodge | yes | Best Mar, Apr, Sep–Dec (Dec conflicts with the 1 Dec ban) | 3.5 km frontage; fish to 14 lb common | — | same | conflict, no-site |
| op_sausage_tree | Sausage Tree Camp | ZM | `zm_lower_zambezi` | lodge | yes | per region | — | — | same | no-site |
| op_chiawa | Chiawa Camp | ZM | `zm_lower_zambezi` | lodge | yes | per region | Via Aardvark | — | https://www.aardvarkmcleod.com/fishing-in-africa/ | no-site |
| op_chongwe | Chongwe River Camp | ZM | `zm_lower_zambezi` | lodge | yes | per region | Via Aardvark | — | same | no-site |
| op_old_mondoro | Old Mondoro | ZM | `zm_lower_zambezi` | lodge | yes | per region | Via Aardvark | — | same | no-site |
| op_andbeyond_lz | andBeyond Lower Zambezi | ZM | `zm_lower_zambezi` | lodge | unknown | — | Catch-and-release fishing experience | — | https://andbeyond.com/experiences/africa/zambia/lower-zambezi-national-park/catch-and-release-fishing | — |
| op_royal_barotse | Royal Barotse Safaris | ZM | `zm_upper_zambezi` | lodge | yes (listed under fly offers) | — | — | — | https://www.baityourhook.com/fly-fishing-offers-for-tigerfish | aggregator |
| op_zambelozi | Zambelozi Island Lodge | ZM | `zm_upper_zambezi` | lodge | yes (listed) | — | — | — | same | aggregator |
| op_ndole_bay | Ndole Bay Lodge (Nsumbu) | ZM | `zm_tanganyika` | lodge | yes (advertised) | National Fishing Competition each March | C&R encouraged; heavy rods, fast-sinking lines | — | https://beautifulzambia.blogspot.com/2017/05/fishing-in-zambia-ndole-bay-lodge.html | old (2017), no-site |
| op_chelinda | Chelinda Camp (Nyika) | MW | `mw_highlands` | camp | yes | **Closed; reopening unclear** | Trout dams, C&R | — | https://expertafrica.com/malawi/nyika-plateau/chelinda-camp/in-detail | status `closed` |
| op_chelinda_lodge | Chelinda Lodge | MW | `mw_highlands` | lodge | unknown | status not verified | — | — | https://www.expertafrica.com/malawi/nyika-plateau/chelinda-lodge/in-detail | unverified |
| op_tongole | Tongole Wilderness Lodge (Nkhotakota) | MW | `mw_lake` (Bua) | lodge | unknown | — | Fishing not verified | — | https://www.eglobaltravelmedia.com.au/relaxing-retreat-activities-at-tongole/ | unverified, no-site |
| op_ugezi | Ugezi Tiger Lodge (Songo, Tete) | MZ | `mz_inland` | lodge | unknown | — | — | — | https://www.africastay.com/ugezi-tiger-lodge | aggregator, no-site |
| op_panyame | Panyame Lodge | MZ | `mz_inland` | lodge | unknown | — | — | — | https://www.africastay.com/panyame-lodge-cahora-bassa | aggregator, no-site |
| op_cb_safaris | Cahora Bassa Safaris Island Lodge | MZ | `mz_inland` | lodge | unknown | — | — | — | https://baityourhook.com/listing/1656 | aggregator |
| op_niassaland | Niassaland Safaris (Tete Province) | MZ | `mz_inland` | guide | unknown | — | River tigerfish | — | https://www.baityourhook.com/listing/1757 | aggregator |
| op_lugenda | Lugenda Wilderness Camp (Niassa) | MZ | `mz_north` | camp | unknown | — | Fishing not stated | — | https://www.rainbowtours.co.uk/accommodation/mozambique/lugenda-wilderness-camp/ | unverified; inside `hz_mz_nampula_niassa` check |
| op_fishbazaruto | FishBazaruto (Capt. Duarte Rato), from Anantara Bazaruto | MZ | `mz_coast` | guide | no (fly option) | 2024 windows: 1 Feb–25 Mar, 17 Apr–30 Jun, 1 Sep–20 Dec | Packages; park fee USD 15 pp/stay; park fishing licences excluded; +258 84 639 0466 | 6 n / 4 fishing days from USD 2,920 pp (4 sharing) to USD 6,903 (single) (2024) | https://www.fishbazaruto.com | old (2024 season) |
| op_benguerra | Benguerra Lodge (Bazaruto) | MZ | `mz_coast` | lodge | yes (reef fly from boats) | Reef fly better in summer | Via Aardvark | From USD 920 pppn (page mod 19 Apr 2023) | https://www.aardvarkmcleod.com/destination/benguerra-lodge/ | no-site |
| op_kffc | Kenya Fly Fishers' Club (founded 1919) | KE | `ke_highlands` (Northern and Southern Mathioya, Gichugi) | club | yes | Members year-round | Northern and Southern hutted camps; guests only with a Full Member (max 2 guests, max 10 guest-days per guest per year); Murang'a County licence required (members' subs cover it); <7 days cancellation = 100% banda fee; info@kenyaflyfishersclub.com, +254 722 78 77 25 | Fees not published | https://kenyaflyfishersclub.com/ | — |
| op_rutundu | Rutundu Log Cabins | KE | `ke_highlands` (Lake Rutundu, Lake Alice, Kazita) | lodge | yes | — | Lake fishing for lodge guests only, from the lodge boat; 4x4 | — | https://www.timbuktutravel.com/lodge/rutundu-log-cabins | aggregator, no-site |
| op_ragati | Ragati Conservancy | KE | `ke_highlands` (Ragati) | guide | yes | — | Private conservancy, guided; blog calls it "the only true trout fly guiding company in Kenya"; also arranges Turkana trips | not found | https://intoflyfishing.com/fly-fishing-kenya/ | no-site (URL not retrieved) |
| op_african_spice | African Spice Safaris | KE | `ke_highlands` | agent | yes | — | 1-day fly-fishing tours, Aberdare NP and Mt Kenya NP | — | https://africanspicesafaris.com/tour/1-day-fishing-tour-aberdare-national-park | — |
| op_iolaus | Iolaus Fishing Travel (Sven Verwiel) | KE | `ke_highlands` | agent | yes | Dry spells Jul–early Oct, Dec–Mar | Packages incl. park fees and licences | From R4,200 pp (2 days), R23,800 (6 days) (2017) | iolaus.biz (as given; confirm scheme) | old, unverified |
| op_kapolet | Kapolet Fishing Camp (Kapolet Fishing Association) | KE | Kapolet River (Cherangani) | camp | yes | — | Association-run camp; fees not stated | — | https://abirikenya.com/counties/trans-nzoia-county/kapolet-fishing-camp/ | no-site |
| op_kws | Kenya Wildlife Service | KE | `ke_highlands`; Fishing Lodge House 1 (Satima), Aberdare NP | authority | — | — | Entry + per-line fee; KWS reservations for Satima | see `ke_kws` | https://reservations.kws.go.ke/mbugani-homes/fishing-lodge-guest-house-satima | — |
| op_lobolo | Lobolo Camp (Lake Turkana) | KE | `ke_rift` (Turkana) | camp | unknown | Closed Apr, May, Nov | Helicopter excursions | — | https://safarifrank.com/accommodation/lobolo-camp-lake-turkana/ | unverified (status) |
| op_rusinga | Rusinga Island Lodge | KE | `ke_rift` (Lake Victoria) | lodge | no | — | Six guided boats | — | https://www.kenyasafari.com/rusinga-island-lodge-lake-victoria_activities.html | no-fly |
| op_mfangano | Mfangano Island Camp (Porini) | KE | `ke_rift` (Lake Victoria) | lodge | unknown | — | Lists fishing | — | https://porini.com/kenya/camps-and-lodges/lake-victoria-camps/mfangano-island-camp | not-fetched |
| op_hemingways | Hemingways Watamu | KE | `ke_coast` | lodge | partly (sailfish on fly testimonial) | All 12 months | Fleet of 20–33 ft boats; 06:30–16:00/17:00; 20 guests | Depends on room and season | https://www.aardvarkmcleod.com/destination/hemingways-watamu-kenya | no-site; page mod 26 Jun 2023 |
| op_manda_bay | Manda Bay Resort (Lamu) | KE | `ke_coast` | lodge | yes (teaser and switch) | Sailfish Oct–Nov; marlin Feb–Mar | Boat *Cheza* carries fly rods; billfish released | 2026: deep-sea USD 650 (6 h) or USD 1,000 (10 h); rooms from USD 300 per night sharing | https://www.wherewisemenfish.com/holidays/manda-bay-resort/s19924/ | no-site; Lamu advisory check (§17) |
| op_african_waters | African Waters | TZ (also GA, SD partner, LS 2013) | `tz_kilombero` (Dhala Camp on the Mnyera, Samaki Camp on the Ruhudji); `ga_loango` (Sette Cama camp, per Flyfish Journal) | camp / guide | yes (fly only on Kilombero) | ~1 Aug–mid-Nov (16 weeks) | 7 beats in strict rotation; max 8 rods/week; each beat fished once or twice per 7 days; drift boats; charter from Dar es Salaam; sold via agents | 2026 not retrieved | https://www.yellowdogflyfishing.com/destinations/african-waters-tigerfishing/ | no-site (own URL not retrieved); conflict (Sette Cama Lodge identity) |
| op_asilia | Asilia (Roho ya Selous; Usangu Expedition Camp; Rubondo Island Camp) | TZ | `tz_nyerere` (Rufiji), `tz_lakes` (Rubondo) | lodge | unknown | Usangu Jun–Aug | Strict C&R on the Rufiji; Usangu C&R | — | https://www.asiliaafrica.com/experiences/fishing-safaris/ | — |
| op_lake_shore | Lake Shore Lodge (Kipili) | TZ | `tz_lakes` (Tanganyika) | lodge | unknown | Mid-Feb–mid-Dec | Tag and release; scheduled flights from Dar US$95 pp one way (Auric Air serves Kipili) | — | https://safarifrank.com/accommodation/lake-shore/ | no-site |
| op_dom_lever | Dom Lever (guide) | TZ | `tz_kili` | guide | yes | — | Only licence holder on Kilimanjaro; outside the park only | — | https://captainexperiences.com/blog/part-5-fishing-for-rainbow-trout-in-the-shadow-of-kili | no-site |
| op_uwa | Uganda Wildlife Authority | UG | `ug_murchison` | authority | — | — | Park permits | see `ug_uwa` | https://ugandawildlife.org/news/changes-in-uwa-fees-for-tourism-services/ | expired (tariff) |
| op_kwezi | Kwezi Outdoors | UG | `ug_murchison` | guide | unknown | — | Charter | — | https://fishingbooker.com/charters/view/33770 | aggregator, not-fetched |
| op_taha_adem | Taha Adem (retired park staff) | ET | `et_bale` | guide | yes | — | Described in 2019 as the only person allowed to guide anglers on the Web | — | https://longlivethesar.blogspot.com/2019/03/fishing-in-bale-mountains.html | old, unverified, no-site |
| op_clicatour_bale | Bale Mountains 3-day guided fly-fishing tour (Clicatour) | ET | `et_bale` | agent | yes | — | Listing | — | https://www.clicatour.com/en/excursion/etiopia/ethiopii/bale-mountains-3-days-guided-fly-fishing-tour-1772499655 | aggregator, not-fetched |
| op_blue_safari | Blue Safari Fly Fishing (formerly Alphonse Fishing Co; alphonsefishingco.com redirects) | SC | `sc_outer_atolls` (Alphonse group, Cosmoledo, Astove, Farquhar, Providence on *Maya's Dugong*, Amirantes on *Quo Vadis*, Platte) | lodge / operator | yes | Alphonse NW Oct–end May (12 rods), SE Jun–Sep (6 rods; Aardvark: 1 May–30 Sep 2026); Cosmoledo end Nov–end Apr; Farquhar Oct–early Dec and Feb–late Apr; Providence Oct–early Dec and Jan–mid-Apr; Astove mid-Jan–end Mar; Amirantes and Platte Oct–Apr | Weekly all-inclusive; direct or via agents; 2 anglers per guide and skiff; free 9–12 wt rental outfits (bring lines); inter-island bags 15 kg + 5 kg; cancellation 10% >180 days, 50% 180–90 days, 100% <90 days; conservation donation USD 210/week; reservations@bluesafariflyfishing.com, +248 422 9705 | Per angler per week (Aardvark 2026–27, "$"): Alphonse Beach Bungalow $13,656 single; Beach Villa $17,856 shared / $25,906 single; Farquhar $14,976 / $22,326; Astove $17,370 single; Cosmoledo $19,145 / $24,185; Providence $15,500 + $2,500 single supplement | https://bluesafariflyfishing.com | conflict (Alphonse SE dates) |
| op_flycastaway | FlyCastaway | MU (also SC Providence) | `mu_st_brandon` (stations on L'île du Sud, Île Raphael, L'Île Coco) | operator / agent | yes | Apr–Jun and Sep–Nov | info@flycastaway.com | Not listed | https://www.flycastaway.com | — |
| op_tourette | Tourette Fishing (Tourette's Fishing) | SD (also LS 2019, CG 2014) | `sd_nubian` | operator | yes | Feb–Jun, peak Mar–May (Aardvark: Mar–Jun) | Liveaboard *Scuba Libre* (60 ft catamaran, 6 guests, 2 pangas); handles visas (~£35); Yellow Fever certificate; head guide Stuart Harley | €3,500 (Aardvark; week length not stated) | https://aardvarkmcleod.com/destination/nubian-flats-sudan-fishing | no-site (own site not retrieved); **block advisory** |
| op_sportquest | Sportquest Holidays (UK) | SD, MZ, AO, MG, NA | `sd_nubian` ("Sudan Fly Fishing", northern and southern liveaboards, African Waters partner); `mz_coast` (Pomene 4 rods/week, Baboon Point); `ao_coast` (Kwanza); `mg_north` (Ross Johnson catamaran: popper, lure, jig, trolling, no fly) | agent | mixed | per destination | ATOL-bonded packages | see `op_kwanza` | https://www.sportquestholidays.com | — |
| op_african_angler | African Angler (Tim Baily), Aswan | EG | `eg_nasser` | operator | yes | Any day of the year; shallow sight fishing Mar–Sep | 5-night safaris, 7/8-day packages, short fly safaris from 2 nights, mother-ship charters, day trips 07:30–16:30; tim@african-angler.net | On request | https://www.african-angler.net/ | old (site © 2007–2020) |
| op_memphis | Memphis Tours | EG | `eg_nasser` | agent | unknown | — | Packages incl. ~€50 permit; vessel *Nubiana*; passports 14 days ahead | — | https://www.memphistours.com/egypt/lake-nasser-fishing | — |
| op_mohammedia | Aardvark McLeod "Billfish on the fly Morocco" (guide Jamie Melvin, boat *One More*, skipper Marco) | MA | `ma_atlantic` | guide | yes | Mid-Aug–end Sep | Courses for 2–4 anglers; fly rod rental, teasers | 2025: any 7 days 16 Aug–25 Sep; €5,002 (4 anglers) or €6,762 (3) | https://www.aardvarkmcleod.com/billfish-on-the-fly-morocco/ | — |
| op_sette_cama | Sette Cama Lodge (Ndogo Lagoon, Loango NP) | GA | `ga_loango` | lodge | yes | Sep–Apr; night sessions ~20:00–02:00 | Agency weeks; 8 anglers, usually 2 guides; e-visa included; excludes air, Libreville hotel, tackle, park fees, gratuities. Aardvark dates: 1–10 Oct 2026; 14–21 Jan 2027 (1 spot); 18–25 Mar 2027 (full); 10–17 Dec 2027 (full) | US$6,700 pp, 7 n / 6.5 days, double (2026/27); ~US$5,000 3-night safari add-on | https://farbank.com/products/fly-water-travel-sette-cama | conflict (operator identity vs African Waters camp) |
| op_port_gentil | Port-Gentil tarpon (Hotel Mandji base) | GA | `ga_loango` (Ogooué delta) | operator | yes | Oct–May (FWT also says Sept–Apr) | Max 6 anglers; 2 per skiff with 1 guide; 21 ft skiffs; incl. Libreville–Port-Gentil flights, park fees, licence. Aardvark dates: 13–20 Dec 2026; 2027: 16–20 Jan, 30 Mar–5 Apr, 28 Nov–3 Dec (sold), 13–21 Dec; 2028: 11–20 Jan, 13–18 Feb | US$7,950 pp 7 n / 6 days; US$5,100 4 n / 3.5 days (2026) | https://farbank.com/products/fly-water-travel-port-gentil-tarpon-experience; https://www.aardvarkmcleod.com/port-gentil-tarpon/ | conflict (season) |
| op_kwanza | Kwanza Tarpon Lodge (exclusive to Sportquest) | AO | `ao_coast` | lodge | no (fly accommodated; lure/popper primary) | Tarpon Nov–Apr (best Feb–Apr); threadfin May–Aug (best Jun–Jul); jacks all year | 8 days twin share, 2 anglers per boat; flights, transfers, licence included; visa excluded | £4,563 (Oct–Nov 2026) to £5,017 (Jan 2027) | https://www.sportquestholidays.com/tour/kwanza-tarpon-lodge-angola | — |
| op_flamingo_lodge | Flamingo Lodge (south of Namibe) | AO | `ao_coast` | lodge | no (no species or fly mentioned) | — | Bring your own rod | — | https://www.untamedtravelling.com/en/destinations/africa/angola/flamingo-lodge | no-fly, unverified |
| op_goliath_tf | Goliath Tiger Fishing ("Michel And Guides Black River"), Kinshasa | CD | `congo_basin` | operator | partly (live bait primary) | Jul–Nov | Weekly; basic tents | £2,200–2,550 pp/week | https://www.goliathtigerfishing.com/expeditions/kinshasa-dcr-congo/ | **block/warn advisory** |
| op_bucket_list | Bucket List Fishing Trips (Congo River via Brazzaville) | CG | `congo_basin` | agent | partly (bait, spinning, fly) | Jun–Aug | Riverside lodge; outfitter not named | US$4,900, 7 n / 6 days (updated 13 Aug 2026) | https://bucketlistfishingtrips.com/destinations/africa/congo-river-goliath-tigerfish/ | — |
| op_congo_tigerfishing | Congo Tigerfishing – Goliath Tigerfish Expeditions | CD/CG | `congo_basin` | operator | unknown | — | — | — | https://congotigerfishing.com/ | not-fetched |
| op_bijagos_club | Africa Bijagos Tarpon Club (formerly Club Acaja) | GW | country card | lodge | no (bait) | Mid-Oct–May | 11 rooms, up to 22 anglers; booked via Fly Water Travel / Lure and Feather Co. (2007) | — | https://www.saltwatersportsman.com/?p=48672 | old (2007), no-fly, unverified |

### 18.2 Agents and booking platforms

| id | name | role | URL | flags |
|---|---|---|---|---|
| ag_aardvark | Aardvark McLeod (UK; Charlotte Chilcott, Alex Jardine; +44 (0)1980 847389) | Agent for Lesotho, Kilombero, Lake Nyerere, Seychelles, Gabon, Nubian Flats, Morocco, Zambezi lodges | https://www.aardvarkmcleod.com | — |
| ag_fwt | Fly Water Travel (Far Bank) | Agent for Sette Cama, Port-Gentil, Kilombero report | https://farbank.com | — |
| ag_yellow_dog | Yellow Dog Flyfishing Adventures | Agent for African Waters; Seychelles availability | https://www.yellowdogflyfishing.com | — |
| ag_frontiers | Frontiers | Agent listing Makhangoa | https://www.frontierstravel.com/makhangoa-community-camp-lesotho | — |
| ag_sportquest | see `op_sportquest` | — | — | — |
| ag_fishingbooker | FishingBooker | Listing platform (operator self-descriptions) | https://fishingbooker.com | aggregator |

### 18.3 Name-only listings (no own URL; `status:'unverified'`, `sourceUrl` as shown; show as text, never as a bookable card)

| ids (one per name) | names | country / region | sourceUrl | flags |
|---|---|---|---|---|
| op_dffa, op_tffc, op_sabie_tc, op_village_angler | Dullstroom Fly Fishers Association; Transvaal Fly Fishers Club; Sabie Trout Club (AGM 5 Dec 2026); The Village Angler (John Hunter, Dullstroom; day tickets) | ZA `dullstroom`, `za_escarpment` | [FOSAF Mpumalanga](https://www.fosaf.org.za/report-mpumalanga.php) | — |
| op_merry_pebbles, op_uvavi, op_angling_outdoors | Merry Pebbles; Uvavi; Angling & Outdoors (Mbombela) — Sabie day tickets | ZA `sabie_river` | same | — |
| op_ash_river_outfitters | Ash River Outfitters (Josh Wampach; josh@ashriveroutfitters.co.za; drift boat) | ZA `ash_river` | [FOSAF East Free State](https://fosaf.co.za/report-free-state-lesotho.php) | conflict (with Mavungana exclusivity) |
| op_clarens_ffc, op_outdoor_extreme | Clarens Fly Fishers Club (Townlands Dam); Outdoor Extreme (Clarens; day tickets) | ZA `za_clarens` | [FOSAF trout](https://www.fosaf.org.za/guide-trout.php/articles/documents/publications.php) | — |
| op_machado, op_haenertsburg_ta, op_amatola_ffc, op_queenstown_ffc, op_bankberg, op_uct_msc, op_hermanus_ffc, op_worcester_ta | Machado Flyfishing Club (Glenshee); Haenertsburg Trout Association; Amatola FFC (Gubu, Maden dams); Queenstown Flyfishers Club; Bankberg Trout Fishers Club; UCT Mountain & Ski Club (upper Witels permit); Hermanus FFC (five Hemel-en-Aarde dams); Worcester Trout Anglers | ZA | [FOSAF trout](https://www.fosaf.org.za/guide-trout.php/articles/documents/publications.php); [The Fly Fishing Shop WC](https://www.theflyfishingshop.co.za/fly-fishing-venues-in-the-western-cape.html) | — |
| op_maclear_ffc | Maclear Fly Fishing Club (day tickets: Dean Naude, 063 469 7264) | ZA `maclear_streams` | [The Mission](https://themissionflymag.com/maclear-fly-fishing-club/); [FOSAF NE Cape](https://fosaf.co.za/report-north-east-cape.php) | — |
| op_dwarsberg, op_beaverlac, op_karmedo | Dwarsberg Trout Hideaway / Trouthaven (lower Holsloot); Beaverlac (overnight required; 10–20 km walks); Karmedo River Lodge (Doring) | ZA `holsloot_lower`, `beaverlac`, `die_mond` | [CPS Holsloot](https://www.piscator.co.za/CPS2/streams/holsloot/); [The Fly Fishing Shop WC](https://www.theflyfishingshop.co.za/fly-fishing-venues-in-the-western-cape.html) | — |
| op_mubala, op_chobe_savanna | Zambezi Mubala Lodge and Camp; Chobe Savanna Lodge | NA `na_zambezi` | [Gondwana 2021](https://gondwana-collection.com/blog/the-best-fishing-spots-in-namibia); [Aardvark Africa](https://www.aardvarkmcleod.com/fishing-in-africa/) | old |
| op_kariba_lodges | Bumi Hills, Musango Island, Rhino Safari Camp, Changa Safari Camp, Caribbea Bay; fishing specialists Spurwing Island (Matusadona) and Fin's Fishing Safaris; Fothergill (via Aardvark) | ZW `zw_kariba` | [Wild Zambezi 2019](https://www.wildzambezi.com/articles/2019/09/06/fishing-the-zambezi-where-to-catch-the-action); [Aardvark Africa](https://www.aardvarkmcleod.com/fishing-in-africa/) | old |
| op_mana_lodges | Zambezi Expeditions, Chikwenya; fishing specialists Chewore Lodge, Tafika, Shamashanga (Sapi); Chirundu–Kanyemba: Tiger Safaris, Jecha Point, Chirundu Safari Lodge, River God Adventures | ZW `zw_mana` | [Wild Zambezi 2019](https://www.wildzambezi.com/articles/2019/09/06/fishing-the-zambezi-where-to-catch-the-action) | old |
| op_vicfalls_lodges | Imbabala (Kazungula), Zambezi Sands, Chundu Island, Victoria Falls River Lodge, Simwenge Fishing Lodge (Deka Mouth) | ZW `zw_kariba` | same | old |
| op_nyanga_hotels | Rhodes Nyanga Hotel, Troutbeck Inn / Troutbeck Resort (private trout waters), La Rochelle, Aberfoyle | ZW `zw_nyanga` | [zimfieldguide](https://zimfieldguide.com/manicaland/nyanga-national-park); [FWG Zimbabwe](https://www.fishingworldguide.com/en/blog/fishing-in-zimbabwe) | aggregator (Troutbeck waters) |
| op_galamuka | Galamuka Eco Lodge ("goliath tigerfish" claim doubtful) | ZM | [BaitYourHook](https://www.baityourhook.com/fly-fishing-offers-for-tigerfish) | aggregator, conflict |
| op_angling_society_mw | Angling Society of Malawi | MW | [FWG Malawi](https://www.fishingworldguide.com/en/blog/fishing-in-malawi) | aggregator |
| op_ke_fly_shops | Gone Fishing Kenya (online), Captain Andy's (Nairobi, Mombasa, Watamu, Lamu), Fishing Flies Kenya (online) | KE (shops) | [intoflyfishing](https://intoflyfishing.com/fly-fishing-kenya/) | — |
| op_ponta_ouro, op_fishbazaruto_fb | Gaf Adventures (Ponta do Ouro); FishBazaruto boat "Spanish Fly" | MZ | [FishingBooker 11578](https://fishingbooker.com/charters/view/11578); [FishingBooker 4604](https://fishingbooker.com/charters/view/4604) | aggregator, not-fetched |
| op_mitsio | Mitsio Fishing Lodge (Nosy Be) | MG `mg_north` | [squarespace site](https://dawid-vandermerwe-madagascat.squarespace.com/mitsio-fishing-lodge) | not-fetched |
| op_nasser_other | Adventure Fishing EU; World Sportfishing; Victoria Travel; Fly Fishers Republic | EG `eg_nasser` | [Adventure Fishing EU](https://adventurefishing.eu/egypt---lake-nasser); [World Sportfishing](https://www.worldsportfishing.com/egypt); [Victoria Travel](https://www.victoriatravel-eg.com/about-lake-nasser/); [Fly Fishers Republic](http://www.flyfishersrepublic.com/destinations/nile-perch-fly-fishing-lake-nasser/) | not-fetched |
| op_bijagos_other | Ponta Anchaca (Rubane); Bob Fishing Club Bijagos (Bubaque); "World Sport Fishing" (Max) | GW | [Expedia](https://www.expedia.com/Rubane-Hoteles-Ponta-Anchaca.h8284982.Informacion-Hotel); [Trip.com](https://ph.trip.com/hotels/bubaque-hotel-detail-28799844/bob-fishing-club-bijagos); [TomsCatch](https://www.tomscatch.com/us/fishing-charter-in-landing/world-sport-fishing-935) | aggregator, unverified |
| op_chinko_camp | Chinko fly camp (Ed Ghaui; African Parks–managed reserve) | CF `congo_basin` | [IGFA 2021](https://igfa.org/2021/05/28/david-and-goliath-an-angling-adventure-beyond-compare/) | old; **block advisory** |

### 18.4 Partner and research organisations (kind `association` or `research`; used by §21)

| id | name | role | URL |
|---|---|---|---|
| org_fosaf | FOSAF (Federation of Southern African Flyfishers) | Policy and conservation umbrella; NEMBA litigation; trout task team; regional reports (current to Nov 2026); species guides. Partners include Trout SA, Aquaculture SA, AGRI SA, BUSA, SACRAA, SAFFA, SAVE, Northern Trout Association; publications *Tippet* and *The Mission* | https://www.fosaf.org.za |
| org_cps | Cape Piscatorial Society | Western Cape stream access and beat data (see `op_cps`) | https://www.piscator.co.za/CPS2/ |
| org_nffc | Natal Fly Fishers' Club | KZN access; works with the amaHlubi community | https://www.nffc.co.za/ |
| org_wta | Wild Trout Association | EC Highlands access; legal summaries on trout | https://wildtrout.co.za |
| org_kffc | Kenya Fly Fishers' Club | Kenya anchor club (1919, "Africa's oldest fishing club") | https://kenyaflyfishersclub.com/ |
| org_btt | Bonefish & Tarpon Trust | Blue Safari is a Gold Corporate Partner (2024): GT and milkfish telemetry at Alphonse; >1,400 GTs PIT-tagged since 2018; post-release studies | https://bonefishtarpontrust.org/blog/2024-08-20-blue-safari-seychelles-renews-support-of-bonefish-tarpon-trust-as-gold-partner |
| org_sosf | Save Our Seas Foundation, D'Arros Research Centre | GT tracking across St Joseph, D'Arros and the Amirantes (88 receivers, tagging from 2016) | https://saveourseas.com/three-years-of-tracking-trevally-what-did-we-find/ |
| org_ori | ORI / Oritag (Durban) | Linefish rules summary host; tagging programme (not researched) | https://www.oritag.org.za/Content/UserContent/documents/Linefishing-regs-for-the-smart-phone-interactive.pdf |
| org_lzcri | Lower Zambezi Catch and Release Initiative | Hook-injury guidelines | https://www.wildzambezi.com/articles/2019/09/06/fishing-the-zambezi-where-to-catch-the-action |
| org_ics, org_alphonse_fdn | Island Conservation Society; Alphonse Foundation | Recipients of the Blue Safari conservation donation | https://bluesafariflyfishing.com/experience/ |
| org_fmpe | Fédération marocaine de la pêche écologique (30+ associations) | ANEF framework agreement (Feb 2025); likely holder of the No-Kill list | https://greentimes.ma/blog/2025/02/24/beni-mellal-khenifra-ouverture-de-la-saison-de-la-peche-2025-2026/ |

SAFFA (competitive fly anglers) is named by FOSAF; its URL was not found. Do not invent one.

## 19. Legal, payments and pricing

Not legal advice. Every text block here goes into `LEGAL_CONTENT` marked **"Draft, pending legal review"** (OD-6), and each OWNER item is listed in REPORT.md under "Owner decisions needed".

### 19.1 POPIA (South Africa)

**s18 notice: required contents** ([popia.co.za s18](https://popia.co.za/section-18-notification-to-data-subject-when-collecting-personal-information/)). The notice must be shown **before** collection when data is collected directly from the user (B5.16, first account creation; also in Account). `fg_consent` stores `{version, acceptedAt}`.

| # | Element | FlyGuide implementation |
|---|---|---|
| 1 | What information is collected, and its source | Generate the list from the auth, profile, payment and storage code. Paste it into the notice. Do not hand-write it |
| 2 | Responsible party's name and address | `{OWNER: legal name and address}` |
| 3 | Purpose of collection | One line per field (account, subscription billing, saved waters and so on) |
| 4 | Voluntary or mandatory, and the consequences of not supplying | Mark each field |
| 5 | Law authorising collection, if any | `{OWNER/legal}` |
| 6 | Cross-border transfers and the protection the data gets there | List every third-party service the build sends user data to (payment provider, weather API if it receives the user's location, chat proxy) with its country. Derive from `src/core` and `src/config`. `{OWNER: confirm}` |
| 7 | Recipients | Same list |
| 8 | Rights of access, correction and objection | Link to Account → "My data" (view, correct, delete) |
| 9 | Right to complain to the Information Regulator, with contact details | `{OWNER: copy current contact details from the Information Regulator}` |

**Draft POPIA addendum (append to `LEGAL_CONTENT.privacy`, D5.2):**
> **How we handle your personal information (POPIA)** — Draft, pending legal review.
> {Responsible party name} ("we") of {address} collects the information listed below directly from you when you create an account or subscribe. {Generated field list, each with purpose and whether it is required.} If you do not supply required information we cannot create your account or process your subscription. We share it only with the service providers listed here, some of which are outside South Africa: {generated processor list with countries}. You can view, correct or delete your information in Account → My data, and you can object to processing. You may complain to the Information Regulator: {contact details}. Our Information Officer is {name, email}.

**Information Officer** ([Michalsons](https://www.michalsons.com/blog/faq-items/how-do-i-register-my-information-officer-with-the-regulator); [Information Regulator eServices](https://eservices.inforegulator.org.za/about/default.aspx)):
- Register "as soon as possible" on the Regulator's eServices portal. No fee is stated. Non-registration is not a criminal offence.
- The default Information Officer is the head of the body (for example the CEO); deputies can be registered too.
- The portal does not accept officers based outside South Africa.
- Both the default and deputy officers must appear in the PAIA manual.
- OWNER: name the officer; put the name in the notice and in REPORT.md.

### 19.2 ECTA s44 cooling-off and consumer rules

- ECTA s44: a consumer may "cancel without reason and without penalty any transaction… of services within seven days after the date of the conclusion of the agreement", with a full refund "within 30 days of the date of cancellation" ([ECTA s44](https://www.acts.co.za/electronic-communications-and-transactions-act-2002/44__cooling_off_period)).
- ECTA s42(2) excludes, among others, services already begun with the consumer's consent, financial services, auctions and date-specific leisure bookings. Where ECTA s44 applies, the CPA s16 five-business-day cooling-off does not ([MJK Inc](https://mjkinc.co.za/compliance/consumer-protection-act/cooling-off-and-cancellation)).
- Whether an R89 subscription delivered immediately falls under the s42(2) "already begun" exclusion is unclear (researchers' inference). **Default: honour 7-day refunds on the first purchase.** OWNER/legal to confirm.
- CPA s14 (fixed-term agreements) may apply to annual plans. Its terms could not be fetched; the commonly cited notice periods are unverified. OWNER/legal.

**Draft clause (append to `LEGAL_CONTENT.terms`, D5.3):**
> **Cooling-off period** — Draft, pending legal review. You may cancel your first FlyGuide Pro purchase within 7 days of subscribing, without giving a reason and without penalty. We will refund the full amount within 30 days of your cancellation. To cancel, use Account → Subscription → Cancel and refund, or contact {support email}.

App: Account → Subscription shows "Cancel and refund" for 7 days after the first payment (`requestRefund(userId,'ecta-7day')`, §19.6); after that, "Cancel at period end".

### 19.3 VAT, GDPR and app stores

| Item | Rule | Source | App action |
|---|---|---|---|
| VAT threshold | Compulsory registration above **R2.3 million** turnover from 1 April 2026 (was R1 million) | [SARS](https://www.sars.gov.za/faq/what-is-the-new-threshold-for-vat-registration/); [Standard Bank](https://www.standardbank.co.za/southafrica/news-and-media/newsroom/budget-2026-delivers-sme-relief-as-vat-threshold-increases-to-r2.3-million) | Do not show "incl. VAT" unless the owner confirms registration (OWNER). The 15% rate and the VAT-inclusive display rule were not confirmed in research |
| Foreign e-services rules | R1 million threshold for foreign suppliers selling into SA; relevant if Apple or Google act as intermediaries | [SARS](https://www.sars.gov.za/latest-news/vat-registration-supply-of-electronic-services-by-foreign-suppliers-and-foreign-intermediaries/) | Note only |
| GDPR trigger | Art 3(2): applies to a non-EU controller "offering goods or services, irrespective of whether a payment… is required" to people in the EU, or monitoring their behaviour in the EU | [GDPR Art. 3](https://gdpr-info.eu/art-3-gdpr/) | Phases 2–3 market to international anglers, so treat GDPR as likely to apply (OWNER/legal). Account → My data (view, correct, delete) covers access and erasure for both POPIA and GDPR |
| Apple | Small Business Program: 15% commission up to US$1m proceeds. EU unified terms from 1 Oct 2026 (title only). 2026 rules on external purchase links for SA-storefront apps: unknown | [Apple SBP](https://developer.apple.com/app-store/small-business-program/); [Apple EU](https://developer.apple.com/support/apps-using-alternative-payment-providers-in-the-eu/) | The PWA uses web checkout. If the app is later wrapped for the stores, IAP rules apply (OWNER) |
| Google Play | 15% on auto-renewing subscriptions in "remaining markets" (SA not named, likely included) | [Google Play help](https://support.google.com/googleplay/android-developer/answer/112622) | same |

### 19.4 Payment providers (fees ex VAT, as published)

| Provider | SA availability | Local card | International card | Other methods | Setup / monthly | Recurring | Settlement / other | Per R89 charge | Source (date) |
|---|---|---|---|---|---|---|---|---|---|
| Stripe | **Not a standard sign-up country** ("Extended network"); routes SA businesses to Paystack. Workaround: Stripe Atlas US entity, US$500 setup + US$100/yr | — | — | — | — | — | — | n/a | [Lilach Bullock, 19 Oct 2026, mod 10 Nov 2026](https://www.lilachbullock.com/stripe-in-south-africa/); [Paystack](https://paystack.com/stripe/south-africa) |
| **Paystack** (Stripe-owned since 2020) | Yes; ZAR | 2.9% + R1 (R1 waived under R10) | 3.1% + R1, settled in ZAR | Capitec Pay / Ozow EFT 2%; Apple Pay | None | Yes, via API | T+2; payouts free | **≈ R3.58** | [Paystack ZA pricing](https://paystack.com/za/pricing) (29 Nov 2026) |
| PayFast | Yes | 3.2% + R2 | — | Instant EFT / Capitec Pay 2% (min R2); Apple/Google/Samsung Pay 3.2% + R2 | None; custom pricing above R50k/month | No separate recurring fee stated | Payout R8.70; refund R2 | ≈ R4.85 | [PayFast fees](https://payfast.io/fees/) (mod 12 Nov 2026) |
| Peach Payments | Yes | 3DS 2.95% + R1.50 | 3.50% + R1.50 | Pay by Bank / Capitec Pay 1.50% + R1.50 | **Conflict:** FAQ says no monthly fee on Growth; table lists R200/month tokenisation | Recurring / non-3DS 3.50% + R1.50; subscriptions supported | Next-day settlement | ≈ R4.62 (+ possible R200/month) | [Peach pricing](https://www.peachpayments.com/pricing) |
| Yoco | Yes | Core plan 2.30–3.20% under R50k/month; online "about 0.5% more" than card-machine fees | — | — | Core R0; Plus R249/mo; Pro R499/mo | Not stated | POS-oriented | not computed (online rate not published) | [Yoco fees](https://www.yoco.com/za/fees/) |
| PayPal ZA | Yes | 3.40% + fixed fee | 4.40% + fixed fee | Currency conversion 3–4% | — | Not shown | ZAR fixed fee not shown | ≥ R3.03 + fixed fee | [PayPal ZA](https://www.paypal.com/za/business/paypal-business-fees) |
| App-store IAP | Apple / Google | 15% | 15% | — | Developer accounts | Yes | — | ≈ R13.35 | §19.3 |

**Cost per charge** (computed from the published rates; ex VAT; excludes monthly fees):

| Charge | Paystack (local) | PayFast | Peach (recurring) | IAP 15% |
|---|---|---|---|---|
| R89 monthly | R3.58 | R4.85 | R4.62 | R13.35 |
| R749 annual (v19) | R22.72 | R25.97 | R27.72 | R112.35 |
| R961.20 annual (10% off) | R28.87 | R32.76 | R35.14 | R144.18 |

Gaps (log in REPORT.md): Paystack dunning and card-updater support; PayFast tokenisation terms; Yoco online subscriptions; Stripe Billing via a foreign entity charging SA consumers in ZAR; PayPal's ZAR fixed fee.

### 19.5 Pricing conflict (OD-1)

| Figure | Value | Note |
|---|---|---|
| Monthly | R89 | owner and v19 agree |
| 12 × monthly | R1,068 | |
| Owner's stated rule (10% off yearly) | **R961.20/year** | R1,068 × 0.9 |
| v19 code | **R749/year**, label "save 30%" | R749 is 29.9% off R1,068 |

Build with the v19 values in `src/config/pricing.js` (`{monthly:89, annual:749, annualSaveLabel:'save 30%', currency:'ZAR', trialDays:7}`, B3). The Plan screen, paywall, terms and REPORT.md read prices only from this file. Test: change `annual` to 961.20 and `annualSaveLabel` to `'save 10%'`; every price string in the UI updates and no other file changes. Indicative only: at R89/month FlyGuide costs about the same as or more than Fishbrain's monthly plan; the exchange rate was not verified.

### 19.6 What the app must implement

**Adapter interface** (`src/core/payments/index.js`; providers in `simulate.js`, `paystack.js`, `payfast.js`, `stripe.js`, B3):
```js
/** @typedef {'monthly'|'annual'} Plan */
PaymentProvider = {
  id: 'simulate'|'paystack'|'payfast'|'stripe',
  ready(): Promise<boolean>,                       // config present and backend reachable
  startCheckout({plan, email, userId}):            // client: opens hosted checkout or popup
    Promise<{status:'redirect'|'popup'|'simulated', url?:string}>,
  getStatus(userId):                               // via backend only
    Promise<{active:boolean, plan:Plan|null, renewsAt:string|null, provider:string, firstPaidAt:string|null}>,
  cancel(userId): Promise<{ok:boolean}>,           // via backend; cancel at period end
  requestRefund(userId, reason:'ecta-7day'|'other'): Promise<{ok:boolean}>  // via backend
}
// index.js exports getProvider() → PAYMENT.provider; unknown value → 'simulate' + console warning
```

**Provider config** (`src/config/payment.js`, extends B3):
```js
PAYMENT = {
  provider: 'simulate',                 // OD-2: 'paystack' | 'payfast' | 'stripe'
  backendUrl: '',                       // same small backend as the chat proxy; required for any live provider
  currency: 'ZAR',
  paystack: { publicKey:'', planMonthly:'', planAnnual:'' },   // plan codes from the Paystack dashboard
  payfast:  { merchantId:'', merchantKey:'' },                 // stub only; passphrase lives on the backend
  stripe:   { /* v19 placeholders unchanged */ },
  refundWindowDays: 7                   // ECTA s44
}
```

Rules:
- **Never put a secret key in client code** (B14). Subscription creation, webhook signature checks, cancellation and refunds run on the backend. With `backendUrl` empty, a live provider value falls back to `simulate` and the Plan screen shows "Payments are not live yet".
- Paystack adapter: written in full against Paystack's hosted checkout and plan codes. PayFast: stub returning `{status:'simulated'}`. Stripe: keep the v19 code path behind the adapter, unused.
- Plan screen footer: "Cancel anytime · Secure card payment" (OD-3, D5.1).
- Pricing comes only from `pricing.js`. Currency is always ZAR in phase 1.
- Account → Subscription: status, renew date, "Cancel and refund" within `refundWindowDays` of `firstPaidAt`, otherwise "Cancel at period end".
- Tests (extend B12.8): `simulate` end to end; provider switch; no secret-looking strings (`sk_`, `secret`) in `dist/`; refund button visible on day 6 and hidden on day 8 (mock clock).

## 20. Data sources and licences

Load the summary into REPORT.md (B1) and the in-app About → Data sources screen. Show each required attribution string wherever that data appears.

| Data | Source | Licence / commercial terms | Cost | How FlyGuide uses it | Risk |
|---|---|---|---|---|---|
| Weather forecast (and SST via Marine API) | Open-Meteo | Data CC BY 4.0, credit link "Weather data by Open-Meteo.com". Free API is non-commercial (<10,000 calls/day, 5,000/h, 600/min). "Apps with subscriptions or advertising… count as commercial use." Some underlying sources carry their own licences (Copernicus Marine, GloFAS, Météo-France) | Paid tiers Standard 1M calls/mo, Professional 5M, Enterprise 50M+; prices not on the pages fetched; billed via Stripe | Conditions inputs (wind, cloud, temperature change). Code reads `OPEN_METEO_API_KEY`; with no key it uses the free endpoint and shows the credit (OD-4) | **High** until a paid plan is bought |
| SA weather | SAWS | Not researched | unknown | Not used | Do not integrate until terms are checked |
| River flow (SA) | DWS NIWIS (~77 real-time gauges, figure marked "?"; real-time unverified, sampled 00/06/12/18h; verified data from HYDSTRA weekly) | Copyright DWS. Free, "may not be sold to third parties", "restricted to academic, research or personal use"; acknowledge DWS | free | **Not shown** (B14). Possible only with written DWS permission (OWNER) | **High** if used in Pro |
| Dam levels (SA) | DWS weekly PDFs | Terms not fetched | — | Not used | — |
| Tides | WorldTides | 1 credit per location for 7 days of high/low. Mobile from US$4.99/mo (20,000 credits); Individual US$3.99/yr (1,000 credits); caching per end user. Website plans (US$7.49/mo+) cover public non-login pages only and "don't cover login-protected web apps or distribution to mobile apps". Station list may be cached | as stated | **Phase 1: none.** Spring/neap estimated from the local moon phase (B3 `tides.js`). A tide API needs a per-user mobile plan or another provider (OWNER) | Medium |
| Tides (official SA) | SANHO (SA Navy Hydrographic Office) | App licensing terms not found | unknown | Not used | — |
| Moon phase, sunrise, sunset | Computed locally (SunCalc-type algorithm) | No API licence needed (researchers' inference; no source fetched) | free | Moon and light rules; spring/neap estimate | Low |
| Satellite map imagery | EOX Sentinel-2 cloudless | **2016 mosaic CC BY 4.0 only.** 2018–2025 are CC BY-NC-SA 4.0; commercial use of those years needs the EOX Commercial Attribution-RestrictedUse 1.2 licence (prices on request). Attribution must be visible wherever imagery appears: "EOxCloudless 2016 by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)" (copy the exact string from EOX at build, B4) | free (2016) | All baked map imagery (B4) | Low with 2016; **STOP** if another year is fetched |
| Map tiles (alternative) | MapTiler Cloud | Free US$0: 5k map sessions, 100k requests, for "testing, PoC, prototyping, personal, or non-commercial use". Flex US$30/mo: 25k sessions, 500k requests; overage US$2.50/1k sessions. Satellite style exists | as stated | Not used in v21 | Medium (free tier not commercial) |
| Map tiles (alternative) | Mapbox | GL JS free to 50,000 loads/mo, then US$5.00/1k. Mobile SDK free to 25,000 MAU, then US$4.00/1k. Raster tiles (incl. Satellite) free to 750,000 requests/mo, then US$0.25/1k | as stated | Not used in v21 | Low–medium |
| Country borders | Natural Earth (via `world-atlas` `countries-10m.json`, E1) | Licence not checked in this research | — | Africa overview borders and country ids | Confirm the licence at build and record it in REPORT.md |
| Fish species data | FishBase (rfishbase 5.0.4 reads parquet snapshots 19.04–24.07 from Source Cooperative S3; snapshots can lag fishbase.org) | Package page lists "CC0"; unclear whether that covers the data or only the code. Widely reported as CC BY-NC (not confirmed) | free | Reference links only. Do not bundle FishBase data | Medium |
| Occurrence records | GBIF | Per dataset: CC0, CC BY or CC BY-NC (standardised since Aug 2016). For CC BY-NC, contact publishers if use could be commercial | free | Not used in v21. If added: keep CC0 and CC BY records only, with per-dataset credit | Low if filtered |
| Coordinates, facts | Wikipedia; GeoNames | Licences not checked in this research | free | Point coordinates and facts only, cited per record (E, D6). Do not copy text | Low |
| Images | Wikimedia Commons | Per-file CC licences; not fetched | free | **Not used.** New regions use the typographic hero (Part C) | — |
| Reports, operator and club pages, FOSAF guides | FOSAF, CPS, WTA, operators | Content terms not checked | free | Cite and link per record. Do not copy text or photos | Low |
| Travel advice | UK FCDO (gov.uk) | Terms not checked | free | Advisory text summarised with source and date (§17) | Low |

## 21. Rollout phases

**Build phases vs launch waves.** Build phases stay exactly as Part B defines them (B1: phase 2 = LS, NA, BW, ZW, ZM, SC, MU, KE; phase 3 = all remaining countries). All three are built and tested. The owner's launch order below is a separate visibility setting: NEW `src/config/rollout.js` → `ROLLOUT = {wave:1, show:[...iso2]}`, applied after the phase filter. Countries in the build but not in `show` stay in data and are not rendered (same rule as B12.6). Log this mapping in REPORT.md (OD-5).

| Wave | Scope (E2 region keys) | Build + flag | Gating criteria (all must be met before release) | Partners |
|---|---|---|---|---|
| **1. South Africa** | Legacy `dullstroom`, `kzn`, `ec`, `cape` with every Part D correction applied; new `za_clarens`, `za_escarpment`, `za_vaal_orange`, `za_cederberg`, `za_jozini`, `za_amatola`; estuaries and coast `za_kzn_coast`, `za_garden_route`, `za_sunshine_coast`, `za_west_overberg` | `--phase=1`, `ROLLOUT.wave=1`, `show:['ZA']` (Royal Jozini shown under `za_jozini` with tag SZ) | OD-1 (price), OD-2 (provider live with backend), OD-4 (Open-Meteo paid plan) and OD-6 (legal text) decided; POPIA notice live and Information Officer registered; every ZA regulation card (§16.1a–d) renders with source and last-verified date; Ezemvelo 2026/27 tariff and KZN trout-river dates re-checked, or the `expired`/unknown flags shown; CPS season confirmed or flagged; DFFE price shown as conflict with portal link; FMD alerts live; all B12 tests pass | FOSAF (reports, species guides, NEMBA status), CPS, Natal Fly Fishers' Club, WTA, Mavungana (Dullstroom day waters, Ash River, Garden Route estuaries) |
| **2. Lesotho and Zambezi–Okavango** | `ls_highlands`; `na_zambezi`, `na_kavango` (`na_central`, `na_coast` optional, low priority); `bw_panhandle`, `bw_chobe`; `zw_nyanga`, `zw_kariba`, `zw_mana`; `zm_upper_zambezi`, `zm_lower_zambezi` | `--phase=2`, `ROLLOUT.wave=2`, `show:['ZA','LS','NA','BW','ZW','ZM']` (SC, MU, KE hidden) | Closed-season gates tested: Zambia 1 Dec–28 Feb, Namibia Zambezi/Chobe 1 Dec–28 Feb, Botswana 1 Jan–end Feb; Zambia sport-angling exemption question logged; Nyanga season conflict resolved with ZimParks or both seasons shown; Lesotho Motebong vs Makhangoa conflict shown; phase-2 imagery and HTML budgets met (B3, B4); wildlife hazard chips live (§17.2) | FOSAF (tigerfish guide; East Free State & Lesotho reports). Booking agents for Bokong and lodges: Aardvark McLeod (optional, §18.2) |
| **3. Indian Ocean atolls and Kenya/Tanzania** | `sc_outer_atolls`, `mu_st_brandon`; `ke_highlands`, `ke_rift`, `ke_coast`; `tz_kilombero`, `tz_nyerere`, `tz_lakes`, `tz_kili` | `--phase=3`, `ROLLOUT.wave=3`, `show:` wave 2 + `['SC','MU','KE','TZ']` | Seychelles recreational provisions in the SFA Act 2024 / Fisheries and Aquaculture Act 2025 reviewed; IDC cap conflict shown; Kenya county licence amount found or `nodata` fallback shown; KWS per-line fee conflict resolved or both shown; Tanzania licence `nodata` fallback; tide approach for flats decided (moon estimate, or a commercial tide licence); Lamu advisory chip on `ke_coast` | Blue Safari / BTT (atoll seasons, conservation data), Kenya Fly Fishers' Club, SOSF D'Arros (GT research) |
| **Later candidates** | `ma_atlas`, `ma_atlantic`, `eg_nasser`, `ga_loango`, `ao_coast`, `ug_murchison`, `mw_lake`, `mw_highlands`, `mw_shire`, `mz_inland`, `mz_coast`, `et_bale`, `et_rift`, `mg_north`, `zm_tanganyika`, `congo_basin`; `mz_north`, `sd_nubian` (block advisories: info and banner only) | `--phase=3`, added to `show` one country at a time | Per country: an official regulation row or the `nodata` fallback; advisory row present and dated; ANEF arrêté (No-Kill list, fees) for Morocco; UWA tariff after June 2026 for Uganda | Fédération marocaine de la pêche écologique (Morocco No-Kill list), African Parks (Chinko, Bazaruto) |
| Info only | Every country E1 marks `info` or `not-researched` | `--phase=3` | Country card renders with "No known fly fishery" or "No information yet" | — |

Test (extend B12.6): for each wave, the rendered UI contains only the `show` countries; hidden countries' hazards and operators do not render.

### 21.1 Competitors

| App | Coverage | Price | Ratings / scale | Gap FlyGuide fills | Source |
|---|---|---|---|---|---|
| TroutRoutes (onX) | **US only**: 50,000+ streams in the 48 contiguous states; regulations layer; USGS gauges; offline maps | PRO US$39.99/yr or US$9.99/mo; Single-State US$19.99/yr | 4.5 (about 3.9K ratings); v5.4.10 (Nov) | No African coverage | [App Store](https://apps.apple.com/us/app/troutroutes-fly-fishing-app/id1423989574) |
| Fishbrain | Generalist, global; SA trout page | Monthly US$12.99/14.99, Quarterly US$41.99, **Annual US$79.99** | 4.7 (78K ratings). Pro: ad-free, exact catch locations, AI spot prediction, BiteTime forecasts, depth maps, unlimited waypoints | Not fly-specific; no SA rules, hatches or fly patterns | [App Store](https://apps.apple.com/us/app/fishbrain-fishing-app/id477967747); [Fishbrain help](https://fishbrain.helpshift.com/hc/en/3-fishbrain---social-fishing-forecast-app/faq/230-what-is-included-in-fishbrain-pro); [Fishbrain ZA](https://fishbrain.com/fishing/za/trout) |
| onWater | SA page: 1,795 lakes and 3,521 rivers (5,316 waters), **80 access points**, 243 boat ramps, **0 shops**; 9 provinces, ~70 cities, 11 national parks; species guides; mentions Dullstroom, EC trout and yellowfish on fly | onWater+/Pro tiers (base prices unknown; Black Friday 50% off) | — | Thin access and club data; no shops; no SA rules engine | [onWater ZA](https://www.onwaterapp.com/za) |
| FlyFishFinder | Fly-specific iOS app | not reviewed | — | — | [App Store](https://apps.apple.com/us/app/-/id6446231902) |

**Gap FlyGuide fills:** SA and African regulations (NEMBA status, provincial licences, the DFFE permit helper); fly-specific hatch and pattern content for local species (yellowfish, tigerfish, trout, GT); club and private stillwater directories; ZAR pricing. No competitor found offers African fly-specific hatch, pattern and regulation content. Not researched: Fishing Points, FishAngler, onX Fish, Orvis, Riverbed, local SA club or booking apps.

### 21.2 Market figures (for the About screen and pitch copy; cite every figure)

| Figure | Value | Source | flags |
|---|---|---|---|
| SA recreational anglers | 1,327,633 participants (about 2.4% of the population); about 63.9 million fishing days | Potts et al. 2022, *Fish. Manag. Ecol.* 29(1):29–43, cited in [Water SA v51 n1 (2025)](https://scielo.org.za/pdf/wsa/v51n1/07.pdf) | — |
| SA recreational fishing value | ZAR 32.6 billion a year | same | — |
| SA inland anglers | about 750,000 | Nyboer et al. 2022, in [Water SA 2025](https://scielo.org.za/pdf/wsa/v51n1/07.pdf) | — |
| Earlier estimate | about R52 billion a year and 137,000+ jobs (Aug 2018) | [NWU News](https://news.nwu.ac.za/south-africa%25E2%2580%2599s-most-economic-significant-leisure-activity-under-severe-threat) | old, conflict (method differs from Potts) |
| SA trout sector | about R1.8 billion a year to GDP and about 13,000 jobs (Cobus Venter, 2014; method not disclosed) | [Daily Maverick, 24 Apr 2024](https://www.dailymaverick.co.za/article/2024-04-24-trout-fishing-weekend-a-reminder-that-sa-still-has-clean-waters/) | old, unverified |
| SASACC affiliated anglers | 28,433 (2016) | [Water SA 2017](https://watersa.net/article/download/10618/16072/65544) | old |
| Free State angling licences sold | 8,256 (2013); 7,710 (2014) | same | old |
| SA fly anglers | **No national count exists** (FOSAF, SAFFA or DFFE); FOSAF reports "some decline in membership" (2024) | [FOSAF Chair Report 2024](https://fosaf.org.za/documents/FOSAF%20Chair%20Report%202024.pdf) | nodata |
| Seychelles outer-atoll capacity | IDC caps: Alphonse 12, Farquhar 10, Cosmoledo 8, Astove 4 anglers (2024): high value, low volume | [SNA](https://m.seychellesnewsagency.com/view_news.php?id=20383) | conflict (Aardvark capacities) |

Do not show a fly-angler market size anywhere in the app; none is sourced.

---

## 22. Skills to load

Load these if available: `design`, `ui-ux-pro-max`, `emil-design-skill`, `animate-skill`, `choreograph-skill`, `animation-performance-skill`, `review-animations-skill`, `pick-ui-library-skill`, `photoreal-web-imagery` (its web‑delivery and colour‑grading guidance applies to the satellite images, including the Africa overview). If unavailable, the rules in sections 6–8 already encode them.

- Library choice: stay vanilla (no React), keep Chart.js for charts; hand‑build the sheet, toast and accordion following the Vaul/Sonner principles in sections 6–7.
- After building, run an animation review against section 7 and an animation performance pass:
  - composite‑only properties;
  - no backdrop‑filter on moving content;
  - rAF‑coalesced pointer rendering;
  - no heavy work during flights (no region switch rebuilds, no label placement pass, no image decode on the main path).
- Fix findings before finishing.

---

## 23. Tests and acceptance (Playwright)

Run in Chromium at **390×844** and **1440×900**. Block external network in tests (fonts/CDN may fail; that must not break anything). Tests 1–11 run on the phase-1 build (`dist/FlyGuide_v21.html`); tests 12–20 run on the builds they name.

### 23.1 Core tests (from v20, phase 1)
1. **No page errors** on load and through every flow.
2. **Sandbox test**: load `dist/FlyGuide_v21.html` via `srcdoc` into `<iframe sandbox="allow-scripts">` (no `allow-forms`, no `allow-same-origin`). In the frame:
   - create an account (POPIA notice shows; "I understand" writes `fg_consent`) → plan screen shows once → start trial → Pro is true;
   - sign out (lands on the Sign in tab, plan screen hidden) → sign in again (no plan screen);
   - wrong password shows "Incorrect password. Please try again.";
   - guest → avatar → sign in with Enter key works;
   - catch log save and chat send buttons respond.
3. **Map**:
   - phase 1 opens on the SA country view; the country view fits South Africa at both sizes with no clipped region labels;
   - tapping each region flies in; detail imagery becomes visible (opacity 1) and is sharp (check its natural pixel density ≥ 1× screen at the region fit);
   - pins align with imagery (screenshot each region); pin tap opens detail;
   - Fish here sets the venue and opens Recommend;
   - guest tapping a Pro region shows the lock banner and Fish here opens the plan screen;
   - breadcrumb never clipped (focus each marker with Tab and assert `scrollLeft === 0`);
   - Escape goes up one level; Ctrl+wheel zooms; pinch zoom works (emulated touch).
4. **Recommend** returns 4 cards for every legacy region and venue (including the §12 Cape additions and legacy extras); print card renders.
5. **Paywall**: guest sees banners and locked content; owner email gets everything. Rules and permits and the Africa map browse are open to guests.
6. **Catch log**: save → entry appears → delete via confirm sheet → gone. CSV export function doesn't throw.
7. **Learn**: all 7 tabs render, accordions toggle with keyboard; the Regulations tab has the "See all rules" link.
8. **Reduced motion** emulation: map jumps instantly at every level; no transform animations.
9. **Layout**: no horizontal overflow at 390 px on any panel, including `rules`.
10. **Budget**: report the HTML size, map imagery size and data JSON size for each phase; fail if any is over the section 3 limits.
11. **Screenshots** to `dist/screenshots/`, at both sizes: auth, explore hero, map country, map region ×4, venue selected, recommend results, fly box, learn (accordion open), hatch, rig result, tippet result, catch log, stats empty, chat, more sheet, account sheet, alerts, plan screen, legal modal. Look at them and fix anything that looks off before finishing.

### 23.2 Africa tests (new)
12. **Data validation**, all phases (`tests/data.spec.ts`, also run by `validate-data.mjs`):
    - every record is valid against the §11 schema;
    - every month string is 12 characters from `PGTWXU`;
    - every regulation has `sourceUrl`, `lastVerified` and `confidence`;
    - every rule has an `evidence` tag;
    - the coordinate sanity check from 4.6 passes;
    - no orphan foreign keys.
13. **Corrections applied** (phase 1):
    - EC hatch June, July and August are not `wd` and do not mention "Closed season (most WTA waters)";
    - KZN July rating is `closed`;
    - fly `ddd` name contains "Duckworth's Dargle Delight";
    - Witte access contains "Cape Piscatorial Society";
    - `rainbow_valley` p equals `[29.9329,-25.4083]`;
    - the Smalblaar description does not contain "no wading required";
    - `corrections.applied.json` lists every §12 patch with before and after values.
14. **Gates** (`tests/gates.spec.ts`):
    - KZN Mooi River, July, target trout: closed banner, and 4 cards for scalies;
    - Zambezi Upper (phase 2), January: closed banner;
    - Sudan Nubian Flats (phase 3): advisory banner, and no Fish here or print;
    - a `tbd` water has no pin.
15. **Generic scoring** (`tests/scoring-generic.spec.ts`): for every non-legacy region × water × month, Recommend returns 4 cards. Scoring is deterministic: the same ctx gives the same order.
16. **Map, Africa levels**:
    - the Africa view fits at both sizes;
    - no label overlaps at 390 × 844 and 1440 × 900;
    - Escape order is region → country → Africa;
    - phase 1 opens on the SA country view; phases 2–3 open on the Africa view.
17. **Phase builds** (`tests/phases.spec.ts`): each phase file meets its budget (section 3). The phase-1 file contains no phase-3-only country names in visible UI. It may contain them in data.
18. **Rules panel**: cards render for every §16 row. Expired items show the `Expired` pill. Every card shows a source link and a last verified date.
19. **Payments**:
    - with `provider:'simulate'` the v19 trial and Pro flow behaves exactly as before;
    - with `provider:'paystack'` and an empty key, the flow falls back to simulate and logs one console warning, with no page error.
20. **Screenshots** (additional), at both sizes: Africa view, a country view (Lesotho), the rules panel, an advisory banner (Sudan), a closed-season banner (KZN July), and the permit wallet.

---

## 24. STOP conditions (ask the user before continuing)
- The EOX 2016 layer isn't CC BY 4.0, the EOX licence page no longer states that the 2016 mosaic is CC BY 4.0, EOX's terms forbid this use, or the tiles can't be reached.
- The imagery can't fit the phase-1 size budget without visible quality loss. Propose options (fewer LOD layers, smaller detail area, lower zoom).
- The phase-2 or phase-3 imagery or HTML budget cannot be met. Offer options (a)–(c) from 4.2.
- Any v19 content or logic can't be extracted exactly.
- A §12 correction's `old` value does not match the extracted v19 value, or matches more than one place.
- **Do not STOP** for owner decisions OD-1 to OD-6. Build with the defaults and list them in `REPORT.md`.

---

## 25. Known limitations (carry over and list in REPORT.md)
- Accounts are stored in each browser (`fg_users` with base64 passwords). This is a demo, not secure auth. v19 code has notes for moving to Supabase; don't build that now unless asked.
- `FLYGUIDE_API_KEY` in client code would expose the key; chat needs a small backend proxy before launch.
- Payments are simulated until OD-2 is decided. Stripe links stay placeholders. Paystack subscription creation and webhook verification need the same small backend as the chat proxy. **Never put a secret key in client code.**
- Open-Meteo use in a paid product needs a paid plan (OD-4).
- In the claude.ai preview, live weather, Wikipedia photos, chat, CSV download and printing are blocked by the sandbox; they work on a normal host. In the preview, accounts, consent and the permit wallet last only for the visit.
- The regulation data is a dated snapshot (29 Nov 2026). Many tariffs expired during 2026 (Ezemvelo on 31 Oct 2026; UWA probably in June 2026). The app shows rules with their dates. It is not a legal authority.
- DWS river flows are **not** shown, because they are licensed for academic, research or personal use only. Tides are estimated as spring or neap from the moon phase. No tide-height API is used until a commercial tide licence is chosen (§20).
- Venue pins mark general areas, not access points. Pins marked "Approximate location" are estimates from general geography and are labelled as such.
- Travel advisories come from the UK FCDO and carry the dates given in §17. Users must check current advice.
- The POPIA addendum and ECTA clause are drafts pending legal review (OD-6).

---

## 26. Final report (end of run)
Summarise in `REPORT.md` and in chat:
- what changed from v19 (and from v20, if a v20 project was the starting point);
- the final files and their sizes, per phase (HTML, map imagery, data JSON);
- imagery sources and licence confirmations, with the exact attribution text copied from the EOX licence page;
- the corrections log (`corrections.applied.json` summary, plus every hit from the §12 consistency scan of `NOTIFICATIONS` and the Learn `regs` text);
- the owner-decisions table (OD-1 to OD-6) under "Owner decisions needed";
- the final coordinate table for all waters, with precision, source and confidence;
- every catalogue record flagged `estimate`, `tbd`, `unverified`, `conflict` or `expired`;
- the data-source licence summary (§20);
- border ids missing from `countries-10m.json`;
- test results and the screenshots location;
- anything skipped or uncertain.

