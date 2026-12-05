# Core test contracts: league signed retention, roster lines, signed surface, transfer, core leagues

Grounded in `packages/core/tests/{league-retention-signed,league-roster-lines,league-signed,league-transfer,leagues}.test.ts` (read this session).

### DISC-682 League retention-signed contract

- **What it does:** tests/league-retention-signed.test.ts (183 lines) pins retention for signed leagues: completed-duel retention and the open-duels-per-member cap under the verified-mutation path.
- **Repo placement:** `packages/core/tests/league-retention-signed.test.ts` over `src/leagues` (`COMPLETED_DUEL_RETENTION_MS`, `MAX_OPEN_DUELS_PER_MEMBER`, plus the full sign-verify-apply stack).
- **Rules:**
  - Completed-duel retention holds even when every mutation arrives signed.
  - A member holds at most MAX_OPEN_DUELS_PER_MEMBER open duels; the cap applies through verified mutations.
  - The signer and WebCrypto verifier pin identity across the retention lifecycle.
- **Acceptance:**
  - [ ] The per-member open-duel cap rejects the mutation that would exceed it.
- **Baseline:** [x] Implemented: `packages/core/tests/league-retention-signed.test.ts` shipped.
- **Dependencies:** DISC-681, DISC-673.
- **Notes:** Signed retention proves caps are a mutation-level rule, not a UI nicety that a crafted mutation could skip.

### DISC-683 League roster lines contract

- **What it does:** tests/league-roster-lines.test.ts (73 lines) pins roster line rendering: the remote-roster summary descriptor over a RemoteRoster fixture.
- **Repo placement:** `packages/core/tests/league-roster-lines.test.ts` over `src/leagues/remote-roster` (`describeRosterLines`, `MAX_ROSTER_ROWS`, `RemoteRoster`).
- **Rules:**
  - A RemoteRoster carries title, round, members, blocked count, moderation, live invites, hidden count, and the inviteOnly flag.
  - `describeRosterLines` turns it into display lines; MAX_ROSTER_ROWS bounds rendering.
  - An empty roster renders correctly (the base fixture has no members).
- **Acceptance:**
  - [ ] The empty-roster fixture produces its pinned lines.
- **Baseline:** [x] Implemented: `packages/core/tests/league-roster-lines.test.ts` shipped.
- **Dependencies:** DISC-675.
- **Notes:** Rendering lives in core so the web panel and any future client show the same roster summary from the same data.

### DISC-684 League signed surface contract

- **What it does:** tests/league-signed.test.ts (589 lines) pins the signed-league core: envelope verification, nonce lifecycle, clock skew, rate limiting, and state schema round-trips.
- **Repo placement:** `packages/core/tests/league-signed.test.ts` over `src/leagues` (`AuthorityStateSchema`, `MAX_CLOCK_SKEW_MS`, `NONCE_RETENTION_MS`, `RATE_LIMIT`, `RATE_WINDOW_MS`, `pruneNonces`, plus the sign-verify-apply stack).
- **Rules:**
  - Envelopes verify against the signer's public key before any apply; signature, payload, and signer all check.
  - Nonces dedupe replays and prune after NONCE_RETENTION_MS via `pruneNonces`.
  - Timestamps outside MAX_CLOCK_SKEW_MS reject.
  - RATE_LIMIT within RATE_WINDOW_MS bounds mutations per signer.
  - AuthorityStateSchema round-trips a live state.
- **Acceptance:**
  - [ ] Replay of a used nonce rejects.
  - [ ] Skewed and over-rate mutations reject with their pinned outcomes.
- **Baseline:** [x] Implemented: `packages/core/tests/league-signed.test.ts` shipped.
- **Dependencies:** DISC-673, DISC-677.
- **Notes:** This is the largest league suite: nonces, skew, and rate limits are the three defenses a remote adversary probes first.

### DISC-685 League transfer contract

- **What it does:** tests/league-transfer.test.ts (102 lines) pins the league transfer format: serialization, parse, schema tagging, and round-trip over a full league payload.
- **Repo placement:** `packages/core/tests/league-transfer.test.ts` over `src/leagues/index.js` (`createLeagueTransfer`, `parseLeagueTransfer`, `LEAGUE_TRANSFER_SCHEMA`).
- **Rules:**
  - A transfer wraps the league payload with schema 'lh-leagues/v1' (id, title, seasonStart, roundLengthDays, seasonLengthRounds, currentRound, season, players).
  - `createLeagueTransfer` builds it; `parseLeagueTransfer` validates and returns it; round-trip is lossless.
  - Wrong schema or shape rejects.
- **Acceptance:**
  - [ ] The pinned payload round-trips through create and parse.
- **Baseline:** [x] Implemented: `packages/core/tests/league-transfer.test.ts` shipped.
- **Dependencies:** DISC-681, DISC-593.
- **Notes:** The transfer format is how leagues move between devices; the version tag is what lets the format evolve without breaking old files.

### DISC-686 Core leagues engine contract

- **What it does:** tests/leagues.test.ts (353 lines) pins the core leagues engine: league creation, joining, points, duels with Elo, round and season lifecycle, matches, tournaments, and leader computation.
- **Repo placement:** `packages/core/tests/leagues.test.ts` over `src/leagues` (`createLeague`, `joinLeague`, `awardPoints`, `buildDuelPromptsFromCards`, `closeRound`, `closeSeason`, `createTournament`, `decideDuel`, `duelEloUpdate`, `isRoundDue`, `isSeasonComplete`, `roundEndsAt`, `isDuelComplete`, `leagueLeader`, `openMatches`, `recordMatchResult`).
- **Rules:**
  - `duelEloUpdate` pins the Elo math; `decideDuel` and `isDuelComplete` pin duel outcomes.
  - `isRoundDue` and `roundEndsAt` pin round timing; `closeRound` and `isSeasonComplete` / `closeSeason` pin the season lifecycle.
  - `leagueLeader` ranks by the pinned ordering; `awardPoints` applies the point rules.
  - Tournaments create and record match results through the same verified surface.
- **Acceptance:**
  - [ ] Elo updates match the pinned values.
  - [ ] Round and season transitions fire at their pinned times.
- **Baseline:** [x] Implemented: `packages/core/tests/leagues.test.ts` shipped.
- **Dependencies:** DISC-651, DISC-672.
- **Notes:** Everything else in the league family hardens this engine: fuzz, signed, retention, and plausibility all assume these core rules hold.
