# Platform Spec Entries - Core Modules V

**Status:** reachable - `packages/core/src/threshold/index.ts` exists and the import graph reaches it; `packages/core/tests/weakness-v2.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 146, file 1 of 3: five entries closing the packages/core module vein (threshold, tmr, update, visual, weakness). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1660 Threshold engine barrel contract

What it does: Threshold barrel. Re-exports the threshold engine from `threshold-engine` - mastery-threshold evaluation over skills.

Repo placement: `packages/core/src/threshold/index.ts` (1-line barrel, with the `threshold.ts` shim alongside).

Rules:

- Barrel exports `threshold-engine`.
- The `.ts` shim plus same-named directory is one module surface; the barrel is the spec target.

Acceptance:

- [x] `threshold/index.ts` re-exports `threshold-engine`

Baseline: Implemented. Threshold engine shipped in packages/core.

Dependencies: mastery estimation line (BKT PLAT-1580, mastery-service PLAT-1610 in packages/db).

Notes: Thin barrel entry; engine internals live in `threshold-engine.ts`.

### PLAT-1661 TMR sleep consolidation engine contract

What it does: Targeted Memory Reactivation (TMR) sleep consolidation engine. The header records the research basis descriptively: Rasch and Born's slow-wave sleep (SWS) memory replay framework (2007, 2013) and Oudiette and Paller's (2013) cue-spacing protocol. During non-REM SWS, replay of hippocampal activity stabilizes vulnerable memory traces in the neocortex; the engine delivers subtle, non-awakening harmonic cues on a spaced protocol. Zod validates boundaries.

Repo placement: `packages/core/src/tmr/index.ts` (166 lines).

Rules:

- Engine implements SWS-targeted cue delivery with cue spacing per the recorded protocol.
- Cues are subtle and non-awakening by design.
- Research citations in the header are the repo's framework notes, recorded descriptively.
- Zod used for boundary validation.

Acceptance:

- [x] TMR engine exists implementing SWS replay cueing with a cue-spacing protocol
- [x] Cue design documented as subtle and non-awakening
- [x] Research basis recorded descriptively in the header

Baseline: Implemented. TMR engine shipped in packages/core.

Dependencies: circadian repo in packages/db (TMR earcon generation is imported there); sleep surfaces DISC-876.

Notes: The engine generates the cue schedule; audio rendering happens at the surface layer.

### PLAT-1662 Update domain contract

What it does: Update domain - OTA delta-update contracts, pure and runtime-neutral. The module is the CONTRACT for the whole self-update system (docs/updates.md; the header notes mega-run Epic 1 "O1", recorded descriptively). Architecture: a content-addressed manifest over the `.next-tauri` export - CI builds the web bundle (`npm run web:tauri`), hashes every emitted file (sha256 plus size), and publishes `manifest.json` to GitHub Releases.

Repo placement: `packages/core/src/update/index.ts` (465 lines).

Rules:

- Pure and runtime-neutral contract module; no I/O.
- Manifest is content-addressed: every emitted file carries sha256 plus size.
- Manifest covers the `.next-tauri` export built by `npm run web:tauri`.
- `manifest.json` is published to GitHub Releases by CI.

Acceptance:

- [x] Update domain defined as pure, runtime-neutral contracts
- [x] Content-addressed manifest with sha256 plus size per file
- [x] Manifest covers the `.next-tauri` export and publishes to GitHub Releases

Baseline: Implemented. Update domain contracts shipped in packages/core; the Tauri-side update module consumes them (DISC-1090 family).

Dependencies: docs/updates.md as the system doc; src-tauri `update.rs` consumer specced in the Tauri vein.

Notes: Content addressing is what makes delta updates safe: a file either matches its hash or is re-fetched.

### PLAT-1663 Visual learning domain contract

What it does: Visual Learning domain logic, pure and runtime-neutral. Implements image occlusion expansion (hide-all-guess-one vs hide-one-guess-one, one card per region), radial mindmap layout geometry plus a Markdown outline parser, and a mindmap-to-spaced-repetition flashcards converter. Zod validates boundaries.

Repo placement: `packages/core/src/visual/index.ts` (300 lines).

Rules:

- Pure and runtime-neutral.
- Image occlusion supports both hide-all-guess-one and hide-one-guess-one modes, expanding to exactly one card per region.
- Mindmap layout is radial geometry; the outline parser consumes Markdown.
- The converter turns mindmaps into spaced-repetition flashcards.

Acceptance:

- [x] Image occlusion expansion in both modes, one card per region
- [x] Radial mindmap layout geometry and Markdown outline parser
- [x] Mindmap-to-flashcards converter
- [x] Pure, runtime-neutral, zod at boundaries

Baseline: Implemented. Visual learning domain shipped in packages/core.

Dependencies: occlusion route DISC-809; visual repo in packages/db for persistence.

Notes: The one-card-per-region rule is the expansion invariant both occlusion modes share.

### PLAT-1664 Weakness radar contract

What it does: Weakness radar (M4): ranks what to practice next - the lowest-mastery skills (with enough attempts to trust the estimate), the leeches (cards that keep being forgotten, per Wozniak), and the confident-wrong count (calibration gaps). Pure module: the handler gathers rows, the page renders the ranked list. Uses `calculateRetrievability` from fsrs.

Repo placement: `packages/core/src/weakness.ts` (307 lines).

Rules:

- Pure module; handler gathers rows, page renders.
- Ranking inputs: lowest-mastery skills, leeches, confident-wrong count.
- Mastery estimates require enough attempts to be trusted before ranking.
- Retrievability comes from `calculateRetrievability` in fsrs.

Acceptance:

- [x] Weakness radar ranks lowest-mastery skills, leeches and confident-wrong counts
- [x] Mastery estimates gated on sufficient attempts
- [x] `calculateRetrievability` from fsrs used for retrievability
- [x] Pure module with handler-side row gathering

Baseline: Implemented. Weakness radar shipped in packages/core as M4.

Dependencies: fsrs PLAT-1577; weakness repo/route surface (weakness diagnosis family).

Notes: The three input families (mastery, leeches, calibration) are the documented ranking signals; no hidden signals.

---

_Batch 146, file 1 of 3. Entries PLAT-1660 through PLAT-1664. Sources: packages/core/src heads (threshold/, tmr/, update/, visual/, weakness.ts), 2026-11-29._
