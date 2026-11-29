# 21.56 League repo: achievements and division detail

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 1716 to 1910 (league achievements and the division detail type). The achievement catalog and `newlyEarnedAchievements` in the core, the division detail body (after line 1910) and the tests were not read or run. Findings: the achievement context adds banked and in progress points together under the name season points; the sync is not guarded against two writers inserting the same achievement, unverified; the notification body names the handle and the league; divisions detail lists standings with Elo.

### SOC-2592 Achievement context

- **Parent / sub-features:** SOC-202
- **What it does:** The context for badge rules is read from one player's row and the archives.
- **Rules and edge cases:**
  - 1. An unknown league or player gives null.
  - 2. The context holds tier, points, season points, rounds won, duels won, duels lost and Elo.
  - 3. Seasons championed are the archived seasons whose champion is the handle.
  - 4. Tournaments won are complete tournaments whose champion is the handle.
  - 5. Season points in the context are the banked value plus the current round points, so thresholds unlock in real time, per the comment.
  - 6. The same field name means a different sum than the player row, a finding.
  - 7. The proposal is to rename the context field.
  - 8. A test asserts the sum and the champion counts.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1722` to `:1762`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1722` to `:1762`
- **Baseline:** `[x]` exists, name `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2593 Banked achievements list

- **Parent / sub-features:** SOC-202
- **What it does:** A player's earned badges are listed oldest first.
- **Rules and edge cases:**
  - 1. An unknown league gives an empty list.
  - 2. Rows for the league and the handle are read and sorted by earned time.
  - 3. Each row is joined to the catalog definition for the title and description.
  - 4. An id missing from the catalog shows the id as the title and an empty description, a finding.
  - 5. The proposal is to hide or mark a retired badge.
  - 6. Badges are game numbers and give no money or rank.
  - 7. Titles and descriptions are English only here, so Arabic copy is needed.
  - 8. A test asserts the order and the missing definition case.
- **Data:** none.
- **API and events:** none.
- **UI:** A badge list.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1764` to `:1787`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1764` to `:1787`
- **Baseline:** `[x]` exists, Arabic `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2594 Achievement sync for one player

- **Parent / sub-features:** SOC-202
- **What it does:** A sync banks only the badges not yet held.
- **Rules and edge cases:**
  - 1. The context is read first and a missing player gives an empty list.
  - 2. The core function compares the context with the held ids and lists the new ones.
  - 3. If none are new the call returns an empty list and writes nothing.
  - 4. New badges are inserted in one transaction with one shared earned time.
  - 5. There is no unique guard visible in the lines read, so two syncs at once could insert one badge twice, unverified.
  - 6. The return value lists only the new badges.
  - 7. The call uses the clock for the time.
  - 8. A test asserts a second sync returns nothing.
- **Data:** badge rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1789` to `:1822`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1789` to `:1822`
- **Baseline:** `[x]` exists, unique guard `[ ]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2595 Achievement notifications

- **Parent / sub-features:** SOC-202
- **What it does:** Each new badge makes one league channel notification after the commit.
- **Rules and edge cases:**
  - 1. The master switch off gives a suppress master decision.
  - 2. The league channel off gives a suppress channel decision.
  - 3. Otherwise the decision is deliver.
  - 4. The title is Achievement unlocked and the badge title.
  - 5. The body names the league, the description and the handle in brackets, so the handle shows in the notification list, a finding for shared devices.
  - 6. The action link is the leagues page.
  - 7. A failure here would throw after the badges are saved, a finding.
  - 8. A test asserts one row per badge and suppressed rows when the master switch is off.
- **Data:** none.
- **API and events:** none.
- **UI:** A notification row.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1824` to `:1861`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1824` to `:1861`
- **Baseline:** `[x]` exists, failure handling `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2596 Whole league achievement sweep

- **Parent / sub-features:** SOC-202
- **What it does:** One call syncs every player of a league.
- **Rules and edge cases:**
  - 1. An unknown league gives an empty list.
  - 2. All players are read.
  - 3. Each player is synced in its own transaction.
  - 4. Only players with new badges are listed.
  - 5. A throw for one player stops the sweep, so later players wait for the next call, a finding.
  - 6. The sweep is called after every round close.
  - 7. The cost grows with the player count.
  - 8. A test asserts the sweep lists only players with new badges.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1863` to `:1887`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1863` to `:1887`
- **Baseline:** `[x]` exists, per player error `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2597 Division detail type

- **Parent / sub-features:** SOC-206
- **What it does:** One division view holds standings, round wins, duels and movements.
- **Rules and edge cases:**
  - 1. Standings hold handle, points, season points and Elo.
  - 2. Round history lists closed rounds with a winner in this division, newest first.
  - 3. Duels list slug, both handles, status and winner for members of this division.
  - 4. Movements list the round, the handle and a kind of promoted in, relegated in, promoted out or relegated out.
  - 5. The standings show Elo of each person, so a group view needs the no ranking decision, a finding.
  - 6. The proposal is to hide Elo in the group table.
  - 7. The function body was not read in this pass.
  - 8. A test asserts the movement kinds for a promotion.
- **Data:** none.
- **API and events:** none.
- **UI:** A division page.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1891` to `:1910`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1891` to `:1910`
- **Baseline:** `[x]` type exists, body `[ ]` not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
