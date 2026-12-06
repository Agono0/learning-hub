# 02.27 Date and time in the editor (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-16-commands-hotkeys.md` (command concepts, ideas), `../research/notion-inventory-02-blocks.md` (mention concepts, ideas).

These entries expand BLK-025 (date mention and reminder, short entry) and BLK-204 (date mention editing) into the date system: parsing, picking, ranges, time zones, Hijri display, aging and reminders. Reminder delivery lives in the 13 lane (RMD entries, coordinate); this file owns the editor side.

### BLK-378 Natural language date parser details

- **Parent / sub-features:** BLK-025, BLK-025.1. Children: BLK-386 (the fixture table).
- **What it does:** typed phrases become concrete dates at the caret.
- **Rules and edge cases:**
  1. The parser runs in core, offline, deterministic (proposal; no network, no model calls, testable per BLK-386).
  2. Languages: English and Arabic phrases at launch (BLK-025.1, pinned); the phrase table drives both, keyed by locale.
  3. Interpretation anchors to the user's timezone and "now" at parse time; relative phrases ("tomorrow", "bukra") store the RESOLVED date, not the phrase (proposal; BLK-383 owns display aging).
  4. Ambiguous numeric dates (03/04) resolve by the locale's convention and show the resolution in the picker before committing (proposal; never silent).
  5. Time defaults: a bare date stores midnight with an all-day flag; a phrase with time stores the time (proposal; the all-day flag is data, not formatting).
  6. Unparseable input stays plain text (proposal; the parser never eats typing).
- **Data:** the resolved date value plus all-day flag on the date run.
- **API and events:** `parseDatePhrase(text, locale, now)` (proposal, core).
- **UI:** parse preview in the picker.
- **Repo placement:** core `packages/core/src/blocks/dateParse.ts` (new), fixtures (new).
- **Dependencies:** BLK-025, BLK-204, BLK-379, BLK-383, BLK-386.
- **Acceptance:**
  - [ ] The BLK-386 table passes in both locales.
  - [ ] Ambiguity preview test.
  - [ ] Unparseable passthrough test.
- **Test plan:** fixture-based unit tests.
- **Sources:** parser requirement per BLK-025.1 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic phrases are half the fixture table.

### BLK-379 The date picker popover

- **Parent / sub-features:** BLK-025, BLK-025.2. Children: BLK-380, BLK-381.
- **What it does:** the calendar popover behind every date mention and date cell.
- **Rules and edge cases:**
  1. One picker component serves editor mentions, date cells (DBS-224) and filter operands (proposal; one implementation, three hosts).
  2. Sections: calendar grid, time field (optional, off until touched), range toggle (BLK-380), timezone override (BLK-381), natural-language input (BLK-378) (proposal; pinned layout).
  3. Week start follows the locale (proposal; Arabic locales start Saturday per convention, verified per locale data at implementation).
  4. Keyboard: arrows move days, PageUp/PageDown months, Enter commits, Escape cancels (proposal; BLK-360 matrix rows).
  5. The grid renders localized numerals and month names; a Hijri toggle per BLK-382 (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the popover.
- **Repo placement:** web `apps/web/src/components/editor/DatePicker.tsx` (new), tests (new).
- **Dependencies:** BLK-025, BLK-360, BLK-378, BLK-380, BLK-381, BLK-382, DBS-224.
- **Acceptance:**
  - [ ] Single-component-three-hosts test.
  - [ ] Keyboard map test.
  - [ ] Locale week-start fixtures.
- **Test plan:** UI tests; fixtures.
- **Sources:** proposal.
- **Baseline:** [~] partial. The editor draws a date block and reuses the designer picker (`designer/DateBlock.tsx`) to write `props.day` back (`renderers/DateBlock.tsx`, `blocks/date-line.ts`). Not a popover opened from a mention, no natural language input. No acceptance box ticked.
- **Arabic and RTL:** the popover mirrors; the grid is the Arabic fixture home.

### BLK-380 Date ranges in mentions

- **Parent / sub-features:** BLK-379. Children: BLK-383.
- **What it does:** a date run can span from one date to another.
- **Rules and edge cases:**
  1. A range stores `{ start, end, allDay }`; end inclusive (proposal; pinned inclusivity).
  2. A range with an end before the start swaps silently on commit and notes it in the picker (proposal; never an error state for a swap).
  3. Rendering: "Mar 3 to Mar 5" with the localized range separator; same-day ranges collapse to one date with the time span (proposal).
  4. Aging colors apply per BLK-385 using the END date (proposal; a range is current until it fully passes).
  5. Ranges feed reminders at the start date (BLK-384) and the planner across the span (BLK-387, LRN coordinate).
- **Data:** the range value.
- **API and events:** none.
- **UI:** range toggle and display.
- **Repo placement:** core value (new), web picker (new), tests (new).
- **Dependencies:** BLK-025, BLK-379, BLK-383, BLK-384, BLK-385, BLK-387.
- **Acceptance:**
  - [ ] Swap rule test.
  - [ ] Collapse rendering test.
  - [ ] End-date aging test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the range separator localizes ("إلى" family, final wording at localization).

### BLK-381 Time zones in the editor

- **Parent / sub-features:** BLK-379. Children: DBS-117 (database date cousin).
- **What it does:** whose "now" and whose midnight a date means.
- **Rules and edge cases:**
  1. Dates store UTC instants plus the creating timezone's identifier; all-day dates store the calendar date with no zone (proposal; the all-day flag from BLK-378 rule 5 makes this unambiguous).
  2. Rendering uses the VIEWER's timezone for timed dates, the stored calendar date for all-day (proposal; an all-day date never shifts across zones, a timed meeting does).
  3. A date mention can pin a display timezone (the picker's override, BLK-379 rule 2) shown as a zone chip (proposal; for coordination across the team's zones).
  4. The workspace default timezone (DBS-117's family) applies when the user's device zone is unavailable (proposal).
  5. DST transitions: a timed date lands on the instant; a wall-clock intent ("9am Cairo daily") is a reminder concern (RMD-002 family, coordinate), not a date-run concern (proposal; pinned boundary).
- **Data:** zone identifier on timed dates.
- **API and events:** none.
- **UI:** the zone chip.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** BLK-378, BLK-379, DBS-117, RMD-002.
- **Acceptance:**
  - [ ] All-day zone-stability test across zones.
  - [ ] Timed viewer-zone rendering test.
  - [ ] DST fixture (Cairo has no DST; a DST-zone fixture covers the transition).
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** zone names localize where CLDR provides them.

### BLK-382 Hijri display

- **Parent / sub-features:** BLK-025, BLK-025.4. Children: BLK-379 rule 5.
- **What it does:** dates can display in the Hijri calendar alongside or instead of Gregorian.
- **Rules and edge cases:**
  1. Storage is always Gregorian (proposal; Hijri is display-only, conversion at render).
  2. Display modes per user setting: Gregorian only, Hijri only, both (proposal; the 13 lane owns the setting storage, coordinate).
  3. The picker grid shows Hijri month names and day numbers in Hijri-only and both modes; selection still commits Gregorian (proposal).
  4. Conversion uses a pinned astronomical table library (implementation choice, open license required; verified at implementation) (proposal; no approximate arithmetic).
  5. The Hijri new month can differ by a day across conventions; the setting offers the common conventions (proposal; the choice is the user's, never guessed).
- **Data:** the display setting (13 lane).
- **API and events:** none.
- **UI:** the picker grid, mention chips.
- **Repo placement:** core conversion (new), web display (new), fixtures (new).
- **Dependencies:** BLK-025, BLK-379, BLK-381, 13 lane.
- **Acceptance:**
  - [ ] Conversion fixtures against reference dates.
  - [ ] Both-mode rendering test.
  - [ ] Convention choice persistence test.
- **Test plan:** fixture-based unit tests.
- **Sources:** Hijri requirement per BLK-025.4 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Hijri month names are Arabic-first; the grid mirrors.

### BLK-383 Relative date rendering and aging

- **Parent / sub-features:** BLK-378. Children: BLK-385.
- **What it does:** stored absolute dates can render relatively ("today", "in 3 days").
- **Rules and edge cases:**
  1. Display mode per mention: absolute (default) or relative (proposal; a chip toggle, stored on the run).
  2. Relative rendering computes at RENDER time from the stored absolute date (proposal; "tomorrow" written yesterday says "today" today, correctly).
  3. Relative phrases localize fully, including Arabic dual forms ("بعد يومين") (proposal fixture).
  4. Open documents refresh relative renderings at midnight and on focus (proposal; no per-minute timers).
  5. Export (BLK-160 family) always writes absolute dates (proposal; exported text must not age).
- **Data:** the display mode flag.
- **API and events:** none.
- **UI:** the chip.
- **Repo placement:** core rendering (new), tests (new).
- **Dependencies:** BLK-025, BLK-160, BLK-378, BLK-385.
- **Acceptance:**
  - [ ] Aging correctness test across a simulated midnight.
  - [ ] Arabic dual-form fixture.
  - [ ] Export-absolute test.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** rule 3 is the Arabic fixture.

### BLK-384 Reminder registration from the editor

- **Parent / sub-features:** BLK-025, BLK-025.3. Children: RMD-001 (delivery targets, 13 lane owns).
- **What it does:** a date mention can carry a reminder.
- **Rules and edge cases:**
  1. The picker's reminder section offers presets (at the time, 10 minutes before, 1 hour, 1 day) and a custom offset (proposal; the RMD lane's RMD-001 target model owns delivery).
  2. Registration creates the reminder through the 13 lane's API (coordinate; the editor stores only the reminder id on the date run).
  3. Editing the date updates the reminder; deleting the date run or its block cancels it (proposal; no orphan reminders).
  4. A fired reminder marks the date run (a subtle state per BLK-385) but the run survives (proposal; RMD-005's missed-reminder rules own follow-up).
  5. Reminders on ranges fire at the start (BLK-380 rule 5, pinned).
- **Data:** the reminder id reference.
- **API and events:** the 13 lane's reminder API (coordinate).
- **UI:** the picker section.
- **Repo placement:** web (new), core reference (new), tests (new).
- **Dependencies:** BLK-025, BLK-380, BLK-385, RMD-001, RMD-002, RMD-005, 13 lane.
- **Acceptance:**
  - [ ] Register, update, cancel lifecycle test.
  - [ ] Orphan prevention test.
- **Test plan:** unit; integration with the 13 lane contract.
- **Sources:** reminder requirement per BLK-025.3 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** preset labels localize.

### BLK-385 Date mention rendering states

- **Parent / sub-features:** BLK-204. Children: BLK-383, BLK-384.
- **What it does:** the chip's visual states: normal, today, past due, fired-reminder.
- **Rules and edge cases:**
  1. States: normal (neutral chip), today (accent border), past due (muted with a subtle marker), range-current (accent while inside the span, BLK-380 rule 4) (proposal; color plus shape per BLK-364's color-independence rule).
  2. State computes at render from the stored date and the viewer's zone (BLK-381, pinned); no stored "isPast" flag.
  3. Past-due is a display state only: no notifications, no data changes (proposal; reminders are the active channel, BLK-384).
  4. The chip's accessible name includes the state ("Date, March 5, past due", BLK-365's generator, proposal).
  5. Fired-reminder state clears when the date edits (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the chip states.
- **Repo placement:** web (new), visual tests (new).
- **Dependencies:** BLK-204, BLK-364, BLK-365, BLK-380, BLK-381, BLK-383, BLK-384.
- **Acceptance:**
  - [ ] Per-state visual test.
  - [ ] Accessible name test.
  - [ ] Render-time computation test (no stored flag).
- **Test plan:** visual; unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** states mirror; names localize.

### BLK-386 The date parsing fixture table

- **Parent / sub-features:** BLK-378. Children: none.
- **What it does:** the phrase corpus the parser is tested against, 60 phrases minimum per language (BLK-025.1, pinned).
- **Rules and edge cases:**
  1. Table columns: phrase, locale, now-anchor, expected date, expected all-day flag, notes (proposal; one row per case, both languages equally covered).
  2. Coverage requirements: relative days, relative weeks and months, named weekdays (next versus this), times with and without minutes, Arabic-specific constructs (dual, plurals, Eastern Arabic digits), ambiguous numerics (BLK-378 rule 4), religious and cultural dates excluded (proposal; out of parser scope, typed absolutely).
  3. The table is data, reviewed like code; parser changes must keep every row passing (proposal; CI gate).
  4. Failing new phrases enter as rows FIRST (proposal; test-driven growth).
- **Data:** the fixture file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/dateparse/phrases.json` (new).
- **Dependencies:** BLK-378.
- **Acceptance:**
  - [ ] The table exists with 60+ rows per locale and passes.
- **Test plan:** this entry is the fixture program.
- **Sources:** BLK-025.1's 60-phrase requirement (verified from the lane file).
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic rows are half the table, including Eastern digits.

### BLK-387 The planner feed from date runs

- **Parent / sub-features:** BLK-025, BLK-025.5. Children: LRN lane (planner owns its surface, coordinate).
- **What it does:** dates in notes surface as planner suggestions.
- **Rules and edge cases:**
  1. Date runs in task-note pages emit candidate due-date suggestions to the LRN lane (BLK-025.5, pinned; the planner decides acceptance, the editor only emits).
  2. The suggestion payload: the date, the block id, the page id, an excerpt (proposal; deep-linkable per BLK-316).
  3. Suggestions update when the date run edits and retract when it deletes (proposal; the LRN lane receives lifecycle events, not polls).
  4. Past-due dates stop suggesting (BLK-385's state, proposal).
  5. The user disables the feed per workspace (proposal; 13 lane setting, coordinate).
- **Data:** none beyond events.
- **API and events:** suggestion lifecycle events (proposal; LRN lane contract, coordinate).
- **UI:** none in the editor.
- **Repo placement:** core emission (new), tests (new).
- **Dependencies:** BLK-025, BLK-316, BLK-385, LRN lane, 13 lane.
- **Acceptance:**
  - [ ] Lifecycle event test (create, update, retract).
  - [ ] Disable test.
- **Test plan:** unit.
- **Sources:** BLK-025.5 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.
