# Platform: core engines B (canonical knowledge spaces, correction crucible, CAT engine, league signed schemas, bounded JSON)

Grounded in `packages/core/src/{knowledge-space/canonical-spaces.ts,metacognition/correction-crucible.ts,practice/cat-engine.ts,leagues/signed-schemas.ts}` and `apps/web/src/server/handlers/backup/bounded-json.ts` (read this session).

### PLAT-1451 Canonical knowledge spaces contract

- **What it does:** canonical-spaces.ts (384 lines) provides calibrated benchmark knowledge spaces for practice, assessment, and research.
- **Repo placement:** `packages/core/src/knowledge-space/canonical-spaces.ts`.
- **Rules:**
  - Ships four calibrated spaces: elementary algebra and polynomial functions; data structures and graph algorithms; neurobiology of synaptic plasticity and long-term potentiation; distributed systems and high-availability architecture.
  - Spaces build through `buildQuasiOrdinalKnowledgeSpace` over the `KSTItem`, `KnowledgeStructure`, and `SurmiseRelation` types.
- **Acceptance:**
  - [ ] Each of the four spaces builds with its surmise relations.
- **Baseline:** [x] Implemented: `packages/core/src/knowledge-space/canonical-spaces.ts` shipped.
- **Dependencies:** knowledge-space types and surmise builder.
- **Cross-references:** PLAT-1835 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Calibrated content, not user data.

### PLAT-1452 Correction crucible contract

- **What it does:** correction-crucible.ts (380 lines) is the review-log-facing complement to the epistemic crucible in the hypercorrection engine.
- **Repo placement:** `packages/core/src/metacognition/correction-crucible.ts`.
- **Rules:**
  - Reconstructs error-to-correction pairs from FSRS review history: a miss arms its card, and the card's next success counts as the correction.
  - Scores the Butterfield and Metcalfe 2001 hypercorrection dynamic on that stream and builds the FSRS relearning-priority queue for uncorrected confident misses, per the header, recorded descriptively.
  - Maps review logs to `TrialMetacognitiveRecord` so the canonical gamma and Brier functions can consume real review telemetry.
  - Pure domain logic: deterministic, no I/O, zod-validated.
- **Acceptance:**
  - [ ] A miss followed by a success reconstructs as a correction pair.
  - [ ] Uncorrected confident misses enter the relearning-priority queue.
- **Baseline:** [x] Implemented: `packages/core/src/metacognition/correction-crucible.ts` shipped.
- **Dependencies:** hypercorrection engine types; FSRS review history.
- **Notes:** Distinct from the authored-trial crucible in the main engine.

### PLAT-1453 CAT engine contract

- **What it does:** cat-engine.ts (629 lines) is the computerized adaptive testing and item response theory engine.
- **Repo placement:** `packages/core/src/practice/cat-engine.ts`.
- **Rules:**
  - Implements a 3-parameter logistic item characteristic curve (Lord 1980, Birnbaum 1968), Fisher information with maximum-fisher-information adaptive item selection, Bayesian expected a posteriori plus Newton-Raphson maximum likelihood ability estimation, Wald 1945 sequential probability ratio test for mastery pass/fail, and a successive relearning remediation buffer (Rawson and Dunlosky 2011), all as the repo's framework notes, recorded descriptively.
  - Ships four calibrated multi-domain adaptive item banks (neuroscience, distributed systems, cognitive psychology, probability and information).
  - Per the repo's TD-05 note, recorded descriptively: the calibrated banks are content, not logic, and live in `./content.ts` so engine diffs stay about algorithms; this engine is part of the one-grading-path (executeReview) pipeline, and the barrel re-exports so existing import paths keep working.
- **Acceptance:**
  - [ ] Item selection follows maximum Fisher information at the current estimate.
  - [ ] SPRT reaches a pass/fail decision within its bounds.
- **Baseline:** [x] Implemented: `packages/core/src/practice/cat-engine.ts` shipped.
- **Dependencies:** `./content.ts` item banks; the one-grading-path pipeline.
- **Notes:** Content and logic are deliberately separated per TD-05.

### PLAT-1454 League signed schemas contract

- **What it does:** signed-schemas.ts (75 lines) is the mutation vocabulary for the signed league authority.
- **Repo placement:** `packages/core/src/leagues/signed-schemas.ts`.
- **Rules:**
  - Kept separate from `signed.ts` so the reducer and the envelope verifier share one definition.
  - No mutation carries a client timestamp, elapsed time, score, or handle: the authority derives the actor from the signing key and stamps all timing itself.
  - Duel prompts and accepted answers are the only client-supplied content, and prompt content is bounded.
  - Ids are 1 to 64 chars of alphanumerics, underscore, or hyphen, zod-enforced.
- **Acceptance:**
  - [ ] A mutation with client timing or score fields fails schema validation.
  - [ ] Reducer and verifier import the same schemas.
- **Baseline:** [x] Implemented: `packages/core/src/leagues/signed-schemas.ts` shipped.
- **Dependencies:** zod; `signed.ts` reducer and verifier.
- **Notes:** Server-stamped timing is the anti-cheat core, matching the local-scoping rules in DISC-929.

### PLAT-1455 Bounded JSON reader contract

- **What it does:** bounded-json.ts (49 lines) reads a request body as JSON while counting the bytes that actually arrive.
- **Repo placement:** `apps/web/src/server/handlers/backup/bounded-json.ts`.
- **Rules:**
  - `Content-Length` is only a hint: a chunked body has none and a client can send a wrong one, so the reader consumes the stream, stops and cancels as soon as more than `maxBytes` arrive, and only then parses.
  - The limit is on bytes read, not parse work: `JSON.parse` at the limit still costs time proportional to size, per the header.
  - Memory: decoded text is kept as it arrives and each chunk dropped after decoding; retained text is up to roughly 2N bytes for non-ASCII content, an upper bound, not a guarantee.
  - Invalid JSON raises the shared `ApiError` with the fixed message "Request body must be valid JSON".
- **Acceptance:**
  - [ ] A body over `maxBytes` is cancelled mid-stream, never parsed.
  - [ ] A wrong Content-Length does not bypass the byte count.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/backup/bounded-json.ts` shipped.
- **Dependencies:** `@/lib/api` ApiError.
- **Notes:** The counting-what-arrives rule is the security property.
