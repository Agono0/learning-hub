# Core test contracts: league membership fuzz, mutation args, plausibility, remote client, retention

Grounded in `packages/core/tests/{league-membership-fuzz,league-mutation-args,league-plausibility,league-remote-client,league-retention}.test.ts` (read this session).

### DISC-677 League membership fuzz contract

- **What it does:** tests/league-membership-fuzz.test.ts (187 lines) fuzz-pins membership mutations: generated join, invite, and moderation sequences keep the authority state valid.
- **Repo placement:** `packages/core/tests/league-membership-fuzz.test.ts` over `src/leagues` (the verified-mutation surface plus invite digest helpers).
- **Rules:**
  - Generated invite codes digest and verify through the same path as hand-written fixtures (DISC-676).
  - Fuzzed membership sequences preserve AuthorityStateSchema validity after every mutation.
  - Signer identity and envelope verification hold under generation.
- **Acceptance:**
  - [ ] No fuzzed sequence produces an invalid authority state.
- **Baseline:** [x] Implemented: `packages/core/tests/league-membership-fuzz.test.ts` shipped.
- **Dependencies:** DISC-676, DISC-673.
- **Notes:** The unit suite pins the rules; the fuzz suite pins that the rules compose under arbitrary ordering.

### DISC-678 League mutation args contract

- **What it does:** tests/league-mutation-args.test.ts (174 lines) pins the CLI argument parsers for league mutations: prompt specs and mutation args, with exact error strings on rejection.
- **Repo placement:** `packages/core/tests/league-mutation-args.test.ts` over `src/leagues` (`parseMutationArgs`, `parsePromptSpec`).
- **Rules:**
  - `parsePromptSpec` splits id, question, and answers on its delimiter, trims blanks, and drops empty answers (Paris plus paris from the pipe list fixture).
  - Wrong shapes reject: empty, missing segments, extra segments, blank id, blank question, and empty answer lists.
  - `parseMutationArgs` returns structured results; the err helper asserts failures carry an error string.
- **Acceptance:**
  - [ ] Every pinned malformed input rejects with an error.
- **Baseline:** [x] Implemented: `packages/core/tests/league-mutation-args.test.ts` shipped.
- **Dependencies:** DISC-677.
- **Notes:** CLI input is untrusted text; the parser's job is to make every bad shape a clean error before it becomes a mutation.

### DISC-679 League plausibility contract

- **What it does:** tests/league-plausibility.test.ts (151 lines) pins anti-cheat plausibility: per-duel flags and the league-wide report over duel runtimes.
- **Repo placement:** `packages/core/tests/league-plausibility.test.ts` over `src/leagues` (`duelPlausibilityFlags`, `leaguePlausibilityReport`, `PLAUSIBILITY_DEFAULTS`, `DuelRuntime`).
- **Rules:**
  - Answers carry promptId, answer, elapsedMs, and receivedAt; implausible timing or patterns flag per duel.
  - `duelPlausibilityFlags` evaluates one duel's runtime; `leaguePlausibilityReport` aggregates across the league.
  - PLAUSIBILITY_DEFAULTS pins the thresholds.
- **Acceptance:**
  - [ ] Pinned suspicious and clean duels flag correctly.
- **Baseline:** [x] Implemented: `packages/core/tests/league-plausibility.test.ts` shipped.
- **Dependencies:** DISC-675, PLAT-1040.
- **Notes:** Plausibility flags feed review, not automatic punishment; the thresholds are conservative by pin.

### DISC-680 League remote client contract

- **What it does:** tests/league-remote-client.test.ts (264 lines) pins the remote sync client: sequence adoption, reservation, reply outcomes, and flush behavior against a remote authority.
- **Repo placement:** `packages/core/tests/league-remote-client.test.ts` over `src/leagues` (`adoptAuthoritySeq`, `reserveSeq`, `peekSeq`, `outcomeFromReply`, plus the queue and verification surface).
- **Rules:**
  - `reserveSeq` and `peekSeq` manage outgoing sequence numbers; `adoptAuthoritySeq` fast-forwards to the authority's sequence on drift.
  - `outcomeFromReply` maps a remote reply to the local mutation outcome.
  - Flushes apply replies through the verified path; sequence drift reconciles without replay.
- **Acceptance:**
  - [ ] Sequence adoption heals a drifted client.
  - [ ] Reply outcomes map to their pinned local results.
- **Baseline:** [x] Implemented: `packages/core/tests/league-remote-client.test.ts` shipped.
- **Dependencies:** DISC-674, DISC-673.
- **Notes:** The remote client assumes the authority is source of truth for ordering; local sequence numbers are a proposal, the authority's adoption is the fact.

### DISC-681 League retention contract

- **What it does:** tests/league-retention.test.ts (123 lines) pins duel retention: completed-duel retention, expired-duel grace, the max-duels cap, and pruning.
- **Repo placement:** `packages/core/tests/league-retention.test.ts` over `src/leagues` (`COMPLETED_DUEL_RETENTION_MS`, `EXPIRED_DUEL_GRACE_MS`, `MAX_DUELS`, `pruneDuels`, `DuelRuntime`).
- **Rules:**
  - Fixtures anchor at a fixed NOW (2026-03-20) so age math is deterministic.
  - Completed duels prune after COMPLETED_DUEL_RETENTION_MS; expired open duels get EXPIRED_DUEL_GRACE_MS before pruning.
  - The duel store caps at MAX_DUELS; `pruneDuels` removes exactly the overdue set.
- **Acceptance:**
  - [ ] Pruning respects both the retention window and the grace window.
- **Baseline:** [x] Implemented: `packages/core/tests/league-retention.test.ts` shipped.
- **Dependencies:** DISC-676, DISC-461.
- **Notes:** Retention bounds the sync payload; grace keeps a just-expired duel visible long enough for both players to see the outcome.
