# 415. The daily focus goal

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 572e14a584e9cf30cfd2dc7d26286a2ad4c149fa. Template: `../00-entry-template.md`.

### AMB-903.4 The daily focus goal

- **Parent / sub-features:** child of AMB-903 (study streak, weekly goal, rest days); siblings AMB-903.1 (streak), AMB-903.2 (weekly goal), AMB-903.3 (rest days). No children.
- **What it does:** the learner sets a number of focused minutes for a day, a block length and rest days, and sees today's progress against it — minutes done, minutes still owed, and how many focus blocks of their own length that is — plus the week so far. Before this entry the product had three numbers about study time and none of them was the learner's: `computeStreak` counts days above a minimum, `weeklyGoalProgress` measures a week against a target, and the dashboard drew "of 25 min goal" from `FOCUS_TARGET_MINUTES` in `packages/core/src/agenda.ts`, a constant nobody chose.
- **Rules and edge cases:**
  1. Minutes come from session records, summed per stored `localDate`, and are floored: 59 seconds is not a minute (AMB-907 rules 1 and 5).
  2. A rest day has no goal. It is not a miss, it does not break anything, and minutes still recorded on it are reported as focus, not as a surplus.
  3. A goal of 0 means the goal is off (`enabled: false`), never a zero target that looks like failure.
  4. The ratio caps at 1 and the surplus is stated once, so a three-hour day against a ninety-minute goal reads as done rather than as 200%.
  5. `blocksRemaining` counts whole blocks of the learner's own length; `nextBlockMinutes` is the block length, or the remainder when that is shorter, and 0 when the remainder is below the smallest useful block (5 minutes). A goal is never met by starting a one-minute block.
  6. Days after today inside the current week are marked `isFuture` and never count as misses.
  7. The goal is a preference, not a record: it rides the client settings store the way the streak's `minimumMinutes`, `goalMinutes` and `restDays` do, and the route takes it from the query. Two devices cannot disagree about what the goal was.
  8. A malformed stored value (hand-edited localStorage, an old shape) falls back to the shipped default instead of reaching the screen.
- **Data:** none new. Reads `focus_session_records` (`localDate`, `focusedSeconds`). No table, no column, no migration.
- **API and events:** `GET /api/focus/goal?dailyMinutes=&blockMinutes=&restDays=&firstDayOfWeek=&tzOffset=` (`new`) returns `{ todayKey, settings, today, week }`. Events: none.
- **UI:** `/focus/goals` (`new`), reached from the Discipline group in `nav.ts`; the card plus the week strip, English and Arabic RTL. A page of its own rather than a section on `/focus`, because the timer surface is a live session and a goal form beside a running clock invites a mis-tap mid-block.
- **Repo placement:** `packages/core/src/focus-goal/` (pure rules, `new`), reusing the day and week boundaries in `packages/core/src/focus/stats-rules.ts` so no second date model exists. Handler at `apps/web/src/server/handlers/focus/goal/route.ts`, store at `apps/web/src/lib/focus-goal-store.ts`, card at `apps/web/src/components/focus/FocusGoalCard.tsx`.
- **Dependencies:** AMB-903.1..3, AMB-907 (day boundaries), `focus_session_records`.
- **Acceptance:**
  - [x] A rest day reports no goal and is never a miss, and minutes recorded on it are still reported.
  - [x] A goal of 0 reports `enabled: false` with no remaining minutes or blocks.
  - [x] Meeting the goal exactly reads met with nothing left to plan; going over caps the ratio at 1 and states the surplus once.
  - [x] A remainder below 5 minutes offers no next block.
  - [x] Days after today in the week never count as misses.
  - [x] The same inputs give the same numbers twice.
- **Test plan:** 33 unit tests over weekday, rest-day, exact-meet, surplus, remainder and future-day fixtures; 8 handler tests against an isolated temp database that runs the migrations for real; a render harness that fails non-zero on overflow or a sideways page in either direction.
- **Sources:** our design, using the Cirillo work/break structure already in `packages/core/src/focus-timer/` and the day-boundary rules in `stats-rules.ts`.
- **Baseline:** `[x]` shipped in the study-timers lane's Draft; the dashboard's `FOCUS_TARGET_MINUTES` constant is left in place for now — moving the dashboard ring onto the learner's goal is a follow-up, because `apps/web/app/page.tsx` is changed by an open PR.
- **Arabic and RTL:** the week strip runs right to left with the first day of the week on the right, weekday names come from `Intl.DateTimeFormat`, and numbers use the locale's digits. Rendered in both directions; no overflow, no clipping.
