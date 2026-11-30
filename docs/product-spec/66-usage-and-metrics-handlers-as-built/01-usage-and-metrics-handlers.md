# 66.1 Usage meters, warnings, focus and streak handlers (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at `main` ada9df660bd5523b1b1ab20bf23e788acc38651b. Spec branch tip read for dedupe: fc950b3. Template: `../00-entry-template.md`. Grounded in the five handler files under `apps/web/src/server/handlers/{usage,metrics}/` (248 lines read in full) and their five shims. Folder 15 owns the plans and metering rules (USE-001 to USE-005, and the LMT warning rules), and folder 08 owns the session record and statistics rules (AMB-902, AMB-903). Those entries state what the product must do; none of them records what these handlers do today, and no file anywhere names `handlers/usage/` or `handlers/metrics/`. These entries close that gap.

Reading, not running: every claim comes from reading the code. Anything only a run can settle, and every bug candidate, is `[unverified]` and is a note for review, not a finding.

`POST /api/invites/accept` is the sixth route in this small group and is deliberately not covered here: folder 11 and folder 15 both own the invite flow, and it is one 20-line route that may already be in the workspace handlers another lane is writing.

### UMH-101 Every meter with its window, state and limit

- **Parent / sub-features:** UMH (usage and metrics handlers as built). Children UMH-102 to UMH-105. Contract: USE-001, USE-002, USE-003, USE-004.
- **What it does:** `GET /api/usage?tz=` returns one row per meter with its value, its measured flag, its state, its limit, its window and when it resets.
- **Rules and edge cases:**
  1. `tz` defaults to `UTC` and is validated by constructing an `Intl.DateTimeFormat` with it. An invalid name is 400 with the offending value quoted and an example IANA name in the message. There is no silent fallback to UTC, which the header calls out deliberately.
  2. The clock is one `now` ISO string taken once, and both the entitlement resolution and every window are computed from it, so a request cannot straddle a window boundary mid-response.
  3. `resolveWorkspaceEntitlements(now)` supplies the plan and the effective limits, and its `source` is echoed in the response, so a caller can tell where the plan came from.
  4. For each meter in `METERS`, the window comes from `windowFor({ kind, rollingDays }, tz, now)`, the stored value from `readMeter({ limitKey, windowStart })`, and the reading from `meterReading(spec, stored?.value ?? null, plan, window)`.
  5. A meter with no stored row passes `null`, and the reading carries `measured: false` rather than a zero. The header states the intent: a meter with no data says "not measured" instead of showing a confident zero.
  6. The plan's limit is serialized with `serializeLimitValue(limit.paid)` on the paid plan and `limit.free` otherwise; a meter with no entry in the limit table gets `limit: null`.
  7. `effectiveLimit` is the resolved number when it is finite and the string `unlimited` otherwise, so the field is a number or a word rather than a nullable number.
  8. Every row carries `window: { start, end, timeZone }` and `resetAt` equal to the window end, so the timezone the count was computed in travels with the number.
  9. Rows are sorted with `over` first, `near` second and everything else last, and the sort is stable, so meters inside a group keep the order of the `METERS` table.
  10. The handler maps over every entry in `METERS` and does not filter by plan itself. If a meter that does not apply to the plan is meant to be dropped, that happens inside `meterReading` or `getLimit`. `[unverified]` which, since USE-004 rule 1 says the list must hold only the meters that apply.
  11. The response is `{ plan, timeZone, generatedAt, source, meters }`.
- **Data:** reads the meter table by limit key and window start; reads the workspace entitlements. No writes.
- **API and events:** `GET /api/usage`. No events.
- **UI:** the usage panel; folder 15 owns the plan side.
- **Repo placement:** `apps/web/src/server/handlers/usage/route.ts` (72 lines); shim `apps/web/app/api/usage/route.ts`; `packages/core/usage` `METERS`, `meterReading`, `windowFor`; `packages/core/plans` `getLimit`, `serializeLimitValue`; `packages/db` `readMeter`, `resolveWorkspaceEntitlements`.
- **Dependencies:** USE-001 to USE-004, folder 15.
- **Acceptance:**
  - [ ] An invalid `tz` is a 400 naming the value.
  - [ ] A meter with no stored row is not measured rather than zero.
  - [ ] `over` and `near` rows come first.
- **Test plan:** handler test for the timezone refusal, one unmeasured meter and the sort order.
- **Sources:** `usage/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** the timezone is the only locale-shaped input; the numbers and limit keys are not translated here.

### UMH-102 The warnings that fired, and who may see them

- **Parent / sub-features:** UMH-101. Children: none. Contract: LMT-001, LMT-002.
- **What it does:** `GET /api/usage/warnings` returns every approaching-limit warning that fired in the current cycles, each with a rendered sentence and a per-member visibility flag.
- **Rules and edge cases:**
  1. Cycles come from `currentCycleByLimit('UTC', now)` and are de-duplicated, so two meters that share a cycle are read once.
  2. For each cycle the handler reads the dismissals and the fires for the member scope `'local'`, which is the only member scope in a product with no login. A per-user warning list is therefore not possible today. `[unverified]` what a shared or hosted workspace should show.
  3. The cycle is computed with the `UTC` scope while the fires and dismissals are read with the `local` scope. Two different scopes on the same cycle key is an inconsistency the handler does not reconcile.
  4. The sentence is `warningSentence(limitKey, usage, limitValue, share)`, so the number a warning shows is the count recorded when it fired, not the count now.
  5. `warningVisibleFor` decides visibility from the fire, the dismissals, the scope and the cycle. A dismissed threshold stays hidden for that member for the cycle, and a fire at share 1 never renders as a banner because the at-limit state replaces it.
  6. Each row is `{ limitKey, share, cycle, usage, limit, sentence, firedAt, visible }`. The handler does not filter on `visible`; the client decides.
  7. The response is `{ warnings, generatedAt }`.
- **Data:** reads warning fires and warning dismissals per cycle. No writes.
- **API and events:** `GET /api/usage/warnings`. No events.
- **UI:** the usage banner and the plan panel.
- **Repo placement:** `apps/web/src/server/handlers/usage/warnings/route.ts` (49 lines); shim `apps/web/app/api/usage/warnings/route.ts`; `packages/core/usage` `warningSentence`, `warningVisibleFor`; `packages/db` `listWarningFires`, `listWarningDismissals`; `apps/web/src/server/usage-readings.ts` `currentCycleByLimit`.
- **Dependencies:** UMH-101, UMH-103, LMT-001, LMT-002.
- **Acceptance:**
  - [ ] A dismissed threshold is returned with `visible: false` for its cycle.
  - [ ] A share-1 fire is not visible as a banner.
  - [ ] Two meters on one cycle read that cycle once.
- **Test plan:** handler test with one dismissed fire, one share-1 fire and two meters on one cycle.
- **Sources:** `usage/warnings/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** the sentence is built by core from numbers and a limit key; the handler does not localize it.

### UMH-103 Dismissing a warning for this cycle

- **Parent / sub-features:** UMH-102. Children: none. Contract: LMT-002 rule 3.
- **What it does:** `POST /api/usage/warnings/dismiss` remembers that the member dismissed one threshold in one cycle.
- **Rules and edge cases:**
  1. The body is `{ limitKey, share, cycle }`: `limitKey` and `cycle` are non-empty strings and `share` is greater than 0 and at most 1.
  2. A `share` of exactly 1 passes the schema and is then refused with 400 "the at-limit state is not dismissible; only approach warnings are". The effective accepted range is therefore (0, 1).
  3. The dismissal is written by `dismissWarning` and the answer is `{ ok: true }` with no record returned, so a caller cannot see what was stored.
  4. Nothing checks that the limit key exists or that a fire happened in that cycle, so a dismissal can be recorded for a threshold that never fired. `[unverified]` whether that matters, since a dismissal only hides a matching fire.
  5. A higher threshold firing later still shows, because the dismissal is keyed by share as well as by cycle.
- **Data:** inserts one dismissal row for the member, limit key, share and cycle.
- **API and events:** `POST /api/usage/warnings/dismiss`. No events.
- **UI:** the dismiss action on the usage banner.
- **Repo placement:** `apps/web/src/server/handlers/usage/warnings/dismiss/route.ts` (23 lines); shim `apps/web/app/api/usage/warnings/dismiss/route.ts`; `packages/db` `dismissWarning`.
- **Dependencies:** UMH-102, LMT-002.
- **Acceptance:**
  - [ ] `share: 1` is a 400 with the at-limit message.
  - [ ] `share: 0` is refused by the schema.
  - [ ] A dismissal in one cycle does not hide a fire in the next.
- **Test plan:** handler test for the two refused shares and one accepted dismissal.
- **Sources:** `usage/warnings/dismiss/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** no stored text beyond the limit key and cycle; no direction work.

### UMH-104 Focus time statistics

- **Parent / sub-features:** UMH-101. Children: none. Contract: AMB-902.
- **What it does:** `GET /api/metrics/focus?range=&tzOffset=&firstDayOfWeek=` returns today, week and month totals, a per-day series for the chart, the best hours and a comparison with the previous period.
- **Rules and edge cases:**
  1. `range` is coerced to an integer and must be 7, 30 or 90; any other number is a 400 through `readQuery`. It defaults to 7.
  2. `firstDayOfWeek` is 1 to 7 and defaults to 1 (Monday). `tzOffset` comes from `tzOffsetFromQuery`, which reads the client's `getTimezoneOffset()` value and falls back to 0 on a malformed value.
  3. `todayKey` is computed once from `dayKey(new Date(), tz)`, and the same key is passed to all four rules, so the four blocks describe the same day.
  4. The records come from `listSessionRecords()` with no window and no workspace scope: every session record in the database is loaded, and the period filtering happens inside the core functions.
  5. The four blocks are `periodTotals`, `perDaySeries` (with `days`), `bestHours` and `compareWithPrevious` (with `periodDays`). All statistics live in core; the handler parses the window and hands records over.
  6. The response is `{ range, todayKey, totals, series, bestHours, comparison }`, so the client can label the period without recomputing it.
- **Data:** reads all session records. No writes.
- **API and events:** `GET /api/metrics/focus`. No events.
- **UI:** the focus chart and the statistics panel; folder 08 owns the rules.
- **Repo placement:** `apps/web/src/server/handlers/metrics/focus/route.ts` (45 lines); shim `apps/web/app/api/metrics/focus/route.ts`; `packages/core` `bestHours`, `compareWithPrevious`, `perDaySeries`, `periodTotals`, `dayKey`; `packages/db` `listSessionRecords`.
- **Dependencies:** AMB-902, AMB-900, AMB-907, UMH-105.
- **Acceptance:**
  - [ ] `range=14` is a 400.
  - [ ] A missing `range` behaves as 7.
  - [ ] All four blocks use one `todayKey`.
- **Test plan:** handler test for the range guard and one request with a non-zero `tzOffset`.
- **Sources:** `metrics/focus/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** day keys and hour bands come from core with the client's offset; the handler does no formatting.

### UMH-105 The study streak and the weekly goal

- **Parent / sub-features:** UMH-101. Children: none. Contract: AMB-903.
- **What it does:** `GET /api/metrics/streak?tzOffset=&minimumMinutes=&goalMinutes=&restDays=&firstDayOfWeek=` returns the current and longest streak, whether today counts, and this week's goal progress.
- **Rules and edge cases:**
  1. `minimumMinutes` is 1 to 1440 and defaults to `STREAK_MINIMUM_MINUTES_DEFAULT` from core. `goalMinutes` is 1 to 10080 and defaults to 150, which the header names as the AMB value.
  2. `restDays` must match `^$|^[1-7](,[1-7]){0,6}$`, so it is a comma list of up to seven weekday numbers. The pattern allows a repeated day such as `1,1`, and the handler does not de-duplicate.
  3. `restDays` is split and mapped to numbers; an empty value gives an empty list, which means no rest days.
  4. `firstDayOfWeek` is 1 to 7 and defaults to 1; `tzOffset` comes from `tzOffsetFromQuery`.
  5. `todayKey` is computed once and shared by the streak and the goal, so the two blocks agree on which day it is.
  6. The records come from `listSessionRecords()` with no window and no scope, and the streak is derived from them every call. The header's point is that a corrected record changes the streak with no separate bookkeeping.
  7. The response is `{ streak, weeklyGoal }`. The longest run's dates and the rest-day handling are inside `computeStreak`.
  8. Preferences ride the query string because they live in the client settings store, so two devices with different settings get different streaks from the same records.
- **Data:** reads all session records. No writes.
- **API and events:** `GET /api/metrics/streak`. No events.
- **UI:** the streak card and the weekly goal ring.
- **Repo placement:** `apps/web/src/server/handlers/metrics/streak/route.ts` (59 lines); shim `apps/web/app/api/metrics/streak/route.ts`; `packages/core` `computeStreak`, `weeklyGoalProgress`, `dayKey`, `STREAK_MINIMUM_MINUTES_DEFAULT`; `packages/db` `listSessionRecords`.
- **Dependencies:** AMB-903, AMB-900, UMH-104.
- **Acceptance:**
  - [ ] `minimumMinutes=0` is refused.
  - [ ] A malformed `restDays` value is refused.
  - [ ] The streak and the goal use one `todayKey`.
- **Test plan:** handler test for the two guards and one request with rest days set.
- **Sources:** `metrics/streak/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** weekday numbers are 1 to 7 as the client's calendar defines them; the handler does no formatting.
