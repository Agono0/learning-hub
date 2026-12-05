# 25. Platform-specific: time, date and locale

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per locale concern. Formatting rules that belong to every lane live here once; other lanes reference these entries.

### PLAT-280 Timezone handling per platform

- **Parent / sub-features:** PLAT-001, PLAT-040, PLAT-080.
- **What it does:** How each platform source of timezone truth is used.
- **Rules and edge cases:**
  1. The device timezone is the display timezone everywhere; dates stored in UTC and rendered local, never stored as local strings (new rule).
  2. A timezone change while the app runs re-renders visible times within one second, without a restart, on every platform (new rule).
  3. Reminders and schedules fire on wall-clock intent: a reminder set for 9 AM fires at 9 AM in whatever timezone the device is in at fire time (new rule; cross-reference to the reminders lane for recurrence rules).
  4. DST transitions never double-fire or skip a reminder; the scheduler tests both transition directions (new rule).
- **Data:** UTC storage; timezone at render.
- **API and events:** Timezone-change event per platform.
- **UI:** None new.
- **Repo placement:** `packages/core` time utilities (`unknown`: confirm location).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] A live timezone change re-renders without restart.
  - [ ] DST transitions never double-fire.
- **Test plan:** DST transition tests per platform.
- **Sources:** Platform timezone APIs; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-281 Locale detection and override

- **Parent / sub-features:** PLAT-280.
- **What it does:** How the app picks its language and region formats.
- **Rules and edge cases:**
  1. Language follows the device setting by default; an in-app override per device exists and wins when set (new rule).
  2. Region formats (dates, numbers, first day of week) follow the device region, independent of language (new rule).
  3. Arabic (Egypt) and Arabic (Saudi) regional differences in numerals and calendar are respected when the platform distinguishes them (new rule).
  4. A language the app does not ship falls back to English with no mixed-language screens beyond proper nouns (new rule).
- **Data:** Language override in settings (`new`).
- **API and events:** None.
- **UI:** Language picker.
- **Repo placement:** i18n bootstrap (`unknown`: confirm location; catalog content is lane 13).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] Override wins over device setting.
  - [ ] Region formats follow region, not language.
- **Test plan:** Locale matrix tests.
- **Sources:** Platform locale APIs; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of rule 3.

### PLAT-282 Calendars and week start

- **Parent / sub-features:** PLAT-281.
- **What it does:** Calendar systems and week presentation.
- **Rules and edge cases:**
  1. The Gregorian calendar is the storage and sync calendar; display may use the device-preferred calendar where the platform supports conversion (new rule).
  2. Week start follows the device region (Saturday in Egypt, Sunday in the US, Monday in much of Europe); the app never hard-codes one (new rule).
  3. Date pickers render in the active display calendar and RTL layout when the language requires it (new rule).
  4. Relative dates ("today", "tomorrow") compute from the device clock and timezone at render time (aligns with PLAT-280).
- **Data:** None.
- **API and events:** None.
- **UI:** Date pickers, lists.
- **Repo placement:** `apps/web` date components (`unknown`: confirm location).
- **Dependencies:** PLAT-280, PLAT-281.
- **Acceptance:**
  - [ ] Week start follows region.
  - [ ] Pickers mirror in RTL.
- **Test plan:** Region matrix walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of this entry.

### PLAT-283 Number and digit rendering

- **Parent / sub-features:** PLAT-281.
- **What it does:** Western vs Arabic-Indic digits and number formatting.
- **Rules and edge cases:**
  1. Numbers render with the locale's digits and separators by default; counts, dates and durations all follow (new rule).
  2. Codes, identifiers and protocol values always render in ASCII digits, even inside Arabic UI (pairing codes, reason codes; aligns with DISC-040 and DISC-036) (new rule).
  3. User-typed digits are accepted in both digit systems and normalized before validation (new rule).
  4. Byte sizes and durations use localized units (aligns with LSYN-027 and LSYN-036).
- **Data:** None.
- **API and events:** None.
- **UI:** All numeric display.
- **Repo placement:** i18n formatting utilities (`unknown`: confirm location).
- **Dependencies:** PLAT-281, DISC-040.
- **Acceptance:**
  - [ ] Codes stay ASCII; counts localize.
  - [ ] Arabic-Indic input validates.
- **Test plan:** Digit-system tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of this entry.
