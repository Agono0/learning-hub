# 22.26 The league rate limit and log

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/leagues/authority.ts`: `RATE_LIMIT` 60 and `RATE_WINDOW_MS` 60000 (lines 46 and 47), the check at line 387 (a signer with 60 or more accepted actions in the last minute is rejected with rate_limited, before any other check), the accepted action is added to the signer's rate list at about line 350, and `MAX_LOG_ENTRIES` 200 (line 44) keeps the last 200 accepted entries with n, time, signer, seq and type. Nonces are pruned by `pruneNonces`. The code gives no test names, so test names here are proposals.

### REL-2613 The 60 per minute rule

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** A signer cannot make more than 60 accepted actions in 60 seconds.
- **Rules and edge cases:**
  - 1. 1. The count is of accepted actions in the window ending now.
  - 2. 2. A signer at 60 is rejected with rate_limited.
  - 3. 3. The check runs first, before membership or other checks.
  - 4. 4. A rejected action does not add to the count, since only accepted ones are pushed, `[unverified]` read of line 350.
  - 5. 5. The window slides, so the 61st is accepted once the oldest passes 60 seconds.
  - 6. 6. Another signer's count is separate.
  - 7. 7. A rejection does not change state.
  - 8. 8. A test sends 60 and then a 61st at the same second and asserts rate_limited, then advances 61 seconds and asserts accepted.
- **Data:** `rate` map by signer in the authority state.
- **API and events:** none new.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/authority.ts:387`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] The 61st is rejected.
  - [ ] The window slides.
- **Test plan:** a 61st test; a slide test; a two-signer test.
- **Sources:** `packages/core/src/leagues/authority.ts:46` and `:387`.
- **Baseline:** `[x]` exists, tests `[unverified]`.
- **Arabic and RTL:** Not applicable, protocol.

### REL-2614 What the client does when rate limited

- **Parent / sub-features:** REL-2613.
- **What it does:** A rate limited action is retried later, not dropped.
- **Rules and edge cases:**
  - 1. 1. The sync queue treats unknown codes as transient and rate_limited is not in the permanent set `[unverified]`.
  - 2. 2. The retry waits by the backoff formula.
  - 3. 3. The learner is told in words that the league is busy.
  - 4. 4. A rate limited item keeps its place in its lane.
  - 5. 5. Items in other lanes still go.
  - 6. 6. Repeated rate limits do not hit the 8 attempt limit within a minute because the backoff is 2, 4, 8 and more seconds.
  - 7. 7. After 8 attempts the item is dead and shown.
  - 8. 8. A test returns rate_limited three times and asserts the waits 2, 4 and 8 seconds.
- **Data:** none.
- **API and events:** none.
- **UI:** a busy line.
- **Repo placement:** `packages/core/src/leagues/sync-queue.ts:132`.
- **Dependencies:** REL-2613, SOC-2408.
- **Acceptance:**
  - [ ] Rate limited is retried.
  - [ ] The learner is told plainly.
- **Test plan:** a three-wait test; a lane-order test; a dead-item test.
- **Sources:** `packages/core/src/leagues/sync-queue.ts:132` and `:145`.
- **Baseline:** `[~]` classification of this code is `[unverified]`.
- **Arabic and RTL:** The line is bilingual.

### REL-2615 The accepted log keeps the last 200

- **Parent / sub-features:** REL-2613.
- **What it does:** The authority keeps a short log of accepted actions for audit by the league.
- **Rules and edge cases:**
  - 1. 1. Each entry holds a number, a time, a signer, a sequence and a type.
  - 2. 2. The log is cut to the last 200 with `slice(-200)`.
  - 3. 3. The entry has no action payload, so no answers appear in it.
  - 4. 4. Entry numbers keep rising after the cut.
  - 5. 5. The log is for debugging and does not feed any ranking.
  - 6. 6. A learner can see the log entries about their own handle only.
  - 7. 7. The log is part of the authority state backup.
  - 8. 8. A test adds 250 actions and asserts 200 entries with numbers 51 to 250.
- **Data:** `log` in the authority state.
- **API and events:** none.
- **UI:** a my recent actions list.
- **Repo placement:** `packages/core/src/leagues/authority.ts:350`.
- **Dependencies:** REL-2613.
- **Acceptance:**
  - [ ] The log is cut to 200.
  - [ ] No payload is in an entry.
- **Test plan:** a 250-action test; a no-payload test; a number test.
- **Sources:** `packages/core/src/leagues/authority.ts:44` and `:350` to `:356`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2616 Replay protection and nonces

- **Parent / sub-features:** REL-2613.
- **What it does:** A repeated signed action is refused as a replay.
- **Rules and edge cases:**
  - 1. 1. The reducer prunes nonces before reading, via `pruneNonces`.
  - 2. 2. A replayed nonce is classed transient by the client queue, per `classifyOutcome`.
  - 3. 3. A replayed action never changes state twice.
  - 4. 4. Old nonces are removed after a stated age `[unverified]`.
  - 5. 5. A nonce is per signer.
  - 6. 6. The authority state size stays bounded by pruning.
  - 7. 7. A test replays one signed action and asserts one state change.
  - 8. 8. A test replays after the prune age and asserts the stated behaviour.
- **Data:** nonce store in the authority state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/authority.ts:382`.
- **Dependencies:** REL-2613.
- **Acceptance:**
  - [ ] A replay changes nothing.
  - [ ] Nonces are pruned.
- **Test plan:** a replay test; a prune test; a per-signer test.
- **Sources:** `packages/core/src/leagues/authority.ts:382` and `packages/core/src/leagues/sync-queue.ts:132`.
- **Baseline:** `[~]` pruning exists, age `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2617 State size limits

- **Parent / sub-features:** REL-2613.
- **What it does:** The whole authority state stays small enough to store.
- **Rules and edge cases:**
  - 1. 1. Members are capped at 500.
  - 2. 2. Open duels are capped at 5 per member, so open duels are at most 1250 by that bound, since each duel has two sides, up to 1250 duel sides at most, a derived figure.
  - 3. 3. The log is capped at 200.
  - 4. 4. Rate lists hold only entries inside the window after pruning, `[unverified]` where pruned.
  - 5. 5. Nonces are pruned.
  - 6. 6. Closed duels are removed or archived by a stated rule, `[unverified]`.
  - 7. 7. A state size test fails above a stated byte count, `proposal` 5 MB.
  - 8. 8. A test fills members, duels and log to their caps and asserts the size.
- **Data:** the authority state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/authority.ts`.
- **Dependencies:** REL-2613.
- **Acceptance:**
  - [ ] All caps are counted.
  - [ ] A size test exists.
- **Test plan:** a full-state size test; a pruning test; a closed-duel test.
- **Sources:** `packages/core/src/leagues/authority.ts:41` to `:46`.
- **Baseline:** `[~]` caps exist, closed duel handling `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2618 Reading rejections in support

- **Parent / sub-features:** REL-2613.
- **What it does:** Each rejection code has a plain meaning in one table.
- **Rules and edge cases:**
  - 1. 1. The table lists rate_limited, already_member, blocked, league_full, self_duel, opponent_not_member, duel_exists and too_many_open_duels.
  - 2. 2. Each code has a one sentence meaning in both languages.
  - 3. 3. The table also lists the client classes accepted, permanent, transient and resync.
  - 4. 4. A code not in the table shows a generic message and is logged by name only.
  - 5. 5. The table is data and a test checks every code in the reducer appears in it.
  - 6. 6. A new code in the reducer without a table row fails the build.
  - 7. 7. No code reveals another member's data.
  - 8. 8. A test scans the reducer for reject calls and asserts each code is in the table.
- **Data:** a message catalogue (`new`).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/messages.ts` (`new`).
- **Dependencies:** REL-2613.
- **Acceptance:**
  - [ ] Every code has a row.
  - [ ] A missing row fails the build.
- **Test plan:** a scan test; a bilingual test; an unknown-code test.
- **Sources:** `packages/core/src/leagues/authority.ts:387` to `:545`.
- **Baseline:** `[ ]` no catalogue found, searched `packages/core/src/leagues`.
- **Arabic and RTL:** Both languages are required for every row.
