# Db test contracts: elaborative interrogation, interference, exposure

Grounded in `packages/db/tests/{elaborative-interrogation-repo,elaborative-interrogation-sync,interference-repo,interference-sync,exposure-repo}.test.ts` (read this session).

### DISC-505 Elaborative interrogation repository contract

- **What it does:** tests/elaborative-interrogation-repo.test.ts (130 lines) pins the EI fact bank: bounded active facts, idempotent adds, queue, and attempt recording.
- **Repo placement:** `packages/db/tests/elaborative-interrogation-repo.test.ts` over `src/repos/elaborative-interrogation.ts`.
- **Rules:**
  - The active fact bank is capped at `EI_MAX_ACTIVE_FACTS`; exceeding it raises `EiBankFullError`, a typed error the UI maps to a prompt to archive.
  - `addEiFactIfNew` is idempotent: re-adding an existing fact does not duplicate it.
  - Archiving (`archiveEiFact`) removes a fact from the active bank while keeping `eiFacts`, `eiFactStates`, and `eiAttempts` history intact.
  - `getEiQueue` returns the due elaboration queue; `listEiAttempts` returns recorded attempts for review.
- **Acceptance:**
  - [ ] The bank-full error fires exactly at the cap.
  - [ ] A duplicate add via `addEiFactIfNew` is a no-op.
  - [ ] An archived fact leaves the queue but keeps its attempts.
- **Baseline:** [x] Implemented: `packages/db/tests/elaborative-interrogation-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-454.
- **Cross-references:** Test-side pair of DISC-1162 (canonical implementation entry).
- **Notes:** The bank cap keeps the elaboration habit focused; unlimited banks rot into noise.

### DISC-506 Elaborative interrogation sync round trip

- **What it does:** tests/elaborative-interrogation-sync.test.ts (137 lines) pins the two-device backup/merge round trip for the EI tables.
- **Repo placement:** `packages/db/tests/elaborative-interrogation-sync.test.ts` over `src/backup.ts` and `src/sync.ts`.
- **Rules:**
  - Same two-device in-memory harness as the other cognitive sync suites (`createDeviceDb`, `backupAll`, `mergeBackup`).
  - Facts, fact states, and attempts merge across devices without duplication on repeated merges.
  - Deletion tombstones propagate; merged state converges to the same rows on both devices.
  - Merge conflicts resolve deterministically (DISC-449 doctrine), so device order does not change the outcome.
- **Acceptance:**
  - [ ] An EI fact created on device A queues on device B after merge.
  - [ ] Attempts recorded on both devices union without loss.
  - [ ] Double-merge is a no-op.
- **Baseline:** [x] Implemented: `packages/db/tests/elaborative-interrogation-sync.test.ts` shipped.
- **Dependencies:** DISC-505, DISC-461, DISC-449.
- **Notes:** Cognitive sync suites each pin their own tables; the harness is shared so harness fixes propagate.

### DISC-507 Interference repository contract

- **What it does:** tests/interference-repo.test.ts (240 lines) pins the interference-pair drill repository: pair management, daily drill caps, and typed errors.
- **Repo placement:** `packages/db/tests/interference-repo.test.ts` over `src/repos/interference.ts`.
- **Rules:**
  - Interference pairs link confusable cards; `getPairDrill` returns the drill for a pair.
  - Caps are enforced with typed errors: `INF_MAX_DECISIONS` on stored decisions and `INF_MAX_DRILL_PER_DAY` on daily drills; breaches raise `InterferenceLimitError`, bad input raises `InterferenceValidationError`.
  - `listDrillSummaries` returns per-pair drill summaries for the UI; `interferenceDrills` and `interferencePairs` are the underlying tables.
  - The daily cap is per day, so the count resets with the day boundary rather than a rolling window.
- **Acceptance:**
  - [ ] The drill-per-day cap fires at exactly `INF_MAX_DRILL_PER_DAY`.
  - [ ] A decision over `INF_MAX_DECISIONS` raises the limit error.
  - [ ] Summaries reflect recorded drills.
- **Baseline:** [x] Implemented: `packages/db/tests/interference-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-454.
- **Cross-references:** Test-side pair of PLAT-1679 (canonical implementation entry).
- **Notes:** Interference drills target confusable pairs specifically; the caps keep the drill load bounded inside the daily review budget.

### DISC-508 Interference sync round trip

- **What it does:** tests/interference-sync.test.ts (165 lines) pins the two-device backup/merge round trip for the interference tables.
- **Repo placement:** `packages/db/tests/interference-sync.test.ts` over `src/backup.ts` and `src/sync.ts`.
- **Rules:**
  - Pairs, drills, and decisions merge across devices; repeated merges are idempotent.
  - Per-day drill counts converge after merge rather than double-counting.
  - Tombstones propagate so deleted pairs stay deleted.
  - The suite asserts the merge output row sets are identical on both devices (convergence, not just delivery).
- **Acceptance:**
  - [ ] A pair drilled on device A shows its drills on device B after merge.
  - [ ] Merged daily counts match the true union of drills.
  - [ ] A deleted pair does not resurrect.
- **Baseline:** [x] Implemented: `packages/db/tests/interference-sync.test.ts` shipped.
- **Dependencies:** DISC-507, DISC-461, DISC-449.
- **Notes:** Count convergence matters here because the daily cap reads the merged count; a double-counted merge would block legitimate drills.

### DISC-509 Exposure repository contract

- **What it does:** tests/exposure-repo.test.ts (141 lines) pins the word-exposure repository: recording exposures, the known-token set, and per-word summaries.
- **Repo placement:** `packages/db/tests/exposure-repo.test.ts` over `src/repos/exposure.ts`.
- **Rules:**
  - `recordExposure` and `recordExposureBatch` write exposure events; the batch path exists for ingest-time bulk recording and must match single-record semantics.
  - `getKnownTokensSet` returns the set of tokens the learner has been exposed to, used by reading surfaces to grade text difficulty.
  - `getWordExposureSummaries` returns per-word exposure counts and recency for review surfacing.
  - `findCardFronts` links exposure tokens back to card fronts, so known words trace to the cards that taught them.
  - `exposureEvents` is the raw table; summaries are derived, never stored counters that can drift.
- **Acceptance:**
  - [ ] A batch of exposures equals the same exposures recorded singly.
  - [ ] The known-token set grows with recorded exposures.
  - [ ] Summaries reflect the raw events exactly.
- **Baseline:** [x] Implemented: `packages/db/tests/exposure-repo.test.ts` shipped.
- **Dependencies:** DISC-460; reading surfaces (PLAT lanes) consume the token set.
- **Notes:** Derived-over-stored is the anti-drift doctrine; exposure counts are cheap to recompute and expensive to repair.
