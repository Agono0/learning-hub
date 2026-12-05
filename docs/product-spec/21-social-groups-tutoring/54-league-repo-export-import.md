# 21.54 League repo: export and import

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 1398 to 1560 (league export and the first half of league import). The transfer envelope builder and parser, the second half of import (duels, tournaments, seasons, Elo events) and the tests were not read or run. Findings: neither the export payload nor the import insert carries the league mode field in the lines read, so an imported practice league may lose its mode, unverified until the core payload is read; open tournaments are exported with their matches while open duels are not; Elo events whose duel was not exported get an empty duel slug.

### SOC-2582 League export contents

- **Parent / sub-features:** SOC-208
- **What it does:** An export gathers one league's full state into a checksummed envelope.
- **Rules and edge cases:**
  - 1. An unknown slug returns null.
  - 2. The envelope holds the league, players, rounds, completed duels, tournaments, seasons and Elo events.
  - 3. Players carry handle, tier, points, season points, rounds won, duels won and lost, Elo and joined time.
  - 4. Rounds are listed newest first and seasons newest first.
  - 5. The core transfer builder adds the checksum and was not read.
  - 6. The export reads only.
  - 7. Every handle in the file is free text, so the file must be shown to the owner before it is shared, a finding for the share rules.
  - 8. A test asserts a round trip of a league with two players keeps the points.
- **Data:** a transfer envelope v1.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1398` to `:1490`
- **Dependencies:** SOC-208
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1398` to `:1490`
- **Baseline:** `[x]` exists, builder not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2583 Open duels never travel

- **Parent / sub-features:** SOC-208
- **What it does:** Only completed duels are exported.
- **Rules and edge cases:**
  - 1. Open duels are filtered out after reading.
  - 2. The comment says open prompts carry the correct answers and both sides' answers.
  - 3. An open duel is device local state, per the comment.
  - 4. Completed duels export in full for review.
  - 5. A completed duel's answers are in the file, so the file shows what each side answered, a finding to state to the group.
  - 6. A rematch source is only possible if its duel was complete.
  - 7. Open tournaments are exported with their matches, which may name duel ids of open duels, a finding.
  - 8. A test asserts an open duel is not in the envelope.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1411` to `:1420`
- **Dependencies:** SOC-208
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1411` to `:1420`
- **Baseline:** `[x]` exists, tournament link `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2584 Elo events in an export

- **Parent / sub-features:** SOC-208
- **What it does:** Each Elo event is exported with the slug of its duel.
- **Rules and edge cases:**
  - 1. The map goes from duel id to duel slug over the exported duels.
  - 2. An event whose duel was not exported gets an empty slug, a finding.
  - 3. Each event holds handle, opponent, result, before, after and time.
  - 4. Practice leagues have no events.
  - 5. The import must map the slug back to a new duel id.
  - 6. An empty slug cannot be mapped, and how the import handles it was not read.
  - 7. Elo is shown only to its owner in the first release, a proposal.
  - 8. A test asserts an event for an open duel gets an empty slug and that import handles it.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1431` to `:1446`
- **Dependencies:** SOC-208
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1431` to `:1446`
- **Baseline:** `[x]` exists, empty slug `[~]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2585 Import as a new league

- **Parent / sub-features:** SOC-208
- **What it does:** An import creates a new league and never overwrites.
- **Rules and edge cases:**
  - 1. The input is a raw string or an object and is parsed and checked by the core parser.
  - 2. The league slug must be free or the call throws league already exists.
  - 3. Every duel slug and every tournament slug must be free or the call throws a message naming it.
  - 4. The checks and all inserts run in one transaction, so a bad file saves nothing.
  - 5. The league row keeps title, season values, slots and scoring.
  - 6. Players, rounds, duels, tournaments, seasons and events are inserted under the new league id.
  - 7. The returned value is the new league row.
  - 8. A test asserts a taken duel slug rejects the whole import.
- **Data:** new league and child rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1491` to `:1560`
- **Dependencies:** SOC-208
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1491` to `:1560`
- **Baseline:** `[x]` exists, second half not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2586 Import and the league mode

- **Parent / sub-features:** SOC-208
- **What it does:** The league mode must survive an export and import.
- **Rules and edge cases:**
  - 1. The league insert in the lines read sets slug, title, season start, round length, season length, round, season, slots and scoring.
  - 2. It does not set the mode field in these lines.
  - 3. The practice and ranked modes decide whether Elo moves, per an earlier entry.
  - 4. If the mode is lost a practice league could come back as the default mode, unverified.
  - 5. The proposal is to carry the mode in the payload and to check it on import.
  - 6. The core payload type was not read, so the mode may be inside the scoring block.
  - 7. The group must be told which mode the imported league has.
  - 8. A test asserts a practice league stays practice after a round trip.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1518` to `:1534`
- **Dependencies:** SOC-208
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1518` to `:1534`
- **Baseline:** `[ ]` unverified, check the payload type.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2587 Import of hand edited files

- **Parent / sub-features:** SOC-208
- **What it does:** An imported file is data from outside and must not be trusted.
- **Rules and edge cases:**
  - 1. The checksum and shape are checked by the parser, not read in this pass.
  - 2. A file can carry any handle, Elo and points, so the numbers are not proof of play.
  - 3. The import writes Elo and points exactly as given, a finding.
  - 4. The league created from a file must be labelled imported on screen.
  - 5. Imported leagues must not count for rewards or badges outside the league.
  - 6. The slug rules prevent overwriting existing data.
  - 7. Size limits on the file were not read, unverified.
  - 8. A test asserts a file with a bad checksum is refused and a file with huge points is labelled.
- **Data:** none.
- **API and events:** none.
- **UI:** An imported label.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1497` to `:1560`
- **Dependencies:** SOC-208
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1497` to `:1560`
- **Baseline:** `[~]` label `[ ]`, size limit `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
