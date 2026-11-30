# 21.49 League repo: duels

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 616 to 800 (season and round lists, duel create, rematch, lookup, list and the start of answer submission). Lines 800 onward (the rest of the decide step, Elo and points) were not read in this pass. The core `decideDuel` and `isDuelComplete` and the tests were not read or run. Findings: the duel list reads every duel then filters in memory; answer submission does not check that a side was already submitted, so a side can overwrite its answers until the other side arrives; elapsed time is client supplied.

### SOC-2553 Season and round history lists

- **Parent / sub-features:** SOC-206
- **What it does:** Past seasons and rounds are read newest first.
- **Rules and edge cases:**
  - 1. Both lists take a league slug.
  - 2. An unknown slug gives an empty list and not an error.
  - 3. Seasons are ordered by season number, highest first.
  - 4. Rounds are ordered by round number, highest first.
  - 5. The lists read only, with no side effects.
  - 6. Rows hold the archived tables and the promotion and relegation lists as JSON.
  - 7. Screens show history as numbers and must not rank people.
  - 8. A test asserts the order and the empty case.
- **Data:** none.
- **API and events:** none.
- **UI:** A history list.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:616` to `:640`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:616` to `:640`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2554 Duel creation

- **Parent / sub-features:** SOC-307
- **What it does:** A duel is two different handles and at least one prompt.
- **Rules and edge cases:**
  - 1. The two handles must differ or the call throws.
  - 2. At least one prompt is needed or the call throws.
  - 3. Each prompt has an id, a question and a list of accepted answers.
  - 4. A league slug is optional, and an unknown league slug throws league not found.
  - 5. A duel without a league is stored with no league id.
  - 6. The duel slug is chosen by the caller and a duplicate is expected to fail at insert, message not read.
  - 7. The new duel is open with no answers.
  - 8. A test asserts the same handle on both sides throws.
- **Data:** a duel row.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:641` to `:674`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:641` to `:674`
- **Baseline:** `[x]` exists, duplicate slug message `[ ]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2555 Duel rematch

- **Parent / sub-features:** SOC-307
- **What it does:** A rematch reuses the prompts and swaps seats.
- **Rules and edge cases:**
  - 1. The source duel must exist and be complete.
  - 2. The new slug must be free or the call throws.
  - 3. The new duel keeps the league and the prompts, so scores stay comparable.
  - 4. Player A and player B swap places.
  - 5. The new duel starts open with no answers.
  - 6. An open duel cannot be rematched.
  - 7. A rematch can be created many times from one source, a finding to decide on.
  - 8. A test asserts the swap and the same prompt ids.
- **Data:** a new duel row.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:676` to `:706`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:676` to `:706`
- **Baseline:** `[x]` exists, repeat rule `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2556 Duel lookup and list

- **Parent / sub-features:** SOC-307
- **What it does:** Duels are found by slug and listed with optional league and status filters.
- **Rules and edge cases:**
  - 1. Lookup by slug returns the row or null.
  - 2. The list reads every duel ordered by creation time, newest first, then filters in memory.
  - 3. The filters are an optional league slug and an optional status of open or complete.
  - 4. An unknown league slug gives an empty list.
  - 5. The full read grows with history, a finding, and a database filter is the proposal.
  - 6. No page size is applied.
  - 7. The list is local only.
  - 8. A test asserts both filters and the empty league case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:708` to `:741`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:708` to `:741`
- **Baseline:** `[x]` exists, in memory filter `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2557 Answer submission checks

- **Parent / sub-features:** SOC-307
- **What it does:** A side's answers are checked before they are saved.
- **Rules and edge cases:**
  - 1. The duel must exist or the call throws duel not found.
  - 2. A complete duel throws duel already complete.
  - 3. Every answer's prompt id must be one of the duel's prompts or the call throws unknown prompt.
  - 4. Side A or side B decides which answers column is set.
  - 5. Missing prompts are not rejected here, so partial answers can be saved, a finding.
  - 6. A side that submitted twice overwrites its first answers until the other side arrives, a finding.
  - 7. The elapsed time per answer is client supplied and is not checked, so it is self reported.
  - 8. A test asserts an unknown prompt id throws and a repeat submit replaces the answers.
- **Data:** none.
- **API and events:** none.
- **UI:** A duel answer form.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:731` to `:772`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:731` to `:772`
- **Baseline:** `[x]` exists, overwrite `[~]`, partial answers `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2558 Duel decision step

- **Parent / sub-features:** SOC-202
- **What it does:** When both sides are in, the duel is decided and stored in the same transaction.
- **Rules and edge cases:**
  - 1. The check for both sides comes from the core, and until then only one answers column is saved with decided false.
  - 2. When both are in, the core decides the winner and loser.
  - 3. The row is set to complete with the winner, both answer sets and a completed time.
  - 4. The completed time is the clock at the moment of the call.
  - 5. A draw gives a null winner.
  - 6. The return value has the duel, a decided flag and the winner.
  - 7. League effects follow in the same transaction and need both players to be members.
  - 8. A test asserts the first submit gives decided false and the second gives decided true.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:773` to `:800`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:773` to `:800`
- **Baseline:** `[x]` exists, league effects not read in this pass.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
