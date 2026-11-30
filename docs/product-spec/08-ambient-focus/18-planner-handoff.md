# 08.18 Ambient focus: from the plan to the session

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/planner/page.tsx`, `apps/web/app/schedule/page.tsx`, `apps/web/app/focus/page.tsx` and `packages/core/src/habits.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-1800 What the ambient screen reads from the plan

- **Parent / sub-features:** child of AMB-500, children AMB-1800.1 (fields), AMB-1800.2 (freshness), AMB-1800.3 (missing)
- **What it does:** The ambient screen shows the current planned block and the next one from the day plan, using a small fixed set of fields and never the whole plan.
- **Rules and edge cases:**
  - 1. Fields read: block title, start and end time, the linked task or course if any, and the block's status.
  - 2. Nothing else is read: no notes body, no plan metadata, no tags beyond the block title.
  - 3. The plan is read when a session starts and refreshed at most every 5 minutes while the screen is open.
  - 4. With no plan for today, the next block area is empty and shows nothing, not a prompt to plan.
  - 5. A block that has already ended is not shown as current; the screen shows the next upcoming block or nothing.
  - 6. Times are formatted with the user's numerals and calendar (DSG-1702 rules apply).
  - 7. The read is local and cached, so the screen works offline with the last plan.
- **Data:** plan block fields only, cached locally.
- **API and events:** none.
- **UI:** a current block line and a next block line.
- **Repo placement:** ambient screen component, planner read module.
- **Dependencies:** AMB-500, AMB-1100.
- **Acceptance:**
  - [ ] Only four fields read.
  - [ ] Refresh at most every 5 minutes.
  - [ ] No plan means no prompt.
  - [ ] Works offline from cache.
- **Test plan:** unit (field projection), manual script (no plan, offline), visual (time formats).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/app/planner/page.tsx` exists; the ambient screen does not read from it.
- **Arabic and RTL:** Times use locale digits and calendar; the block lines mirror.

### AMB-1801 Starting a session from a plan block

- **Parent / sub-features:** child of AMB-1800, children AMB-1801.1 (start), AMB-1801.2 (prefill), AMB-1801.3 (mismatch)
- **What it does:** Starting a session from a plan block prefills the task and the length from that block, and marks the block as in progress.
- **Rules and edge cases:**
  - 1. The session takes the block title as the task and the block duration as the planned length, both editable before start.
  - 2. The block is marked in progress when the session starts and done only when the session ends normally.
  - 3. Ending early leaves the block in progress with the elapsed time, and the planner shows the partial time.
  - 4. A session started outside any block does not create a plan block.
  - 5. If the block was edited in another tab between opening and starting, the start uses the values shown on screen and notes the difference.
  - 6. A block shorter than 5 minutes prefills the 5 minute minimum and says so.
  - 7. Starting a second session on a block already in progress asks once and keeps one block status.
- **Data:** session link to block id.
- **API and events:** events `session.started` with `blockId`.
- **UI:** a start action on the block line.
- **Repo placement:** ambient screen, planner module.
- **Dependencies:** AMB-1800, AMB-030.
- **Acceptance:**
  - [ ] Prefill is editable.
  - [ ] Done only on normal end.
  - [ ] Outside sessions never create blocks.
  - [ ] Short block handled.
- **Test plan:** UI (start, end early, edit block meanwhile), unit (duration prefill).
- **Sources:** our design.
- **Baseline:** `[ ]` no plan linked start.
- **Arabic and RTL:** Block titles keep their own direction; times use locale digits.

### AMB-1802 Plan changes during a session

- **Parent / sub-features:** child of AMB-1801, children AMB-1802.1 (detect), AMB-1802.2 (notify), AMB-1802.3 (no interruption)
- **What it does:** When the day plan changes during a running session, the screen updates the next block quietly and never interrupts the session.
- **Rules and edge cases:**
  - 1. Changes are detected on the 5 minute refresh, not pushed, so there is no live traffic.
  - 2. A changed next block updates in place with no animation and no sound.
  - 3. A change to the current block's title updates the displayed title but never the session task, which was set at start.
  - 4. A current block that is deleted from the plan leaves the session running with its task and removes the block line.
  - 5. A new block inserted before the current time is not started automatically.
  - 6. The user is never asked to confirm a plan change during a session; the wrap up notes any change.
  - 7. A plan change while the screen is locked (AMB-1300) is shown only after the lock ends.
- **Data:** plan revision number.
- **API and events:** none.
- **UI:** in place update of the next block line.
- **Repo placement:** ambient screen, planner read module.
- **Dependencies:** AMB-1801, AMB-1300.
- **Acceptance:**
  - [ ] No pushed traffic.
  - [ ] Session task never changes mid session.
  - [ ] Deleted block handled.
  - [ ] No confirmation prompts during a session.
- **Test plan:** unit (revision comparison), manual script (edit the plan during a session on another device).
- **Sources:** our design.
- **Baseline:** `[ ]` no plan change handling.
- **Arabic and RTL:** Updated lines keep the same direction and formatting.

### AMB-1803 Suggesting a block when the day has none

- **Parent / sub-features:** child of AMB-1800, children AMB-1803.1 (suggestion), AMB-1803.2 (basis), AMB-1803.3 (off)
- **What it does:** With no plan for the day, the screen can offer one suggested block based on the user's own recent patterns, and the offer is a line, not a screen.
- **Rules and edge cases:**
  - 1. The suggestion is one line with a length and a task, derived from the most common recent block at this time of day, using the user's own history only.
  - 2. The basis is stated in plain words ("based on your last 3 weeks"), and a user can turn suggestions off permanently.
  - 3. The suggestion never starts anything by itself and disappears after the user ignores it twice.
  - 4. No suggestion is offered on a day with any planned block, even a past one.
  - 5. Suggestions never use other users' data, never compare, and never mention a missed block.
  - 6. With fewer than 5 past sessions, no suggestion is made at all.
  - 7. Turning suggestions off is remembered per user across devices.
- **Data:** local history summary; global suggestion flag.
- **API and events:** none.
- **UI:** a single suggestion line with accept and dismiss.
- **Repo placement:** ambient screen, history summary module.
- **Dependencies:** AMB-1800, AMB-900.
- **Acceptance:**
  - [ ] Based on own history only.
  - [ ] Basis stated.
  - [ ] Disappears after two ignores.
  - [ ] No suggestion under 5 sessions.
- **Test plan:** unit (suggestion threshold and basis), UI (accept, dismiss twice), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no suggestion path.
- **Arabic and RTL:** The suggestion line is translated; times use locale digits.

### AMB-1804 Session end writing back to the plan

- **Parent / sub-features:** child of AMB-1801, children AMB-1804.1 (write back), AMB-1804.2 (partial), AMB-1804.3 (no overwrite)
- **What it does:** When a session ends, the plan block records the actual time spent, and a block edited by hand during the session is never overwritten silently.
- **Rules and edge cases:**
  - 1. A completed block gets the actual minutes and a done state; a partial one gets the actual minutes and stays in progress.
  - 2. The block's planned duration is kept beside the actual, so the planner can show both.
  - 3. If the block was edited by hand during the session, the write back adds the time and keeps the manual edits, noting the merge in the block's history.
  - 4. A block deleted during the session is not recreated; the session record keeps the block id and the planner shows the time in an unassigned row.
  - 5. Write back happens once and is idempotent, so ending twice does not double the minutes.
  - 6. The write back never changes the block's start or end time.
  - 7. A failed write back keeps the session record and retries on next open, showing a small pending mark in the planner.
- **Data:** block `actualMinutes`, `done`, merge history.
- **API and events:** events `plan.block.updated` with source `session`.
- **UI:** both planned and actual shown on the block.
- **Repo placement:** planner module, session end path.
- **Dependencies:** AMB-1801, AMB-1600.
- **Acceptance:**
  - [ ] Actual and planned both kept.
  - [ ] Manual edits merged, not overwritten.
  - [ ] Idempotent write back.
  - [ ] Failed write back retried.
- **Test plan:** handler (merge, deleted block, double end), unit (idempotency).
- **Sources:** our design.
- **Baseline:** `[ ]` no write back.
- **Arabic and RTL:** Minutes use locale digits; the block rows mirror.

### AMB-1805 Weekly view of what was planned versus done

- **Parent / sub-features:** child of AMB-1804, children AMB-1805.1 (view), AMB-1805.2 (honesty), AMB-1805.3 (limits)
- **What it does:** A weekly view compares planned blocks with completed sessions, using real minutes and no score.
- **Rules and edge cases:**
  - 1. The view shows planned minutes, focused minutes and completed blocks per day, as three plain numbers with a small bar each.
  - 2. There is no completion percentage, no grade and no comparison with other users.
  - 3. Unplanned sessions appear in focused minutes and are marked as unplanned, so the total is honest.
  - 4. A day with no plan shows zeros and no commentary.
  - 5. The week starts on the user's chosen first day, defaulting to the locale convention.
  - 6. The view is read only; editing happens in the planner.
  - 7. The numbers match the stats screen exactly, because both read the same aggregates.
- **Data:** weekly aggregates.
- **API and events:** none.
- **UI:** seven day rows with three numbers and small bars.
- **Repo placement:** planner weekly view.
- **Dependencies:** AMB-1804, AMB-900.
- **Acceptance:**
  - [ ] No percentage or grade.
  - [ ] Unplanned time marked.
  - [ ] Numbers match the stats screen.
  - [ ] Locale first day respected.
- **Test plan:** unit (aggregate parity with stats), visual (empty week, busy week).
- **Sources:** our design.
- **Baseline:** `[ ]` no weekly comparison view.
- **Arabic and RTL:** Bars grow from the start edge; numbers use locale digits.

### AMB-1806 Reading the plan on the ambient screen when it is long

- **Parent / sub-features:** child of AMB-1800, children AMB-1806.1 (count), AMB-1806.2 (order), AMB-1806.3 (quiet)
- **What it does:** A busy day with many blocks shows only the current and next two blocks on the ambient screen, and never turns into a scrolling list.
- **Rules and edge cases:**
  - 1. At most three blocks are shown: current, next, and the one after that if it starts within 2 hours.
  - 2. The screen states the remaining block count in one short line ("4 more today") without listing them.
  - 3. The ambient screen is never scrollable; a long plan is read in the planner.
  - 4. Blocks that overlap are shown with a single marker saying two blocks overlap, rather than duplicated lines.
  - 5. Cancelled blocks are skipped entirely and never counted in the remaining line.
  - 6. The remaining line is hidden in the minimal content mode (AMB-1100 with four sources off).
  - 7. All day events are ignored, because they are not blocks.
- **Data:** block list filtered and capped.
- **API and events:** none.
- **UI:** three block lines plus a count line.
- **Repo placement:** ambient screen component.
- **Dependencies:** AMB-1800, AMB-1100.
- **Acceptance:**
  - [ ] Three block cap.
  - [ ] Never scrollable.
  - [ ] Overlaps marked once.
  - [ ] All day events ignored.
- **Test plan:** UI (busy day, overlapping blocks, minimal mode), unit (cap and filter).
- **Sources:** our design.
- **Baseline:** `[ ]` no cap defined.
- **Arabic and RTL:** The count line is translated with correct plural forms; block lines mirror.
