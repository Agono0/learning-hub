# Core test contracts: Anki importer goldens and limits

Grounded in `packages/core/tests/anki-import/{golden-current,compat,skip-reasons,template-render,template-parse,stock-divider}.test.ts` (read this session).

### DISC-547 Anki importer golden outputs contract

- **What it does:** tests/anki-import/golden-current.test.ts (83 lines) pins golden outputs of the importer from before the notetype-driven path existed, measured on fixed inputs at base 30d66cf.
- **Repo placement:** `packages/core/tests/anki-import/golden-current.test.ts` over `src/anki-import`.
- **Rules:**
  - Models matched by name or by cloze type must keep the pre-change results byte for byte, including raw markup and media strings.
  - Golden inputs are built in-test (fixture models with standard templates); no external files.
  - The goldens freeze behavior, not implementation: the notetype-driven path may restructure internals but must not change these outputs.
  - Any intentional output change requires editing the goldens with its reason in the commit.
- **Acceptance:**
  - [ ] A basic model renders its golden output exactly.
  - [ ] A cloze model renders its golden output exactly.
  - [ ] Media strings survive untouched.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-import/golden-current.test.ts` shipped.
- **Dependencies:** PLAT-1052 (import/export), DISC-548.
- **Notes:** Golden tests are how an importer survives refactors; parsing regressions are silent without them.

### DISC-548 Anki importer public shape contract

- **What it does:** tests/anki-import/compat.test.ts (92 lines) pins the public result shape: `ParsedDeck` keys are exactly name, cards, skippedModels.
- **Repo placement:** `packages/core/tests/anki-import/compat.test.ts` over `src/anki-import`.
- **Rules:**
  - The public shape is frozen: `name`, `cards`, `skippedModels` only; adding or renaming a key is a breaking change the suite catches.
  - Diagnostics travel separately from the deck payload; callers relying on the stable shape are not disturbed by diagnostic additions.
  - The shape holds across model kinds (plain, cloze, renamed).
  - Compatibility is a promise to every host that imports Anki; this suite is the enforcement.
- **Acceptance:**
  - [ ] Parsed output has exactly the three keys.
  - [ ] Shape holds for every fixture model kind.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-import/compat.test.ts` shipped.
- **Dependencies:** DISC-547.
- **Notes:** Shape freezing is what lets the web, CLI, and MCP importers share one parser without version negotiation.

### DISC-549 Anki importer skip reasons and limits contract

- **What it does:** tests/anki-import/skip-reasons.test.ts (235 lines) pins the importer's limits and skip reporting: MAP_LIMITS, NOTETYPE_LIMITS, TEMPLATE_LIMITS, and `mapUnmatchedModel`.
- **Repo placement:** `packages/core/tests/anki-import/skip-reasons.test.ts` over `src/anki-import`.
- **Rules:**
  - Skips are reported with reasons, never silent: every skipped model, note, or template lands in the diagnostics with its reason code.
  - The limit families are bounded: map, notetype, and template limits each cap their resource, and breaches are reported, not crashed.
  - `mapUnmatchedModel` decides how an unmatched model degrades; the mapping rules are pinned per case.
  - Skip counts in diagnostics equal the actual skipped rows.
- **Acceptance:**
  - [ ] Every skipped item carries a reason code.
  - [ ] A limit breach reports rather than throws.
  - [ ] Diagnostic counts match reality.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-import/skip-reasons.test.ts` shipped.
- **Dependencies:** DISC-548; import summary honesty (PLAT-1056).
- **Notes:** Honest skip reporting is the same trust property as import summaries: the user learns exactly what did not come over and why.

### DISC-550 Anki template parse and render contract

- **What it does:** tests/anki-import/template-parse.test.ts (103 lines) and template-render.test.ts (81 lines) pin the template engine: parse, validate, render, empty-field detection, and refusal codes.
- **Repo placement:** `packages/core/tests/anki-import/template-{parse,render}.test.ts` over `src/anki-import`.
- **Rules:**
  - `parseTemplate` handles the Anki template syntax; unsupported constructs raise `UnsupportedModelError` with a typed `RefusalCode`.
  - `validateTemplate` checks a parsed template against its model's fields; unknown fields refuse with their code.
  - `renderTemplate` substitutes fields into qfmt/afmt; `isEmptyField` drives conditional rendering exactly as Anki does.
  - `TEMPLATE_LIMITS` bound template complexity; over-limit templates refuse with a code.
- **Acceptance:**
  - [ ] An unsupported construct yields its RefusalCode.
  - [ ] Rendering matches Anki's conditional behavior on empty fields.
  - [ ] Over-limit templates refuse cleanly.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-import/template-{parse,render}.test.ts` shipped.
- **Dependencies:** DISC-549.
- **Notes:** Typed refusal codes turn "we do not support this deck" into something the UI can explain precisely.

### DISC-551 Anki stock template fidelity contract

- **What it does:** tests/anki-import/stock-divider.test.ts (194 lines) pins fidelity to upstream Anki stock answer templates (ankitects/anki tag 25.09.2).
- **Repo placement:** `packages/core/tests/anki-import/stock-divider.test.ts` over `src/anki-import`.
- **Rules:**
  - The expected divider form matches upstream: the basic and basic-forward-reverse stock templates build the answer side as FrontSide, then the `<hr id=answer>` divider, then the back field reference.
  - The upstream source was fetched raw and pinned by content hash (sha256 recorded in the suite); the expectation is evidence-based, not recalled.
  - Markup is preserved exactly: whitespace and newlines are part of the golden.
  - A drift between our handling and upstream stock templates fails this suite.
- **Acceptance:**
  - [ ] The divider form matches the pinned upstream shape.
  - [ ] Whitespace-exact comparison passes.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-import/stock-divider.test.ts` shipped.
- **Dependencies:** DISC-547.
- **Notes:** Interop fidelity needs an upstream anchor; the pinned hash makes the anchor checkable instead of vibes.
