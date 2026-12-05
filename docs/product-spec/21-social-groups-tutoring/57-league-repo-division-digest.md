# 21.57 League repo: division detail and digest

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 1910 to 2132 (division detail body and the league digest, the end of the file). The core division standings function and the tests were not read or run. Findings: the digest has no per week cap on duel rows and reads all duels and Elo events then filters in memory; the Elo movers list is sorted from biggest gain to biggest loss, a ranking of people; the digest window is seven days by the clock at call time; open duels are counted as those with no completed time.

### SOC-2598 Division detail standings

- **Parent / sub-features:** SOC-206
- **What it does:** A division page lists its members with points and Elo.
- **Rules and edge cases:**
  - 1. An unknown league gives null.
  - 2. Standings come from the core division list for the tier.
  - 3. Each row holds handle, points, season points and Elo, with 1000 if the Elo is missing.
  - 4. The members set is the handles in the standings.
  - 5. The core order is by points, and tie rules were not read.
  - 6. Elo of everyone is shown, so the group view needs the no ranking decision, a finding.
  - 7. The call reads only.
  - 8. A test asserts the Elo fallback and the member set.
- **Data:** none.
- **API and events:** none.
- **UI:** A division table.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1910` to `:1930`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1910` to `:1930`
- **Baseline:** `[x]` exists, Elo display `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2599 Division round history and movements

- **Parent / sub-features:** SOC-206
- **What it does:** Closed rounds are walked to list winners and moves in and out of one tier.
- **Rules and edge cases:**
  - 1. Rounds are read newest first.
  - 2. A winner entry is added where the round winner's tier is this tier.
  - 3. A promotion adds promoted in when it goes to this tier and promoted out when it leaves it.
  - 4. A relegation adds relegated in or relegated out in the same way.
  - 5. A move from this tier to itself is not possible by the rules, unverified.
  - 6. Each entry has the round and the handle.
  - 7. The history grows with every round, with no cap, a finding for long running leagues.
  - 8. A test asserts a promotion from silver to gold shows promoted out for silver and promoted in for gold.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1931` to `:1958`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1931` to `:1958`
- **Baseline:** `[x]` exists, cap `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2600 Division internal duels

- **Parent / sub-features:** SOC-307
- **What it does:** The duel list shows duels where both players are current members of the tier.
- **Rules and edge cases:**
  - 1. All league duels are read newest first.
  - 2. A duel is kept only if both handles are current members.
  - 3. A duel from before a promotion is hidden if one player has since moved, a finding.
  - 4. Each row has the slug, both handles, the status and the winner.
  - 5. The filter is in memory.
  - 6. The list has no cap.
  - 7. The status may be open or complete.
  - 8. A test asserts a duel with a promoted player disappears from the list and records the choice.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1960` to `:1977`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1960` to `:1977`
- **Baseline:** `[x]` exists, moved players `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2601 Digest shape

- **Parent / sub-features:** SOC-206
- **What it does:** A digest is a weekly recap built only from stored rows.
- **Rules and edge cases:**
  - 1. It holds slug, title, generated time, player count and rounds closed.
  - 2. It holds the non empty divisions with handle, season points, rounds won and Elo.
  - 3. It holds the last closed round with winners, promotions and relegations, or null.
  - 4. It holds the duel counts and the five newest completed duels.
  - 5. It holds Elo movers and new achievements for the last seven days.
  - 6. The comment says it is cheap to regenerate and safe to poll.
  - 7. The digest names handles throughout, so a share needs the share rules.
  - 8. A test asserts an empty league gives empty divisions and null last round.
- **Data:** none.
- **API and events:** none.
- **UI:** A weekly recap card.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1979` to `:2028`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1979` to `:2028`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2602 Digest duel counts

- **Parent / sub-features:** SOC-307
- **What it does:** Open and completed duels are counted from the completed time.
- **Rules and edge cases:**
  - 1. All duels of the league are read newest first.
  - 2. A duel with a completed time is completed.
  - 3. Every other duel is open.
  - 4. Open is total minus completed.
  - 5. The five newest completed duels are listed.
  - 6. The count of open duels includes old abandoned duels with no expiry, a finding.
  - 7. The proposal is an age cutoff shown as stale.
  - 8. A test asserts the counts and the five item cap.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:2084` to `:2098`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:2084` to `:2098`
- **Baseline:** `[x]` exists, stale rule `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2603 Digest Elo movers and new badges

- **Parent / sub-features:** SOC-202
- **What it does:** The movers and badges cover the last seven days only.
- **Rules and edge cases:**
  - 1. The window is seven days back from the clock at call time.
  - 2. Elo events after the cutoff are summed per handle as after minus before, with a count of duels.
  - 3. Players with a zero change are dropped.
  - 4. The list is sorted from the biggest gain to the biggest loss.
  - 5. That order is a ranking of people, so the surface needs the no ranking decision, a finding.
  - 6. Badges earned after the cutoff are listed with the handle and the badge id.
  - 7. The window uses the stored text times, compared as strings, which works for the ISO form.
  - 8. A test asserts a zero delta is dropped and an event just before the cutoff is excluded.
- **Data:** none.
- **API and events:** none.
- **UI:** A movers list without rank numbers.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:2100` to `:2132`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:2100` to `:2132`
- **Baseline:** `[x]` exists, ranking rule `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
