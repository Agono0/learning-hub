# 21.52 League repo: preview, tournaments and deck duels

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 1100 to 1260 (round preview body, tournament seeding, tournament lookup, list, open matches and result recording, and the start of deck duel creation). The core tournament and calendar functions and the tests were not read or run. Findings: the preview reads the system clock directly so it cannot be tested without a fake clock; seeding by standings orders people from strongest to weakest, a ranking surface; a tournament result accepts a winner handle that was not checked here against the match; the tournament list reads every row then filters in memory.

### SOC-2570 Round preview body

- **Parent / sub-features:** SOC-206
- **What it does:** The preview is computed from the stored league and the current clock.
- **Rules and edge cases:**
  - 1. Players are read and the core league is rebuilt from the rows.
  - 2. Rounds remaining is the season length minus the current round, never below zero.
  - 3. The upcoming list is capped by rounds remaining and defaults to three.
  - 4. The due now flag and the milliseconds until round end use the system clock at call time.
  - 5. The clock is read directly in the function, so a test needs a fake timer, a finding.
  - 6. The season end is the start of the window one past the last round.
  - 7. Nothing is written.
  - 8. A test asserts the upcoming count is capped at the rounds remaining.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1100` to `:1140`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1100` to `:1140`
- **Baseline:** `[x]` exists, clock injection `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2571 Tournament seeding from standings

- **Parent / sub-features:** SOC-206
- **What it does:** A bracket can be seeded from the league table.
- **Rules and edge cases:**
  - 1. An unknown league slug throws league not found.
  - 2. Divisions are walked from the top tier to the bottom and players are listed inside each by the core division order.
  - 3. The list is cut to the requested size, or everyone if no size is given.
  - 4. Fewer than two players throws a message naming how many there were.
  - 5. The bracket pairs the best against the worst, per the comment.
  - 6. The seed order is a ranking of people, so it needs the no ranking decision and the group must see how seeds were chosen, a finding.
  - 7. The proposal is a random seed option beside the table seed.
  - 8. A test asserts the two player minimum and the seed order across tiers.
- **Data:** a tournament row.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1142` to `:1170`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1142` to `:1170`
- **Baseline:** `[x]` exists, random option `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2572 Tournament lookup and list

- **Parent / sub-features:** SOC-206
- **What it does:** Tournaments are found by slug and listed with filters.
- **Rules and edge cases:**
  - 1. Lookup by slug returns a row or null.
  - 2. The list takes an optional league slug and an optional status of open or complete.
  - 3. An unknown league slug gives an empty list.
  - 4. All tournaments are read newest first and filtered in memory, the same pattern as duels, a finding.
  - 5. Each row holds the seeds, the matches, the champion and the status.
  - 6. No page size exists.
  - 7. The list is local only.
  - 8. A test asserts both filters.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1172` to `:1203`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1172` to `:1203`
- **Baseline:** `[x]` exists, database filter `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2573 Open tournament matches

- **Parent / sub-features:** SOC-206
- **What it does:** Playable matches are those with both slots filled and no winner.
- **Rules and edge cases:**
  - 1. An unknown slug gives an empty list.
  - 2. The core open matches function decides which matches count.
  - 3. A bye or a waiting slot is not playable.
  - 4. The call reads only.
  - 5. The result goes to the duel creation screen.
  - 6. The match round and position are the keys used when recording results.
  - 7. A finished tournament has an empty list.
  - 8. A test asserts a four player bracket has two open matches at the start.
- **Data:** none.
- **API and events:** none.
- **UI:** A list of matches to play.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1205` to `:1215`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1205` to `:1215`
- **Baseline:** `[x]` exists, core rules not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2574 Recording a tournament match result

- **Parent / sub-features:** SOC-206
- **What it does:** A winner is saved on a match and a final completes the tournament.
- **Rules and edge cases:**
  - 1. An unknown tournament throws tournament not found.
  - 2. A complete tournament throws tournament already complete.
  - 3. The core result function checks the round, position and winner and returns the new matches.
  - 4. The matches, the champion and the status are saved in one transaction.
  - 5. A final result sets the status to complete with the champion and the time from the clock.
  - 6. An optional duel id links the match to the duel.
  - 7. Whether the core refuses a winner who is not in the match was not read, unverified.
  - 8. A test asserts a result for a handle not in the match is refused.
- **Data:** match and champion fields.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1217` to `:1246`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1217` to `:1246`
- **Baseline:** `[x]` exists, winner check `[ ]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2575 Duel from a deck start

- **Parent / sub-features:** SOC-307
- **What it does:** A duel can take its prompts from the cards of a deck.
- **Rules and edge cases:**
  - 1. Inputs are a slug, a deck id, two handles, an optional league slug, a limit and a seed.
  - 2. Only answerable cards of the kinds basic, typein and multiple choice are used, per the comment.
  - 3. The same seed and the same deck give the same duel on two devices.
  - 4. With no seed the draw is fresh each time.
  - 5. The cards are read from the database with id and content.
  - 6. The rest of the function was not read in this pass, so limit and error rules are unverified.
  - 7. A deck chosen here is local, and a remote opponent must hold the same deck, a finding for the remote lane.
  - 8. A test asserts the same seed gives the same prompt ids.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1248` to `:1260`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1248` to `:1260`
- **Baseline:** `[x]` start seen, body `[ ]` not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
