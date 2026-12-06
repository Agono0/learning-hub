# 13.116 Date and time format depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DTM-001, DTM-002, DTM-003, DTM-004, DTM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DTM-001 Locale-driven format resolution

- **Parent / sub-features:** FMT-001.
- **What it does:** every date and time renders from the locale's CLDR pattern; overrides exist per element class, not per screen.
- **Rules and edge cases:**
  1. The resolution table (locale pattern, then learner override, then explicit content format) is documented.
  2. Overrides apply to element classes: timestamps, deadlines, durations, relative times.
  3. Arabic locales default to Arabic-appropriate patterns from CLDR, marked with their CLDR source names.
  4. The settings screen previews each class with live samples.
  5. Overrides sync per account.
- **Data:** Format prefs in settings store.
- **API and events:** Language module.
- **UI:** Format settings with preview.
- **Repo placement:** Settings; language.
- **Dependencies:** ARB-002, FMT-001, RTL-003.
- **Acceptance:**
  - [ ] Per-class override (UI test).
  - [ ] CLDR pattern correctness (unit test vs CLDR data).
- **Test plan:** UI; unit.
- **Sources:** Research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### DTM-002 Relative time rules

- **Parent / sub-features:** DTM-001.
- **What it does:** relative times (in 2 days, 3 hours ago) follow fixed cutoffs documented per surface, with exact time on demand.
- **Rules and edge cases:**
  1. The cutoff table (when relative flips to absolute) lists per surface class.
  2. Long-press or hover always reveals the exact instant, per locale format.
  3. Relative strings localize through CLDR relative-time patterns, not hand-built strings.
  4. Countdown-critical surfaces (exam windows, ARE-453) always show absolute plus countdown, never relative only.
  5. The rules note that relative strings round, with the rounding direction stated.
- **Data:** None.
- **API and events:** Language module.
- **UI:** Relative time displays.
- **Repo placement:** Global.
- **Dependencies:** ARE-453, DTM-001, FMT-002.
- **Acceptance:**
  - [ ] Cutoffs match table (UI test set).
  - [ ] Exact reveal (UI test).
- **Test plan:** UI.
- **Sources:** Research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** CLDR Arabic relative patterns used.

### DTM-003 Duration formatting

- **Parent / sub-features:** DTM-001.
- **What it does:** durations (study time, exam timers, plan horizons) format per class: compact for timers, worded for summaries.
- **Rules and edge cases:**
  1. The class table lists which surfaces get which format.
  2. Worded durations localize with plural rules (LPK-004).
  3. Timers use the verified language module digit handling for consistent glyph shaping.
  4. Durations over a day state days and hours; no week-month approximation exists in timers.
  5. Settings previews show each class.
- **Data:** None.
- **API and events:** Language module.
- **UI:** Duration displays.
- **Repo placement:** Global.
- **Dependencies:** DTM-001, LPK-004.
- **Acceptance:**
  - [ ] Class formats correct (unit test).
  - [ ] Plural correctness in Arabic fixtures (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (language verified); research icu-cldr-plurals-inventory-l10n-03.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic plural forms test-covered.

### DTM-004 Calendar system choice

- **Parent / sub-features:** CAL-001.
- **What it does:** the learner picks the calendar system per surface class; Hijri display follows the CAL block's stated variants with their uncertainty notes.
- **Rules and edge cases:**
  1. The choice lists available systems with their sources (ICU/CLDR) named.
  2. Hijri variants show their known day-drift caveat (CAL block) wherever they render.
  3. Dual-calendar display (Gregorian plus Hijri) is an option per surface class.
  4. Exam scheduling surfaces always show the operational calendar plus the display choice, stated (ARE-506).
  5. The choice syncs per account.
- **Data:** Calendar prefs.
- **API and events:** Language module; calendar libs.
- **UI:** Calendar settings.
- **Repo placement:** Settings; language.
- **Dependencies:** ARE-506, CAL-001, CAL-002, DTM-001.
- **Acceptance:**
  - [ ] Caveat rendered (UI test).
  - [ ] Dual display (UI test).
- **Test plan:** UI.
- **Sources:** Research cldr-arabic-numbers-dates-bidi-04; regional calendar facts [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### DTM-005 Week conventions

- **Parent / sub-features:** DTM-001.
- **What it does:** week start and weekend highlighting follow the locale with a learner override; streak and stats surfaces use the resolved week.
- **Rules and edge cases:**
  1. The override lists weekday choices with their effect on stats grouping shown live.
  2. Changing week start restates stat groupings from the change date forward; history keeps its original grouping, stated.
  3. Weekend highlighting is display-only and never affects scheduling.
  4. The choice syncs per account.
  5. The locale defaults name their CLDR source.
- **Data:** Week prefs.
- **API and events:** Language module.
- **UI:** Week settings.
- **Repo placement:** Settings; language; stats.
- **Dependencies:** ANL-001, DTM-001, STK-001.
- **Acceptance:**
  - [ ] Grouping restatement (unit test).
  - [ ] History preserved (unit test).
- **Test plan:** Unit.
- **Sources:** Research cldr-arabic-numbers-dates-bidi-04.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic-locale defaults documented.
