# 21.47 League repo: create, join, award and sync

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` (2132 lines): lines 71 to 77 and 148 to 406 were read (create, list, join, standings, champion, award and local sync). The rest of the file (rounds, duels, tournaments, export, import, achievements, digest) was not read in this pass, and `leagues.ts` is also named in other folders by other writers. The core league engine and the tests were not run or read. Findings: local activity sync adds to total points only and not to season points; one activity cursor serves the whole league, so activity is credited to whichever handle syncs first; sync counts every review on the device, not only the league's decks; a missing player in an award is skipped without a message.

### SOC-2540 League row creation

- **Parent / sub-features:** SOC-202
- **What it does:** A league is validated by the core engine before it is stored.
- **Rules and edge cases:**
  - 1. Input is a slug, title and optional season start, round length, season length in rounds, promotion slots and relegation slots.
  - 2. The core create function checks the values first, so bad settings never reach the table.
  - 3. The season start defaults to today's date from the UTC clock, which can differ from the learner's local date near midnight, a finding.
  - 4. The row stores the slug, title, season values, slots and the scoring rules as JSON.
  - 5. The slug is the league id in the core and the key for lookups.
  - 6. A duplicate slug is expected to fail at insert, and the message was not read.
  - 7. A league can be created by any local user, since no owner is stored in this code, a finding for the identity rules.
  - 8. A test asserts a bad round length is refused before an insert.
- **Data:** a league row with a scoring block.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:148` to `:186`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:148` to `:186`
- **Baseline:** `[x]` exists, local date `[~]`, owner `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2541 League lookup and player list

- **Parent / sub-features:** SOC-202
- **What it does:** Leagues and players are listed in a fixed order.
- **Rules and edge cases:**
  - 1. Lookup by slug returns the row or null.
  - 2. The league list is ordered by creation time, newest first.
  - 3. The player list is ordered by season points, then points, both highest first.
  - 4. An unknown slug gives an empty player list and not an error.
  - 5. The order is by numbers, so the screen must not call it a ranking of people, as the product rule says no surface ranks learners, a finding to settle for leagues.
  - 6. Ties have no further order, so two players with equal numbers can swap between reads, a finding.
  - 7. The list reads only this device's data.
  - 8. A test asserts the order and the tie case.
- **Data:** none.
- **API and events:** none.
- **UI:** A member list.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:188` to `:211`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:188` to `:211`
- **Baseline:** `[x]` exists, tie order `[ ]`, ranking rule `[ ]` to settle.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2542 Joining a league

- **Parent / sub-features:** SOC-202
- **What it does:** A handle joins inside one transaction with the core checks.
- **Rules and edge cases:**
  - 1. The league must exist or the call throws a league not found error.
  - 2. The core join function checks for a duplicate or an invalid handle and throws.
  - 3. The new row starts in the bronze tier.
  - 4. The check and the insert share one transaction.
  - 5. The row stores the league id and handle, with points starting at the table defaults.
  - 6. The handle is free text and is not tied to an account, a finding.
  - 7. The error text names the slug.
  - 8. A test asserts a duplicate handle throws and a second join does not insert.
- **Data:** none.
- **API and events:** none.
- **UI:** A join form.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:213` to `:236`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:213` to `:236`
- **Baseline:** `[x]` exists, account tie `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2543 Standings and champion

- **Parent / sub-features:** SOC-202
- **What it does:** Standings and a leader are read through the core functions.
- **Rules and edge cases:**
  - 1. The core league is built from the league row and its players.
  - 2. Standings for a tier are the core division list, mapped to handle, points and season points.
  - 3. An unknown league gives an empty list or null.
  - 4. The champion is the leader's handle or null.
  - 5. The champion is by points, and a tie rule lives in the core, which was not read.
  - 6. Both functions read only.
  - 7. A screen showing a champion needs the practice only framing.
  - 8. A test asserts an empty league has no champion.
- **Data:** none.
- **API and events:** none.
- **UI:** A division table with the framing line.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:238` to `:269`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:238` to `:269`
- **Baseline:** `[x]` exists, tie rule unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2544 Self reported points award

- **Parent / sub-features:** SOC-202
- **What it does:** A friendly event adds points for one handle or for a duel pair.
- **Rules and edge cases:**
  - 1. The event may be a duel with a winner and a loser, or another kind with one handle.
  - 2. The core award function computes the new totals.
  - 3. Points, season points, duels won and duels lost are saved per handle.
  - 4. A handle that is not in the league is skipped with no message and the first saved row is returned, or null, a finding.
  - 5. A duel returns the winner's row.
  - 6. The whole award is one transaction.
  - 7. These events are self reported and must be labelled so on every surface, per the comment in the file.
  - 8. A test asserts a duel with an unknown loser still saves the winner and tells the caller.
- **Data:** none.
- **API and events:** none.
- **UI:** A label reading self reported.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:271` to `:308`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:271` to `:308`
- **Baseline:** `[x]` exists, unknown handle `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2545 Local activity sync cursor

- **Parent / sub-features:** SOC-202
- **What it does:** A cursor makes each review and focus session count once for a league.
- **Rules and edge cases:**
  - 1. The league needs the player or the call throws a player not found error.
  - 2. The first sync only records the cursor at the latest review id and focus session id, so earlier work earns nothing.
  - 3. Later syncs count reviews with an id above the cursor and the sum of minutes of completed focus sessions above the cursor.
  - 4. The cursor moves to the latest ids at the end of every sync.
  - 5. There is one cursor per league, so activity is credited to whichever handle syncs first, a finding.
  - 6. The review count covers every review on the device, whatever the deck, a finding.
  - 7. The whole sync is one transaction, so a repeat sync gives zero.
  - 8. A test asserts a repeat sync adds nothing and the first sync adds nothing.
- **Data:** a cursor row per league.
- **API and events:** none.
- **UI:** A sync button with the last result.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:310` to `:401`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:310` to `:401`
- **Baseline:** `[x]` exists, per handle cursor `[ ]`, deck scope `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2546 Sync result and what it writes

- **Parent / sub-features:** SOC-202
- **What it does:** The sync returns counts and updates one player's total points.
- **Rules and edge cases:**
  - 1. The result holds an established flag, the review count, the focus minutes and the points after.
  - 2. Reviews are credited as a reviews event and focus minutes as a focus event, through the core award function.
  - 3. Only the total points column is written, and season points are not, a finding.
  - 4. When nothing changes no player row is written but the cursor still moves.
  - 5. Points can only rise in this call.
  - 6. The wording on screen is local activity scoring, as the panel tests expect.
  - 7. The count is device activity and is not proof of who studied, per the file comment.
  - 8. A test asserts season points after a sync and records the gap.
- **Data:** none.
- **API and events:** none.
- **UI:** A result line with counts.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:363` to `:399`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:363` to `:399`
- **Baseline:** `[x]` exists, season points `[~]` defect.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
