# 22.38 League rate limit tests

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/worker/tests/league-rate-limit.test.ts` (165 lines; test names, helper and assertions read) and the constants in `packages/core/src/leagues/authority.ts:46` and `:47` (60 mutations per 60000 ms). Four tests: one signer is stopped with 409 rate limited, a limited request writes nothing, another signer is not limited, and the signer can act after the window. The limiter code itself was not read and the tests were not run here.

### REL-2686 Rate limit per signer

- **Parent / sub-features:** REL-2674.
- **What it does:** One signer can send only so many mutations in a window.
- **Rules and edge cases:**
  - 1. The limit is 60 mutations in a 60000 ms window, set in `packages/core/src/leagues/authority.ts:46` and `:47`.
  - 2. The test sends duel starts and 20 answers per duel until a refusal.
  - 3. The first refusal is 409 with the code rate limited.
  - 4. The accepted count is under 60 and over 30, so other limits may apply first, a finding.
  - 5. The time advances 1 ms per request in the test.
  - 6. The limit is per signer and not per room.
  - 7. The screen shows a short wait message.
  - 8. The test asserts the status, the code and the two counts.
- **Data:** room state in worker storage.
- **API and events:** the league room mutate route and its rate_limited code.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-rate-limit.test.ts`:`:1` to `:128`.
- **Dependencies:** REL-2686.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-rate-limit.test.ts`:`:1` to `:128`.
- **Baseline:** `[x]` test exists.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2687 A refused request writes nothing

- **Parent / sub-features:** REL-2686.
- **What it does:** A limited request leaves storage as it was.
- **Rules and edge cases:**
  - 1. The write count is the same before and after a limited request.
  - 2. The answer still carries the code rate limited.
  - 3. No effect or log entry is made for the refused request.
  - 4. The refusal is cheap and does not load a heavy path, `[unverified]`.
  - 5. This makes a flood unable to grow storage.
  - 6. The rule applies to every mutation type.
  - 7. A retry after the window is a normal request.
  - 8. The test asserts equal write counts.
- **Data:** room state in worker storage.
- **API and events:** the league room mutate route and its rate_limited code.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-rate-limit.test.ts`:`:130` to `:144`.
- **Dependencies:** REL-2686.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-rate-limit.test.ts`:`:130` to `:144`.
- **Baseline:** `[x]` test exists.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2688 One member does not block another

- **Parent / sub-features:** REL-2686.
- **What it does:** The limit is not shared by the room.
- **Rules and edge cases:**
  - 1. While the first signer is limited a second signer is accepted.
  - 2. The second signer has their own count.
  - 3. A flood from one device cannot lock out the rest.
  - 4. The room still has its own storage limits, `[unverified]`.
  - 5. No member is named in the refusal.
  - 6. Counts are not shown to other members.
  - 7. The test uses two signers.
  - 8. The test asserts the second answer is ok.
- **Data:** room state in worker storage.
- **API and events:** the league room mutate route and its rate_limited code.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-rate-limit.test.ts`:`:145` to `:152`.
- **Dependencies:** REL-2686.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-rate-limit.test.ts`:`:145` to `:152`.
- **Baseline:** `[x]` test exists.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2689 The window ends

- **Parent / sub-features:** REL-2686.
- **What it does:** A limited signer can act again after the window.
- **Rules and edge cases:**
  - 1. The test moves the clock by the window plus 1000 ms.
  - 2. The next request is not refused as rate limited.
  - 3. The clock is the room's own and not the sender's.
  - 4. The window rule is a sliding or fixed count, `[unverified]` since the code was not read.
  - 5. The screen shows when the signer can try again, `proposal`.
  - 6. No cool down longer than the window exists.
  - 7. The rule is documented for league hosts.
  - 8. The test asserts the code is not rate limited.
- **Data:** room state in worker storage.
- **API and events:** the league room mutate route and its rate_limited code.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-rate-limit.test.ts`:`:153` to `:165`.
- **Dependencies:** REL-2686.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-rate-limit.test.ts`:`:153` to `:165`.
- **Baseline:** `[x]` test exists, the wait hint `[ ]`.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2690 Limits and the user's pace

- **Parent / sub-features:** REL-2686.
- **What it does:** The limit must not hurt normal study play.
- **Rules and edge cases:**
  - 1. 60 a minute is above normal answer speed.
  - 2. A duel answer needs reading time, so normal play stays far under.
  - 3. A script is the only thing that reaches the limit.
  - 4. The limit is not a speed rank or a cheat score.
  - 5. The screen never says too fast about a person, only that the room needs a pause.
  - 6. Advisory timing flags are separate and never change points, as in REL-2674.
  - 7. The limit value is shared in a constant so the test follows it.
  - 8. A test imports the constants and not literal numbers.
- **Data:** room state in worker storage.
- **API and events:** the league room mutate route and its rate_limited code.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-rate-limit.test.ts`:`:1` to `:10` and `:118` to `:128`.
- **Dependencies:** REL-2686.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-rate-limit.test.ts`:`:1` to `:10` and `:118` to `:128`.
- **Baseline:** `[x]` constants are imported.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2691 What is not covered

- **Parent / sub-features:** REL-2686.
- **What it does:** The test file has four tests, and gaps are named.
- **Rules and edge cases:**
  - 1. No test covers a limit across a restart.
  - 2. No test covers the window edge at exactly the window length.
  - 3. No test covers a limit on read routes.
  - 4. No test covers a burst of different mutation types.
  - 5. Each gap is a `[ ]` test to add.
  - 6. A new rule needs a test before code.
  - 7. The gaps are listed for the owner.
  - 8. A test list asserts four existing tests and the gaps are named.
- **Data:** room state in worker storage.
- **API and events:** the league room mutate route and its rate_limited code.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-rate-limit.test.ts`:`:118` to `:165`.
- **Dependencies:** REL-2686.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-rate-limit.test.ts`:`:118` to `:165`.
- **Baseline:** `[ ]` gaps open.
- **Arabic and RTL:** Codes are shown as translated messages.
