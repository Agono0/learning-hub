# 21.55 League repo: import rest and head to head

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 1560 to 1715 (second half of import, head to head). This resolves the open item in 21.54 about empty duel slugs: lines 1612 to 1616 skip such events without an error. Confirmed from lines 1520 to 1535 of the same file and the insert list at 1560 to 1610: the import insert does not set the league mode. The core head to head engine, `scoreDuelSide` and the tests were not read or run. Findings: import writes duel answers, points and Elo exactly as given; import checks nothing about the winner matching the answers; the head to head leader and Elo gap framing names a leader of a pair.

### SOC-2588 Import of duels and tournaments

- **Parent / sub-features:** SOC-208
- **What it does:** Duels and tournaments come in with their stored state.
- **Rules and edge cases:**
  - 1. Each duel keeps its slug, both handles, prompts, both answer sets, status, winner and times.
  - 2. A map from duel slug to the new duel id is built for the Elo events.
  - 3. Each tournament keeps its slug, title, seeds, matches, status and champion.
  - 4. The tournament created time is kept, the completed time is not set in the lines read, a finding.
  - 5. The stored winner is trusted and is not re-decided from the answers, a finding.
  - 6. The proposal is to re-run the core decide step on a complete duel and refuse a mismatch.
  - 7. All inserts are in the one transaction that began at the slug checks.
  - 8. A test asserts a duel whose winner does not match its answers is refused once the proposal is built.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1560` to `:1592`
- **Dependencies:** SOC-208
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1560` to `:1592`
- **Baseline:** `[x]` exists, winner re-check `[ ]` proposal.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2589 Import of seasons and Elo events

- **Parent / sub-features:** SOC-208
- **What it does:** Archived seasons and Elo events are restored, and orphans are skipped.
- **Rules and edge cases:**
  - 1. Each season keeps its number, champion, final table and closed time.
  - 2. An Elo event is inserted only if its duel slug was imported.
  - 3. An event with a missing or empty slug is skipped with no error, per the comment.
  - 4. The skip is silent, so the user is not told how many events were dropped, a finding.
  - 5. The proposal is to return a count of skipped events.
  - 6. Imported events keep handle, opponent, result, before, after and time.
  - 7. The league row is returned after all inserts.
  - 8. A test asserts an orphan event is skipped and the import succeeds.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1593` to `:1625`
- **Dependencies:** SOC-208
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1593` to `:1625`
- **Baseline:** `[x]` exists, skipped count `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2590 Head to head type

- **Parent / sub-features:** SOC-307
- **What it does:** A pairing summary has a record, a leader, an Elo gap and recent duels.
- **Rules and edge cases:**
  - 1. The type holds a summary from the core, a leader block, an Elo block and the last five duels.
  - 2. The leader block has the leader handle or null, an edge and an even flag.
  - 3. The Elo block has both values, the gap and which side is higher or null.
  - 4. Recent duels hold the duel slug, the winner and the completed time.
  - 5. The summary is a rivalry framing, so wording must stay friendly and not name a better person, a finding.
  - 6. The proposal is to show the record as a plain count of wins each.
  - 7. The Elo block is shown only if the league is ranked.
  - 8. A test asserts an even record gives a null leader.
- **Data:** none.
- **API and events:** none.
- **UI:** A pair record card.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1627` to `:1647`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1627` to `:1647`
- **Baseline:** `[x]` type exists, framing `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2591 Head to head lookup

- **Parent / sub-features:** SOC-307
- **What it does:** The pair record reads completed duels in either seating.
- **Rules and edge cases:**
  - 1. An unknown league or an unknown handle gives null.
  - 2. Completed duels where the pair meet in either seat are read, newest first.
  - 3. Each duel is turned into an encounter with the correct counts, total prompts and correct time for each handle.
  - 4. The encounter time falls back to the created time if the completed time is missing.
  - 5. The core engine builds the summary, the leader and the Elo gap.
  - 6. Only the five newest duels are listed.
  - 7. The same handle for both sides is not checked here, a finding.
  - 8. A test asserts the seat swap and the same handle case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1649` to `:1715`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1649` to `:1715`
- **Baseline:** `[x]` exists, same handle `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
