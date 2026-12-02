# Platform contracts: CI and codegen scripts

Grounded in `scripts/{check-package-scripts.mjs,gen-curriculum-docs.ts,new-feature.mjs,update-manifest.mjs,generate-apk-delta.mjs}` (read this session).

### PLAT-1286 Script-drift guard contract

- **What it does:** scripts/check-package-scripts.mjs (88 lines) fails CI when a root workspace script names a script the target package does not define, and warns on orphaned scripts files.
- **Repo placement:** `scripts/check-package-scripts.mjs`, run via `npm run check:scripts` (the header cites the repo's own F-02 and MASTER-FIX-PLAN section 10.4, and the silent worker:deploy no-op it prevents).
- **Rules:**
  - A root script of the form `npm run X --workspace Y` fails CI when apps/Y or packages/Y does not define X.
  - A top-level scripts/ file referenced by no npm script, doc, or sibling script warns (non-fatal); one-off utilities belong in scripts/archive/.
- **Acceptance:**
  - [ ] A renamed or removed package script fails CI.
- **Baseline:** [x] Implemented: `scripts/check-package-scripts.mjs` shipped.
- **Dependencies:** PLAT-994.
- **Notes:** The failure class is a silent no-op deploy command; the guard makes it loud.

### PLAT-1287 Curriculum docs generator contract

- **What it does:** scripts/gen-curriculum-docs.ts (22 lines) regenerates the published curriculum artifacts from code as the single source of truth.
- **Repo placement:** `scripts/gen-curriculum-docs.ts`, run via `npm run docs:curriculum` after LHCF schema, exercise type, or prompt changes.
- **Rules:**
  - Writes docs/curriculum/lhcf.schema.json (editor/validator/AI-consumable JSON Schema) and docs/curriculum/PROMPT.md (the copy-paste prompt).
  - packages/core/tests/curriculum-docs.test.ts fails when the artifacts go stale.
- **Acceptance:**
  - [ ] A schema change without regeneration fails the staleness test.
- **Baseline:** [x] Implemented: `scripts/gen-curriculum-docs.ts` shipped.
- **Dependencies:** PLAT-1279.
- **Cross-references:** Duplicate test-side entry of DISC-1293 (canonical) for the same subject.
- **Notes:** Generated docs plus a staleness test means the published format documentation cannot drift from the code.

### PLAT-1288 Feature scaffold contract

- **What it does:** scripts/new-feature.mjs (257 lines) scaffolds a complete wired-up feature in one command.
- **Repo placement:** `scripts/new-feature.mjs` (`npm run new:feature -- <kebab-name>` with title, group, and no-page flags).
- **Rules:**
  - Generates the core domain module, the public entry, a unit test skeleton, and the runtime-neutral web handler.
  - Never overwrites existing files.
  - The layout it generates is the canonical feature shape: pure domain logic with no I/O in core, runtime-neutral handlers in web.
- **Acceptance:**
  - [ ] A scaffolded feature has all four pinned files and builds.
- **Baseline:** [x] Implemented: `scripts/new-feature.mjs` shipped.
- **Dependencies:** PLAT-982, PLAT-1159.
- **Notes:** The scaffolder encodes the architecture: new features start compliant instead of being reviewed into it.

### PLAT-1289 OTA manifest generator contract

- **What it does:** scripts/update-manifest.mjs (482 lines) hashes a .next-tauri web export into the content-addressed update manifest format and emits delta patch bundles against up to 5 previous manifests.
- **Repo placement:** `scripts/update-manifest.mjs` over the manifest contract from `packages/core/src/update/index.ts` (the header cites the repo's own O1-01/O1-07/O1-08/O1-19 items; runs in the CI nightly workflow).
- **Rules:**
  - The manifest format is the one the native verifier (PLAT-1259) checks.
  - Delta bundles are emitted against up to 5 previous manifests.
- **Acceptance:**
  - [ ] A generated manifest verifies under the native update module's rules.
- **Baseline:** [x] Implemented: `scripts/update-manifest.mjs` shipped.
- **Dependencies:** PLAT-1259.
- **Cross-references:** Duplicate of DISC-1298 (canonical) for the same subject.
- **Notes:** Generator and verifier share one format definition in core; this script is the producing half.

### PLAT-1290 APK delta generator contract

- **What it does:** scripts/generate-apk-delta.mjs produces per-ABI APK binary deltas with bsdiff for the OTA stretch goal, plus a machine-readable size report.
- **Repo placement:** `scripts/generate-apk-delta.mjs` (the header cites the repo's own O1-21 and docs/updates.md, and notes bsdiff is installed in CI).
- **Rules:**
  - Deltas are produced between the previous release's APK and the new per-ABI APK.
  - The client currently always falls back to the full APK; the measured sizes decide whether the on-device patch path is worth building (the file's own scope note).
- **Acceptance:**
  - [ ] A delta build writes patches and the size report.
- **Baseline:** [x] Implemented: `scripts/generate-apk-delta.mjs` shipped.
- **Dependencies:** PLAT-1259, PLAT-1221.
- **Cross-references:** DISC-1294 is a duplicate entry for the same script (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-647 pins the test file.
- **Notes:** A measurement script, not a shipping path: the spec records the current always-full-APK behavior.

### Translation-key existence guard (`check:i18n-keys`)

- **What it does:** scripts/check-i18n-keys.mjs fails when a component or handler passes a translation key that does not exist in the catalog. `check:i18n` proves en and ar agree with each other; it never asks whether a key exists at all, so a surface can render `diagnostics.avg-rows` to a person while every gate stays green.
- **Repo placement:** `scripts/check-i18n-keys.mjs`, run via `npm run check:i18n-keys` (through tsx, because the catalog is TypeScript). Advisory by default; `--strict` exits 1 above the baseline in `scripts/i18n-keys-baseline.json`, `--write-baseline` records the current count. The number only shrinks.
- **Rules:**
  - The ratchet counts only a literal passed straight to a translate call, where the key a person sees is provably the key the file names. Keys held in a `*_KEY` list are reported beside it, not in it: a list may be consumed through indexed tuples that no static test can follow, and dropping real findings to gain a tidy rule is a bad trade.
  - Keys built from a template literal cannot be checked and are counted separately. Catalog keys with no caller are out of scope.
- **Baseline:** 17 occurrences at 4c042394, all in two files: sixteen in `apps/web/src/components/SubjectReportPanel.tsx` (the report subject, category, file and result labels) and one in `QuestionBankEditor.tsx`.
