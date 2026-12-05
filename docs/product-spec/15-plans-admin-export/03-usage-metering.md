# 15.3 Usage metering

Header: repo read at branch head `fe7e1d88` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the counters behind every limit: what is counted, when it resets, what the user sees, and how a wrong count is corrected. The limits themselves are in `02-entitlements-and-plan-limits.md`; the plan rules sketched in `01-plan-limits-admin-export.md` (PLN-020, PLN-021) stay there and this file states the mechanism.

Read in the tree before writing:

- `packages/db/src/schema.ts` has no usage, meter, quota or counter table. The closest records are `notification_log`, `revlog` (one row per review) and `lesson_progress`, which are activity records and are not meters.
- `packages/core/src/ai/settings.ts` holds AI settings on one settings row; there is no per-month AI counter.
- The existing worker rate limit code is the only counter of any kind, and it is in memory per process.
- `../research/gap9c-limits-admin-export.md` discusses counting rules as questions, not answers; no vendor rule is adopted.

### USE-001 A meter records what it counts, in one unit, with its window

- **Parent / sub-features:** root of 15.3. Children USE-002 (windows), USE-003 (states), USE-004 (display).
- **What it does:** Each limit has one meter that states its unit, its window and its counting rule, and the meter's value is the number every screen and every refusal uses.
- **Rules and edge cases:**
  - 1. A meter is `{ limitKey, unit, window, countingRule }`, and the unit matches the limit's unit (ENT-001).
  - 2. The counting rule is prose a person can read plus a function, and the two are checked against each other by a test per meter.
  - 3. A meter counts events as they happen and does not recompute from history on read, because a recompute would drift from what the user was told.
  - 4. A meter's value is monotonic within its window except for an explicit correction (USE-005), and every correction is recorded.
  - 5. A meter with no data yet reads zero and says "not measured" in the UI rather than showing a confident zero.
  - 6. Storage is bytes of hosted content, counted on write and on delete, and the count includes attachments and version history (PLN-006).
  - 7. AI quota counts requests that were served, not requests that were refused for a bad input.
  - 8. Publishing counts hosted pages that exist, not publish actions, so re-publishing does not consume a quota.
  - 9. A meter for a limit that does not exist is a startup error, so a retired limit cannot leave a live counter behind.
  - 10. The meter list is generated from the limit table, so adding a limit without a meter fails the build.
- **Data:** `usage_meters(workspace_id, limit_key, window_start, window_end, value, unit, updated_at)` (`new`), migration number placeholder.
- **API and events:** `GET /api/usage` (`new`, shared with PAPI-004). Events `usage.meter.corrected`.
- **UI:** the usage screen, one row per meter with value, limit and window.
- **Repo placement:** core `packages/core/src/usage/meter.ts` (`new`), repo `packages/db/src/repos/usage.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-001, PLN-021, USE-002.
- **Acceptance:**
  - [ ] The meter list equals the limit table.
  - [ ] A retired limit with a live meter fails startup.
  - [ ] A meter with no data shows "not measured".
  - [ ] Re-publishing does not consume the publish meter.
  - [ ] Every correction is recorded.
- **Test plan:** a table-versus-meter build test; a startup test; a publish-twice test; a correction test.
- **Sources:** our design; PLN-021 states the counting-rule requirement.
- **Baseline:** `[ ]` no meter exists.
- **Arabic and RTL:** The usage screen mirrors; numbers use the reader's digits; units are translated.

### USE-002 Windows reset on a stated date in a stated timezone

- **Parent / sub-features:** USE-001. Children USE-002.1 (window kind), USE-002.2 (reset time), USE-002.3 (boundary).
- **What it does:** A meter's window is a calendar month or a rolling period, and the reset moment is stated in the UI and in the refusal, with the timezone named.
- **Rules and edge cases:**
  - 1. A window is either a calendar month or a rolling number of days, and the kind is stated in the UI, not implied.
  - 2. A calendar month resets at the first instant of the month in the workspace's billing timezone, and the UI names that timezone.
  - 3. A rolling window resets per event, so the UI shows the next moment a unit becomes available, not just a date.
  - 4. A boundary event exactly at the reset instant belongs to the new window, and a test pins that.
  - 5. Changing the billing timezone changes future windows and does not retroactively move past usage; the change is audited.
  - 6. A monthly window in a short month is not padded: the reset is the first of the next month regardless of length.
  - 7. Storage is not a windowed meter; it is a level, so it has no reset and the UI shows it as a level rather than a monthly count.
  - 8. A window end is stored with the row, so a later config change cannot move an existing window's end.
  - 9. The refusal message carries the reset moment when the action would succeed after it (ENT-003 rule 3).
  - 10. A clock change on the server does not create or skip a window, because windows are computed from stored timestamps, not from the current time alone.
- **Data:** `usage_meters.window_start`, `window_end` (`new`).
- **API and events:** reads through `GET /api/usage`. Events `usage.window.rolled`.
- **UI:** the reset line on each row, and a tooltip naming the timezone.
- **Repo placement:** core `packages/core/src/usage/window.ts` (`new`), tests (`new`).
- **Dependencies:** USE-001, BIL-003 (billing timezone).
- **Acceptance:**
  - [ ] A boundary event at the reset instant lands in the new window.
  - [ ] The UI names the timezone.
  - [ ] A timezone change does not move past usage.
  - [ ] Storage shows as a level with no reset.
  - [ ] A stored window end does not change when config changes.
- **Test plan:** a boundary test with a fixed clock; a timezone-change test; a level-versus-window display test.
- **Sources:** our design; PLN-007 states the reset requirement for AI quota.
- **Baseline:** `[ ]` no window logic exists.
- **Arabic and RTL:** Dates and reset times use the reader's locale; the timezone name stays as an identifier.

### USE-003 Three states at a limit, and each is named in the UI

- **Parent / sub-features:** USE-001. Children USE-003.1 (warn), USE-003.2 (block), USE-003.3 (throttle).
- **What it does:** A meter has three states as it approaches and passes its limit, and each state maps to one behavior: warn, block the write, or throttle with a retry hint.
- **Rules and edge cases:**
  - 1. The states are under, near and over, with `near` set per limit as a percentage and stated in the limit table (ENT-001).
  - 2. `near` warns once per session per meter and records that it warned, so it does not nag on every save.
  - 3. `over` on a hard limit refuses the write before it changes anything (ENT-003).
  - 4. `over` on a throttle limit returns the retry hint, and the hint is the real time the next unit is available (USE-002 rule 3).
  - 5. A meter that is a level (storage) has no throttle state; it has only under, near and over.
  - 6. A user who deletes content to get back under a hard limit is unblocked on the next write, without a support step.
  - 7. The UI shows the state per meter, not a single overall health, so a user can see which limit is the problem.
  - 8. A state change is logged with the meter and the value, so a support conversation can see when it flipped.
  - 9. The same state names are used in the UI, the refusal and the docs, so a user can search the phrase they saw.
  - 10. A limit whose `near` value is above 100 percent is a config error and fails validation at startup.
- **Data:** no new table; state is derived from the meter and the limit table.
- **API and events:** all hosted writes; `GET /api/usage` carries the state per row.
- **UI:** the state chip per meter and the refusal banner.
- **Repo placement:** core `packages/core/src/usage/state.ts` (`new`), tests (`new`).
- **Dependencies:** USE-001, ENT-001, ENT-003.
- **Acceptance:**
  - [ ] `near` warns once per session.
  - [ ] A delete that brings usage under the limit unblocks the next write.
  - [ ] A throttle hint equals the real next-available time.
  - [ ] A `near` above 100 fails validation.
  - [ ] State names match across UI, refusal and docs.
- **Test plan:** a warn-once test; an unblock test; a hint-equality test; a config validation test.
- **Sources:** our design; PLN-003 and PLN-007 state the behavior at a limit.
- **Baseline:** `[ ]` no states exist.
- **Arabic and RTL:** State names are translated; the chip layout mirrors.

### USE-004 Usage is visible before the limit, per member where it is per member

- **Parent / sub-features:** USE-001. Children USE-004.1 (screen), USE-004.2 (per member), USE-004.3 (breakdown).
- **What it does:** A usage screen shows every meter with its value, limit and reset, breaks storage down by content type, and shows per-member usage where the limit is per member.
- **Rules and edge cases:**
  - 1. The screen lists every meter in the limit table that applies to the workspace's plan, and no others.
  - 2. Storage breaks down into attachments, version history and page content, with a cleanup action per category (PLN-006).
  - 3. A per-member limit (AI quota) shows the member's own value and, to an admin, the members' values in a list (ADM-003).
  - 4. An admin sees usage per member and never sees private page content (ADM-003).
  - 5. The screen shows the plan and the trial end date when a trial is active (ENT-005).
  - 6. A member sees only their own row plus the workspace totals they can affect.
  - 7. The screen states when the numbers were last updated, because a meter updates on write and a stale screen would mislead.
  - 8. A meter at `near` or `over` is sorted to the top, so the problem is first.
  - 9. A cleanup action shows what it will free before it runs and never deletes without confirmation.
  - 10. The screen works with the numbers it has; if a meter is unmeasured it says so rather than showing a zero (USE-001 rule 5).
- **Data:** reads `usage_meters` and the members list.
- **API and events:** `GET /api/usage`, `GET /api/usage/members` (`new`).
- **UI:** the usage screen and the admin member usage list.
- **Repo placement:** `apps/web/app/settings/usage/page.tsx` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** USE-001, USE-003, ADM-003, PLN-006.
- **Acceptance:**
  - [ ] Only applicable meters appear.
  - [ ] Storage breaks down into the three categories.
  - [ ] A member sees only their own row.
  - [ ] An admin sees counts and not content.
  - [ ] A cleanup action confirms and states what it frees.
  - [ ] The last-updated time is shown.
- **Test plan:** a plan-scoped meter list test; a role-scoped visibility test; a cleanup confirmation test.
- **Sources:** our design; PLN-006 and ADM-003 state the requirements.
- **Baseline:** `[ ]` no usage screen exists.
- **Arabic and RTL:** The screen mirrors; numbers and dates use the reader's locale; the storage units are translated.

### USE-005 A wrong count is corrected with a record, not a silent edit

- **Parent / sub-features:** USE-001. Children USE-005.1 (correction), USE-005.2 (recompute), USE-005.3 (support view).
- **What it does:** When a meter drifts from reality, it is corrected by an explicit operation that records the old value, the new value and the reason, and a full recompute is available as a last resort.
- **Rules and edge cases:**
  - 1. A correction writes a row naming the meter, the old value, the new value, the reason and the author, and it is never a bare update.
  - 2. A correction is allowed for support and for an automated repair job, and both are distinguishable in the record.
  - 3. A full recompute reads the source records for one meter and one window and replaces the value, and it is refused while the window is open unless forced, because a recompute mid-window can disagree with what the user was told.
  - 4. A recompute states how many source records it read and what the previous value was, so a surprising result can be traced.
  - 5. A user-visible correction that lowers usage is announced to the user if it changes a refusal they already saw.
  - 6. A correction never moves usage to another workspace.
  - 7. A drift report runs on a schedule and lists meters where the recomputed value differs beyond a tolerance, without correcting them.
  - 8. The drift report is the signal for a repair, not an automatic write, so a bug in the recompute cannot corrupt every meter at once.
  - 9. A support view shows a meter's recent corrections and its current window, so a conversation starts from facts.
  - 10. A correction is audited under PRM-040 like any other admin action.
- **Data:** `usage_corrections(id, workspace_id, limit_key, window_start, old_value, new_value, reason, author, source, created_at)` (`new`).
- **API and events:** internal only in the first release; `GET /api/usage/corrections` for support (`new`). Events `usage.meter.corrected`.
- **UI:** the support view; no user-facing correction screen.
- **Repo placement:** core `packages/core/src/usage/correct.ts` (`new`), a repair job in `apps/worker/src/` (`new`), tests (`new`).
- **Dependencies:** USE-001, USE-002, PRM-040, ADM-005.
- **Acceptance:**
  - [ ] A correction always writes a record with old and new values.
  - [ ] A recompute names its source count.
  - [ ] A recompute on an open window is refused without force.
  - [ ] The drift report does not write.
  - [ ] A correction is audited.
- **Test plan:** a correction-record test; a forced-recompute test; a drift-report read-only test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no correction path exists.
- **Arabic and RTL:** The support view is left to right with Latin keys; no user surface is affected.
