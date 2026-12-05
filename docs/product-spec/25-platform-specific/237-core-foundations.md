# Platform: core foundations (cards utilities, math, event bus, errors, domain types)

**Status:** reachable - `packages/core/src/cards.ts` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{cards.ts,math.ts,events.ts,errors.ts,types.ts}` (read this session).

### PLAT-1595 Card content utilities contract

- **What it does:** `packages/core/src/cards.ts` (613 lines) is card content utilities: cloze parsing and building, per-format zod validation, deck-fair interleaving, and bullet-to-card regeneration.
- **Repo placement:** `packages/core/src/cards.ts`.
- **Rules:**
  - Pure module with zod as the only dependency, safe for client bundles; cloze segments render as plain text or blanks with index, answer, and optional hint.
- **Acceptance:**
  - [ ] Every format validates through its schema.
- **Baseline:** [x] Implemented: `packages/core/src/cards.ts` shipped.
- **Dependencies:** zod; `./types`; practice schema.
- **Notes:** Backs the bullet flow in PLAT-1519 and occlusion in PLAT-1540.

### PLAT-1596 Math utilities contract

- **What it does:** `packages/core/src/math.ts` (145 lines) is shared numeric primitives (clamp, hashString), theorem-to-card decomposition, and problem-set interleaving.
- **Repo placement:** `packages/core/src/math.ts`.
- **Rules:**
  - Bottom of the import graph by design: imports nothing app-specific, so any core module may import it without creating a cycle; pure module, safe for client bundles.
- **Acceptance:**
  - [ ] The module stays dependency-free within core.
- **Baseline:** [x] Implemented: `packages/core/src/math.ts` shipped.
- **Dependencies:** `./types` only.
- **Notes:** The cycle-free base layer.

### PLAT-1597 Event bus contract

- **What it does:** `packages/core/src/events.ts` (142 lines) is the typed event bus and plugin extension point.
- **Repo placement:** `packages/core/src/events.ts`.
- **Rules:**
  - The HubEventMap catalog is the contract: payloads are small serializable facts and listeners must never assume ordering; dispatch is synchronous, so emit returns after every listener has run; the review engine emits only after its transaction commits, so listeners always observe durable state; a throwing listener is isolated (logged, never propagated, never skipping other listeners).
- **Acceptance:**
  - [ ] Emission follows transaction commit.
  - [ ] Listener failures stay isolated.
- **Baseline:** [x] Implemented: `packages/core/src/events.ts` shipped.
- **Dependencies:** None.
- **Cross-references:** DISC-625 pins the test file.
- **Notes:** The decoupling seam for plugins and subsystems.

### PLAT-1598 Errors entry contract

- **What it does:** `packages/core/src/errors.ts` (4 lines) is the thin public entry re-exporting the errors domain.
- **Repo placement:** `packages/core/src/errors.ts`.
- **Rules:**
  - A pure re-export of `./errors/index`, keeping the public import path stable while the domain lives in its directory.
- **Acceptance:**
  - [ ] The public path stays a re-export.
- **Baseline:** [x] Implemented: `packages/core/src/errors.ts` shipped.
- **Dependencies:** `./errors/index`.
- **Notes:** Same barrel pattern as other core domains.

### PLAT-1599 Domain types contract

- **What it does:** `packages/core/src/types.ts` (220 lines) holds the shared domain types; the header calls this file the contract between all subsystems, to be changed deliberately.
- **Repo placement:** `packages/core/src/types.ts`.
- **Rules:**
  - Card formats are recorded: basic (Q&A), cloze (with basic, typein, and enumeration variants), mcq (stepwise: question first, options revealed after commit), typein (maximum retrieval effort); card content stores as JSON in cards.content.
- **Acceptance:**
  - [ ] Format changes are deliberate and versioned.
- **Baseline:** [x] Implemented: `packages/core/src/types.ts` shipped.
- **Dependencies:** practice schema types.
- **Notes:** The root contract every other module imports.
