# Database test-encoded contracts: the leagues suite

Grounded in `packages/db/tests/leagues-{integrity,division,schedule,duel-stats,headtohead,rematch,tournament-seed,transfer,achievements,digest,repo}.test.ts` (headers and imports read this session).

### DISC-490 Practice-scope integrity contract

- **What it does:** tests/leagues-integrity.test.ts (295 lines) pins what leagues are: local and friendly PRACTICE play, with the integrity properties that scope requires (a PR #130 follow-up).
- **Repo placement:** `packages/db/tests/leagues-integrity.test.ts`.
- **Rules:**
  - No ranked effects: Elo is frozen for leagues, and no Elo events are written; league play never moves a player's rating.
  - Open duels redact correct and submitted answers on every read and export surface (DISC-446 enforced suite-wide).
  - Local activity scoring derives points from real revlog and focus events through one forward-only cursor per league: never retroactive, never double-credited.
  - Scoring is explicitly not per-person verified; the suite documents the trust model instead of pretending otherwise.
  - The scope is a tested invariant: a change introducing ranked effects fails this suite.
- **Acceptance:**
  - [ ] A league duel writes zero elo_events rows.
  - [ ] Re-running scoring with the same cursor credits nothing twice.
  - [ ] An open duel read through any surface exposes no answers.
- **Baseline:** [x] Implemented: `packages/db/tests/leagues-integrity.test.ts` shipped.
- **Dependencies:** DISC-429, DISC-446, DISC-449 (elo_events append-only, unused by leagues).
- **Notes:** The practice scope is the safety story: friendly competition cannot damage the rating users care about.

### DISC-491 Division and schedule contracts

- **What it does:** tests/leagues-division.test.ts and leagues-schedule.test.ts pin round closing, point awards, and schedule cadence across divisions.
- **Repo placement:** `packages/db/tests/leagues-{division,schedule}.test.ts`.
- **Rules:**
  - `awardLeaguePoints` credits through the forward-only cursor; division tests assert standings reflect exactly the awarded points.
  - `closeLeagueRound` computes promotion and relegation through core's rules; the suite asserts the exact player movements per division.
  - Schedule tests pin the round cadence: a league created with a schedule closes rounds on that cadence, and `closeDueRounds` (DISC-447) catches up correctly.
  - Both suites build fresh temp databases per case, so schedule arithmetic never leaks between scenarios.
  - Edge cases (ties at the promotion boundary, empty rounds) are first-class cases.
- **Acceptance:**
  - [ ] The exact promoted and relegated sets match core's computation per division.
  - [ ] A league N rounds behind closes N rounds in order.
  - [ ] A tie at the boundary follows the documented tiebreak.
- **Baseline:** [x] Implemented: `packages/db/tests/leagues-{division,schedule}.test.ts` shipped.
- **Dependencies:** DISC-429, DISC-447, DISC-490.
- **Notes:** Division movement is the emotional core of leagues; getting boundaries wrong reads as unfair, so the boundaries are pinned.

### DISC-492 Duel stats, head-to-head and rematch contracts

- **What it does:** tests/leagues-duel-stats.test.ts, leagues-headtohead.test.ts, and leagues-rematch.test.ts pin duel statistics, pairwise records, and the rematch flow.
- **Repo placement:** `packages/db/tests/leagues-{duel-stats,headtohead,rematch}.test.ts`.
- **Rules:**
  - Duel stats derive from completed duels only; open and redacted duels never contribute.
  - Head-to-head records are pairwise and symmetric: A versus B and B versus A read as the same record from either side.
  - A rematch (`rematchLeagueDuel`, DISC-429 family) creates a new duel with the same players and fresh prompts; it never mutates the completed duel.
  - Stats and records update through the same repo functions the surfaces call, so the tests are surface-truth.
  - Completed-duel history is immutable for stats purposes: later rematches do not rewrite earlier outcomes.
- **Acceptance:**
  - [ ] Stats computed over a duel set equal hand-computed values.
  - [ ] Head-to-head reads identically from both players' perspectives.
  - [ ] A rematch leaves the original duel row untouched.
- **Baseline:** [x] Implemented: `packages/db/tests/leagues-{duel-stats,headtohead,rematch}.test.ts` shipped.
- **Dependencies:** DISC-429, DISC-446.
- **Notes:** Rematch-as-new-duel keeps history honest; editing the old duel would erase the record of what happened.

### DISC-493 Tournament seeding and transfer contracts

- **What it does:** tests/leagues-tournament-seed.test.ts and leagues-transfer.test.ts pin tournament bracket seeding and the transfer flow between divisions.
- **Repo placement:** `packages/db/tests/leagues-{tournament-seed,transfer}.test.ts`.
- **Rules:**
  - Seeding comes from standings at seed time (`seedLeagueTournamentFromStandings`, DISC-429); the suite asserts the bracket order matches the standings exactly.
  - Bracket outcomes record through `recordTournamentMatchResult`; the champion derives from recorded matches, never a side field.
  - The transfer flow moves players between divisions through the same round-closing machinery; transfers mid-round follow the documented rules.
  - Duel creation from decks (`createDuelFromDeck`) composes with tournaments: bracket matches use the same duel substrate as league duels.
  - Awarded points feeding seeding use core's `XP_REWARDS`-aligned constants, asserted in the repo suite.
- **Acceptance:**
  - [ ] The bracket order equals the standings order at seed time.
  - [ ] The champion equals the winner of the recorded final.
  - [ ] A transferred player's points history moves with them per the documented rule.
- **Baseline:** [x] Implemented: `packages/db/tests/leagues-{tournament-seed,transfer}.test.ts` shipped.
- **Dependencies:** DISC-429, DISC-491.
- **Notes:** Seed-at-moment is the fairness rule: later results never retroactively change a bracket.

### DISC-494 League achievements and digest contracts

- **What it does:** tests/leagues-achievements.test.ts and leagues-digest.test.ts pin league-triggered achievements and the league digest builder.
- **Repo placement:** `packages/db/tests/leagues-{achievements,digest}.test.ts`.
- **Rules:**
  - League events (points, duel wins, promotions) trigger achievements through the catalog path (DISC-477); the suite asserts which achievements fire for which events.
  - Achievements fire once: replaying or re-closing a round does not re-award.
  - `buildLeagueDigest` composes a league's recent activity into one digest structure; the suite pins its shape and contents against known histories.
  - The digest reads committed state only; an in-flight round contributes nothing until closed.
  - Both suites run the real repo functions against temp databases, so the pinned shapes are surface-truth.
- **Acceptance:**
  - [ ] Each league event fires its catalog achievement exactly once.
  - [ ] The digest for a known history matches the pinned structure.
  - [ ] An unclosed round appears nowhere in the digest.
- **Baseline:** [x] Implemented: `packages/db/tests/leagues-{achievements,digest}.test.ts` shipped.
- **Dependencies:** DISC-477, DISC-491, DISC-490.
- **Notes:** The digest is how leagues stay present without being noisy; its pinned shape keeps every host rendering the same summary.
