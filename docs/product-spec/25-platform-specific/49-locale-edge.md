# 25. Platform specific: locale and RTL edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per locale failure mode. Base locale rules live in 24-time-date-locale and 25-fonts-and-text-rendering; these entries cover RTL, numerals, fallbacks and runtime changes.

### PLAT-522 RTL layout per platform

- **Parent / sub-features:** 24-time-date-locale.
- **What it does:** Right-to-left layout correctness everywhere.
- **Rules and edge cases:**
  1. Every screen mirrors layout in RTL locales: navigation, progress, alignment, icons with direction (new rule).
  2. Platform-native controls mirror automatically; custom controls mirror explicitly and are audited (new rule).
  3. Media content and its controls keep their content direction; only chrome mirrors (new rule).
  4. The RTL audit runs per release on Arabic as the reference RTL locale (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All surfaces.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** 24-time-date-locale entries.
- **Acceptance:**
  - [ ] Arabic pass shows correct mirroring on every screen.
- **Test plan:** RTL audit per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** This entry defines the requirement.

### PLAT-523 Arabic-Indic numerals and digit shaping

- **Parent / sub-features:** PLAT-522.
- **What it does:** Which digits appear where.
- **Rules and edge cases:**
  1. User-generated numbers keep their entered digits; shaping is display-only (new rule).
  2. UI counters follow the locale's numeral system per platform conventions (new rule).
  3. Codes, IDs and pairing strings always use Latin digits regardless of locale (aligns with DISC-121) (new rule).
  4. Mixed-numeral strings render with correct bidi isolation (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Numeric displays.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-522.
- **Acceptance:**
  - [ ] Codes always Latin; counters follow locale.
- **Test plan:** Numeral sweep in Arabic locale.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Defines Arabic numeral behavior.

### PLAT-524 Locale fallback chains

- **Parent / sub-features:** PLAT-522.
- **What it does:** What happens when a translation is missing.
- **Rules and edge cases:**
  1. Missing strings fall back to English; a fallback chain per locale is documented (new rule).
  2. Fallback strings never ship as raw keys; a lint gate blocks untranslated keys in releases (new rule).
  3. Plural rules come from CLDR data via the platform, never hand-rolled (unverified per platform) (new rule).
  4. Mixed-language UI from partial translations is a release-blocking bug (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All text.
- **Repo placement:** Shared localization (`unknown`).
- **Dependencies:** PLAT-522.
- **Acceptance:**
  - [ ] Lint gate catches untranslated keys.
- **Test plan:** Delete a translation, verify gate.
- **Sources:** CLDR availability unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic translations reviewed natively.

### PLAT-525 Runtime locale change

- **Parent / sub-features:** PLAT-522.
- **What it does:** Changing language without restarting.
- **Rules and edge cases:**
  1. Locale changes apply live where the platform supports it; a restart prompt appears only where required (unverified per platform) (new rule).
  2. Layout direction flips live without losing navigation state (new rule).
  3. In-flight sync and editing sessions survive locale changes untouched (new rule).
  4. The locale override setting (if any) lists supported languages in their own names (new rule).
- **Data:** Locale setting.
- **API and events:** Locale change events.
- **UI:** Language settings.
- **Repo placement:** Shared localization (`unknown`).
- **Dependencies:** PLAT-522.
- **Acceptance:**
  - [ ] Live switch keeps all state intact.
- **Test plan:** Switch locale mid-edit and mid-sync.
- **Sources:** Live-switch support unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Language names in their own scripts.

### PLAT-526 Mixed-direction text rendering

- **Parent / sub-features:** PLAT-522, 25-fonts-and-text-rendering.
- **What it does:** Arabic and Latin in one string.
- **Rules and edge cases:**
  1. Bidi algorithm output is trusted from the platform; custom text rendering implements UAX number 9 or defers to the platform (unverified custom-render scope) (new rule).
  2. Neutral characters at direction boundaries use isolates to avoid spillover (new rule).
  3. Truncation points never split a bidi run mid-word where avoidable (new rule).
  4. Test strings include worst-case mixed runs in the rendering suite (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All text.
- **Repo placement:** Shared text layer (`unknown`).
- **Dependencies:** PLAT-522, 25-fonts-and-text-rendering entries.
- **Acceptance:**
  - [ ] Worst-case mixed strings render correctly.
- **Test plan:** Bidi corpus rendering pass.
- **Sources:** Custom-render scope unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Corpus includes Arabic-Latin mixes.

### PLAT-527 Date, time and calendar systems

- **Parent / sub-features:** 24-time-date-locale.
- **What it does:** Non-Gregorian calendars and local conventions.
- **Rules and edge cases:**
  1. Displayed dates follow the user's calendar system (Gregorian, Hijri, others per OS setting) (new rule).
  2. Stored values stay ISO Gregorian; calendars are display-only (aligns with folder 26 LSYN-086) (new rule).
  3. Week start and weekend days follow locale, including in pickers (new rule).
  4. Relative dates (today, tomorrow) localize idiomatically, not literally (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Date displays and pickers.
- **Repo placement:** Shared date layer (`unknown`).
- **Dependencies:** 24-time-date-locale entries.
- **Acceptance:**
  - [ ] Hijri and Gregorian displays both correct.
- **Test plan:** Calendar-system sweep.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic date conventions verified.

### PLAT-528 Collation and search in Arabic

- **Parent / sub-features:** PLAT-522.
- **What it does:** Sorting and searching Arabic content.
- **Rules and edge cases:**
  1. Sorting uses locale collation via the platform or ICU (unverified which, per platform) (new rule).
  2. Search normalizes diacritics and alef forms so common variants match (proposal normalization set) (new rule).
  3. Normalization never alters stored content, only indexes and queries (new rule).
  4. Arabic search quality is reviewed with native-speaker test cases (new rule).
- **Data:** Search indexes.
- **API and events:** None.
- **UI:** Search.
- **Repo placement:** `packages/core/src/` search (`unknown`).
- **Dependencies:** PLAT-522.
- **Acceptance:**
  - [ ] Alef variants match in search.
- **Test plan:** Arabic search corpus.
- **Sources:** Normalization set is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Defines Arabic search behavior.

### PLAT-529 Measurement units and formats

- **Parent / sub-features:** 24-time-date-locale.
- **What it does:** Units, separators and formats per locale.
- **Rules and edge cases:**
  1. Numbers use locale grouping and decimal separators (new rule).
  2. File sizes follow the platform's unit conventions (new rule).
  3. Temperatures and distances, where shown, follow locale units (new rule).
  4. Pasted or imported numbers in foreign formats parse leniently, store canonically (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Numeric displays and inputs.
- **Repo placement:** Shared formatting layer (`unknown`).
- **Dependencies:** 24-time-date-locale entries.
- **Acceptance:**
  - [ ] Formats match locale across platforms.
- **Test plan:** Format sweep per locale.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic formats verified.
