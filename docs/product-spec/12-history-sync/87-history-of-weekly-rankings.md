# 12.87 History of weekly rankings

Repo facts checked at commit 37105ab by reading apps/worker/src/index.ts (leaderboard, stats/sync, telemetry route). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-930 One row per member in the weekly table

- **Parent / sub-features:** parent HIS-123, children HIS-930.1 to HIS-930.2
- **What it does:** States how the rankings table keeps data.
- **Rules and edge cases:**
  1. The stats sync writes one row per user id.
  2. A new sync for the same user replaces alias, weekly points, streak, level and time.
  3. Earlier values are not kept.
  4. The table therefore holds no history of past weeks.
  5. The row time is set by the server, not the client.
  6. A test asserts that two syncs leave one row.
- **Data:** public_stats table with user_id as key.
- **API and events:** POST /api/v1/stats/sync.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] One row.
  - [ ] Server time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts upserts with ON CONFLICT(user_id).
- **Arabic and RTL:** Alias may be Arabic.

### HIS-931 Ranking read

- **Parent / sub-features:** parent HIS-930, children HIS-931.1 to HIS-931.2
- **What it does:** States what the leaderboard returns.
- **Rules and edge cases:**
  1. The read is GET /api/v1/leaderboard.
  2. Rows are ordered by weekly points, highest first.
  3. At most 50 rows are returned.
  4. Each row holds user id, alias, weekly points, streak, level and time.
  5. Ties have no second sort key, so their order is not fixed (proposal: add one).
  6. A test asserts the limit of 50.
- **Data:** none.
- **API and events:** GET /api/v1/leaderboard.
- **UI:** a ranking list.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-930
- **Acceptance:**
  - [ ] Limit 50.
  - [ ] Order fixed by points.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts runs this query.
- **Arabic and RTL:** Ranks use locale digits.

### HIS-932 No database means an empty list

- **Parent / sub-features:** parent HIS-930, children HIS-932.1 to HIS-932.2
- **What it does:** States the fallback.
- **Rules and edge cases:**
  1. Without a database binding the read returns ok true and an empty list.
  2. The sync returns ok true and writes nothing.
  3. The member cannot tell the sync was dropped.
  4. A proposal: say so in the reply.
  5. The client should not treat ok as proof of storage.
  6. A test asserts both replies.
- **Data:** none.
- **API and events:** both routes.
- **UI:** an empty ranking message.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-930
- **Acceptance:**
  - [ ] Empty list.
  - [ ] Silent drop.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts has both fallbacks.
- **Arabic and RTL:** Message is translated.

### HIS-933 Bad stats body

- **Parent / sub-features:** parent HIS-930, children HIS-933.1 to HIS-933.2
- **What it does:** States what a bad body gives.
- **Rules and edge cases:**
  1. parseStatsSync checks the body.
  2. A failed check gives 400 with the error text.
  3. An unreadable body is passed as null and so fails.
  4. No row is written on failure.
  5. The alias is the cleaned one from the parser.
  6. A test asserts that a failed body writes nothing.
- **Data:** none.
- **API and events:** POST /api/v1/stats/sync.
- **UI:** a field error.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-930
- **Acceptance:**
  - [ ] 400.
  - [ ] No write.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts returns 400 on a failed parse; parser rules are in validation.ts.
- **Arabic and RTL:** Field error is translated.

### HIS-934 Weekly reset is not in this route

- **Parent / sub-features:** parent HIS-930, children HIS-934.1 to HIS-934.2
- **What it does:** States who resets the week.
- **Rules and edge cases:**
  1. The route stores the weekly points the client sends.
  2. It does not reset them at a week boundary.
  3. The client decides what a week is.
  4. A client with a wrong clock sends a wrong week.
  5. A server side reset is proposed.
  6. A test documents that the route stores the value as sent.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-930
- **Acceptance:**
  - [ ] Client decides.
  - [ ] Reset proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] no reset code is in index.ts.
- **Arabic and RTL:** None.

### HIS-935 Crash reports route

- **Parent / sub-features:** parent HIS-930, children HIS-935.1 to HIS-935.2
- **What it does:** States that crash reports are separate.
- **Rules and edge cases:**
  1. POST /api/v1/telemetry/crash is handled by handleCrashTelemetry.
  2. It is not part of the rankings.
  3. A member's crash report leaves no history on the member's side.
  4. Its rules are owned by another folder.
  5. It must not carry study data (proposal).
  6. A test asserts the route is separate.
- **Data:** none.
- **API and events:** POST /api/v1/telemetry/crash.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-930
- **Acceptance:**
  - [ ] Separate.
  - [ ] No study data.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts forwards to handleCrashTelemetry; its body was not read.
- **Arabic and RTL:** None.
