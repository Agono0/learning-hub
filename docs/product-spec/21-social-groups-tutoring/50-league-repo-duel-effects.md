# 21.50 League repo: duel effects, tournaments and stats

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 800 to 960 (duel league effects, post commit achievement sync, tournament creation, the duel stats type). The core Elo function, tournament core, stats body (after line 960) and tests were not read or run. Findings: practice leagues freeze Elo and keep points; a mixed case (one winner row missing) is skipped with no effect; Elo events store before and after values; a draw in a ranked league updates both Elo values using the winner and loser slots; duel stats are sorted by win rate, which is a ranking surface and needs the same decision as standings.

### SOC-2559 Duel effects in practice leagues

- **Parent / sub-features:** SOC-202
- **What it does:** A practice league keeps win and loss counts and points but never moves Elo.
- **Rules and edge cases:**
  - 1. The league mode field decides practice or ranked.
  - 2. In practice mode a win adds one to the winner's duels won and adds the duel win points.
  - 3. The loser gets one added to duels lost and no points.
  - 4. A draw adds the draw points to both players.
  - 5. Elo stays frozen and no Elo event row is written.
  - 6. The comment says ranked effects wait for online identity and worker verified scoring.
  - 7. Both players must be league members or no effect applies.
  - 8. A test asserts Elo is unchanged after a practice duel.
- **Data:** player counters.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:786` to `:824`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:786` to `:824`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2560 Duel effects in ranked leagues

- **Parent / sub-features:** SOC-202
- **What it does:** A ranked league changes Elo and records an event per player.
- **Rules and edge cases:**
  - 1. A decided duel gives the winner the Elo gain, one duel won and the win points.
  - 2. The loser gets the Elo loss and one duel lost.
  - 3. Two Elo event rows are written with before and after values and the result win or loss.
  - 4. A draw updates both Elo values and adds draw points to both players.
  - 5. A draw writes two event rows with result draw.
  - 6. The Elo values come from the client side duel flow in some routes, a finding recorded in an earlier file.
  - 7. Ranked Elo shows learners as numbers, so it needs the no ranking decision before any surface.
  - 8. A test asserts the event rows and the draw case.
- **Data:** an Elo event row per player.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:825` to `:880`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:825` to `:880`
- **Baseline:** `[x]` exists, ranking rule `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2561 Missing member and mixed outcome cases

- **Parent / sub-features:** SOC-202
- **What it does:** A duel with a non member or odd result changes nothing in the league.
- **Rules and edge cases:**
  - 1. If either handle is not a league member, no league effect is applied.
  - 2. The duel row is still saved as complete.
  - 3. A decided duel with a missing winner row or loser row does nothing in the league.
  - 4. A league that was removed after the duel was made is skipped.
  - 5. No error or message is returned for these cases, a finding.
  - 6. The proposal is to return a flag saying league effects were skipped.
  - 7. A duel with no league has no effects at all.
  - 8. A test asserts a non member loser leaves the winner's points unchanged and records the gap.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:783` to `:790`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:783` to `:790`
- **Baseline:** `[x]` skipped silently, flag `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2562 Achievement sync after a duel

- **Parent / sub-features:** SOC-202
- **What it does:** Both players' achievements are re-evaluated after the duel commits.
- **Rules and edge cases:**
  - 1. Each league duel adds the pair of slug and handle to a pending list.
  - 2. The sync runs after the transaction closes, once per handle.
  - 3. A duel without a league adds nothing.
  - 4. A failing sync would throw after the duel is stored, a finding.
  - 5. The return value is the duel, a decided flag and the winner.
  - 6. The achievements function was not read in this pass.
  - 7. Duplicate syncs for the same handle are harmless only if the function is idempotent, unverified.
  - 8. A test asserts both handles are synced and a non league duel is not.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:877` to `:895`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:877` to `:895`
- **Baseline:** `[x]` exists, failure handling `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2563 Tournament creation

- **Parent / sub-features:** SOC-206
- **What it does:** A tournament is created from a title and a seed list through the core.
- **Rules and edge cases:**
  - 1. The slug, optional league slug, title and seeds are the inputs.
  - 2. An unknown league slug throws league not found.
  - 3. The core builds the bracket and checks the seeds first.
  - 4. The row stores the core id as the slug, the title, the seeds and the matches as JSON.
  - 5. No match is played at creation.
  - 6. Seed order decides the bracket, so the order must be shown to the group.
  - 7. A tournament without a league is allowed.
  - 8. A test asserts the matches count for four and for five seeds, odd counts are not covered by this code.
- **Data:** a tournament row.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:897` to `:921`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:897` to `:921`
- **Baseline:** `[x]` exists, odd seeds unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2564 Duel stats table

- **Parent / sub-features:** SOC-202
- **What it does:** Per player duel performance is a read only summary.
- **Rules and edge cases:**
  - 1. The type holds handle, played, wins, losses, draws, win rate, average accuracy, average correct time, current streak and best streak.
  - 2. Win rate is wins over played, from 0 to 1.
  - 3. Average accuracy is correct answers over prompts for the player's side.
  - 4. Average correct time is null if the player was never correct.
  - 5. Streaks count back from the latest duel.
  - 6. The comment says the table is sorted by win rate, then wins, then accuracy, which is a ranking and needs the decision, a finding.
  - 7. The comment says stats can be a study signal for weak material.
  - 8. A test asserts a player with no correct answer has a null time.
- **Data:** none.
- **API and events:** none.
- **UI:** A stats table without rank numbers.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:923` to `:960`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:923` to `:960`
- **Baseline:** `[x]` type exists, sort rule `[ ]` to settle, body not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
