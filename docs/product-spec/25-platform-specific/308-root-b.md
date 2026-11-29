# Platform Spec Entries - Root Files B

Platform-specific entries for the platform-specific lane. Batch 178, file 2 of 3: roadmap, readme, and the lint/type/commit configs. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1896 Project roadmap doc contract

What it does: Root PROJECT_ROADMAP.md (733 lines): the "Autonomous Project Engineering System" prioritized master roadmap, 2026-11-17 execution cycle, status header recording all high-priority milestones completed and verified.

Repo placement: `PROJECT_ROADMAP.md`.

Rules:

- Cycle-dated roadmap with a status header.

Acceptance:

- [x] Cycle-dated master roadmap

Baseline: Implemented. Project roadmap doc shipped.

Dependencies: DISC-1389 Plan M19-M21 doc (the maintainer-decided plan that supersedes roadmap-style planning).

Notes: Like its context sibling, a dated artifact of the autonomous-engineering cycle.

### PLAT-1897 Root README contract

What it does: Root README.md (330 lines): the project front page - hero image, the tagline "Every high-effect learning method from the literature - in one local-first app you own", and the method list (spaced repetition FSRS-6, retrieval practice, interleaving, elaboration, teach-back, memory palaces, and more).

Repo placement: `README.md`.

Rules:

- Front page states the local-first ownership stance and the method inventory.

Acceptance:

- [x] Project front page with recorded positioning

Baseline: Implemented. Root README shipped.

Dependencies: DISC-1381 learning science catalog (the techniques behind the list).

Notes: The tagline's two claims - high-effect methods, local-first ownership - are the product in one sentence.

### PLAT-1898 Commitlint config contract

What it does: Root commitlint.config.mjs (17 lines): Conventional Commits enforced on every commit via the husky commit-msg hook. Format type(scope): summary; types: feat, fix, docs, refactor, perf, test, build, ci, chore, revert, style; scopes free-form but naming the area (core/<domain>, db, web, web/ui, and so on).

Repo placement: `commitlint.config.mjs`.

Rules:

- Eleven recorded types; scopes name the area.
- Enforced at commit-msg time by husky.

Acceptance:

- [x] Hook-enforced conventional commits

Baseline: Implemented. Commitlint config shipped.

Dependencies: PLAT-1819 PR template (the matching PR-title convention).

Notes: My spec batches use the docs type with [skip ci], consistent with this config.

### PLAT-1899 ESLint config contract

What it does: Root eslint.config.mjs (94 lines): deliberately minimal flat config - typescript-eslint recommended with no-explicit-any as a warning; the header records that style is Prettier's job (see .prettierrc).

Repo placement: `eslint.config.mjs`.

Rules:

- Minimal: ts-eslint recommended, any as warning.
- Formatting is never lint's job (Prettier owns style).

Acceptance:

- [x] Minimal flat eslint config with recorded split of duties

Baseline: Implemented. ESLint config shipped.

Dependencies: prettier (the style owner); DISC-1385's verification trio (lint is one leg).

Notes: The lint/format split keeps the two tools from fighting over the same lines.

### PLAT-1900 Base tsconfig contract

What it does: Root tsconfig.base.json (17 lines): the shared compiler options - target ES2022, module ESNext, moduleResolution bundler, lib ES2022 plus DOM plus DOM.Iterable, strict true.

Repo placement: `tsconfig.base.json`.

Rules:

- ES2022 target, bundler resolution, strict on.

Acceptance:

- [x] Recorded shared compiler baseline

Baseline: Implemented. Base tsconfig shipped.

Dependencies: the per-package tsconfigs that extend it; DISC-1365 (vitest mirrors its paths).

Notes: Strict-by-default at the base is what lets every package inherit the same discipline.

---

_Batch 178, file 2 of 3. Entries PLAT-1896 through PLAT-1900. Sources: root heads (PROJECT_ROADMAP.md, README.md, commitlint.config.mjs, eslint.config.mjs, tsconfig.base.json), 2026-11-29._
