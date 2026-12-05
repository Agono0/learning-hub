# 39-06 Studio boundary, hub transport and rewards

**Status:** reachable - `apps/web/src/components/AnalogicalTransferStudio.tsx` exists and the import graph reaches it; `packages/core/tests/elo-xp-journal.test.ts` imports it; not driven in a browser.

Scope: where the apprenticeship and analogy studios stop and the hub starts: what the browser holds, what `/api/apprenticeship` computes, what it trusts, and which studio actions earn nothing. Source files: `apps/web/src/server/handlers/apprenticeship/route.ts`, `apps/web/src/components/CognitiveApprenticeshipStudio.tsx`, `apps/web/src/components/AnalogicalTransferStudio.tsx`, `packages/core/src/xp.ts`, `packages/db/src/repos/xp.ts`, `apps/web/src/server/handlers/dialectic/arena/route.ts`. Entry IDs APT-601 to APT-603. Verified against branch `docs/product-spec-1`.

Boundary: spec 28 owns protege explanation, meaning `respondAsProtege` and the `protege_explain` action in the dialectic arena. Spec 21 owns tutoring. This file does not describe how the simulated peer reacts. It only records where the protege action sits next to the studios in the reward system (APT-603), so that spec 28 can reconcile.

### APT-601 Studio state stays in the browser, the hub computes from it

- **Parent / sub-features:** APT. Related: APT-801 (persistence).
- **What it does:** The apprenticeship studio keeps all learner progress in React state: observed trace ids, articulation answers, unlocked principle ids, completed reflection ids and stage. It then asks the hub two questions. `POST /api/apprenticeship` with `action: 'metrics'` returns the full `ApprenticeshipMetrics` for that state. With `action: 'deck'` it returns the tacit-heuristic cards. The studio renders its own offline computation first (`localMetrics`, `fallbackCards`) and swaps in the server result when the response key still matches the current request.
- **Rules and edge cases:**
  - 1. The server result is applied only if its request key (the serialised request body) equals the current one; a late response for older state is dropped, so metrics never show state the learner already moved past.
  - 2. If the request fails, the catch block is empty and the offline numbers stay. The learner gets no signal that the server was unreachable.
  - 3. The server and the offline path must produce identical numbers. They share the core primitives (`calculateTacitExtractionRate`, `calculateFadingIndex`, `determineParticipationLevel`) but the six readiness rules are copied in the handler, so they can drift (APT-403).
  - 4. The suite corpus is fetched once with `GET /api/apprenticeship`; the bundled constant is used first and when the fetch fails, so the studio never shows an empty corpus.
  - 5. The web analogy studio makes no hub calls. Its engine runs in the browser; the server route and MCP tool for analogy are a separate path (APT-802).
- **Data:** None stored server-side. The handler states it makes no database reads.
- **API and events:** `GET /api/apprenticeship` returns `{ ok, suites }`; `POST` actions `metrics` and `deck`. Unknown suite id on POST returns 404 with the id in the message. A body that fails the zod union is rejected through `readJson`.
- **UI:** Metrics panel and deck tab of `CognitiveApprenticeshipStudio`; no loading or offline indicator beyond the toast.
- **Repo placement:** handler `apps/web/src/server/handlers/apprenticeship/route.ts`; component `CognitiveApprenticeshipStudio.tsx`; core `packages/core/src/apprenticeship/`.
- **Dependencies:** APT-401, APT-403, APT-705.
- **Acceptance:**
  - [x] A late metrics response for older state is not applied.
  - [x] The studio renders from the bundled corpus when the API is unreachable.
  - [ ] An offline notice appears when the metrics request fails.
- **Test plan:** component test with a rejected fetch and with two overlapping responses in reverse order; handler test for 404 on an unknown suite.
- **Sources:** `apps/web/src/server/handlers/apprenticeship/route.ts` (read); `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` (read, `apiGet`, `apiSend`, metrics key logic).
- **Baseline:** [x] transport with offline fallback in `CognitiveApprenticeshipStudio.tsx` and the handler; offline notice is [ ].
- **Arabic and RTL:** no direction-specific behavior in the transport; the panels the numbers appear in must mirror.

### APT-602 The metrics endpoint trusts what the client sends

- **Parent / sub-features:** APT-601.
- **What it does:** The `metrics` action validates shape but not meaning. Id lists are arrays of non-empty strings (max 64 each, default empty) and articulation scores are numbers from 0 to 1 (max 64). The handler counts distinct ids with a `Set` and never checks that they exist in the chosen suite.
- **Rules and edge cases:**
  - 1. `observedTraceIds` of any ten made-up strings count as ten traces, so `coaching` readiness turns true for a suite with three traces.
  - 2. `extractedPrincipleIds` is likewise unchecked, so the extraction ratio is capped at 1 only by `min(1, ...)` in the rate function.
  - 3. Scores can be sent as 1.0 without answering anything. The numbers are only a reflection of the request, so they are fine as a display aid and useless as a record of achievement.
  - 4. This is harmless while the endpoint feeds only the same learner's own screen and awards nothing. It becomes unsafe the moment a reward, certificate or ranking reads these metrics (APT-603).
  - 5. The `deck` action is safer: it replays only principle ids that have an option scoring 0.8 or more and ignores the rest.
- **Data:** None.
- **API and events:** `POST /api/apprenticeship` actions `metrics` and `deck`.
- **UI:** None needed.
- **Repo placement:** `apps/web/src/server/handlers/apprenticeship/route.ts` (`postApprenticeshipBodySchema`, `computeApprenticeshipMetrics`).
- **Dependencies:** APT-601.
- **Acceptance:**
  - [ ] Trace, principle and reflection ids not in the suite are dropped before counting.
  - [ ] The response flags how many ids were ignored.
  - [ ] Any future reward reads server-held progress, never a client-sent metrics body.
- **Test plan:** handler test with ten invented trace ids against the Raft suite expecting an observed count of 0.
- **Sources:** `apps/web/src/server/handlers/apprenticeship/route.ts` (read, schemas and metrics function).
- **Baseline:** [ ] no id validation in `route.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### APT-603 Neither studio awards XP, and the protege explanation route pays no XP

- **Parent / sub-features:** APT-502 (teach-back reward). Related to spec 28 (protege).
- **What it does:** AS-BUILT: the earlier ECO-205 (folder 31) said a protege explanation pays 35 XP under the `debate` source. The separate ECO-204/205 correction in this landing records the observed no-payment behavior below; the code/comment divergence remains open. The shipped path pays nothing: in `apps/web/src/server/handlers/dialectic/arena/route.ts` the `protege_explain` case (lines 196 to 205 of the fetched file) returns `respondAsProtege(...)` and the file has no `awardXp` call and no import of it. The only `debate` payment in that route is in `submit_verdict`: `XP_REWARDS.debate` (35) when the verdict score is at least `VERDICT_XP_THRESHOLD` (40), written through `submitDialecticVerdict`, first verdict per debate only. It also diverges from the comment on `debate` in `packages/core/src/xp.ts`. The divergence stays open for reconciliation. Finishing a suite in the analogy studio, unlocking a tacit principle or reaching a participation level writes nothing to `xp_events`. Neither the `apprenticeship` handler nor the analogy engine calls `awardXp`, and `XP_SOURCES` in `packages/db/src/repos/xp.ts` lists no source for them. The only learner-explanation reward in the files read is `teachback` (60 points, APT-502), plus `debate` (35) for a judged verdict.
- **Rules and edge cases:**
  - 1. The `protege_explain` branch of `apps/web/src/server/handlers/dialectic/arena/route.ts` returns the peer's reply and calls no `awardXp`, while the `debate` comment in `xp.ts` says protégé explanations are covered. Spec 28 and ECO-205 own which of the two is right.
  - 2. Adding XP for studio progress would pair with APT-602, since the metrics body is client-controlled.
  - 3. Rewards that count answers could be farmed by repeated choices, as the engine session appends every score (APT-704).
  - 4. The level and achievement systems in `packages/core/src/motivation.ts` have a teach-back achievement and no apprenticeship or analogy one.
- **Data:** None today. A future reward needs a new XP source name and an entry in `XP_SOURCES`.
- **API and events:** None today.
- **UI:** None.
- **Repo placement:** `packages/core/src/xp.ts`, `packages/db/src/repos/xp.ts`, `packages/core/src/motivation.ts`.
- **Dependencies:** APT-502, APT-602, APT-704.
- **Acceptance:**
  - [x] No XP is written from either studio today (no `awardXp` call in the files read).
  - [ ] Spec 28 and this spec agree whether a protege explanation earns `debate` XP.
  - [ ] If studio XP is added, it is computed from server-held, de-duplicated progress.
- **Test plan:** a grep-style test that lists every `awardXp` caller and checks it against the reward table in the spec.
- **Sources:** `packages/core/src/xp.ts` (read); `packages/db/src/repos/xp.ts` (read); `apps/web/src/server/handlers/dialectic/arena/route.ts` (read, `protege_explain` case and `submit_verdict` case); `apps/web/src/server/handlers/apprenticeship/route.ts` (read, no award).
- **Baseline:** [ ] studio rewards not built; the finding is from the files named in Sources.
- **Arabic and RTL:** no direction-specific behavior.
