# 43-07 Element interactivity and cognitive flexibility engines

**Status:** reachable - `apps/web/app/flexibility/page.tsx` exists and the import graph reaches it; `packages/core/tests/cognitive-flexibility-engine.test.ts` imports it; not driven in a browser.

Neither theme has a web route: `apps/web/src/server/handlers` holds no interactivity or flexibility handler, and the input schemas (`interactivityAnalysisInputSchema`, `flexibilityEvaluateInputSchema`) are used only inside core and its contract-schema test (`packages/core/tests/td02-contract-schemas.test.ts`). Existing entries DISC-622 (interactivity engine), DISC-599 and PLAT-1210 (flexibility) state their contracts.

### CLO-110 AS-BUILT: element interactivity index counts directed edges against an undirected maximum

- **Parent / sub-features:** Parent: area 43. Related: DISC-622.
- **What it does:** AS-BUILT: `analyzeElementInteractivity` computes coupling density as `edges / (n(n-1)/2)`, the undirected maximum, but the edges are directed (`sourceElementId` to `targetElementId`) and counted one per direction. A suite with edges both ways between two elements gives density 2. The value is not clamped. The divergence is against the function's own definition of density as a share of possible pairs; no owned entry covers it, and it stays open.
- **Rules and edge cases:**
  1. Index is `clamp(10, 100, round(density*40 + avgComplexity*10 + maxDepth*6 + n*2))`. Tiers: 75 or more `extreme`, 50 or more `high`, 30 or more `moderate`, else `low`. The floor of 10 means an empty suite still scores 10 and `low`.
  2. Because density can exceed 1, a dense directed graph reaches `extreme` earlier than the same graph treated as undirected. A reconciliation must change the tier boundaries or the density in one step.
  3. Max depth is found by a depth-first search from every element that removes each element from the visited set on the way back, so it walks every simple path. On a dense graph the cost grows factorially with the element count; the shipped suites are small, but a user-built suite is not capped in the engine (the studio's limit was not checked).
  4. Novice intrinsic load is `sumComplexity * 0.35 + totalCouplingWeight * 0.65`, rounded to one decimal. The comment above it states `sum(c) * (1 + sum(w)/n)`, which is a different formula. Expert intrinsic is the novice value times 0.28.
  5. Extraneous factor is 0 to 3 (default 1): novice extraneous is `factor * 1.5` and expert `factor * 0.5`. Novice germane load never drops below 0.5 in the total, even when intrinsic plus extraneous already exceeds the working-memory limit, so `totalLoad` can exceed the limit by that floor.
  6. Overload is `noviceTotal > workingMemoryThreshold`.
- **Data:** None stored; suites live in `packages/core/src/interactivity/content.ts`.
- **API and events:** None on the web host.
- **UI:** `app/interactivity/page.tsx` renders `ElementInteractivityStudio`.
- **Repo placement:** `packages/core/src/interactivity/element-interactivity-engine.ts`, `apps/web/src/components/ElementInteractivityStudio.tsx`, test `packages/core/tests/element-interactivity-engine.test.ts`.
- **Dependencies:** CLO-103 for the load vocabulary.
- **Acceptance:**
  - [x] Two elements with one edge each way report a density of at most 1; `couplingDensity` counts unordered pairs in a `Set` (`packages/core/src/interactivity/element-interactivity-engine.ts:184`) against `n(n-1)/2`, so a pair linked both ways counts once and the value cannot exceed 1.
  - [ ] A suite of 12 fully linked elements is analysed within a time budget the test sets.
  - [ ] The comment and the code state the same intrinsic-load formula.
- **Test plan:** Engine tests for the three checks; the first and second need the fix and a measured budget.
- **Sources:** `packages/core/src/interactivity/element-interactivity-engine.ts` (read, lines 178 to 262 and 565 to 600), `apps/web/app/interactivity/page.tsx` (read, head).
- **Baseline:** [~] engine and page exist; density and the comment diverge in `element-interactivity-engine.ts`.
- **Arabic and RTL:** Suite labels are English content; no direction handling located.

### CLO-111 Cognitive flexibility composite and rigidity rule as built

- **Parent / sub-features:** Parent: area 43. Related: DISC-599, PLAT-1210.
- **What it does:** `evaluateCognitiveFlexibility(suite, attempts)` reads a session of criss-cross steps (hat, lens, identified theme nodes, diagnosed traps) and returns the perspective dispersion index, hat and lens coverage, criss-cross density, reductive-bias mastery, a 0 to 100 composite, a rigidity flag and one feedback paragraph. The browser studio is the only caller located; nothing is stored.
- **Rules and edge cases:**
  1. Perspective dispersion is Shannon entropy of the six hat counts divided by log2(6), rounded to two decimals. No attempts gives 0.
  2. Criss-cross density is unique identified node ids over the case's node count, rounded to two decimals. Ids that are not in the case still count, so density is capped at 1 only by the clamp.
  3. Reductive-bias mastery is unique diagnosed trap ids over the case's trap count, as a percentage. A case with no traps gives 100.
  4. Composite is `round(pdi*35 + density*25 + mastery/100*25 + lensCount/4*15)`, clamped to 0 to 100. The four lenses are fixed.
  5. Rigidity warning is `pdi < 0.45` or fewer than 3 hats used. It wins over the other feedback. Otherwise mastery below 60 gives the "Moderate" text, else "Exceptional".
  6. A learner can use 6 hats once each and one lens and still be "Exceptional" when traps are all diagnosed, since the lens term only contributes 3.75 of 100 points and is never part of the warning.
  7. With no attempts and a case with no traps the composite is 25 and the warning is on.
  8. The input schema allows at most 100 attempts; each attempt's `studentObservations` is validated as a string and never scored.
- **Data:** None stored; cases are in `packages/core/src/flexibility/content.ts`.
- **API and events:** None on the web host.
- **UI:** `app/flexibility/page.tsx` renders the flexibility studio.
- **Repo placement:** `packages/core/src/flexibility/cognitive-flexibility-engine.ts`, test `packages/core/tests/cognitive-flexibility-engine.test.ts`.
- **Dependencies:** None.
- **Acceptance:**
  - [ ] An empty attempt list returns the rigidity warning and a composite of 0, or 25 for a case with no traps.
  - [ ] A session using only the white hat returns the rigidity warning and PDI 0.
  - [ ] Six distinct hats with all traps diagnosed return "Exceptional".
- **Test plan:** Engine tests; the existing test file may already hold some of these, so check it before adding.
- **Sources:** `packages/core/src/flexibility/cognitive-flexibility-engine.ts` (read, lines 147 to 262 and 393 to 436), `apps/web/app/flexibility/page.tsx` (listed only, 90 lines, not read).
- **Baseline:** [x] engine in `cognitive-flexibility-engine.ts`; no route.
- **Arabic and RTL:** Feedback text is English literals in the engine.

**Dec 5 acceptance update:** CLO-111: rigidity (white hat only, empty list) and the six-hat Exceptional case are pinned in `packages/core/tests/load-scaffolding-spec43.test.ts`. CLO-110 was already fixed on main (undirected pair count, step-budgeted DFS, germane floor at 0) and has tests in `element-interactivity-engine.test.ts`.
