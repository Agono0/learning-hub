# 13.25 Calendar view settings (detailed entries)

**Status:** reachable - `packages/core/src/ics.ts` exists and the import graph reaches it; `packages/core/tests/ics-parse.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CAL-025, CAL-026, CAL-027, CAL-028, CAL-029, CAL-032, CAL-031. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CAL-025 Default calendar view

- **Parent / sub-features:** CAL-003 (calendar views).
- **What it does:** the user sets which calendar view opens by default: month, week, agenda, and whether it remembers the last used view.
- **Rules and edge cases:**
  1. Choices: month, week, agenda, or remember-last (default).
  2. Remember-last stores per device and resets after a fresh install only.
  3. The exam season view (ARE-156) is reachable from any view, never a default.
  4. The choice applies to every calendar surface consistently.
- **Data:** Per-device view preference.
- **API and events:** Local store.
- **UI:** View picker; calendar surfaces.
- **Repo placement:** Calendar views; settings.
- **Dependencies:** ARE-156, CAL-003.
- **Acceptance:**
  - [ ] Remember-last restores the exact view after restart (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Views render mirrored in RTL (LAN-002).

### CAL-026 Secondary calendar display

- **Parent / sub-features:** CAL-024.
- **What it does:** the user can show a second calendar system's dates alongside the primary one (for example Hijri alongside Gregorian), off by default, always the user's explicit choice.
- **Rules and edge cases:**
  1. The secondary calendar is a display layer only; scheduling and notifications always use the primary.
  2. Choices come from the platform's supported calendar systems; the setting lists them natively named.
  3. Day cells show the secondary date smaller; it never displaces the primary date.
  4. The setting is off by default and never inferred from region or language.
- **Data:** Secondary calendar setting.
- **API and events:** Calendar rendering layer.
- **UI:** Secondary display toggle and picker.
- **Repo placement:** Calendar views; settings.
- **Dependencies:** ARE-150, ARE-152, CAL-024.
- **Acceptance:**
  - [ ] Turning it on changes only display; stored dates are untouched (unit test).
- **Test plan:** Unit; visual.
- **Sources:** Our design (opt-in rule).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Core Arabic-region feature; secondary digits follow FMT-001.

### CAL-027 Week numbering display

- **Parent / sub-features:** CAL-001.
- **What it does:** the user can show week numbers in month and week views, computed from the week-start setting.
- **Rules and edge cases:**
  1. Week numbers follow CAL-001's week start; ISO numbering is available as an explicit variant.
  2. Numbers render per FMT-001 digit rules.
  3. The setting is cosmetic; it never changes scheduling.
  4. Exam countdowns never use week numbers (ARE-158 uses days).
- **Data:** Setting value.
- **API and events:** Calendar rendering.
- **UI:** Week number toggle.
- **Repo placement:** Calendar views; settings.
- **Dependencies:** ARE-158, CAL-001, FMT-001.
- **Acceptance:**
  - [x] Week numbers shift correctly when week start changes (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digit rule is the Arabic-specific behavior.

### CAL-028 Event area colors

- **Parent / sub-features:** CAL-003.
- **What it does:** calendar events color by area (reviews, exams, focus, social); the user picks per-area colors from a color-blind-safe set.
- **Rules and edge cases:**
  1. The preset set passes ACC-022 contrast on both themes; custom colors validate live (THM-003 mechanism).
  2. Every area also has a text label or icon; color is never the only signal (ACC-003).
  3. Exam events show their countdown badge in any color scheme (ARE-209).
  4. Choices sync per account.
- **Data:** Per-area color values.
- **API and events:** Settings sync.
- **UI:** Color matrix per area.
- **Repo placement:** Calendar views; settings; theme layer.
- **Dependencies:** ACC-003, ACC-022, ARE-209, THM-003.
- **Acceptance:**
  - [ ] A failing custom color refuses with the ratio (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (contrast functions verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Area names are catalog entries.

### CAL-029 Agenda density and range

- **Parent / sub-features:** CAL-025.
- **What it does:** the agenda view shows a user-chosen range (7, 14 or 30 days) with compact or comfortable rows.
- **Rules and edge cases:**
  1. Compact rows never shrink touch targets below ACC-023.
  2. The range default is 14 days; the view states its range at the top.
  3. Empty days collapse under a single divider naming the gap length in days (plural forms, I18N-005).
  4. The choice is per device.
- **Data:** Per-device values.
- **API and events:** Local store.
- **UI:** Agenda settings.
- **Repo placement:** Calendar views; settings.
- **Dependencies:** ACC-023, CAL-025, I18N-005.
- **Acceptance:**
  - [ ] Compact mode keeps target sizes compliant (UI audit).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Gap strings use plural forms.

### CAL-032 External calendar subscription management

- **Parent / sub-features:** ARE-164.
- **What it does:** the user manages outbound ICS feeds (one per exam set or whole calendar) and inbound subscriptions, each with its own refresh state.
- **Rules and edge cases:**
  1. Each feed shows its URL with a copy action, last-fetch time when visible, and a revoke action that kills the URL (ARE-164).
  2. Inbound subscriptions show last refresh and error state in plain words.
  3. Feed contents follow ARE-164's date-only rule for exams.
  4. Revoking a feed never deletes the underlying exams or events.
- **Data:** Feed rows; subscription rows.
- **API and events:** ICS routes (existing `ics.ts`).
- **UI:** Feed management list.
- **Repo placement:** Calendar settings; `ics.ts` (existing).
- **Dependencies:** ARE-080, ARE-164.
- **Acceptance:**
  - [ ] A revoked feed URL returns gone (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (`ics.ts` verified).
- **Baseline:** [~] ICS exists; [ ] management surface.
- **Arabic and RTL:** Strings are catalog entries; times per CAL-024.

### CAL-031 Weekly report scheduling

- **Parent / sub-features:** CAL-003.
- **What it does:** the weekly report (verified `weekly.ts` report rows) generates on a user-chosen weekday and time, with the channel chosen from the NTF block.
- **Rules and edge cases:**
  1. The report day defaults to the day before the user's week start (CAL-001); any weekday is pickable.
  2. Content sections toggle individually (reviews, XP, focus, streak, retention, per verified row types).
  3. The report renders in the UI locale with plural forms; numbers per FMT-001.
  4. Skipping a week (no activity) sends nothing and shows the skipped state in history.
- **Data:** Report settings; report history rows.
- **API and events:** Report job; notification-center.
- **UI:** Report settings; history.
- **Repo placement:** `weekly.ts` (existing); notification-center.
- **Dependencies:** CAL-001, FMT-001, NTF-052.
- **Acceptance:**
  - [ ] Each section toggle removes its block from the generated report (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified report rows).
- **Baseline:** [x] report model exists; [ ] scheduling surface.
- **Arabic and RTL:** Report strings are catalog entries with plural forms.
