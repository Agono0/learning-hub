# 43-02 Cognitive load benchmarks and studio

### CLO-104 Benchmark route fallbacks and the client-only studio

- **Parent / sub-features:** Parent: area 43. Related: DISC-960 (route contract), DISC-941 (engine), CLO-103.
- **What it does:** `GET /api/cognitive-load` returns `{ success, capacityLimit: 4.0, benchmarks, baselineProfiles }` where the profiles are three fixed telemetry samples: `optimal_flow`, `cognitive_thrashing` and `cognitive_underload`. `POST /api/cognitive-load` evaluates telemetry with `evaluateComprehensiveCognitiveLoad` and returns `{ success, action, scenarioId, evaluation, activeScaffoldStage }`. Nothing is written. The studio on `/cognitive-load` (`CognitiveLoadStudio`) imports the same core module and makes no API call, so the page computes in the browser and the route serves the CLI, MCP and other hosts.
- **Rules and edge cases:**
  1. `action` is `evaluate_telemetry`, `benchmark_scenario` or `pollock_scaffold`, default `evaluate_telemetry`. The handler never branches on it: all three run the same code and only echo the value back.
  2. An unknown `scenarioId` silently uses `distributed_paxos_consensus`, and the response then reports that scenario's id, so a typo is not an error.
  3. With no `telemetry` body the handler invents one: latency 3800 ms on a 4000 ms baseline, 1 backspace, no errors, mastery 0.7, target difficulty 0.75, and the scenario's element interactivity as the task element count.
  4. Bounds: latency up to 3,600,000 ms, up to 5,000 keystrokes, `recentErrorsInLast5Cards` 0 to 5, effort 1 to 9, element count 1 to 20. Keystrokes are sorted first.
  5. `stageIndex` 1 to 3 picks the scaffold stage; when missing, the stage is the `phaseIndex` of `evaluation.recommendedScaffoldStage`. The lookup runs over the chosen scenario's `defaultScaffoldStages`, and a phase with no match falls back to the first stage, so the response can show a stage that is not the recommended one.
  6. The CLI command `clt` (`benchmarks` or `evaluate`) calls the same engine with no database access, so the two hosts agree for equal telemetry; its flag defaults were not compared with this route.
- **Data:** None stored. Content: `CALIBRATED_COGNITIVE_LOAD_SCENARIOS` in `intrinsic-load-engine.ts`.
- **API and events:** `GET` and `POST /api/cognitive-load`. No events.
- **UI:** The `/cognitive-load` page hosts `CognitiveLoadStudio`. Studio state is client-side only, with no persisted history.
- **Repo placement:** `apps/web/src/server/handlers/cognitive-load/route.ts`, `apps/web/app/cognitive-load/page.tsx`, `apps/web/src/components/CognitiveLoadStudio.tsx`, `apps/cli/src/commands/cognitive-load.ts`, `packages/core/src/cognitive-load/intrinsic-load-engine.ts`.
- **Dependencies:** CLO-103.
- **Acceptance:**
  - [ ] A POST with an unknown scenario id returns the Paxos scenario id (documents the fallback).
  - [ ] A POST with `stageIndex` 2 returns `activeScaffoldStage.phaseIndex` 2.
  - [ ] An empty POST returns an evaluation built from the documented default telemetry.
- **Test plan:** Handler tests for the three checks; the first pins the fallback on purpose so a change is visible.
- **Sources:** `apps/web/src/server/handlers/cognitive-load/route.ts` (read), `apps/web/app/cognitive-load/page.tsx` (read), `apps/web/src/components/CognitiveLoadStudio.tsx` (read, imports and API-call count), `apps/cli/src/commands/cognitive-load.ts` (read, header), `packages/core/src/cognitive-load/intrinsic-load-engine.ts` (read).
- **Baseline:** [x] route, page and studio in the files above; no persistence.
- **Arabic and RTL:** Page copy is English literals; no RTL handling was located in the studio.

**Dec 5 acceptance update:** CLO-104: `stageIndex` 2 returns phaseIndex 2, pinned in `apps/web/tests/load-scaffolding-acceptance.test.ts`.
