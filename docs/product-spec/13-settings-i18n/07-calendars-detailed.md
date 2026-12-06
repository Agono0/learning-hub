# 13.7 Calendars and time (detailed entries)

**Status:** reachable - `apps/web/src/lib/weekly.ts` exists and the import graph reaches it; `packages/core/tests/ics-parse.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Upgrades the short CAL entries from `01-settings-rtl-arabic-calendars.md` and `02-notifications-reminders-calendar-sync.md`. Anchors: `packages/core/src/ics.ts` (verified ICS import and export), `apps/web/src/lib/weekly.ts` (verified offset-in-minutes week window), notification-center `localDayBoundsIso`. Research: `../research/cldr-arabic-numbers-dates-bidi-04.md` (calendar variants, week data open items).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### CAL-001 Week start setting

- **Parent / sub-features:** CAL (calendars and time). Children: none.
- **What it does:** the user picks Saturday, Sunday or Monday as the week start; the weekly report, planner, date pickers and streak week boundaries all follow it.
- **Rules and edge cases:**
  1. Default comes from the resolved locale's CLDR week data when available; the exact `firstDay` values for `ar` and `ar-EG` were not observed in research and are `[unverified]`, so the explicit setting always overrides.
  2. The weekly report (`apps/web/src/lib/weekly.ts`, verified) reads the setting instead of assuming a fixed 7-day window ending today.
  3. Streak week boundaries, planner columns and date-picker grids read the same value; no surface hardcodes a start day.
  4. Changing the setting reflows current views without a reload and does not rewrite any stored data.
- **Data:** Registry key calendar.weekStart, enum (sat, sun, mon), account scope, syncs.
- **API and events:** Settings routes (SET-003).
- **UI:** Dropdown in Language and region with the three days named in the UI locale.
- **Repo placement:** Registry (new); weekly lib (existing); planner and date picker components (`unknown`: locate before wiring).
- **Dependencies:** SET-003, LAN-001.
- **Acceptance:**
  - [ ] A unit test runs the weekly window for each start day over a month of fixtures.
  - [ ] All listed surfaces read the setting (code check).
- **Test plan:** Unit window math; UI per surface; manual change pass.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (weekData exists in CLDR, values unobserved); repo code verified.
- **Baseline:** [~] at 68a0b66a `apps/web/src/lib/weekly.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Day names come from CLDR via Intl; grid lays out RTL in Arabic UI.

### CAL-002 Weekend days setting

- **Parent / sub-features:** CAL-001.
- **What it does:** the user picks which days count as the weekend; several countries use Friday and Saturday.
- **Rules and edge cases:**
  1. Weekend is a set of weekdays, not a pair, so one-day and three-day weekends are representable.
  2. CLDR weekend values for Arabic locales were not observed in research (`[unverified]`); default stays Saturday and Sunday until the locale's data is read from CLDR at implementation.
  3. The planner dims weekend columns and the study planner can skip weekends per the user's rest-day choice (exam-prep `restWeekdays` exists, verified).
  4. Weekend marking is display and planning only; streaks do not treat weekends differently unless the user sets rest days.
- **Data:** Registry key calendar.weekend, array of weekday ids, account scope, syncs.
- **API and events:** Settings routes.
- **UI:** Day toggles in Language and region.
- **Repo placement:** Registry; planner components.
- **Dependencies:** CAL-001, SET-003.
- **Acceptance:**
  - [ ] A Friday-Saturday weekend renders in planner and rest-day planning (tests).
- **Test plan:** Unit; UI.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (weekendStart/weekendEnd unobserved, marked do-not-assume).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Day names from CLDR via Intl.

### CAL-003 Hijri secondary calendar display

- **Parent / sub-features:** CAL-001.
- **What it does:** optional Hijri dates shown beside Gregorian ones in date pickers, the planner and exam date labels.
- **Rules and edge cases:**
  1. Display only: stored dates stay Gregorian ISO; the Hijri label is computed at render.
  2. The variant is explicit: `islamic-umalqura` is the default; `islamic-civil` and `islamic-tbla` (tabular, Thursday and Friday epochs) are selectable; the UI names the variant and notes sighting-based dates can differ by a day.
  3. Rendering uses the platform `Intl.DateTimeFormat` calendar support; no hand-rolled Hijri arithmetic in app code.
  4. Exam dates (ARE-037) show the Hijri label without changing the stored day key.
  5. Which calendar CLDR prefers per Arabic locale was not observed in research and stays `[unverified]`; the user setting decides.
- **Data:** Registry key calendar.hijri, enum (off, umalqura, civil, tbla), account scope, syncs.
- **API and events:** None new.
- **UI:** Toggle plus variant picker in Language and region; dual labels in date pickers.
- **Repo placement:** `packages/i18n/src/calendar.ts` (new, per I18N-006); date components.
- **Dependencies:** I18N-006, CAL-001.
- **Acceptance:**
  - [ ] A Hijri month boundary renders correctly in a fixture test.
  - [ ] Stored values never change when the display toggles (test).
- **Test plan:** Unit with Intl fixtures; visual dual-label snapshot.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (variant subtags and epochs, official design proposal, verified quotes).
- **Baseline:** [~] at 68a0b66a the cited path is missing; `packages/core/src/study-calendar/calendar.ts`, `packages/core/src/databases/calendar.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** Core Arabic feature; month names come from CLDR data, never hand-written.

### CAL-004 Named time zone setting

- **Parent / sub-features:** CAL-001. Children: CAL-030 (detailed in 03-notifications-detailed.md).
- **What it does:** the user's time zone as a named IANA zone, auto-detected with manual override, replacing raw offset-in-minutes math.
- **Rules and edge cases:**
  1. A named zone handles daylight changes; offset math does not, so `weekly.ts` (verified offset-based) moves to a zone id.
  2. Day boundaries for streaks, due counts and notification caps use the zone plus an optional day-start hour (for example 04:00 for night learners).
  3. Auto-detection updates the zone on travel only after the user confirms, and the confirm names the old and new zone.
  4. The zone list is searchable in English and Arabic through the normalizer (ARB-001).
- **Data:** Registry key calendar.timezone (IANA id), calendar.dayStartHour (0..6, default 0), account scope, syncs.
- **API and events:** Settings routes; `localDayBoundsIso` (verified) gains zone input.
- **UI:** Zone picker with detection banner; day-start picker in Study.
- **Repo placement:** Registry; notification-center (existing); weekly lib (existing).
- **Dependencies:** SET-003, ARB-001.
- **Acceptance:**
  - [ ] Weekly window computed in a zone with daylight changes matches a fixture on both change days.
  - [ ] Travel confirm appears before the zone changes (UI test).
- **Test plan:** Unit zone math; UI; manual.
- **Sources:** Repo code (verified); gap6b research (provisional, vendor-described).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Zone display names come from CLDR via Intl where available.

### CAL-005 Streak pause ranges

- **Parent / sub-features:** CAL-004.
- **What it does:** the user can pause streak penalties for a date range (travel, exams, personal observance), opt-in only.
- **Rules and edge cases:**
  1. A pause has a start and end date; during it, the streak neither grows nor breaks, and the streak-saver channel (NTF-041) stays silent.
  2. Pauses are declared ahead of time; a pause cannot be created retroactively after a break (`proposal` rule).
  3. The streak display shows 'paused' instead of a number during the range.
  4. This feature is never suggested or inferred from calendar, location or religious dates; the user creates it (lane rule 9).
  5. Demand is `[unverified]`; keep the UI one level deep in Study settings.
- **Data:** New table `streak_pauses` (id, userId, startDate, endDate, createdAt). New migration, number assigned at implementation.
- **API and events:** Routes under settings or study handlers (new).
- **UI:** Pause list with add and delete in Study settings; streak chip paused state.
- **Repo placement:** New repo `packages/db/src/repos/streak-pauses.ts` (new); streak logic (`unknown`: locate).
- **Dependencies:** NTF-041, CAL-004.
- **Acceptance:**
  - [ ] A streak survives a covered missed day and breaks on an uncovered one (tests).
  - [ ] No UI path suggests a pause from a date or place (code check).
- **Test plan:** Unit; handler; UI.
- **Sources:** Our design; demand unverified.
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** All strings are catalog entries.

### CAL-006 ICS feed import and refresh

- **Parent / sub-features:** CAL-001. Children: CAL-025 failure states (short file).
- **What it does:** imported ICS feeds show as read-only layers with visible refresh state.
- **Rules and edge cases:**
  1. ICS import and export exist in `packages/core/src/ics.ts` (verified); this entry covers feed subscription and refresh.
  2. A feed refreshes on a schedule (default hourly, `proposal`) and on demand; the last success time and last error are visible (CAL-025).
  3. Feed events render as a distinct layer and never copy details into shared pages (CAL-021).
  4. Unsupported ICS features (attendee responses, attachments, alarms) are listed in the import report, not dropped silently (CAL-029).
  5. Feed URLs are user-supplied secrets: they store with the feed row and never appear in analytics or exports of other users' data.
- **Data:** New table `calendar_feeds` (id, userId, url, color, visible, lastOkAt, lastError, failCount). New migration, number assigned at implementation.
- **API and events:** Feed CRUD and refresh routes (new).
- **UI:** Feeds list in settings; layer toggle in the planner.
- **Repo placement:** ics.ts (existing parser); new feed repo; planner layer UI.
- **Dependencies:** CAL-021, CAL-025, CAL-029.
- **Acceptance:**
  - [ ] A fixture feed imports and renders read-only.
  - [ ] The import report lists each unsupported feature found.
- **Test plan:** Unit parser fixtures; handler; UI.
- **Sources:** Repo code (verified).
- **Baseline:** [~] at 68a0b66a `packages/core/src/ics.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Feed UI strings are catalog entries; event text keeps its own direction (LAN-003).
