# Platform: core modules G (design tokens, dialectic, difficulty audit, doctor, dual coding)

**Status:** reachable - `packages/core/src/dialectic/index.ts` exists and the import graph reaches it; `packages/core/tests/doctor.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{design-tokens.ts,dialectic/index.ts,difficulty-audit/index.ts,doctor.ts,dualcoding/index.ts}` (read this session).

### PLAT-1615 Design tokens contract

- **What it does:** `packages/core/src/design-tokens/` is pure WCAG 2.1 contrast math over CSS custom-property token values.
- **Repo placement:** `packages/core/src/design-tokens/`.
- **Rules:**
  - Handles sRGB to OKLab conversion, color-mix, and var() resolution, per the entry header; the public entry is a thin barrel.
- **Acceptance:**
  - [ ] Contrast math runs without a browser.
- **Baseline:** [x] Implemented: `packages/core/src/design-tokens/` shipped.
- **Dependencies:** None.
- **Notes:** WCAG 2.1 here, WCAG 2.2 AAA in the a11y domain (PLAT-1605).

### PLAT-1616 Dialectic engine contract

- **What it does:** `packages/core/src/dialectic/index.ts` (357 lines) is the multi-agent dialectic debate and protégé peer engine.
- **Repo placement:** `packages/core/src/dialectic/`.
- **Rules:**
  - Recorded capabilities: the dialectical debate arena at Bloom level 6 (evaluation and critique), logical fallacy detection and scoring (straw man, ad hominem, false dichotomy, and siblings via the fallacy enum), and the protégé effect AI peer simulator; the header's citations (Chase et al. 2009, Kobayashi 2019) are recorded descriptively.
- **Acceptance:**
  - [ ] Fallacies validate against the enum.
- **Baseline:** [x] Implemented: `packages/core/src/dialectic/` shipped.
- **Dependencies:** zod.
- **Notes:** Serves the dialectic arena in DISC-960's cohort.

### PLAT-1617 Difficulty audit engine contract

- **What it does:** `packages/core/src/difficulty-audit/index.ts` (775 lines) is the desirable-difficulty audit engine: technique utility auditing against the learner's actual study behavior.
- **Repo placement:** `packages/core/src/difficulty-audit/`.
- **Rules:**
  - Grounded in Dunlosky et al. 2013's ten-technique utility ratings per the header (recorded descriptively); audits compare rated techniques against real behavior.
- **Acceptance:**
  - [ ] Audits read real behavior, not self-report.
- **Baseline:** [x] Implemented: `packages/core/src/difficulty-audit/` shipped.
- **Dependencies:** zod.
- **Notes:** Serves the difficulty-audit handler in PLAT-1465's cohort.

### PLAT-1618 Deck doctor engine contract

- **What it does:** `packages/core/src/doctor.ts` (406 lines) is the Deck Doctor domain logic: linter-driven deck health diagnostics and mechanical one-click fixes.
- **Repo placement:** `packages/core/src/doctor.ts`.
- **Rules:**
  - Implements Wozniak's 20 rules and retention hygiene per the header's citations (Wozniak 1999, Bjork and Bjork 2011, Karpicke 2008), recorded descriptively; pure domain logic, zero I/O, deterministic; composes `./linter`, `./generation`, and `./cards`.
- **Acceptance:**
  - [ ] Diagnosis is deterministic.
  - [ ] Fixes compose existing engines.
- **Baseline:** [x] Implemented: `packages/core/src/doctor.ts` shipped.
- **Dependencies:** `./linter`, `./generation`, `./cards`.
- **Notes:** Engine behind PLAT-1556.

### PLAT-1619 Dual coding engine contract

- **What it does:** `packages/core/src/dualcoding/index.ts` (186 lines) is the dual coding theory engine.
- **Repo placement:** `packages/core/src/dualcoding/`.
- **Rules:**
  - Verbal and non-verbal subsystems form two independent memory traces per the header (Paivio 1971/1986, Clark and Paivio 1991, Mayer 2001, recorded descriptively); the retrieval probability model P(retrieval) = 1 - (1 - R_v)(1 - R_img) is recorded in the header.
- **Acceptance:**
  - [ ] Retrieval probability follows the recorded model.
- **Baseline:** [x] Implemented: `packages/core/src/dualcoding/` shipped.
- **Dependencies:** zod.
- **Cross-references:** DISC-617 pins the test file.
- **Notes:** Engine behind PLAT-1541.
