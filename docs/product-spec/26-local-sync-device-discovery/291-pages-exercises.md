# Local Sync Spec Entries - Pages and Exercises

**Status:** reachable - `apps/web/app/debate/page.tsx` exists and the import graph reaches it; `apps/web/tests/debate-page.test.ts` imports it; not driven in a browser.

Local-sync and device-discovery entries for the local-sync lane. Batch 167, file 3 of 3: the remaining app pages (debate, representations, self-explanation) and the ui/exercises module. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1316 Debate page contract

What it does: Dialectic Debate Arena and Protégé Peer. Pick a case from the built-in library (works offline, no AI provider needed); flag the fallacy planted in a chosen turn - graded on the server against that turn's own answer key (the header records Bloom level 6: evaluation); write a closing ruling scored by a rule-based check and stored, with the first substantive ruling per debate earning XP; teach Alex (the header records the protégé effect, Chase et al. 2009) - Alex reacts to what your explanation actually covers instead of pretending to understand.

Repo placement: `apps/web/app/debate/page.tsx` (460 lines, 'use client').

Rules:

- Built-in case library works offline without an AI provider.
- Fallacy grading is server-side against per-turn answer keys.
- First substantive ruling per debate earns XP.
- Alex reacts to actual coverage; no pretend understanding.

Acceptance:

- [x] Offline-capable case library with server grading
- [x] Coverage-reactive protégé peer

Baseline: Implemented. Debate page shipped.

Dependencies: dialectic handler vein (server grading); argumentation core family.

Notes: "No AI provider needed" is a design rule: the debate works with zero configured keys.

### DISC-1317 Representations page contract

What it does: /representations - the Multi-Representational Fluency and Representational Competence Studio page. A thin client wrapper: ClayIn motion, useGsapReveal, and the RepresentationalFluencyStudio component.

Repo placement: `apps/web/app/representations/page.tsx` (25 lines, 'use client').

Rules:

- Page is a wrapper only; all behavior lives in the studio component.
- Standard reveal wiring (ClayIn plus useGsapReveal).

Acceptance:

- [x] Thin page wrapper over the studio

Baseline: Implemented. Representations page shipped.

Dependencies: RepresentationalFluencyStudio (components vein); useGsapReveal PLAT-1797.

Notes: Pages this thin are the norm: routing plus motion, nothing else.

### DISC-1318 Self explanation page contract

What it does: /self-explanation - the Generative Self-Explanation and Schema Inversion Studio page. The header records its implemented framing (descriptive): Chi et al. 1989 principle-based self-explanation versus paraphrasing; Aleven and Koedinger 2002 Cognitive Tutor rule naming; Renkl 2002 schema inversion and boundary counterfactual testing; FSRS derivation stability scaling.

Repo placement: `apps/web/app/self-explanation/page.tsx` (96 lines, 'use client').

Rules:

- Page hosts the studio with its recorded research framing.

Acceptance:

- [x] Studio page with recorded framing

Baseline: Implemented. Self-explanation page shipped.

Dependencies: PLAT-1788 SelfExplanationStudio contract; self-explanation studio PLAT-1213.

Notes: Citations recorded as provenance, per the repo-content rule.

### DISC-1319 Exercise inputs contract

What it does: Controlled answer inputs for every exercise type (inputs.tsx, 800 lines). Each produces EXACTLY the answer shape the server grader validates (answerSchemas in @learning-hub/core/practice) - the UI never grades. Mobile-first: big tap targets, no drag-and-drop required (ordering uses up/down buttons, matching/categorize use native selects), keyboard and screen-reader friendly. The index.ts barrel exports ExerciseInput, isAnswerReady, defaultAnswer and the AnswerValue type, shared by the lesson player, final exam and deck review.

Repo placement: `apps/web/src/ui/exercises/inputs.tsx` and `index.ts`.

Rules:

- Answer shapes match the server's answerSchemas exactly; the UI never grades.
- No drag-and-drop requirement anywhere.
- One barrel shared by lesson player, final exam and deck review.

Acceptance:

- [x] Server-shape answer inputs with mobile-first controls
- [x] Shared barrel across the three consumers

Baseline: Implemented. Exercise inputs shipped.

Dependencies: practice core (answerSchemas); DISC-1320 (practice runner and code runner).

Notes: "The UI never grades" is the load-bearing rule; inputs exist to produce gradeable shapes.

### DISC-1320 Exercise practice and code runner contract

What it does: Two modules. ExercisePractice.tsx (233 lines): one exercise in practice mode - prompt, optional hint, answer, confidence, Check (graded on the server), feedback plus explanation. Learning-science built in (recorded descriptively): the hint is opt-in so the learner attempts retrieval first; "How sure are you?" feeds hypercorrection (confident errors are corrected best - Butterfield and Metcalfe 2001) and calibration stats. code-runner.ts (392 lines): runs learner code against an exercise's tests - JavaScript/TypeScript in a throwaway Web Worker (off the UI thread, killed after timeoutMs, network APIs stripped); SQL in an isolated in-memory sqlite-wasm database per test case, executing setup DDL/DML then comparing result rows against expected. Results only describe what happened; the server still grades from { passed, total }. shuffle.ts (37 lines): deterministic shuffling via mulberry32 - same exercise, same seed, same order across re-renders and reloads; different exercises get different orders.

Repo placement: `apps/web/src/ui/exercises/ExercisePractice.tsx`, `code-runner.ts`, `shuffle.ts`.

Rules:

- Server grades; the runner only describes.
- JS/TS sandboxed in a killed-after-timeout worker with network stripped.
- SQL runs per-test-case in isolated in-memory databases.
- Shuffling is deterministic per exercise seed.

Acceptance:

- [x] Practice flow with opt-in hint and confidence capture
- [x] Sandboxed code execution for JS/TS and SQL
- [x] Deterministic per-exercise shuffle

Baseline: Implemented. Exercise practice and code runner shipped.

Dependencies: DISC-1319 (the inputs); practice route family (server grading); sqlite-wasm driver family PLAT-1344.

Notes: Sandbox strictness (no network, hard timeout, per-case isolation) is what makes running learner code safe enough to ship.

---

_Batch 167, file 3 of 3. Entries DISC-1316 through DISC-1320. Sources: apps/web/app heads (debate, representations, self-explanation), apps/web/src/ui/exercises heads, 2026-11-29._
