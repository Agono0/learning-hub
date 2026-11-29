# 21.48 League repo: round close

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 407 to 615 (`closeLeagueRound`). The core `closeRound`, `closeSeason` and `isSeasonComplete` functions, the XP and notification repos and the tests were not read or run. Findings: the season date uses the UTC clock; notification copy names champions, winners and a crown, which conflicts with the rule that no surface ranks learners and needs a decision; the achievement sync runs after the commit, so a failure there leaves a closed round with stale achievements.

### SOC-2547 Round close transaction

- **Parent / sub-features:** SOC-206
- **What it does:** Closing a round changes tiers, points and the round log in one transaction.
- **Rules and edge cases:**
  - 1. An unknown slug throws league not found.
  - 2. The league and all its players are read inside the transaction.
  - 3. The core close function decides the promoted, relegated and winner lists.
  - 4. Each player's tier, points, season points and rounds won are written back.
  - 5. The league's current round moves forward and the updated time is set.
  - 6. One round row stores the promotions, relegations and winners as JSON.
  - 7. If any step throws, nothing is saved, so a half closed round cannot exist.
  - 8. A test asserts a thrown error in the XP step leaves tiers and the round log unchanged.
- **Data:** a league round row per close.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:407` to `:536`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:407` to `:536`
- **Baseline:** `[x]` exists, rollback test `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2548 Scoring winners and XP

- **Parent / sub-features:** SOC-202
- **What it does:** Only a division winner with points above zero earns the league XP.
- **Rules and edge cases:**
  - 1. A winner counts only if the player row had points above zero before the close.
  - 2. An uncontested zero point top earns nothing, as the file comment says.
  - 3. Each scoring winner gets one XP award with source league and meta for slug, round, tier and handle.
  - 4. The XP goes through the one canonical XP path.
  - 5. A winner who is also promoted still gets the XP once.
  - 6. The XP is a game number and not money or a prize.
  - 7. The XP award is inside the same transaction as the tier writes.
  - 8. A test asserts a zero point winner gets no XP.
- **Data:** an XP ledger row.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:431` to `:480`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:431` to `:480`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2549 Season close

- **Parent / sub-features:** SOC-206
- **What it does:** The last round of a season archives the table and restarts everyone in bronze.
- **Rules and edge cases:**
  - 1. The core season check decides when a season is complete.
  - 2. The close date is today's UTC date, which can differ from the local date, a finding.
  - 3. Players get new tier, points and season points from the core season result.
  - 4. The league gets the new season number and start, and its round resets to zero.
  - 5. The final table is archived with handle, tier, season points, rounds won and Elo.
  - 6. A missing Elo falls back to 1000.
  - 7. The champion is the core result's champion or null.
  - 8. A test asserts the archive holds every player and the round resets.
- **Data:** a league season row.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:482` to `:538`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:482` to `:538`
- **Baseline:** `[x]` exists, local date `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2550 Round close notifications

- **Parent / sub-features:** SOC-206
- **What it does:** Notifications are written after the commit and obey the user's settings.
- **Rules and edge cases:**
  - 1. The channel is league and the action link is the leagues page.
  - 2. The master switch off gives a suppress master decision.
  - 3. A league channel toggle off gives a suppress channel decision.
  - 4. Otherwise the decision is deliver.
  - 5. A notification is logged for each promotion, each relegation, a season end and each scoring winner who was not promoted.
  - 6. A winner who is promoted gets one combined message and not two.
  - 7. These writes run after the commit, so a failure there cannot undo the close, a finding to record.
  - 8. A test asserts a master switch off logs suppressed rows.
- **Data:** none.
- **API and events:** none.
- **UI:** A notification feed row.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:539` to `:600`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:539` to `:600`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2551 Notification wording check

- **Parent / sub-features:** SOC-206
- **What it does:** League notification copy must stay inside the no ranking rule.
- **Rules and edge cases:**
  - 1. The copy says won a division, top of the division, crown and champion.
  - 2. The product rule says no surface ranks learners, so each phrase needs a decision.
  - 3. The proposal is to say reached the top score in the group, with the numbers only.
  - 4. Promotion and relegation wording stays factual and states round points reset.
  - 5. The relegation text invites the learner to climb back and must not shame.
  - 6. Copy must avoid any money or prize wording.
  - 7. Arabic copy is needed for every line and is not present in this file, a finding.
  - 8. A test asserts no notification title contains crown or champion once decided.
- **Data:** none.
- **API and events:** none.
- **UI:** Short notification lines.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:555` to `:600`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:555` to `:600`
- **Baseline:** `[ ]` proposal, Arabic `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2552 Post close achievement sync

- **Parent / sub-features:** SOC-202
- **What it does:** Achievements are re-evaluated for the whole league after a close.
- **Rules and edge cases:**
  - 1. The sync is called with the slug after everything above has committed.
  - 2. It covers tiers, rounds won and season archives that just changed.
  - 3. It runs outside the close transaction.
  - 4. A thrown error there fails the call after the round is closed, so the caller sees an error for a finished close, a finding.
  - 5. The proposal is to catch it and log, or to retry on the next open.
  - 6. The function was not read in this pass.
  - 7. The return value has the round, the promoted and relegated lists and the season summary.
  - 8. A test asserts a failing sync does not hide the closed round.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:604` to `:615`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:604` to `:615`
- **Baseline:** `[x]` called, failure handling `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
