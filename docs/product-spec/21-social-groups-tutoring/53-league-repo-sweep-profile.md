# 21.53 League repo: deck duels, sweep and profile

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 1260 to 1400 and 1316 to 1396 (deck duel body, due round sweep, Elo history, player profile). The prompt builder, `rowLimit`, the core due check and the tests were not read or run. Findings: the profile returns a rank number, which conflicts with the no ranking rule; a due sweep closes up to 104 rounds per league and each close is its own transaction, so a failure leaves earlier closes saved; the profile reads all of a player's completed duels each call.

### SOC-2576 Deck duel prompts and errors

- **Parent / sub-features:** SOC-307
- **What it does:** A deck duel takes at most a limit of answerable cards and fails clearly on an empty deck.
- **Rules and edge cases:**
  - 1. All cards of the deck id are read with id and content.
  - 2. The prompt builder gets a limit of ten by default and the seed only when one was given.
  - 3. A deck with no answerable card throws a message naming the deck id and the kinds basic, typein and multiple choice.
  - 4. The duel is made through the normal duel creation, so its checks on handles apply.
  - 5. The league slug is passed only when given.
  - 6. An unknown deck id gives the empty deck error, not a not found error, a finding.
  - 7. The prompt builder was not read, so the cap on prompts is unverified.
  - 8. A test asserts the empty deck error and that the league slug is optional.
- **Data:** a duel row with prompts from cards.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1260` to `:1282`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1260` to `:1282`
- **Baseline:** `[x]` exists, unknown deck message `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2577 Due round sweep

- **Parent / sub-features:** SOC-206
- **What it does:** One sweep closes every round whose end time has passed.
- **Rules and edge cases:**
  - 1. The sweep takes a time, defaulting to now, and reads every league row.
  - 2. A league is closed repeatedly while its current round is due, up to 104 closes.
  - 3. The cap is two years of weekly rounds, a loop guard per the comment.
  - 4. Each close returns the round number and is listed with the slug.
  - 5. The league is read again after each close.
  - 6. A league that was quiet for months catches up in one sweep, and each missed round is saved as history.
  - 7. Empty rounds give no XP, no notification and no promotion, per the comment.
  - 8. A test asserts three missed rounds give three closes and a due round in the future gives none.
- **Data:** round rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1284` to `:1313`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1284` to `:1313`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2578 Sweep failure and transactions

- **Parent / sub-features:** SOC-206
- **What it does:** Each close in a sweep is its own transaction.
- **Rules and edge cases:**
  - 1. The sweep has no outer transaction.
  - 2. If the fifth close throws, the first four stay saved.
  - 3. The error reaches the caller and the list of closes is lost, a finding.
  - 4. The next sweep resumes from the saved state because the round is still due.
  - 5. The proposal is to catch per league and return the error beside the closed list.
  - 6. Two sweeps at once on the same data could close a round twice if the due check is not guarded, unverified.
  - 7. The sweep is local and runs on a device, not on a server.
  - 8. A test asserts a throw in a middle close leaves earlier rounds saved.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1297` to `:1311`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1297` to `:1311`
- **Baseline:** `[x]` exists, error list `[ ]`, concurrency `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2579 Elo history list

- **Parent / sub-features:** SOC-202
- **What it does:** A player's Elo changes are listed newest first.
- **Rules and edge cases:**
  - 1. The inputs are a slug, a handle and a limit of fifty by default.
  - 2. An unknown slug gives an empty list.
  - 3. Rows are ordered by id, highest first.
  - 4. The limit goes through a row limit helper, not read here.
  - 5. Practice leagues have no rows, since Elo is frozen.
  - 6. The list feeds a small chart per the comment.
  - 7. Elo as a chart of a person needs the no ranking decision for any group view and may show only to the player.
  - 8. A test asserts the order and the limit.
- **Data:** none.
- **API and events:** none.
- **UI:** A private Elo sparkline.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1315` to `:1333`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1315` to `:1333`
- **Baseline:** `[x]` exists, limit helper `[ ]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2580 Player profile record

- **Parent / sub-features:** SOC-202
- **What it does:** A profile counts wins, losses and draws from completed duels.
- **Rules and edge cases:**
  - 1. An unknown slug or handle gives null.
  - 2. Completed duels where the handle is either side are read newest first.
  - 3. Wins are duels whose winner is the handle.
  - 4. Draws are duels with no winner.
  - 5. Losses are the rest.
  - 6. The record is counted from duels because the player row keeps only wins and losses, per the comment.
  - 7. The ten most recent duels are returned.
  - 8. A test asserts a draw does not count as a loss.
- **Data:** none.
- **API and events:** none.
- **UI:** A record line.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1335` to `:1383`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1335` to `:1383`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2581 Profile division rank

- **Parent / sub-features:** SOC-202
- **What it does:** The profile returns a rank number inside the player's division.
- **Rules and edge cases:**
  - 1. The division is the players of the same tier.
  - 2. They are sorted by points, then season points, then handle name.
  - 3. The rank is the position plus one, or zero if not found.
  - 4. The surface must not show this as a rank of people under the product rule, a finding.
  - 5. The proposal is to show points and season points with no rank number, or to show the rank only to the player.
  - 6. A handle sort breaks ties without meaning.
  - 7. The Elo history of fifty rows is attached.
  - 8. A test asserts the tie order and the rank of the only player is one, then records the rule decision.
- **Data:** none.
- **API and events:** none.
- **UI:** A profile with points and no rank number.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1368` to `:1393`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1368` to `:1393`
- **Baseline:** `[x]` exists, rank rule `[ ]` to settle.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
