# Platform UI: web components O (max focus precheck, epistemic network, complex problem solving, cognitive apprenticeship, deliberate practice)

Grounded in `apps/web/src/components/{MaxFocusPrecheck,EpistemicNetworkStudio,ComplexProblemSolvingStudio,CognitiveApprenticeshipStudio,DeliberatePracticeStudio}.tsx` (read this session).

### PLAT-1411 Max focus precheck contract

- **What it does:** MaxFocusPrecheck.tsx (163 lines) audits what this device can enforce before a Max Focus session starts.
- **Repo placement:** `apps/web/src/components/MaxFocusPrecheck.tsx`.
- **Rules:**
  - The audit knows the platform (windows, android, or web), the platform-reported granted permission names, and the strongest enforceable tier, or null while unknown.
  - A null audit (SSR and pre-effect) renders an honest pending state instead of a guessed one.
  - Tier data comes from `bestAvailableTier`, `TIER_PERMISSION_LABELS`, and `tierChecklist` in `@learning-hub/core`, and device state from `deviceOwnerStatus` in `@/platform/device-owner`.
- **Acceptance:**
  - [ ] Before mount completes, the checklist shows the pending state.
  - [ ] The displayed best tier matches the device-reported grants.
- **Baseline:** [x] Implemented: `apps/web/src/components/MaxFocusPrecheck.tsx` shipped.
- **Dependencies:** `@learning-hub/core` tier helpers; `@/platform/device-owner`.
- **Notes:** Honest pending beats optimistic guessing for enforcement claims.

### PLAT-1412 Epistemic network studio contract

- **What it does:** EpistemicNetworkStudio.tsx (867 lines) is the epistemic discourse network studio.
- **Repo placement:** `apps/web/src/components/EpistemicNetworkStudio.tsx`.
- **Rules:**
  - Typed against `EpistemicDiscourseModel` and `DiscourseUtterance` from `@learning-hub/core`, displayed through `EpistemicNetworkHUD` from the ui kit per the HUD family pattern (PLAT-1375).
  - The built-in demo discourse fixture uses a constant timestamp `2026-01-01T09:00:00.000Z`, never `new Date()`, so the prerendered export stays byte-identical between builds of the same commit; the header ties this to the OTA content-addressed manifest in `scripts/update-manifest.mjs`, which skips unchanged nightlies and keeps hot-update patches empty for docs-only changes. Recorded descriptively.
  - Server access goes through the apiGet/apiSend transport seam (PLAT-1375).
- **Acceptance:**
  - [ ] The demo fixture renders identically across rebuilds of the same commit.
  - [ ] The discourse model renders into the network HUD.
- **Baseline:** [x] Implemented: `apps/web/src/components/EpistemicNetworkStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` discourse types; EpistemicNetworkHUD (PLAT-1375).
- **Notes:** The deterministic-fixture rule exists for the OTA manifest, not for aesthetics.

### PLAT-1413 Complex problem solving studio contract

- **What it does:** ComplexProblemSolvingStudio.tsx (512 lines) is the microworld simulation studio for complex problem solving.
- **Repo placement:** `apps/web/src/components/ComplexProblemSolvingStudio.tsx`.
- **Rules:**
  - All computation lives in `@learning-hub/core/complex-problem-solving`: `listMicroWorldScenarios`, `simulateMicroWorldStep`, `evaluateCPSSession`, and `generateCPSFSRSDeck`, typed across `MicroWorldScenario`, `MicroWorldState`, `CPSSessionEvaluation`, and `GeneratedCPSFSRSCard`.
  - Display goes through `ComplexProblemSolvingHUD` from the ui kit per the HUD family pattern (PLAT-1375).
  - A completed session evaluates and can export a generated FSRS deck.
- **Acceptance:**
  - [ ] A microworld step simulation updates state through the core engine.
  - [ ] Session evaluation and FSRS deck export succeed.
- **Baseline:** [x] Implemented: `apps/web/src/components/ComplexProblemSolvingStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/complex-problem-solving`; ComplexProblemSolvingHUD (PLAT-1375).
- **Cross-references:** PLAT-1082 pins the test file.
- **Notes:** Core computes, UI displays; no engine math in the component.

### PLAT-1414 Cognitive apprenticeship studio contract

- **What it does:** CognitiveApprenticeshipStudio.tsx (982 lines) is the cognitive apprenticeship and expert modeling studio.
- **Repo placement:** `apps/web/src/components/CognitiveApprenticeshipStudio.tsx`.
- **Rules:**
  - Engine evaluation goes through the hub transport: `/api/apprenticeship` GET for the suite corpus, POST `metrics` and `deck` actions; the bundled core imports are the offline fallback so the studio keeps working with the API unreachable, per the repo's manual-mode guarantee note, recorded descriptively. The API computes byte-identical values, so the substitution is never visible.
  - Core provides `CALIBRATED_APPRENTICESHIP_SUITES`, `calculateFadingIndex`, `calculateTacitExtractionRate`, and the `ApprenticeshipMetrics` and `ApprenticeshipStage` types.
  - The header cites Collins, Brown and Newman 1989 (modeling, coaching, scaffolding, articulation, reflection, exploration) and Lave and Wenger 1991 (legitimate peripheral participation) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Metrics load from the API when reachable and from the in-browser fallback otherwise, with identical values.
  - [ ] The deck action exports through the same seam.
- **Baseline:** [x] Implemented: `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` shipped.
- **Dependencies:** `/api/apprenticeship` route; `@learning-hub/core` apprenticeship engine; transport seam (PLAT-1375).
- **Cross-references:** PLAT-1078 pins the test file.
- **Notes:** Fallback parity is asserted as byte-identical in the header.

### PLAT-1415 Deliberate practice studio contract

- **What it does:** DeliberatePracticeStudio.tsx (863 lines) is the deliberate practice and progressive error recovery studio.
- **Repo placement:** `apps/web/src/components/DeliberatePracticeStudio.tsx`.
- **Rules:**
  - Every engine computation (ZPD frontier, VanLehn error taxonomy, Ericsson Deliberate Effort Index, FSRS-6 micro-repair deck) runs in the runtime-neutral handler via `@/lib/transport` and is mirrored by an in-browser engine fallback so the studio paints synchronously and keeps working with the API unreachable, per the repo's manual-mode guarantee note, recorded descriptively.
  - Core provides `analyzeErrorTaxonomy`, `calculateDeliberateEffortIndex`, `calculateZPDFrontier`, `CALIBRATED_DELIBERATE_SUITES`, and the `BugClass`, `DeliberateEffortMetrics`, and `DeliberatePracticeSuite` types.
  - The header cites Ericsson 1993 and 2016 (deliberate practice), VanLehn 1990 (impasse-driven learning and schema bug repair), and Keith and Frese 2008 (error management training) as the repo's framework notes, recorded descriptively.
  - All transport goes through `@/lib/transport` only.
- **Acceptance:**
  - [ ] The ZPD frontier and error taxonomy render from the transport path or the fallback with identical values.
  - [ ] The micro-repair deck export succeeds.
- **Baseline:** [x] Implemented: `apps/web/src/components/DeliberatePracticeStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` deliberate practice engine; transport seam (PLAT-1375).
- **Cross-references:** PLAT-1105 pins the test file.
- **Notes:** The in-browser fallback doubles as the instant optimistic value.
