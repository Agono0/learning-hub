# Core test contracts: league achievements, authority fuzz, flush fuzz, head-to-head, membership

Grounded in `packages/core/tests/{league-achievements,league-authority-fuzz,league-flush-fuzz,league-headtohead,league-membership}.test.ts` (read this session).

### DISC-672 League achievements contract

- **What it does:** tests/league-achievements.test.ts (78 lines) pins league achievements: the catalog, evaluation over a context, newly-earned detection, and lookup by id.
- **Repo placement:** `packages/core/tests/league-achievements.test.ts` over `src/leagues/index.js` (`LEAGUE_ACHIEVEMENTS`, `evaluateLeagueAchievements`, `newlyEarnedAchievements`, `getLeagueAchievement`).
- **Rules:**
  - The achievement context carries tier, points, seasonPoints, roundsWon, duelsWon, duelsLost, and elo (bronze 1000-elo baseline fixture).
  - `evaluateLeagueAchievements` maps a context to earned achievements; `newlyEarnedAchievements` returns only the delta between evaluations.
  - `getLeagueAchievement` retrieves by id.
- **Acceptance:**
  - [ ] Newly-earned returns only achievements not previously earned.
- **Baseline:** [x] Implemented: `packages/core/tests/league-achievements.test.ts` shipped.
- **Dependencies:** PLAT-1040, DISC-651.
- **Notes:** Delta detection is what stops a season point gain from re-announcing last week's achievement.

### DISC-673 League authority fuzz contract

- **What it does:** tests/league-authority-fuzz.test.ts (181 lines) fuzz-pins the league authority state: envelope verification, signer identity, and verified mutation application against generated mutations.
- **Repo placement:** `packages/core/tests/league-authority-fuzz.test.ts` over `src/leagues` (`createAuthorityState`, `applyVerifiedMutation`, `verifyLeagueEnvelope`, `generateLeagueSigner`, `signLeagueMutation`, `signerIdFromPubKey`, `webCryptoVerifier`, AuthorityStateSchema).
- **Rules:**
  - Every applied mutation passes `verifyLeagueEnvelope` first; unverified mutations never touch state.
  - `signerIdFromPubKey` derives the stable signer identity; the WebCrypto verifier pins the crypto seam.
  - Fuzzed mutations keep AuthorityStateSchema valid after every apply.
  - `ledgerOf` reconstructs the mutation ledger from the state.
- **Acceptance:**
  - [ ] Schema validity survives every fuzzed mutation sequence.
- **Baseline:** [x] Implemented: `packages/core/tests/league-authority-fuzz.test.ts` shipped.
- **Dependencies:** DISC-657, DISC-449.
- **Notes:** Verify-then-apply is the league's whole trust model; the fuzz suite exists to catch any mutation path that skips verification.

### DISC-674 League flush fuzz contract

- **What it does:** tests/league-flush-fuzz.test.ts (171 lines) fuzz-pins the sync queue: enqueue, flush against generated replies, sequence tracking, and queue summaries.
- **Repo placement:** `packages/core/tests/league-flush-fuzz.test.ts` over `src/leagues` (`createSyncQueue`, `enqueue`, `flushQueue`, `createSeqTracker`, `summarizeQueue`, FlushDeps).
- **Rules:**
  - Enqueued mutations flush through the FlushDeps seam; outcomes apply only after verification.
  - `createSeqTracker` tracks sequence numbers across flushes.
  - `summarizeQueue` reports pending, sent, and failed states accurately after fuzzed sequences.
  - The authority state stays schema-valid across fuzzed flush orders.
- **Acceptance:**
  - [ ] Queue summaries match ground truth after randomized flush interleavings.
- **Baseline:** [x] Implemented: `packages/core/tests/league-flush-fuzz.test.ts` shipped.
- **Dependencies:** DISC-673, LSYN-001.
- **Notes:** Flush ordering is where sync bugs hide; fuzzing the interleaving covers what example tests miss.

### DISC-675 League head-to-head contract

- **What it does:** tests/league-headtohead.test.ts (94 lines) pins head-to-head records: summarization, leader detection, and Elo gap over duel encounters.
- **Repo placement:** `packages/core/tests/league-headtohead.test.ts` over `src/leagues/index.js` (`summarizeHeadToHead`, `headToHeadLeader`, `headToHeadEloGap`, `HeadToHeadEncounter`).
- **Rules:**
  - An encounter records duelId, winner (nullable for draws), per-side correct counts, and completedAt.
  - `summarizeHeadToHead` aggregates a pair's history; `headToHeadLeader` names the leader; `headToHeadEloGap` computes the gap.
  - Draws (null winner) count correctly in the summary.
- **Acceptance:**
  - [ ] Summaries handle wins, losses, and draws on pinned encounters.
- **Baseline:** [x] Implemented: `packages/core/tests/league-headtohead.test.ts` shipped.
- **Dependencies:** DISC-672, DISC-651.
- **Cross-references:** Test-side pair of DISC-1321 (canonical implementation entry, spelling variant).
- **Notes:** Head-to-head is the rivalry view: same two players, full history, independent of the league table.

### DISC-676 League membership contract

- **What it does:** tests/league-membership.test.ts (797 lines) pins league membership: invite codes with TTL and caps, tombstones, block lists, the moderation log, and the full verified-mutation surface.
- **Repo placement:** `packages/core/tests/league-membership.test.ts` over `src/leagues` and `src/leagues/invites` (`MAX_BLOCKED`, `MAX_MOD_LOG`, `INVITE_MAX_TTL_MS`, `MAX_ACTIVE_INVITES_PER_MEMBER`, `INVITE_TOMBSTONE_MS`, `digestInviteCode`, `generateInviteCode`, `isInviteDigest`).
- **Rules:**
  - Invite codes generate, digest (only digests are stored and compared via isInviteDigest), and expire at INVITE_MAX_TTL_MS; each member holds at most MAX_ACTIVE_INVITES_PER_MEMBER live invites.
  - Revoked invites tombstone for INVITE_TOMBSTONE_MS before cleanup.
  - The block list caps at MAX_BLOCKED; the moderation log caps at MAX_MOD_LOG.
  - Every membership mutation applies only through the verified-envelope path.
- **Acceptance:**
  - [ ] TTL, per-member cap, and tombstone windows hold on pinned times.
  - [ ] Caps enforce on both block list and mod log.
- **Baseline:** [x] Implemented: `packages/core/tests/league-membership.test.ts` shipped.
- **Dependencies:** DISC-673, DISC-461.
- **Notes:** Codes are digested, never stored raw: a leaked league database leaks no usable invite codes.
