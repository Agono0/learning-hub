# 12.71 History time and zones

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. All stored times are UTC.

### HIS-770 History time display

- **Parent / sub-features:** parent HIS-001, children HIS-770.1 to HIS-770.2
- **What it does:** Shows history times in the member's own zone.
- **Rules and edge cases:**
  1. Times are stored in UTC.
  2. Display uses the device time zone.
  3. A member can pick another zone in settings.
  4. The zone name shows on hover or long press.
  5. Today and yesterday show as words.
  6. A test asserts that storage stays UTC.
- **Data:** none.
- **API and events:** none.
- **UI:** a zone setting.
- **Repo placement:** `packages/core/src/history/time-display.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] UTC stored.
  - [ ] Zone applied.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No history time display rule exists.
- **Arabic and RTL:** Dates use the locale calendar and digits.

### HIS-771 Daylight changes in history

- **Parent / sub-features:** parent HIS-770, children HIS-771.1 to HIS-771.2
- **What it does:** Handles clock shifts.
- **Rules and edge cases:**
  1. An hour that repeats shows with the offset.
  2. An hour that is skipped is not shown.
  3. Order uses UTC, not displayed time.
  4. A grouped day follows the display zone.
  5. Grouping recomputes when the zone changes.
  6. A test asserts that order uses UTC.
- **Data:** none.
- **API and events:** none.
- **UI:** an offset label.
- **Repo placement:** `packages/core/src/history/dst.ts` (new)
- **Dependencies:** HIS-770
- **Acceptance:**
  - [ ] Order stable.
  - [ ] Offset shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No DST rule exists.
- **Arabic and RTL:** None.

### HIS-772 Device clock skew in history

- **Parent / sub-features:** parent HIS-770, children HIS-772.1 to HIS-772.2
- **What it does:** Keeps wrong device clocks from reordering history.
- **Rules and edge cases:**
  1. Entries carry a server time when synced.
  2. A device clock off by more than 5 minutes is flagged (proposal).
  3. Order uses the server time, then a device counter.
  4. Offline entries keep their device time as a note.
  5. The flag shows a clock warning to the member.
  6. A test asserts that server time wins.
- **Data:** server time column; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a clock warning.
- **Repo placement:** `packages/core/src/history/skew.ts` (new)
- **Dependencies:** HIS-770
- **Acceptance:**
  - [ ] Server time wins.
  - [ ] Flag shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No skew handling in history exists.
- **Arabic and RTL:** Times use the locale.

### HIS-773 Relative times

- **Parent / sub-features:** parent HIS-770, children HIS-773.1 to HIS-773.2
- **What it does:** States how recent times read.
- **Rules and edge cases:**
  1. Under 1 minute reads as just now.
  2. Under 1 hour reads as minutes.
  3. Under 24 hours reads as hours.
  4. Older shows a date.
  5. Relative text updates once per minute, never per second.
  6. A test asserts the 24 hour switch.
- **Data:** none.
- **API and events:** none.
- **UI:** relative labels.
- **Repo placement:** `packages/core/src/history/relative.ts` (new)
- **Dependencies:** HIS-770
- **Acceptance:**
  - [ ] Switch correct.
  - [ ] Update rate holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No relative time exists.
- **Arabic and RTL:** Labels are translated with plural forms for Arabic.

### HIS-774 Time zone in exports

- **Parent / sub-features:** parent HIS-770, children HIS-774.1 to HIS-774.2
- **What it does:** States how exported history shows time.
- **Rules and edge cases:**
  1. Exports include UTC time and the member's zone name.
  2. Exports never use a bare local time.
  3. The format is ISO 8601.
  4. Zone names use the IANA form.
  5. An unknown zone falls back to UTC with a note.
  6. A test asserts ISO 8601 output.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/export-time.ts` (new)
- **Dependencies:** HIS-770
- **Acceptance:**
  - [ ] ISO used.
  - [ ] Fallback works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No export time rule exists.
- **Arabic and RTL:** Digits stay Latin in the file for tool use.

### HIS-775 Time search in history

- **Parent / sub-features:** parent HIS-770, children HIS-775.1 to HIS-775.2
- **What it does:** Lets a member jump to a date.
- **Rules and edge cases:**
  1. A date picker jumps to the first entry on that day.
  2. Day edges use the display zone.
  3. A day with no entries jumps to the next one.
  4. The range is limited to the retained history.
  5. The picker marks days that have entries.
  6. A test asserts that day edges use the display zone.
- **Data:** none.
- **API and events:** none.
- **UI:** a date picker.
- **Repo placement:** `packages/core/src/history/jump.ts` (new)
- **Dependencies:** HIS-770
- **Acceptance:**
  - [ ] Jump works.
  - [ ] Edges correct.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No jump exists.
- **Arabic and RTL:** The calendar follows the locale and direction.
