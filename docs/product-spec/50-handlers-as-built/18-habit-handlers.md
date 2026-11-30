# 50.18 Habit handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/habits/route.ts`, `habits/[id]/route.ts`, `habits/{checkin,practice-off,reminders,session-time}/route.ts`, `habits/[id]/insights/route.ts`, `packages/db/src/repos/{habits,habit-plans}.ts` and the core habit module. The entries and plan routes are specced in `07-habit-entries-and-plan-handlers.md` (HBE); this file covers the other seven habit routes, none of which has an inventory entry in `26-local-sync-device-discovery/` (checked 215 to 232). The habits UX lives in cross-owner folder `08-ambient-focus/`; these entries document the handlers as built and only cross-reference it. Nothing here was run; every rule was read in code.

### HBT-101 Listing habits with chain order and today's state

- **Parent / sub-features:** HBT (habit handlers). Children: HBT-102..107.
- **What it does:** `GET /api/habits` returns habits with their chain order, today's state, solidifying stage and the last 90 days of log dates.
- **Rules and edge cases:**
  1. `all=1` includes archived habits; anything else (including `all=true`) excludes them.
  2. `tzOffset` comes from `tzOffsetFromQuery` (`apps/web/src/lib/api.ts` line 36): missing or invalid becomes 0 (UTC), so a malformed offset can never crash the day bucketing, it just silently means UTC.
  3. The heavy lifting is `listHabits({ includeArchived, tzOffset })` (`packages/db/src/repos/habits.ts` line 48); the handler adds nothing.
  4. The route is not wrapped in `withRoute`; the response is the repo result object directly.
- **Data:** reads `habits`, habit plans and habit logs.
- **API and events:** `GET /api/habits?all=&tzOffset=`. No events.
- **UI:** the habits page loads at `apps/web/app/habits/page.tsx` line 95.
- **Repo placement:** the route above; `listHabits` in `packages/db/src/repos/habits.ts`.
- **Dependencies:** HBE (entries and plan); HBT-103 (check-in writes today's state).
- **Acceptance:**
  - [ ] `tzOffset=abc` behaves as UTC.
  - [ ] Archived habits appear only with `all=1`.
- **Test plan:** repo tests for the 90-day window; handler test for the tz fallback.
- **Sources:** the route file and `apps/web/src/lib/api.ts` (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### HBT-102 Creating a habit: the four-part loop, validated

- **Parent / sub-features:** HBT. Parent HBT-101.
- **What it does:** `POST /api/habits` creates a habit from a cue, craving, response and reward, with warnings the learner can ignore.
- **Rules and edge cases:**
  1. Every field is optional in the schema; the name defaults to the cue text. A name under 2 characters after trimming answers 400 `Name is required.` , an unnamed, uncued habit cannot exist.
  2. Blank strings trim to null everywhere (`trimOrNull`), so the db never stores empty strings.
  3. `validateHabit` (core) checks the loop: failures answer 400 with the joined error text, the `errors` array AND the `warnings` array, so the client can show what would have warned.
  4. A valid create answers 201 `{ habit, warnings }`: warnings ride along without blocking.
  5. `cueType` and `anchor` store as given (trimmed or null); no enum restricts them at this layer.
- **Data:** writes `habits`.
- **API and events:** `POST /api/habits`. No events.
- **UI:** the habits page posts at `apps/web/app/habits/page.tsx` line 99.
- **Repo placement:** the route above; `createHabit` in `packages/db/src/repos/habits.ts`; `validateHabit` in `packages/core`.
- **Dependencies:** HBT-103.
- **Acceptance:**
  - [ ] A body of only `{}` answers 400.
  - [ ] A habit with a warning-level loop creates with 201 and `warnings` populated.
- **Test plan:** handler tests for the name fallback and the warning pass-through.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** names and loop fields pass through unchanged, Arabic included.

### HBT-103 Daily check-in: idempotent, transactional, XP once

- **Parent / sub-features:** HBT. Parent HBT-101.
- **What it does:** `POST /api/habits/checkin` logs today's check-in, pays XP and rolls the streak, all in one transaction. A second check-in the same day is a no-op.
- **Rules and edge cases:**
  1. `habitId` coerces (string ids accepted) and must be a positive integer; `tzOffset` validates through `tzOffsetSchema`.
  2. The day key is `dayKey(new Date(), tzOffset)`: the tzOffset shifts the habit-log `date` ONLY. The streak buckets days in UTC (`updateStreakInTx` takes no offset), a documented asymmetry in the route header.
  3. An unknown habit answers 404. A repeat check-in answers 200 `{ ok, alreadyDone: true, date }` and pays no XP.
  4. The first check-in writes the log row, awards XP with source `habit` and updates the streak via the shared `updateStreakInTx` (RVQ-105), in one transaction; only after commit does the route emit `habit.checked` with the habit id.
  5. The success response is 201 `{ ok, alreadyDone: false, date, xpAwarded }`.
- **Data:** writes `habit_logs`, `xp_events`, `streaks`.
- **API and events:** `POST /api/habits/checkin`; emits `habit.checked` after commit.
- **UI:** the habits page checks in at `apps/web/app/habits/page.tsx` line 112.
- **Repo placement:** the route above; `checkinHabit` in `packages/db/src/repos/habits.ts` line 184; `updateStreakInTx` in `packages/db/src/review-service.ts`.
- **Dependencies:** HBE-entries (the same log table); RVQ-105 (the shared streak helper).
- **Acceptance:**
  - [ ] Two check-ins in one minute yield one log row and one XP award.
  - [ ] The emitted event fires after the commit, never on a rolled-back check-in.
- **Test plan:** handler tests for idempotency and the 404; a spy asserting the event follows commit.
- **Sources:** the route file (read); `checkinHabit` header (read).
- **Baseline:** [x] works as described; the UTC streak vs local habit-day split is deliberate and documented.
- **Arabic and RTL:** no direction-specific behavior.

### HBT-104 Practice-off: unstacking prayer-anchored habits

- **Parent / sub-features:** HBT. Parent HBT-101.
- **What it does:** `POST /api/habits/practice-off` runs when the learner turns the practice profile off: every habit stacked on the prayer anchor loses that link and nothing else.
- **Rules and edge cases:**
  1. Archived habits are included (`includeArchived: true`), so no anchor survives in the archive.
  2. The core `removePrayerAnchors` decides which nodes change; the handler persists `stackAfter: null` for each through `saveHabitPlan` with today's UTC day key.
  3. Habits, plans and history are otherwise kept (the header is explicit); the response is `{ ok, count }` so the settings page can say how many changed.
  4. The route is POST with no body; it is not idempotent-sensitive because a second run finds nothing to change and returns `count: 0`.
  5. This is the as-built handler behind the AMB-306 rule 4 referenced in its header; the planned UX lives in `08-ambient-focus/` (cross-owner, referenced only). Per the religious-features rule this behavior is opt-in only and never inferred from locale.
- **Data:** reads `habits` and plans; writes plan rows.
- **API and events:** `POST /api/habits/practice-off`. No events.
- **UI:** the practice settings section posts at `apps/web/app/settings/sections/PracticeSection.tsx` line 80.
- **Repo placement:** the route above; `removePrayerAnchors` in `packages/core`; `saveHabitPlan` in `packages/db/src/repos/habit-plans.ts`.
- **Dependencies:** HBE-plan.
- **Acceptance:**
  - [ ] Running twice returns the real count, then 0.
  - [ ] A habit with no prayer anchor is untouched.
- **Test plan:** handler test with seeded anchors; a no-op second run.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior; the anchor concept is religious-practice adjacent and stays opt-in.

### HBT-105 Due reminders: computed, never delivered

- **Parent / sub-features:** HBT. Parent HBT-101.
- **What it does:** `GET /api/habits/reminders` computes which habit reminders are due right now. Nothing is sent from here; the client delivers and reports back what it already showed.
- **Rules and edge cases:**
  1. The client's local wall clock is reconstructed from `tzOffset` (`nowMinutes` from the shifted UTC time); the day key uses the same offset.
  2. `sent=1,2` is a comma list of habit ids the client already showed today; parsing drops empty parts but keeps any non-empty string (ids are strings at this layer).
  3. `permission` accepts only the literal `granted` or `denied`; everything else (including `default`) maps to `default`.
  4. Quiet hours come from the notification prefs (`getNotificationPrefs`); when disabled, `quiet` is null. Ramadan quiet hours are applied by the CLIENT, which holds the practice profile (per the header).
  5. Candidates are non-archived habits with their context, entries and plan `reminderMinutes`; core `planDueReminders` applies the rules: one per habit per day, dropped in quiet hours, never late, skipped when done, skipped or paused.
- **Data:** reads `habits`, plans, entries and notification prefs.
- **API and events:** `GET /api/habits/reminders?tzOffset=&sent=&permission=`. No events and no delivery.
- **UI:** the notification center polls this route (client-side delivery per the header).
- **Repo placement:** the route above; `planDueReminders` in `packages/core`; `getNotificationPrefs`, `habitContextFor`, `listHabitEntries` in `packages/db`.
- **Dependencies:** the notification prefs handlers (not yet specced as-built); HBE.
- **Acceptance:**
  - [ ] A reminder inside quiet hours is not due.
  - [ ] A habit id in `sent` is not due again today.
  - [ ] `permission=yes` behaves as `default`.
- **Test plan:** core tests for `planDueReminders`; handler tests for the query parsing.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### HBT-106 Session time per habit: durations only

- **Parent / sub-features:** HBT. Parent HBT-101.
- **What it does:** `GET /api/habits/session-time` reports seconds spent in sessions started from each habit over the last 30 days, as JSON or CSV.
- **Rules and edge cases:**
  1. Durations only: no rate, ratio or comparison (the header is explicit, AMB-405). A habit with no sessions reports zero.
  2. The link is by habit id, so a renamed habit keeps its past time and shows today's name; an archived habit drops out of the report entirely.
  3. Session records are read raw (`listSessionRecords`), never touching a habit's schedule or completion state.
  4. `format=csv` returns `habitTimeCsv` as `text/csv` with names resolved from the CURRENT habit rows (empty string for a missing id); anything else returns `{ today, totals }`.
  5. The route is not wrapped in `withRoute`.
- **Data:** reads session records and habits.
- **API and events:** `GET /api/habits/session-time?tzOffset=&format=`. No events.
- **UI:** the habits insights surfaces (AMB-405 consumers).
- **Repo placement:** the route above; `habitTimeTotals`, `habitTimeCsv` in `packages/core`; `listSessionRecords` in `packages/db`.
- **Dependencies:** the focus session handlers (not yet specced as-built).
- **Acceptance:**
  - [ ] A renamed habit shows its new name with its old seconds.
  - [ ] `format=CSV` (uppercase) returns JSON, not CSV.
- **Test plan:** core tests for the totals window; a handler test for the format switch.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** CSV names pass through unchanged, Arabic included; the file is UTF-8.

### HBT-107 Insights: the stats card and the 90-day strip

- **Parent / sub-features:** HBT. Parent HBT-101.
- **What it does:** `GET /api/habits/[id]/insights` returns one habit's adherence stats, streaks, the last 90 days with per-day state, and whether Skip and Repair are available right now.
- **Rules and edge cases:**
  1. The id parses with `Number.parseInt`; a non-numeric id is 400 `Invalid id`, a missing habit 404 `Habit not found`. Note `parseInt('12abc')` yields 12 and looks up habit 12 (flagged; most routes use stricter parsing).
  2. The day list covers exactly 90 days ending today (shifted by tzOffset), each with its logged state or null and whether the habit was paused that day (`isPaused`).
  3. `stats` is `habitStats(ctx, entries, today)`: 7/30/90-day adherence with separate counts and the trend, all from the core habit module.
  4. `canSkip` and `repair` (`planRepair`) are evaluated at request time, so the UI can enable or disable the actions without its own rules.
  5. The response also echoes `today` and the full `plan`, so the client needs no second call.
- **Data:** reads `habits`, plans and entries.
- **API and events:** `GET /api/habits/[id]/insights?tzOffset=`. No events.
- **UI:** `apps/web/src/components/habits/HabitInsights.tsx` line 56.
- **Repo placement:** the route above; `habitStats`, `canSkip`, `planRepair`, `isPaused`, `dateRange`, `shiftHabitDate` in `packages/core`; `getHabitPlan`, `habitContextFor`, `listHabitEntries` in `packages/db`.
- **Dependencies:** HBE (the skip and repair actions themselves).
- **Acceptance:**
  - [ ] The day list is exactly 90 entries ending today.
  - [ ] A paused day shows `paused: true` even with no entry.
- **Test plan:** handler tests for the window bounds and the pause flag.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the lenient `parseInt` is flagged.
- **Arabic and RTL:** no direction-specific behavior.

### HBT-108 Editing and deleting a habit

- **Parent / sub-features:** HBT. Parent HBT-101.
- **What it does:** `PATCH /api/habits/[id]` edits any loop field or archives; `DELETE /api/habits/[id]` deletes the habit outright when nothing references it, otherwise archives it.
- **Rules and edge cases:**
  1. PATCH reads the existing habit first (404 `Habit not found`) so every field falls back to the stored value.
  2. Pick semantics per field: absent keeps the stored value, present-and-empty-after-trim clears to null, present-and-non-empty stores the trimmed value. The name is the exception: an empty name keeps the old name (a habit can never become unnamed, matching HBT-102).
  3. `order` and `archived` take the new value when present, with `??` so an explicit `false` un-archives and an explicit `0` order sticks.
  4. PATCH runs no `validateHabit` (unlike create): a partial edit can leave a warning-level loop in place.
  5. DELETE calls `deleteHabit` (`packages/db/src/repos/habits.ts` line 164): it writes the tombstone, tries the row delete, and on failure (logs referencing the habit) flips `archived` instead, answering `{ ok, archived }` so the client knows which happened.
  6. DELETE on an id that does not exist still answers `{ ok: true, archived: false }` (flagged; no existence check on this route).
  7. Both routes use the same lenient `parseInt` as HBT-107.
- **Data:** reads and writes `habits`; DELETE writes tombstones.
- **API and events:** `PATCH` and `DELETE /api/habits/[id]`. No events.
- **UI:** the habits page deletes at `apps/web/app/habits/page.tsx` line 148.
- **Repo placement:** `apps/web/src/server/handlers/habits/[id]/route.ts`; `updateHabit`, `getHabit`, `deleteHabit` in `packages/db/src/repos/habits.ts`.
- **Dependencies:** HBT-101 (the list reflects `archived`).
- **Acceptance:**
  - [ ] `PATCH {"cue": " "}` clears the cue to null.
  - [ ] Deleting a habit with logs archives it and says so.
- **Test plan:** handler tests for the pick matrix and the delete vs archive split.
- **Sources:** the route file (read); `deleteHabit` body (read).
- **Baseline:** [x] works as described; the missing existence check on DELETE is flagged.
- **Arabic and RTL:** fields pass through unchanged, Arabic included.
