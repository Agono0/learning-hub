# 16.30 Dates, numbers and localization

**Status:** reachable - `apps/web/src/components/forms/FormResponses.tsx` exists and the import graph reaches it; `apps/web/tests/app-locale.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover date formats, calendar, time zones, durations, numbers, plurals, collation and translation. Core RTL work is 16.5.

### TZN-001 Dates, times and zones display

- **Parent / sub-features:** TZN-000 dates. Children TZN-002 to TZN-008.
- **What it does:** Dates and times show in the user's zone and format, with the zone named when it differs from the device.
- **Rules and edge cases:**
  1. Format follows locale settings (STL-007).
  2. Relative times (today, tomorrow) are used within 7 days and carry a full date on focus.
  3. A due date without a time is a calendar date and never shifts with zones.
  4. An event in another zone shows both times.
  5. Screen readers get a full spoken date.
  6. Format code lives in one module.
- **Data:** none.
- **API and events:** none.
- **UI:** date components.
- **Repo placement:** `packages/core/src/i18n/dates.ts` (built), tests `packages/core/tests/dates.test.ts` (built)
- **Dependencies:** STL-007, AXR-007
- **Acceptance:**
  - [ ] Locale format used.
  - [ ] Calendar dates never shift.
  - [ ] Both zones shown when different.
  - [ ] Spoken full date.
- **Test plan:** unit with three zones.
- **Sources:** `packages/core/src/reminders/index.ts` (verified) for time handling.
- **Baseline:** `[~]` built in `packages/core/src/i18n/dates.ts` with `packages/core/tests/dates.test.ts` (18 cases, verified by running): calendar day keys read and diffed at UTC so a due date never shifts with a zone, relative day wording from `Intl.RelativeTimeFormat` inside a seven day window and null beyond it so the caller shows the date, the full spoken date with weekday, month, time and zone name, and both times with each zone named for an event in another zone. Still open: no view calls these yet. The agenda rows, the database calendar and the form response list still format their own dates, and `apps/web/src/components/forms/FormResponses.tsx` formats with the device locale rather than the app locale. Plain header dates and times stay with the existing owner `packages/core/src/i18n/index.ts` (`formatDate`, `formatTime`), and the designer date block keeps its own stricter year window in `packages/core/src/blocks/date.ts`; neither was forked. The same read also covers `apps/web/src/lib/app-locale.ts` with `apps/web/tests/app-locale.test.ts` (9 cases, verified by running): it reads the locale the page is actually in from `<html lang>` and formats a moment with the existing core owners `formatDate` and `formatTime`, returning null for a value that is not a moment so no screen prints Invalid Date. Two surfaces use it, the response inbox and the sync activity card, which previously formatted in the device's language beside Arabic labels; 51 other `toLocaleString()`, `toLocaleDateString()` and `toLocaleTimeString()` calls with no locale argument remain across `apps/web/src`.
- **Arabic and RTL:** Arabic dates use the chosen digit set; Hijri display is optional and unverified.

### TZN-002 Week start and calendar views

- **Parent / sub-features:** TZN-001.
- **What it does:** Calendar like views respect the first day of the week and show week numbers as an option.
- **Rules and edge cases:**
  1. Default follows locale.
  2. Weekend days follow locale, with Friday and Saturday for some regions.
  3. Week numbers are off by default.
  4. Months render in the chosen calendar.
  5. Keyboard moves by day, week and month.
  6. Grid has proper table or grid roles.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a calendar grid.
- **Repo placement:** `packages/core/src/i18n/calendar.ts` (new), tests `packages/core/tests/calendar.test.ts` (new)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] First day respected.
  - [ ] Weekend by locale.
  - [ ] Keyboard moves.
  - [ ] Roles set.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** grids mirror in RTL and the first day may be Saturday.

### TZN-003 Time zone change handling

- **Parent / sub-features:** TZN-001.
- **What it does:** Traveling across zones keeps study schedules sensible, with a prompt before moving reminders.
- **Rules and edge cases:**
  1. Detect zone change from the device.
  2. Ask whether to keep home time or move reminders.
  3. The default keeps local time for new reminders.
  4. The choice is remembered per trip until the zone returns.
  5. Past records keep their original instants.
  6. Tests cover two zone jumps.
- **Data:** prefs.
- **API and events:** event `tz.changed`.
- **UI:** a prompt.
- **Repo placement:** `packages/core/src/i18n/tz-change.ts` (new), tests `packages/core/tests/tz-change.test.ts` (new)
- **Dependencies:** ONM-006
- **Acceptance:**
  - [ ] Prompt on change.
  - [ ] Choice remembered.
  - [ ] Past records unchanged.
  - [ ] Tests exist.
- **Test plan:** unit with fake clock.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TZN-004 Durations and countdowns

- **Parent / sub-features:** TZN-001.
- **What it does:** Durations show in words and countdowns do not rely on color or motion.
- **Rules and edge cases:**
  1. Format: 1 h 5 min, with words for screen readers.
  2. Countdowns update every second only when visible.
  3. Reduced motion shows static values.
  4. Exam timers follow the exams spec.
  5. A paused timer says paused.
  6. Values never show negative time without a label.
- **Data:** none.
- **API and events:** none.
- **UI:** timer components.
- **Repo placement:** `packages/core/src/i18n/duration.ts` (new), tests `packages/core/tests/duration.test.ts` (new)
- **Dependencies:** MAG-006
- **Acceptance:**
  - [ ] Words for readers.
  - [ ] Visible only updates.
  - [ ] Paused state.
  - [ ] No unlabeled negatives.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TZN-005 Numbers and units

- **Parent / sub-features:** TZN-001.
- **What it does:** Numbers, percentages and sizes format by locale with a fixed rounding rule.
- **Rules and edge cases:**
  1. Group and decimal marks follow locale.
  2. Percentages round to whole numbers unless stated.
  3. File sizes use MB with one decimal.
  4. Digit set follows settings.
  5. Mixed text keeps numbers as typed.
  6. One module formats all numbers.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/i18n/numbers.ts` (new), tests `packages/core/tests/numbers.test.ts` (new)
- **Dependencies:** STL-007
- **Acceptance:**
  - [ ] Locale marks.
  - [ ] Rounding rule.
  - [ ] One module.
  - [ ] Digit set respected.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` the number owner already existed: `formatNumber` in `packages/core/src/i18n/index.ts` formats with `Intl.NumberFormat` in the locale and takes the numeral preference, which is rule 1 and rule 4. This branch adds the two derived formats to that same module rather than to a second one, because rule 6 asks for one owner: `formatPercent` rounds to a whole number by default and takes digits when a caller asks, and `formatFileSize` is megabytes with one decimal and no unit switching, so two files in one list stay comparable (verified by running, 5 cases in `packages/core/tests/i18n-percent-size.test.ts`). Still open: no screen formats a percentage or a size through them yet, and rule 5 (mixed text keeps numbers as typed) has no code path to test.
- **Arabic and RTL:** Arabic Indic digits as an option; separators checked.

### TZN-006 Pluralization and messages

- **Parent / sub-features:** TZN-001.
- **What it does:** Messages use plural rules per language, including Arabic's six forms.
- **Rules and edge cases:**
  1. A message library supports plural categories.
  2. Arabic uses zero, one, two, few, many and other.
  3. No string concatenation for sentences.
  4. Missing forms fall back to other.
  5. A lint finds concatenated text.
  6. Translators see context notes.
- **Data:** message files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/i18n/plurals.ts` (new), tests `packages/core/tests/plurals.test.ts` (new)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] Six Arabic forms.
  - [ ] No concatenation.
  - [ ] Fallback rule.
  - [ ] Lint exists.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** all six forms are required for counts in Arabic.

### TZN-007 Sorting and collation

- **Parent / sub-features:** TZN-001.
- **What it does:** Lists sort by language rules, with Arabic and Latin names ordered predictably.
- **Rules and edge cases:**
  1. Collation uses the platform locale rules.
  2. Arabic names sort by Arabic order.
  3. Mixed lists group by script.
  4. Numbers sort naturally.
  5. Case is ignored.
  6. The rule is stated in the list help.
- **Data:** none.
- **API and events:** none.
- **UI:** sorted lists.
- **Repo placement:** `packages/core/src/i18n/collation.ts` (new), tests `packages/core/tests/collation.test.ts` (new)
- **Dependencies:** QRY-003
- **Acceptance:**
  - [ ] Locale rules used.
  - [ ] Script groups.
  - [ ] Natural numbers.
  - [ ] Rule stated.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` the owner already existed: `packages/core/src/i18n/collation.ts` had `compareText` and `sortByText` over `Intl.Collator` with `numeric: true` and `sensitivity: 'accent'`, which is rule 1, rule 4 (numbers sort by value) and rule 5 (case is ignored). This branch adds rule 3 there rather than beside it: `scriptGroup`, `scriptOrder`, `compareMixed` and `sortMixedByText` group a mixed list by script with the reader's own script first, and inside a group the locale's rules still decide (verified by running, 5 cases in `packages/core/tests/collation-groups.test.ts`). Still open: nothing calls the collator yet, so no list is sorted through it, and the sentence in the list help (rule 6) is not written.
- **Arabic and RTL:** Arabic collation ignores diacritics for order.

### TZN-008 Translation workflow and gaps

- **Parent / sub-features:** TZN-001.
- **What it does:** Strings live in files with keys, and a report lists untranslated or stale strings.
- **Rules and edge cases:**
  1. Keys are stable ids.
  2. Report lists missing per language.
  3. Stale means the source changed after translation.
  4. Machine translation is not shipped without review.
  5. Release fails when core flows have gaps in Arabic.
  6. Report is a text file in the repo.
- **Data:** message files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/i18n/workflow.ts` (new), tests `packages/core/tests/workflow.test.ts` (new)
- **Dependencies:** TZN-006
- **Acceptance:**
  - [ ] Stable keys.
  - [ ] Gap report.
  - [ ] Review required.
  - [ ] Release gate.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
