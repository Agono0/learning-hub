# 24.39 Regional calendar depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-333+). Anchors: CAL block, Hijri support ARE-016 block, exam dates (verified schema examDates). All regional calendar facts are proposals; no fetched sources.

### ARE-333 Hijri date display for exam dates

- **Parent / sub-features:** ARE-016.
- **What it does:** exam dates show Hijri equivalents alongside Gregorian when the learner enables the Hijri calendar (CAL block).
- **Rules and edge cases:**
  1. The Hijri date computes from a tabular calendar and the UI states it may differ from local sighting by a day.
  2. The learner picks the Hijri variant where the platform supports it; the choice is per account.
  3. Countdown copy (ARE-158) uses the calendar the learner set as primary.
  4. Both dates show on exam cards; neither hides the other.
  5. Export to ICS (FED block) uses Gregorian, stated in help.
- **Data:** Calendar preference rows.
- **API and events:** Calendar module.
- **UI:** Dual-date display.
- **Repo placement:** Exams area; settings.
- **Dependencies:** ARE-016, ARE-158, CAL-001, FED-001.
- **Acceptance:**
  - [ ] Dual dates render on fixtures (UI test).
  - [ ] Variant choice persists (handler test).
- **Test plan:** UI; handler.
- **Sources:** No fetched sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hijri month names render in Arabic and transliteration options.

### ARE-334 Regional exam season presets

- **Parent / sub-features:** ARE-150.
- **What it does:** exam season presets (for example a national exam window) pre-fill typical date ranges the learner adjusts; all preset data is `proposal` and editable.
- **Rules and edge cases:**
  1. Presets ship as data files versioned with the app, with their source status marked [unverified].
  2. Applying a preset never overwrites existing exam dates; conflicts list for review.
  3. Each preset states the region and year it covers, and expires from the picker after that season.
  4. The learner edits every preset date before saving; nothing saves directly.
  5. Presets render fully offline.
- **Data:** Preset data files.
- **API and events:** Local.
- **UI:** Preset picker; conflict review.
- **Repo placement:** Exams area; onboarding.
- **Dependencies:** ARE-150, ARE-333.
- **Acceptance:**
  - [ ] Preset apply never overwrites (unit test).
  - [ ] Expired presets absent from picker (unit test).
- **Test plan:** Unit.
- **Sources:** No fetched sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preset names are catalog entries.

### ARE-335 Weekend and week-start per region

- **Parent / sub-features:** CAL-001.
- **What it does:** study planning respects the learner's weekend days (for example Friday-Saturday) for load balancing and quiet-day rules.
- **Rules and edge cases:**
  1. Weekend choice is a two-day pair picker with regional suggestions, all editable.
  2. Planning spreads heavy review days away from weekends only when the learner asks (planning preferences, SET-039 block).
  3. The weekly report (verified weekly.ts) shows its range with the actual weekday names.
  4. Exam countdowns never skip weekends; only planning suggestions use them.
  5. The choice syncs per account.
- **Data:** Weekend pair in settings store.
- **API and events:** Planning module; weekly module.
- **UI:** Weekend picker.
- **Repo placement:** Settings; calendar.
- **Dependencies:** ARE-333, CAL-001, SET-039.
- **Acceptance:**
  - [ ] Planning respects weekend when asked (unit test).
  - [ ] Countdowns ignore the setting (unit test).
- **Test plan:** Unit.
- **Sources:** No fetched sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Weekday names localize.

### ARE-336 Ramadan study schedule adjustment

- **Parent / sub-features:** ARE-335.
- **What it does:** an opt-in Ramadan mode shifts suggested study times (for example later evenings) and softens streak pressure; it is never auto-enabled.
- **Rules and edge cases:**
  1. The mode is opt-in with start and end dates the learner sets or picks from the Hijri calendar (ARE-333).
  2. Streak rules stay honest: the mode never grants free streak days; it offers a pause with the streak screen stating the pause.
  3. Suggested times are suggestions only; nothing reschedules existing plans without review.
  4. The mode turns itself off after its end date with a summary of what changed.
  5. All copy is factual and non-prescriptive about practice.
- **Data:** Mode rows with date range.
- **API and events:** Planning module.
- **UI:** Mode setup; summary.
- **Repo placement:** Settings; calendar; planning.
- **Dependencies:** ARE-333, ARE-335.
- **Acceptance:**
  - [ ] Mode never activates without explicit opt-in (handler test).
  - [ ] End-date auto-off fires (unit test).
- **Test plan:** Handler; unit.
- **Sources:** No fetched sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries in both locales.

### ARE-337 National holiday awareness in planning

- **Parent / sub-features:** ARE-335.
- **What it does:** an optional holiday calendar per region marks days where planning suggestions pause; the data ships as editable lists.
- **Rules and edge cases:**
  1. Holiday lists are `proposal` data, [unverified], editable per entry.
  2. The learner removes or adds days freely; edits never sync back as corrections to shared data.
  3. Holidays never block study; they only change suggestions.
  4. The holiday list for a region shows its source status and last review date in-app.
  5. Countdown and streak logic ignore holidays entirely.
- **Data:** Holiday rows per region.
- **API and events:** Planning module.
- **UI:** Holiday list editor.
- **Repo placement:** Settings; calendar.
- **Dependencies:** ARE-335, ARE-336.
- **Acceptance:**
  - [ ] Edits persist per account (handler test).
  - [ ] Countdown unaffected (unit test).
- **Test plan:** Handler; unit.
- **Sources:** No fetched sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Holiday names localize with original names preserved.

### ARE-338 Exam date confidence display

- **Parent / sub-features:** ARE-333.
- **What it does:** where a regional exam date is historically announced late, the exam card marks the date as expected, not confirmed, until the learner confirms it.
- **Rules and edge cases:**
  1. Expected dates carry a visible marker and never render exactly like confirmed dates.
  2. The learner confirms or edits the date with one action; confirmation records the date source free-text.
  3. Countdowns on expected dates say days-until-expected.
  4. Teacher-set exam dates (ARE-191) are always confirmed by definition.
  5. The marker follows the exam everywhere: home, widget (WID-001), feed (FED-001).
- **Data:** Confidence flag on exam date rows.
- **API and events:** Exam routes.
- **UI:** Confidence marker; confirm action.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-158, ARE-191, ARE-333, FED-001, WID-001.
- **Acceptance:**
  - [ ] Marker renders everywhere (UI test).
  - [ ] Confirmation persists (handler test).
- **Test plan:** UI; handler.
- **Sources:** No fetched sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker strings are catalog entries.

### ARE-339 Multi-calendar year view

- **Parent / sub-features:** ARE-333.
- **What it does:** the year view shows Gregorian months with optional Hijri month markers, so exam seasons read across both calendars.
- **Rules and edge cases:**
  1. Hijri markers toggle independently of the dual-date setting (ARE-333).
  2. The view renders offline and localizes month names fully.
  3. Exam dates plot on the view with their confidence markers (ARE-338).
  4. The view starts on the month of the nearest exam, not always January.
  5. Performance budget matches DSH-005: full year render under the same budget.
- **Data:** Computed from calendar and exam rows.
- **API and events:** Calendar module.
- **UI:** Year view.
- **Repo placement:** Exams area; calendar.
- **Dependencies:** ARE-333, ARE-338, DSH-005.
- **Acceptance:**
  - [ ] Exam markers match date rows (UI test).
  - [ ] Render within budget on fixture year (CI test).
- **Test plan:** UI; CI.
- **Sources:** No fetched sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Month names in both calendars localize.
