# 41.06 Physio log gaps and divergences

**Status:** reachable - `apps/web/app/physiology/page.tsx` exists and the import graph reaches it; `apps/web/tests/query-params.test.ts` imports it; not driven in a browser.

Boundary: this file lists defects and open decisions in the physio_log feature. Folder 38 (LSI) owns the correlation maths; the one entry here about its inputs (PHY-114) states only which columns reach it.

### PHY-111 Validation differs by surface and values change silently

- **Parent / sub-features:** PHY-103 to PHY-109.
- **What it does:** The same log can be written through the web route, the MCP tool and the CLI, and each applies a different rule before the repo's own clamp. A value is either rejected, clamped to a bound, or stored as is, depending on the door it came through. The person is never told when the repo clamps.
- **Rules and edge cases:**
  - 1. Web POST validates only the date (`calendarDay`, a real calendar day) and `tzOffset`; value fields are plain `z.number().nullable().optional()`, so any finite number passes and the repo clamps it.
  - 2. MCP validates ranges and integer-ness (`sleepHours` 0 to 24, `exerciseMinutes` int 0 to 720, `exerciseHoursAfterLearning` 0 to 24, `notes` 1000 characters), and so refuses values the web route would clamp. Its `date` check is a regex only, so `2026-99-99` passes and is stored as a date string no other query will match.
  - 3. CLI uses `optNumFlag` and throws a `FlagError` outside 0 to 24 (sleep), 0 to 10 (quality), 0 to 1440 (exercise), 0 to 48 (hours), 0 to 24 (cutoff) and 0 to 10 (arousal). The `--date` value is passed with no validation, and a `--date` given with no metric flag is ignored.
  - 4. Repo clamps are 0 to 24, 1 to 5, 0 to 600, 0 to 48, 0 to 23 and 1 to 10, so a value accepted at the door is often changed again below it.
  - 5. Integer columns receive non-integer values from web and CLI.
  - 6. An agreed range per column should live once in core (`new`), and each surface should import it.
  - 7. Choosing between rejecting and clamping is a product decision; this entry does not make it, and states only that the three doors must agree.
- **Data:** none. Proposal (`proposal`): `PHYSIO_LIMITS` constant in `packages/core/src/physio.ts`.
- **API and events:** `POST /api/physio`, MCP `physio_log`, CLI `physio`.
- **UI:** the form's `min` and `max` attributes already follow the repo clamp; an error line for refused values is `new`.
- **Repo placement:** `packages/core/src/physio.ts` (constants, new), `packages/db/src/repos/physio.ts`, `apps/web/src/server/handlers/physio/route.ts`, `apps/mcp/src/tools/lifestyle.ts`, `apps/cli/src/commands/lifestyle.ts`.
- **Dependencies:** PHY-103 to PHY-108.
- **Acceptance:**
  - [ ] The same invalid payload gets the same outcome on web, MCP and CLI.
  - [ ] `2026-99-99` is refused on MCP and CLI.
  - [ ] A clamped value is reported back to the caller.
- **Test plan:** parity table test over all seven fields and three surfaces; invalid-date test on MCP and CLI.
- **Sources:** `apps/web/src/server/handlers/physio/route.ts` (read); `apps/mcp/src/tools/lifestyle.ts` (read); `apps/cli/src/commands/lifestyle.ts` (read); `apps/cli/src/flags.ts` (read); `packages/db/src/repos/physio.ts` (read); `apps/web/src/lib/query-params.ts` `isCalendarDay` (read).
- **Baseline:** [ ] not built: no shared limits exist; the divergence is in the files above.
- **Arabic and RTL:** error messages need Arabic strings; numeric input in Arabic-Indic digits is not normalised on any surface.

### PHY-112 The day a log belongs to depends on who writes it

- **Parent / sub-features:** PHY-101.
- **What it does:** A log is filed under a calendar date, but different writers choose that date by different clocks, and the insights route reads by yet another. Near midnight a person can log "today" and have it land on yesterday or tomorrow.
- **Rules and edge cases:**
  - 1. The page sends `date: dayKey(new Date())` with no offset, which is the UTC day, and also sends `tzOffset`. Because a date is given, the repo ignores `tzOffset`. A person in Cairo (UTC+2) who logs at 00:30 local time files under the previous UTC day.
  - 2. When no date is sent (MCP, CLI without `--date`, API callers), the repo uses `dayKey(new Date(), input.tzOffset ?? 0)`; MCP and CLI send no offset, so they also use UTC.
  - 3. `/api/insights` builds its 60-day axis from `dayKey(new Date(...))` with no offset, so reads use UTC days as well; the whole feature is consistently UTC, which is stable but not the user's local day.
  - 4. A log saved at 23:30 local in a UTC-5 zone lands on tomorrow's UTC date and may sit one day ahead of the review data from `v_daily_reviews`, whose `day` bucketing is separate and not read here.
  - 5. Travel changes the bucket without any record that it happened.
  - 6. There is no future-date check; a log can be saved for next week.
  - 7. Existing PLN time-zone entries (18-time-zones-travel-and-dst.md) cover planner dates; this entry covers only how this table is keyed.
- **Data:** none. Proposal (`proposal`): the page sends the local calendar day computed from the device clock, and the repo documents the rule.
- **API and events:** `date` and `tzOffset` on POST.
- **UI:** the form says "Today's log" without showing the date it will use; showing the date is `new`.
- **Repo placement:** `apps/web/app/physiology/page.tsx`, `packages/db/src/repos/physio.ts`, `apps/web/src/server/handlers/insights/route.ts`, `packages/core/src/streaks.ts` (`dayKey`).
- **Dependencies:** PHY-101; the planner time-zone entries in folder 19.
- **Acceptance:**
  - [ ] A log saved at 00:30 local files under the local calendar day.
  - [ ] The form shows the date a save will use.
  - [ ] A future date is refused or flagged.
- **Test plan:** repo test with `tzOffset` -120 and 300 near midnight; page test with a mocked clock; insights axis test at day boundaries.
- **Sources:** `apps/web/app/physiology/page.tsx` (read); `packages/db/src/repos/physio.ts` (read); `apps/web/src/server/handlers/insights/route.ts` (read); `packages/core/src/streaks.ts` `dayKey` (read).
- **Baseline:** [~] partly: `dayKey` accepts an offset and the repo honours it when no date is sent; the page does not use it.
- **Arabic and RTL:** the date shown is Gregorian; Hijri display is a separate setting and never changes the key.

### PHY-113 No way to delete a day or clear a value

- **Parent / sub-features:** PHY-102, PHY-109, PHY-110.
- **What it does:** Logs can be created and changed but never removed. A wrong figure can only be overwritten with another figure, and a row that should not exist stays until the database is edited by hand.
- **Rules and edge cases:**
  - 1. `repos/physio.ts` exports `listPhysioLogs`, `getPhysioLog`, `upsertPhysioLog` and `getPhysioInsights`; there is no delete function.
  - 2. The web handler exports only `GET` and `POST`. No `DELETE` or `PATCH` is registered.
  - 3. The MCP tool and CLI command cannot clear a field either (PHY-102 rule 1).
  - 4. A mistaken `sleep_hours` of 24 therefore keeps feeding the insights route until overwritten.
  - 5. Sync deletes work through tombstones for tables with a delete path, but with no delete here no tombstone for this table is ever written by the app.
  - 6. The history table shows 14 rows and has no row action; older rows are not reachable in the UI.
  - 7. Any future delete must be a hard delete of the row, with the tombstone, so a restored backup does not bring it back unnoticed.
- **Data:** none. Proposal (`proposal`): `deletePhysioLog(date)` and an explicit `clear` list on update.
- **API and events:** `DELETE /api/physio?date=` (`new`), `PATCH` semantics for clear (`new`).
- **UI:** per-row "clear" and "delete day" actions with a confirmation (`new`).
- **Repo placement:** `packages/db/src/repos/physio.ts`, `apps/web/src/server/handlers/physio/route.ts`, `packages/db/src/sync.ts` (`pendingTombstone`).
- **Dependencies:** PHY-102.
- **Acceptance:**
  - [ ] A person can delete one day's row and it disappears from history and insights.
  - [ ] A person can clear a single field without deleting the row.
  - [ ] A deleted day does not return after a backup restore.
- **Test plan:** repo delete test; handler test; tombstone round-trip test.
- **Sources:** `packages/db/src/repos/physio.ts` (read, exports); `apps/web/src/server/handlers/physio/route.ts` (read, exports); `packages/db/src/sync.ts` (read, `pendingTombstone` signature at line 1213).
- **Baseline:** [ ] not built: no delete or clear path exists in `physio.ts` or the handler.
- **Arabic and RTL:** confirmation dialog copy and button order must mirror in RTL.

### PHY-114 Stored columns the insights route never reads

- **Parent / sub-features:** PHY-101. Consumer boundary only.
- **What it does:** The log has seven value columns but `/api/insights` selects only `sleep_hours`, `sleep_quality` and `exercise_minutes`. Hours after learning, caffeine cutoff, arousal and notes are used only by the physiology page's own cards. A person may think logging them improves the cross-metric insights; it does not.
- **Rules and edge cases:**
  - 1. The insights query is `SELECT date, sleep_hours, sleep_quality, exercise_minutes FROM physio_log WHERE date >= <60 days ago>`.
  - 2. The mood series comes from `journal_entries.mood`, not from the physio log, although the log has an arousal field that could look like mood.
  - 3. The physiology page's sleep card reads `v_daily_reviews` through the repo, a second join to the same data with its own two-group method, separate from the insights route.
  - 4. The page copy ("keep your cutoff hour in the daily log for precision") implies a use that does not exist.
  - 5. This entry creates no new maths; it only asks that the screen say which fields feed which view.
- **Data:** none.
- **API and events:** `GET /api/insights`, `GET /api/physio`.
- **UI:** a short "used by" note per field in the form (`new`).
- **Repo placement:** `apps/web/src/server/handlers/insights/route.ts`, `apps/web/app/physiology/page.tsx`.
- **Dependencies:** PHY-103 to PHY-109; folder 38 for the maths.
- **Acceptance:**
  - [ ] Each form field states which view uses it.
  - [ ] The caffeine card note matches the code.
- **Test plan:** copy review against a field-usage table; a test listing the columns the insights query selects.
- **Sources:** `apps/web/src/server/handlers/insights/route.ts` (read); `packages/core/src/insights.ts` `InsightInput` (read); `packages/db/src/repos/physio.ts` (read); `apps/web/app/physiology/page.tsx` (read).
- **Baseline:** [ ] not built: no field-usage notes exist; the column selection is as listed in `insights/route.ts`.
- **Arabic and RTL:** no direction-specific behavior.
