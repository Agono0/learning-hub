# 08.05 Ambient focus: daily planning and energy fit

**Status:** reachable - `apps/web/app/planner/page.tsx` exists and the import graph reaches it; `apps/web/tests/sp-schedule-page-integration.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/circadian/` (module exists), `packages/core/src/focus-timer/index.ts`, `apps/web/app/planner/page.tsx`, `apps/web/app/schedule/page.tsx` and `apps/web/src/lib/weekly.ts`. Entries below are our design unless a Sources line says otherwise.

## Plan inputs

### AMB-500 Inputs to the daily plan

- **Parent / sub-features:** child of AMB-033 area, children AMB-500.1 (due work), children AMB-500.2 (fixed events), AMB-500.3 (capacity)
- **What it does:** The daily plan is built from four inputs the user can see and edit: due reviews, tasks with dates, fixed calendar events, and a daily capacity in minutes. Nothing else silently changes the plan.
- **Rules and edge cases:**
  - 1. Due reviews come from the scheduler and are counted, not guessed; a review that is due but has no card loaded counts as an estimate and is labelled.
  - 2. Tasks enter the plan only when they have a due date within the horizon or are marked "today" by the user.
  - 3. Fixed events are read from the connected calendar for the day and block time; the plan never moves an event.
  - 4. Capacity defaults to 120 minutes and is adjustable from 30 to 600; the plan warns when the inputs exceed it by more than 20 percent instead of silently dropping items.
  - 5. The plan shows its arithmetic: "due 42, tasks 3, capacity 120 min, planned 118 min".
  - 6. Regenerating the plan is explicit; the app never reshuffles a plan the user already started without asking.
  - 7. A day with no inputs shows an empty plan with three suggested actions, not a fabricated schedule.
- **Data:** `daily_plans(date, items json, capacity_minutes, generated_at, source_versions json)`.
- **API and events:** `POST /api/planner/generate`; events `plan.generated`, `plan.regenerated`.
- **UI:** a plan page with an inputs summary at the top, the capacity control and the ordered list with times.
- **Repo placement:** core `packages/core/src/planner/inputs.ts` (new), handler `apps/web/src/server/handlers/planner/generate/route.ts` (new), page `apps/web/app/planner/page.tsx` (extended).
- **Dependencies:** 19 study planning area, 10 learning integration area, calendar feeds.
- **Acceptance:**
  - [ ] Every plan item traces to one of the four inputs.
  - [ ] Over capacity warns rather than truncates.
  - [ ] Regeneration is explicit.
  - [ ] Empty days show suggestions, not filler.
- **Test plan:** unit (input assembly and capacity math), handler (generate twice), UI (capacity change).
- **Sources:** our design; `../research/wonderspace-inventory-04-tasks.md` (task panel behavior as an idea input only).
- **Baseline:** `[~]` partly built 2026-12-01. `apps/web/app/planner/page.tsx` exists, and `packages/core/src/planner/inputs.ts` now has the input model: `assemblePlan` takes the four inputs and counts each once (due reviews estimated at `REVIEW_ESTIMATE_MINUTES` each and labelled `estimated` when no card was loaded to measure them), `taskEntersPlan` takes a task marked today or due inside a seven day horizon, with overdue work still counted, `clampCapacity` keeps capacity between 30 and 600 minutes from a default of 120, `capacityVerdict` warns only past twenty percent over and never truncates, `inputsSummary` prints the arithmetic ("due 42, tasks 3, capacity 120 min, planned 118 min"), `emptyDaySuggestions` returns three actions for an empty day, and `regenerationNeedsConfirmation` asks before a plan the user started is reshuffled. Tests: `packages/core/tests/planner-inputs.test.ts`. What is still open: the `daily_plans` table, `POST /api/planner/generate`, the `plan.generated` and `plan.regenerated` events, the inputs summary and capacity control in the page.
- **Arabic and RTL:** Times use the locale clock, the plan list mirrors, and mixed Arabic and English task titles keep their own direction.

### AMB-501 [~] Energy fit by time of day

- **Parent / sub-features:** child of AMB-500, children AMB-501.1 (curve), AMB-501.2 (task weights), AMB-501.3 (learning)
- **What it does:** The plan places demanding work in the user's higher energy windows using a default curve adjusted by the user's own focus ratings over time.
- **Rules and edge cases:**
  - 1. The default curve is a morning peak and an early afternoon dip, stated as a default and labelled as such, not as a fact about the user.
  - 2. Task weight is derived from the task type: new material and problem solving are heavy, review and reading are light; the user can override per task.
  - 3. After 10 sessions with ratings the app fits a simple adjustment to the curve and shows what changed and why.
  - 4. The curve never moves fixed events or meals; it only orders flexible items.
  - 5. A user can turn energy fit off; the plan then keeps due order.
  - 6. The fitted curve is stored per user with the number of sessions behind it, and is reset when the user clears learning data.
  - 7. The app never claims a medical or clinical basis; the copy says it is a scheduling heuristic from the user's own ratings.
- **Data:** `user_energy_curve(user_id, points json, sessions_count, updated_at)`.
- **API and events:** `GET /api/planner/energy`; events `energy.fit.updated`.
- **UI:** a curve chart with the fitted points, a session count and a reset action.
- **Repo placement:** core `packages/core/src/planner/energy.ts` (new), test `packages/core/tests/planner-energy.test.ts` (new).
- **Dependencies:** AMB-500, AMB-032.
- **Acceptance:**
  - [ ] The default curve is labelled a default.
  - [ ] Fit starts only after 10 rated sessions.
  - [ ] Fixed events are never moved.
  - [ ] Reset clears the fit.
- **Test plan:** unit (fit math on synthetic ratings), UI (toggle and chart), manual script (clear data and confirm reset).
- **Sources:** our design; existing `packages/core/src/circadian/`.
- **Baseline:** `[~]` `packages/core/src/planner/energy.ts` holds the default curve, the fit from rated sessions (it starts at 10), task demand with a per-item override and `orderByEnergy`; `apps/web/src/components/planner/EnergyCurveCard.tsx` draws it with its session count, the disclaimer and the switch that turns it off. Missing: a server row for the fitted curve, so it is stored per device for now.
- **Arabic and RTL:** The chart axis runs left to right in both directions because it is time, and the labels are localized.

### AMB-502 Session and break shaping

- **Parent / sub-features:** child of AMB-030, children AMB-502.1 (block length), AMB-502.2 (breaks), AMB-502.3 (long sessions)
- **What it does:** The plan splits work into blocks with breaks, sized by task type and the user's chosen preset, and adapts when a block runs long.
- **Rules and edge cases:**
  - 1. Default block lengths are 25, 50 or 90 minutes, chosen per task type; a break is 5 minutes for 25 and 50, and 20 minutes after two 90 minute blocks.
  - 2. A block that runs 10 percent over its length offers to extend by 10 minutes once, then ends.
  - 3. Breaks are shown as plan items and can be skipped; a skipped break is recorded, not silently removed.
  - 4. Blocks never cross a fixed event; a block is shortened or moved instead.
  - 5. A task estimated shorter than 15 minutes is grouped with the next small task into one block.
  - 6. Deep work mode ignores break prompts for a single block when the user turns it on for that block only.
  - 7. Break content is optional and defaults to a short prompt to stand and look away, not a feed.
- **Data:** `daily_plans.items[].blockMinutes`, `items[].breakAfter`.
- **API and events:** plan routes; events `plan.block.extended`, `plan.break.skipped`.
- **UI:** the plan shows blocks and breaks as alternating rows with total time at the top.
- **Repo placement:** core `packages/core/src/planner/blocks.ts` (new), test `packages/core/tests/planner-blocks.test.ts` (new).
- **Dependencies:** AMB-500, AMB-030.
- **Acceptance:**
  - [ ] Blocks never overlap fixed events.
  - [ ] Extension is offered once per block.
  - [ ] Skipped breaks are recorded.
  - [ ] Small tasks group correctly.
- **Test plan:** unit (packing with events and small tasks), UI (plan with a fixed meeting), manual script (extend a block twice).
- **Sources:** our design; `../research/pomofocus-inventory-05.md` (timer presets and break cycles as an idea input only).
- **Baseline:** `[~]` partly built 2026-12-01. `packages/core/src/planner/blocks.ts` has the shaping rules: `blockLengthFor` (25, 50 or 90 from the task kind, and a preset the user picked wins), `breakMinutesFor` (five minutes after 25 and 50 minute blocks, twenty only after two 90 minute blocks in a row), `groupSmallItems` (two tasks under fifteen minutes in a row become one block, and a small task beside a big one stays alone), `shapeDay` (blocks and breaks alternate as rows, a block is capped at its preset and never shorter than ten minutes, a block that would cross a fixed event is shortened into the room before it or moved past it, and an empty day stays empty), `skipBreak` (a skipped break keeps its row with `skipped` set and is returned so the caller can store it, and a block or unknown id records nothing), and `extensionOffer` with `blockEndMinute` (ten percent over offers ten more minutes once per block). Tests: `packages/core/tests/planner-blocks.test.ts`. What is still open: `daily_plans.items[].blockMinutes` and `items[].breakAfter`, the `plan.block.extended` and `plan.break.skipped` events, the alternating block and break rows with the total at the top, and the deep work toggle on a block in the UI.
- **Arabic and RTL:** Block and break labels are translated; times use locale digits and the rows mirror.

### AMB-503 [~] Adherence, replanning and carry over

- **Parent / sub-features:** child of AMB-500, children AMB-503.1 (adherence), AMB-503.2 (carry over), AMB-503.3 (replan)
- **What it does:** At the end of the day the plan records what was done, carries unfinished items forward by rule, and lets the user replan the rest in one step.
- **Rules and edge cases:**
  - 1. An item is done when its task completes or its review session ends; partial work records minutes spent.
  - 2. Carried items keep their original date and gain a carry count; after three carries the item is flagged for splitting or dropping.
  - 3. Carrying never duplicates a task; it moves the plan reference.
  - 4. Replan takes the unfinished items and the remaining capacity and produces a new order in one action, with an undo.
  - 5. Adherence is planned minutes against completed minutes, shown with both numbers.
  - 6. A day with no plan has no adherence figure, rather than zero percent.
  - 7. Carry over respects paused habits and archived tasks and never resurrects them.
- **Data:** `daily_plans.items[].state`, `items[].minutes`, `tasks.carry_count`.
- **API and events:** `POST /api/planner/replan`, `POST /api/planner/close-day`; events `plan.closed`, `plan.item.carried`.
- **UI:** a close day sheet listing done, partial and carried items with checkboxes and the replan action.
- **Repo placement:** core `packages/core/src/planner/adherence.ts` (new), component `apps/web/src/components/planner/CloseDaySheet.tsx` (new).
- **Dependencies:** AMB-500, AMB-502, tasks area.
- **Acceptance:**
  - [ ] Carrying never duplicates tasks.
  - [ ] Three carries flags the item.
  - [ ] Replan is undoable.
  - [ ] No plan means no adherence figure.
- **Test plan:** unit (carry rules and adherence math), UI (close day flow), manual script (replan after a missed morning).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/planner/adherence.ts` (planned against done minutes with null for an unplanned day, carry over with the third-carry flag, one task carried once, a replan that is one undo away) and `apps/web/src/components/planner/CloseDaySheet.tsx`. Missing: writing the marks back, which needs the day-plan row.
- **Arabic and RTL:** The sheet and counts are localized; carried dates use the locale calendar.

### AMB-504 [~] Late night guard

- **Parent / sub-features:** child of AMB-031, children AMB-504.1 (window), AMB-504.2 (warning), AMB-504.3 (override)
- **What it does:** After the user's chosen stop time the app warns once before starting a new block and offers to schedule it for tomorrow instead of pushing the user to keep going.
- **Rules and edge cases:**
  - 1. The stop time defaults to 23:30 local and is a setting; the guard is on by default and can be turned off.
  - 2. The warning appears once per night and names the time and the next day's first commitment if one exists.
  - 3. "Schedule for tomorrow" moves the block to the next day's plan and closes tonight's plan.
  - 4. The guard never blocks a session the user already started; it only appears before a new block.
  - 5. During an exam window the user can extend the stop time for a date range with one confirmation.
  - 6. The guard makes no health claims; the copy is short and factual.
  - 7. A user who overrides three nights in a row sees the setting once more, then is not asked again for 30 days.
- **Data:** `user_prefs.stop_time`, `user_prefs.night_guard boolean`.
- **API and events:** settings route; events `plan.night_guard.shown`, `plan.night_guard.overridden`.
- **UI:** a small sheet with Start anyway, Schedule for tomorrow and Turn off.
- **Repo placement:** core `packages/core/src/planner/night-guard.ts` (new), component `apps/web/src/components/planner/NightGuardSheet.tsx` (new).
- **Dependencies:** AMB-500, AMB-503.
- **Acceptance:**
  - [ ] The warning appears once per night.
  - [ ] Moving a block never duplicates it.
  - [ ] A running session is never interrupted.
  - [ ] Override fatigue rule works.
- **Test plan:** unit (window and override counters), UI (three paths), manual script (clock change past midnight).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/planner/night-guard.ts` (stop time with post-midnight and exam-window extension, once a night, never during a running session, the three-override quiet rule) and `apps/web/src/components/planner/NightGuardSheet.tsx`. Missing: a server row for the preferences.
- **Arabic and RTL:** Times use the locale clock, and the sheet mirrors with the primary action on the reading side.

### AMB-505 [~] Calendar conflicts and external events

- **Parent / sub-features:** child of AMB-500, children AMB-505.1 (read), AMB-505.2 (conflict), AMB-505.3 (no write)
- **What it does:** The plan reads busy times from connected calendars, flags conflicts with planned blocks, and never writes to the calendar.
- **Rules and edge cases:**
  - 1. Only free and busy information is used; event titles are shown only for calendars the user marks as visible.
  - 2. A conflict is any overlap above 5 minutes with a busy period; shorter overlaps are ignored.
  - 3. A conflicting block is moved to the next free slot that fits, and the move is listed in a conflict summary.
  - 4. The app never creates, edits or deletes calendar events; the plan is a separate document.
  - 5. Calendar read failures show the plan without calendar data and a banner, not a blocked page.
  - 6. All day busy markers block the whole day only when they are marked busy by the calendar.
  - 7. Recurring events are read as occurrences for the day, not as rules.
- **Data:** calendar busy cache for 24 hours; no new table.
- **API and events:** read through the calendar integration; events `plan.conflict.detected`.
- **UI:** a conflict banner listing moved blocks, and a per block conflict icon.
- **Repo placement:** core `packages/core/src/planner/calendar.ts` (new), `apps/web/src/lib/calendar-feeds.ts` (extended).
- **Dependencies:** AMB-500, calendar integration.
- **Acceptance:**
  - [ ] No write calls to any calendar.
  - [ ] Conflicts move blocks and are listed.
  - [ ] Read failure degrades to a banner.
  - [ ] Occurrences are expanded per day.
- **Test plan:** unit (conflict detection with fixtures), UI (banner), manual script (revoke calendar access).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/planner/conflicts.ts` (occurrences for the day, titles only for visible calendars, a conflict only above five minutes, moves to the next free slot, `degradedPlan` for a failed read), the read-only `apps/web/src/server/handlers/planner/busy/route.ts` (`GET /api/planner/busy`, no write path to any calendar), and the conflict half of `apps/web/src/components/planner/DayBanners.tsx`, mounted on `/planner`. Busy time comes from the learner's own academic calendar through `busyFromAcademicPeriods`, because nothing in the repo reads an external calendar yet; a connected calendar and the per-block conflict icon are still missing.
- **Arabic and RTL:** Busy labels are localized, and the conflict banner mirrors; event titles keep their own direction.

### AMB-506 [~] Exam window mode

- **Parent / sub-features:** child of AMB-500, children AMB-506.1 (window), AMB-506.2 (priorities), AMB-506.3 (exit)
- **What it does:** When an exam is within the window the user sets, the plan shifts toward exam material, protects review of weak topics, and ends automatically after the exam date.
- **Rules and edge cases:**
  - 1. A window is a date range with a name; it can be created from an exam date in the exam area with one click.
  - 2. During a window, planned capacity for non exam tasks is capped at 30 percent unless the user changes it.
  - 3. Weak topics from the readiness data are scheduled first, but a topic is never scheduled more than twice a day.
  - 4. The mode never deletes other tasks; it defers them and records the deferral.
  - 5. The window ends at the exam date inclusive and the plan returns to normal the next day.
  - 6. Overlapping windows are merged with the earlier start and later end, and the plan names the merge.
  - 7. A window with no exam material shows a warning and offers to import a curriculum.
- **Data:** `plan_windows(id, name, from_date, to_date, exam_id, capacity_split)`.
- **API and events:** `POST /api/planner/windows`; events `plan.window.started`, `plan.window.ended`.
- **UI:** a window badge on the plan header and a capacity split control.
- **Repo placement:** core `packages/core/src/planner/windows.ts` (new), test `packages/core/tests/planner-windows.test.ts` (new).
- **Dependencies:** AMB-500, exam prep area, readiness area.
- **Acceptance:**
  - [ ] Capacity split is enforced and adjustable.
  - [ ] Deferred tasks are recorded, never deleted.
  - [ ] Windows merge deterministically.
  - [ ] Mode ends the day after the exam date.
- **Test plan:** unit (window merge and capacity split), UI (badge and split control), manual script (two overlapping windows).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/planner/windows.ts` (deterministic merge with a name, the 30 percent split, deferral instead of deletion, weak topics twice a day, the no-material warning) and the window half of `apps/web/src/components/planner/DayBanners.tsx`. Missing: a window editor and the server row, so the badge is not mounted yet.
- **Arabic and RTL:** Window names accept Arabic; dates use the locale calendar and the badge mirrors.
