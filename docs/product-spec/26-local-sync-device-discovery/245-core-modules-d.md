# Device sync: core modules D (circadian, cognitive load, crypto, curriculum barrel, categorization)

**Status:** reachable - `packages/core/src/circadian/index.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{circadian/index.ts,cognitive-load/index.ts,crypto-sync.ts,curriculum.ts,categorization/index.ts}` (read this session).

### DISC-1096 Circadian domain contract

- **What it does:** `packages/core/src/circadian/index.ts` (228 lines) is the circadian and passive learning core domain.
- **Repo placement:** `packages/core/src/circadian/`.
- **Rules:**
  - Recorded capabilities: auditory spaced repetition pacing (dynamic recall pause from FSRS stability), TMR nocturnal earcon signatures, procedural binaural beat calculations (40Hz gamma, 10Hz alpha, 2.5Hz delta), and ambient glance plus in-context glossing helpers; the header's citations (Rasch and Born 2007, Oudiette and Paller 2013, Herrmann 2001, Krashen, Bakker 2016) are the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Recall pauses derive from FSRS stability.
  - [ ] Beat frequencies match the recorded set.
- **Baseline:** [x] Implemented: `packages/core/src/circadian/` shipped.
- **Dependencies:** zod.
- **Notes:** Engine behind DISC-1029 and DISC-1031.

### DISC-1097 Cognitive load engine contract

- **What it does:** `packages/core/src/cognitive-load/index.ts` (206 lines) is the real-time cognitive load and flow state balancer.
- **Repo placement:** `packages/core/src/cognitive-load/`.
- **Rules:**
  - Recorded capabilities: Cognitive Load Index scoring from latency, hesitation jitter, and edit churn; flow channel classification (underload, optimal flow, overload) with dynamic interventions; semantic distance interleaving via cosine similarity; Socratic hypercorrection contrast drills; the header's citations (Sweller 1988, Yerkes-Dodson 1908, Rohrer 2020, Kang and Pashler 2012, Butterfield and Metcalfe 2001) are recorded descriptively.
- **Acceptance:**
  - [ ] CLI scoring uses all three signals.
  - [ ] Interventions map to the flow channel.
- **Baseline:** [x] Implemented: `packages/core/src/cognitive-load/` shipped.
- **Dependencies:** `../embeddings` for cosine similarity.
- **Cross-references:** DISC-601 pins the test file.
- **Notes:** Engine behind PLAT-1548.

### DISC-1098 Crypto sync helpers contract

- **What it does:** `packages/core/src/crypto-sync.ts` (169 lines) provides small synchronous crypto helpers: SHA-256, HMAC-SHA-256, constant-time comparison, canonical JSON.
- **Repo placement:** `packages/core/src/crypto-sync.ts`.
- **Rules:**
  - Core is isomorphic (browser, Node, Workers) and several APIs are synchronous, so it cannot rely on async WebCrypto: these helpers are pure TypeScript with no dependencies; used for invite tokens and fingerprints, where the previous 32-bit non-cryptographic checksum was forgeable or collided.
- **Acceptance:**
  - [ ] No WebCrypto dependency in sync paths.
  - [ ] Comparisons are constant-time.
- **Baseline:** [x] Implemented: `packages/core/src/crypto-sync.ts` shipped.
- **Dependencies:** None.
- **Notes:** The upgrade from the forgeable checksum is recorded in the header.

### DISC-1099 Curriculum barrel contract

- **What it does:** `packages/core/src/curriculum.ts` (10 lines) is the public entry for the curriculum domain.
- **Repo placement:** `packages/core/src/curriculum.ts` plus `packages/core/src/curriculum/`.
- **Rules:**
  - Re-exports three layers recorded in the header: pedagogy (Bloom verbs, skill unlocking, exam planning, mock exams, plus the legacy single-shot AI course schema), lhcf (the portable curriculum format: schema, parsers, prompts), and progress.
- **Acceptance:**
  - [ ] The three layers export through one path.
- **Baseline:** [x] Implemented: `packages/core/src/curriculum.ts` shipped.
- **Dependencies:** `./curriculum/*`.
- **Notes:** LHCF is the format behind DISC-1039 and DISC-1045.

### DISC-1100 Categorization platform contract

- **What it does:** `packages/core/src/categorization/` is the prototype and exemplar categorization study platform.
- **Repo placement:** `packages/core/src/categorization/`.
- **Rules:**
  - The header grounds the module in Rosch 1975, Rosch and Mervis 1975, and Reed 1972 as the repo's framework notes, recorded descriptively; the `categorization.ts` entry is a thin barrel.
- **Acceptance:**
  - [ ] Prototype and exemplar modes both exist.
- **Baseline:** [x] Implemented: `packages/core/src/categorization/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the prototype-exemplar surface in DISC-960's cohort.
