# Offline US SVG Map Geometry, CA HSS Grades 3–5 Geography Standards & State/Capital Provenance

**Ticket:** [FEN-56](https://linear.app/fengyan-studio/issue/FEN-56/research-offline-us-svg-map-geometry-and-ca-hss-3-5-geography) (Parent: [FEN-55](https://linear.app/fengyan-studio/issue/FEN-55/wayfinder-us-50-states-and-capitals-game-grades-3-5))
**Scope:** Primary-source evaluation of commercial-safe offline (`file://`-safe) US SVG map sources (`PLAT-1`, `PLAT-2`), exact California History–Social Science (`CA HSS`) Grade 3–5 geography standards and canonical 5-region US state groupings, and authoritative state/capital dataset provenance plus Web Speech API pronunciation considerations for **Voice Narration**.

---

## 1. Commercial-Safe Offline US SVG Map Geometry (`PLAT-1` / `PLAT-2`)

Per platform boundaries, the map must work with zero build steps, zero runtime CDN dependencies, and full `file://` compatibility (`PLAT-1`), while avoiding restrictive copyleft (`CC BY-SA`) or non-commercial (`CC BY-NC`) licenses (`PLAT-2`).

### Candidate Comparison

| Source | License & Commercial Safety | Format & Size | Projection & Insets | Path IDs & East Coast Clarity (RI, DE, CT, NJ, MD, MA, VT, NH) |
| :--- | :--- | :--- | :--- | :--- |
| **Wikimedia Commons: `File:Blank US Map (states only).svg`** (author: Heitordp) | **CC0 1.0 Universal** (Public Domain dedication). Commercial-safe; zero attribution required. | Pure SVG, **~57 KB** raw (~35–45 KB after stripping metadata/DC). | Pre-projected Albers USA (`viewBox="0 0 959 593"`) with Alaska & Hawaii insets in lower-left. | Clean per-state `<path>` elements with standard 2-letter USPS IDs (`id="RI"`, `id="DE"`, `id="CT"`, `id="NJ"`, `id="MD"`, `id="MA"`, `id="VT"`, `id="NH"`, etc.). Includes `id="DC"` (must be stripped or set `pointer-events="none"` for a 50-state game). Crisp vector outlines scale cleanly under dynamic SVG `viewBox` zoom. |
| **D3 `us-atlas` (`states-albers-10m.json`)** (Mike Bostock / TopoJSON) | **ISC License** (permissive, commercial-safe; requires preserving copyright/license notice). Underlying US Census geometry is Public Domain. | TopoJSON, **~6.6 KB** raw (~2–3 KB gzipped); pre-rendered static SVG is **~40–55 KB**. | Pre-projected `d3.geoAlbersUsa` (`975 × 610` viewport) with AK & HI insets. | Uses 2-digit FIPS/ANSI state IDs (e.g., `06` for CA), requiring a one-time offline Node/D3 script to bake static `<path id="XX">` SVG paths (or runtime `topojson-client`, which adds dependency weight). Clean 1:10M Census boundaries for all small East Coast states. |
| **US Census Bureau Cartographic Boundary Files** (`cb_2023_us_state_20m` / `5m`) | **Public Domain** (17 U.S.C. § 105, US Federal Government work). Commercial-safe; attribution customary, not legally required. | Shapefile / GeoJSON (~220 KB–1.5 MB raw). | Unprojected geographic coordinates; requires offline projection (`geoAlbersUsa`) + AK/HI inset placement + SVG export. | Authoritative upstream geometry (`5m` has sharp East Coast coastlines; `20m` is lighter but coarser on RI/DE). Requires offline GIS/D3 conversion pipeline before bundling. |
| **Natural Earth** (`ne_10m_admin_1_states_provinces` / `ne_50m`) | **Public Domain** (explicit dedication by authors). Commercial-safe; no permission or attribution required. | Shapefile / GeoJSON (global dataset; must filter to US). | Unprojected; requires offline filtering, projection, and AK/HI inset placement. | `1:10m` has good East Coast fidelity; `1:50m` is noticeably coarser for Rhode Island and Delaware. More conversion effort than pre-projected US sources. |
| **SimpleMaps Free US SVG Map** (`us.svg`) | **MIT License with site redistribution caveat** (free for personal/commercial apps; attribution optional; cannot redistribute/sell blank map "as is" as a standalone map collection). | Pure SVG (~45–60 KB). | Pre-projected Albers USA with AK & HI insets. | Clean 2-letter `<path id="XX">` IDs and sharp East Coast paths. Viable fallback, but the "no standalone redistribution" caveat makes CC0 / Federal Public Domain legally cleaner for an open repository. |

### Excluded Licenses (`PLAT-2`)
- **Do not use** Wikimedia US maps licensed under **CC BY-SA** (share-alike copyleft) or any third-party vector maps under **CC BY-NC** (non-commercial) or **SimpleMaps paid HTML5 plugin tiers** (which require paid licenses or mandatory backlinks).

### Recommendation & East Coast Zoom-In Engineering Note
1. **Primary recommendation:** Bundle **Wikimedia Commons `File:Blank US Map (states only).svg` (CC0 1.0)** directly as an inline SVG template inside the game module (or a lightweight `db/*.js` geometry helper) so it loads synchronously over `file://` with zero `fetch()` CORS issues and zero external runtime libraries. Strip `DC` (or render it non-interactive) so exactly 50 state `<path>` elements are interactive.
2. **Secondary option:** If deterministic regeneration from upstream federal data is ever needed, run a one-time dev script against **`us-atlas@3/states-albers-10m.json`** (ISC + US Census Public Domain) to emit static `<path id="XX">` strings and include the ISC notice in the file header.
3. **East Coast hit-target ergonomics:** At full `959 × 593` viewBox scale on typical laptop/tablet screens (~600–800 px wide), Rhode Island (~10 × 14 SVG units) and Delaware (~12 × 22 SVG units) render at roughly 6–15 CSS pixels — well below comfortable click/touch targets. Because the CC0 SVG uses clean vector paths, animating or switching the SVG `viewBox` to an East Coast bounding box (roughly `x=680..960, y=50..340`, ~3.3× zoom) makes `RI`, `DE`, `CT`, `NJ`, `MD`, `MA`, `VT`, and `NH` large, legible, and accurately clickable without bitmap blur, directly supporting the settled **East Coast zoom-in UX** in FEN-55.

*Primary Sources:*
- Wikimedia Commons, *File:Blank US Map (states only).svg* (CC0 1.0 Universal): `https://commons.wikimedia.org/wiki/File:Blank_US_Map_(states_only).svg`
- Creative Commons CC0 1.0 Universal Legal Code: `https://creativecommons.org/publicdomain/zero/1.0/`
- `topojson/us-atlas` GitHub Repository & ISC License: `https://github.com/topojson/us-atlas`
- U.S. Census Bureau, *Cartographic Boundary Files* & 17 U.S.C. § 105: `https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html`
- Natural Earth Terms of Use (Public Domain): `https://www.naturalearthdata.com/about/terms-of-use/`
- SimpleMaps Free SVG Map Library License: `https://simplemaps.com/resources/svg-maps`

---

## 2. California History–Social Science (`CA HSS`) Grades 3–5 Geography Standards & 5-Region Grouping

### Exact CA HSS Standards Progression

Adopted by the California State Board of Education and published by the California Department of Education (CDE):

| Grade | Theme | Standard | Exact CDE Standard Text & Key Sub-Standards | Game Progression Role |
| :--- | :--- | :--- | :--- | :--- |
| **Grade 3** | *Continuity and Change* | **HSS 3.1** | **3.1:** *Students describe the physical and human geography and use maps, tables, graphs, photographs, and charts to organize information about people, places, and environments in a spatial context.*<br>**3.1.1:** Identify geographical features in their local region (e.g., deserts, mountains, valleys, hills, coastal areas, oceans, lakes).<br>**3.1.2:** Trace the ways in which people have used the resources of the local region and modified the physical environment. | **Foundational map literacy:** Introduces US regions, basic map reading, and a gentle curated starter subset of recognizable states (anchored in California and major regional landmarks) before full 50-state recall. |
| **Grade 4** | *California: A Changing State* | **HSS 4.1** | **4.1:** *Students demonstrate an understanding of the physical and human geographic features that define places and regions in California.*<br>**4.1.1:** Explain and use the coordinate grid system of latitude and longitude to determine the absolute locations of places in California and on Earth.<br>**4.1.2:** Distinguish between the North and South Poles; the equator and the prime meridian; the tropics; and the hemispheres, using coordinates to plot locations.<br>**4.1.3:** Identify the state capital and describe the various regions of California, including how their characteristics and physical environments (e.g., water, landforms, vegetation, climate) affect human activity.<br>**4.1.4:** Identify the locations of the Pacific Ocean, rivers, valleys, and mountain passes and explain their effects on the growth of towns.<br>**4.1.5:** Use maps, charts, and pictures to describe how communities in California vary in land use, vegetation, wildlife, climate, population density, architecture, services, and transportation. | **Regional & state-capital bridge:** Builds on California's state capital (*Sacramento*) and regional map reading to expand across all 5 US regions, cardinal directions, and progressive state/capital mastery. |
| **Grade 5** | *United States History and Geography: Making a New Nation* | **HSS 5.9** | **5.9:** *Students know the location of the current 50 states and the names of their capitals.* | **Full mastery & exam readiness:** Complete 50 states, 50 capitals, map location, and typed spelling recall (including the 50-State Grand Tour exam simulation). |

*Primary Sources:*
- California Department of Education (CDE), *History–Social Science Content Standards for California Public Schools, Kindergarten Through Grade Twelve*: `https://www.cde.ca.gov/be/st/ss/documents/histsocscistnd.pdf`
- CDE History–Social Science Standards Portal: `https://www.cde.ca.gov/be/st/ss/`

### Canonical 5-Region US State Grouping (Elementary Curriculum Standard)

While the U.S. Census Bureau uses **4 statistical regions** (Northeast, Midwest, South, West), elementary social studies curricula and classroom geography maps (e.g., National Geographic education frameworks and US elementary textbooks) divide the 50 states into **5 regions** that reflect shared climate, landforms, and history — matching the 5-leg **Cross-Country Passport** structure in FEN-55:

| Region | Count | States (2-Letter Postal Code) |
| :--- | :---: | :--- |
| **West** | 11 | Washington (`WA`), Oregon (`OR`), California (`CA`), Alaska (`AK`), Hawaii (`HI`), Idaho (`ID`), Montana (`MT`), Wyoming (`WY`), Nevada (`NV`), Utah (`UT`), Colorado (`CO`) |
| **Southwest** | 4 | Arizona (`AZ`), New Mexico (`NM`), Oklahoma (`OK`), Texas (`TX`) |
| **Midwest** | 12 | North Dakota (`ND`), South Dakota (`SD`), Nebraska (`NE`), Kansas (`KS`), Minnesota (`MN`), Iowa (`IA`), Missouri (`MO`), Wisconsin (`WI`), Illinois (`IL`), Michigan (`MI`), Indiana (`IN`), Ohio (`OH`) |
| **Southeast** | 12 | Arkansas (`AR`), Louisiana (`LA`), Mississippi (`MS`), Alabama (`AL`), Tennessee (`TN`), Kentucky (`KY`), Virginia (`VA`), West Virginia (`WV`), North Carolina (`NC`), South Carolina (`SC`), Georgia (`GA`), Florida (`FL`) |
| **Northeast** | 11 | Maine (`ME`), New Hampshire (`NH`), Vermont (`VT`), Massachusetts (`MA`), Rhode Island (`RI`), Connecticut (`CT`), New York (`NY`), New Jersey (`NJ`), Pennsylvania (`PA`), Delaware (`DE`), Maryland (`MD`) |
| **Total** | **50** | All 50 US states accounted for with zero overlaps or omissions. |

**Border-state convention note:** The U.S. Census Bureau's 4-region statistical map places Delaware (`DE`) and Maryland (`MD`) in the South (South Atlantic division), leaving a 9-state Northeast. Elementary 5-region classroom maps routinely place `DE` and `MD` in the **Northeast (Mid-Atlantic)** because of geographic proximity, shared colonial history, and balanced region sizes. Grouping `DE` and `MD` in the **Northeast** also aligns cleanly with the **East Coast zoom-in UX**, keeping all small Mid-Atlantic and New England states in one cohesive passport leg. This exact 5-region assignment should be locked in `GLOSSARY.md` and `db/*.js`.

*Primary Sources:*
- U.S. Census Bureau, *Census Regions and Divisions of the United States* (4-region statistical reference): `https://www2.census.gov/geo/pdfs/maps-data/maps/reference/us_regdiv.pdf`
- National Geographic Education, *United States Regions* (5-region elementary classroom framework): `https://education.nationalgeographic.org/`

---

## 3. State/Capital Dataset Provenance & Web Speech API Pronunciation Guide

### Commercial-Safe Provenance (`PLAT-2`)

The factual dataset of the **50 US states, 50 state capitals, 2-letter postal abbreviations, and numeric state codes** has clean, commercial-safe provenance on two independent grounds:
1. **U.S. Federal Government Public Domain (17 U.S.C. § 105):**
   - **USPS *Publication 28: Postal Addressing Standards*, Appendix B:** Official 2-letter state abbreviations (`AL`–`WY`).
   - **U.S. Census Bureau / ANSI INCITS 38:2009 (formerly FIPS 5-2):** Official 2-digit numeric state codes (`01`–`56`) and state names.
   - **USGS Geographic Names Information System (GNIS) / ANSI INCITS 446-2008:** Authoritative domestic geographic names for states and state capitals.
2. **Unprotectable Geographic Facts:** Under U.S. copyright law (*Feist Publications, Inc. v. Rural Telephone Service Co.*, 499 U.S. 340 (1991)), raw factual data (state names, capitals, postal codes, and shared borders) is not copyrightable. Authoring our own `db/*.js` bank from these federal references carries zero third-party license risk (no `CC BY-NC` or `CC BY-SA` taint).

*Primary Sources:*
- USPS *Publication 28 — Appendix B: Two-Letter State and Possession Abbreviations*: `https://pe.usps.com/text/pub28/28apb.htm`
- U.S. Census Bureau, *ANSI and FIPS Codes*: `https://www.census.gov/library/reference/code-lists/ansi.html`
- USGS *Geographic Names Information System (GNIS)*: `https://www.usgs.gov/tools/geographic-names-information-system-gnis`

### Commonly Mispronounced Capitals & States for Web Speech API (**Voice Narration**)

`shared/audio.js` uses the browser's `SpeechSynthesisUtterance` API (`speakText()` + `normalizeSpeechText()`). Because standard Web Speech API does **not** reliably honor SSML `<phoneme>` tags across Chrome, Edge, and Safari (many engines speak raw XML/SSML tags aloud), **Voice Narration** should keep displayed/graded strings exact while supporting an optional per-entry phonetic override field (e.g., `ttsCapital` / `ttsState`) verified against `en-US` system voices.

#### High-Priority Capitals to Audit & Guard in TTS

| Capital | State | Correct Pronunciation | Common Mispronunciation / TTS Failure Mode | Suggested TTS Fallback (if needed) |
| :--- | :--- | :--- | :--- | :--- |
| **Pierre** | South Dakota | *PEER* (`/pɪər/`) | Frequently spoken as French *pee-AIR* by `en-US` voices. | `"Peer"` |
| **Helena** | Montana | *HEL-uh-nuh* (`/ˈhɛlɪnə/`) | Often stressed on 2nd syllable (*huh-LEE-nuh*). | `"HELL-uh-nuh"` |
| **Des Moines** | Iowa | *duh MOYN* (`/də ˈmɔɪn/`) | Silent *s* in both words; some voices say *dess moynz*. | `"Duh Moyn"` |
| **Montpelier** | Vermont | *mont-PEEL-yer* (`/mɒntˈpiːljər/`) | French-style *mont-pel-ee-AY* or *mont-PEL-ee-er*. | `"Mont-peel-yer"` |
| **Juneau** | Alaska | *JOO-no* (`/ˈdʒuːnoʊ/`) | *juh-NOW* or *joo-NO-uh*. | `"Joo-no"` |
| **Boise** | Idaho | *BOY-see* (`/ˈbɔɪsi/`) | Often rendered as *BOY-zee* by default voices. | `"Boy-see"` |
| **Cheyenne** | Wyoming | *shy-AN* (`/ʃaɪˈæn/`) | *CHAY-ann* or *shee-EN*. | `"Shy-ann"` |
| **Baton Rouge** | Louisiana | *BAT-ən ROOZH* (`/ˌbætən ˈruːʒ/`) | Hard *g* or *BAT-on ROOJ*. | `"Bat-un Roozh"` |
| **Raleigh** | North Carolina | *RAW-lee* (`/ˈrɔːli/`) | *RAL-ee* or *RAL-ig*. | `"Raw-lee"` |
| **Santa Fe** | New Mexico | *SAN-tuh FAY* (`/ˌsæntə ˈfeɪ/`) | Occasional *SAN-tuh FEE* on simpler offline voices. | `"Santa Fay"` |
| **Concord** | New Hampshire | *KONG-kərd* (`/ˈkɒŋkərd/`) | *kon-KORD* (verb pronunciation). | `"Kong-kerd"` |
| **Augusta** | Maine | *aw-GUS-tuh* (`/ɔːˈɡʌstə/`) | Confusion with *AW-gust* stress. | Usually OK; verify |
| **Annapolis** | Maryland | *uh-NAP-uh-lis* (`/əˈnæpəlɪs/`) | Slurred syllables at fast speech rates. | Usually OK at `rate: 0.96` |
| **Tallahassee** | Florida | *tal-uh-HASS-ee* (`/ˌtæləˈhæsi/`) | Stress shift on fast voices. | Usually OK; verify |
| **Bismarck** | North Dakota | *BIZ-mark* (`/ˈbɪzmɑːrk/`) | Occasional soft *s* (*BISS-mark*). | Usually OK; verify |
| **Topeka** | Kansas | *tuh-PEE-kuh* (`/təˈpiːkuh/`) | *TOH-pek-uh* on lower-quality voices. | Usually OK; verify |

#### High-Priority States to Audit & Guard in TTS

| State | Correct Pronunciation | Common Mispronunciation / Learner Pitfall |
| :--- | :--- | :--- |
| **Arkansas** | *AR-kən-saw* (`/ˈɑːrkənsɔː/`) | Students/naive parsers say *ar-KAN-zəs*. |
| **Illinois** | *il-ə-NOY* (`/ˌɪləˈnɔɪ/`) | Silent final *s*. |
| **Nevada** | *nə-VAD-ə* (`/nəˈvædə/`) | Short *a* (*VAD*), not *VAH*. |
| **Oregon** | *OR-ə-gən* (`/ˈɒrɪɡən/`) | Often mispronounced *or-uh-GON*. |
| **Connecticut** | *kə-NET-i-kət* (`/kəˈnɛtɪkət/`) | Silent second *c*; spelling trap in Recall mode. |
| **Massachusetts** | *mas-ə-CHOO-sits* | Spelling trap in Recall mode. |
| **Hawaii** | *hə-WY-ee* (`/həˈwaɪiː/`) | Occasionally clipped by robotic voices. |
| **Missouri** | *mi-ZOOR-ee* (`/mɪˈzʊəri/`) | Regional variation (*mi-ZOOR-uh*), usually clear in TTS. |

#### Critical Web Speech API Pitfall: Never Speak Raw 2-Letter Postal Codes
Passing bare 2-letter postal abbreviations to `speechSynthesis` causes immediate misreadings across all browsers: `IN` → "in", `OR` → "or", `ME` → "me", `HI` → "hi", `OH` → "oh", `OK` → "okay", `AL` → "Al", `LA` → "la", `DE` → "de". When **Voice Narration** reads a postal code clue or answer, either speak the full state name or spell the letters explicitly with spaces/periods (e.g., `"M, E"` or `"M. E."`).

---

## 4. Summary Recommendations for FEN-55 Planning

1. **Map asset:** Use **Wikimedia Commons `File:Blank US Map (states only).svg` (CC0 1.0)** inlined directly for `file://` safety (`PLAT-1` / `PLAT-2`), stripping or disabling `DC`, and implement dynamic SVG `viewBox` zooming for the East Coast cluster (`RI`, `DE`, `CT`, `NJ`, `MD`, `MA`, `VT`, `NH`).
2. **Standards alignment:** Anchor Grade 3 to `CA HSS 3.1`, Grade 4 to `CA HSS 4.1`, and Grade 5 to `CA HSS 5.9` (full 50 states & 50 capitals), using the locked **5-region elementary grouping** (West 11, Southwest 4, Midwest 12, Southeast 12, Northeast 11 including `DE` & `MD`).
3. **Dataset & TTS:** Author the 50-state/50-capital/postal-code bank from federal Public Domain references (USPS Pub. 28, US Census ANSI/FIPS, USGS GNIS), add optional `ttsCapital` / `ttsState` phonetic override hooks for tricky names (*Pierre*, *Helena*, *Des Moines*, *Montpelier*, *Boise*, *Santa Fe*, etc.), and never pass raw 2-letter postal abbreviations to `speakText()`.
