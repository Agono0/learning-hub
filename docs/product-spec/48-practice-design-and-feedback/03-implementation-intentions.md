# 48-03 Implementation intentions

**Status:** reachable - `apps/web/src/lib/api.ts` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

Existing coverage: `19-study-planning/28-habit-plan-templates.md` (template content), route and studio contracts in `25-platform-specific/214-api-handlers-j.md`, `199-web-components-n.md`, `244-core-modules-m.md` and `135-web-test-studio-ssr-b.md`. This file states the as-built scoring and projection rules.

### IMI-101 AS-BUILT: plan quality uses substring markers and cannot pass 93

- **Parent / sub-features:** Parent: area 48. Related: `19-study-planning/28-habit-plan-templates.md`.
- **What it does:** `POST /api/implementation-intentions` with `evaluate_plan` returns `{ quality }` for one if-then plan, with four part scores, a quality index and a short rationale per part. A missing `plan` is a 400 `plan is required`. AS-BUILT: the part scores come from text markers matched by substring and a fixed table by trigger kind. The divergence is against the studio's reading of the score as a measure of plan quality; no owned entry states it.
- **Rules and edge cases:**
  1. Trigger specificity starts at 30. Length 15 or more adds 20, length 35 or more adds 10, a time marker adds 20, an event marker adds 20, capped at 100. Time words are matched as whole words by `TIME_MARKER_PATTERN` (`packages/core/src/implementation-intentions/ii-engine.ts:194`), which also accepts a bare colon because "6:30" carries no letters to anchor to, so "same" and "example" score no time bonus; event markers are "after, before, when i, once i, as soon as".
  2. Action operationality starts at 50. A vague word ("try, maybe, somehow, work on, think about, do better") subtracts 30, a concrete verb ("open, write, read, solve, walk, run, review, complete, start, close, put, set") adds 30, length 20 or more adds 10. "try" matches inside "entry" and "set" inside "settle". Both lists can fire, so "try to open" nets 50.
  3. Cue reliability is a fixed value by trigger kind: event 85, place 75, time 65, internal_state 40, whatever the text says.
  4. Obstacle coverage is 90 with an obstacle and a response, 50 with only an obstacle, 15 otherwise. A response with no obstacle gets 15, so it earns no credit.
  5. Index weights are 0.35, 0.25, 0.20, 0.20, rounded and clamped. Operationality tops at 90 (50 + 30 + 10), reliability at 85 and coverage at 90, so the best reachable plan scores `35 + 22.5 + 17 + 18 = 92.5`, which rounds to 93. A score of 100 is impossible.
  6. Text matching is lowercase English only. An Arabic trigger gets the length bonuses and no marker bonus, so it can score at most 60 on specificity.
  7. Nothing is stored or compared with earlier plans.
- **Data:** None stored. Plan shape is `IfThenPlanSchema` (`id`, `goal`, `trigger`, `triggerKind`, `action`, optional `obstacle`, `obstacleResponse`).
- **API and events:** `action: "evaluate_plan"` (the default action).
- **UI:** `ImplementationIntentionsStudio` per `199-web-components-n.md`, computing locally.
- **Repo placement:** `apps/web/src/server/handlers/implementation-intentions/route.ts`, `packages/core/src/implementation-intentions/ii-engine.ts` (`evaluatePlanQuality`).
- **Dependencies:** IMI-102.
- **Acceptance:**
  - [x] A trigger of "after I close my laptop at 6 pm every evening" with an event kind, the action "open the textbook and solve three problems" and a full obstacle plan returns 93.
  - [x] A trigger containing "same" and no time word does not gain the time bonus; `TIME_MARKER_PATTERN` (`packages/core/src/implementation-intentions/ii-engine.ts:194`) anchors the time words to word boundaries.
  - [x] An obstacle response without an obstacle gets coverage 15.
- **Test plan:** Engine tests for the three checks; the second needs word-boundary matching.
- **Sources:** `packages/core/src/implementation-intentions/ii-engine.ts` (read, lines 53 to 270), `apps/web/src/server/handlers/implementation-intentions/route.ts` (read).
- **Baseline:** [x] `evaluatePlanQuality` in `ii-engine.ts`; matching is substring based.
- **Arabic and RTL:** English marker lists only, as in rule 6.

### IMI-102 AS-BUILT: the automaticity projection separates zero adherence from no data

- **Parent / sub-features:** Parent: IMI-101. Related: `25-platform-specific/244-core-modules-m.md`.
- **What it does:** `action: "project"` returns a `projection` from a list of `{ date, performed }` days and a `complexityFactor` (route range 0.25 to 3, default 1). Strength follows `100 * (1 - e^(-k * performedDays))`, where `k = -ln(0.05) / 66 / complexity`, so perfect practice reaches 95 percent after 66 performed days at factor 1.
- **Rules and edge cases:**
  1. Only the count of performed days feeds strength. Dates are checked against `YYYY-MM-DD` shape but never for order, duplicates or gaps, so the same date repeated counts repeatedly and a day skipped between dates costs nothing.
  2. Example at factor 1: 30 performed days give strength 74.4; at factor 3 they give 36.5.
  3. Streak is the count of consecutive performed days at the end of the array as sent. If the client sends days out of date order, the streak follows array order.
  4. Days to automaticity is `ceil(neededPerformedDays / rate)`, where needed is the days left to 95 percent of the asymptote and `rate` is `max(0.05, adherence || 0.5)`. The `|| 0.5` treats an adherence of exactly 0 like an empty list, so a learner who missed every logged day is told the same 132 days as a learner with no data, not a very long time.
  5. Adherence is shown rounded to two decimals, strength to one decimal, and `currentStrength` is capped at 100.
  6. The caveat string cites Lally et al. (2009) and the 18 to 254 day range, and is returned on every call, using an en dash literal.
  7. The projection is not persisted. Habit rows and streaks elsewhere in the product do not read it.
- **Data:** None stored.
- **API and events:** `action: "project"`.
- **UI:** The studio's projection chart (computation local, per `199-web-components-n.md`).
- **Repo placement:** `packages/core/src/implementation-intentions/ii-engine.ts` (`projectAutomaticity`), the route file, `packages/core/src/implementation-intentions/content.ts` (curve constants).
- **Dependencies:** IMI-101.
- **Acceptance:**
  - [x] 30 performed days at factor 1 give strength 74.4.
  - [x] Ten logged days with none performed give a longer estimate than an empty list (corrected Dec 2; both used to give 132; pinned by `packages/core/tests/spec-48-ii-acceptance.test.ts`).
  - [x] A repeated date is counted once (corrected Dec 2; pinned by `packages/core/tests/spec-48-ii-acceptance.test.ts`).
- **Test plan:** Engine tests; the second and third pin a decision when changed.
- **Sources:** `packages/core/src/implementation-intentions/ii-engine.ts` (read, lines 273 to 320), `packages/core/src/implementation-intentions/content.ts` (read, lines 359 to 366), `apps/web/src/server/handlers/implementation-intentions/route.ts` (read).
- **Baseline:** [x] corrected Dec 2: `packages/core/src/implementation-intentions/ii-engine.ts:302` keeps one entry per date (a performed duplicate wins) and `:326` uses `0.5` only when the list is empty, so zero adherence returns the long estimate the entry asks for.
- **Arabic and RTL:** The caveat text is English.

### IMI-103 AS-BUILT: instantiating an unknown template is a 500; the deck always appends every obstacle

- **Parent / sub-features:** Parent: IMI-101. Related: `19-study-planning/28-habit-plan-templates.md`.
- **What it does:** `instantiate` builds a plan from a template id and a goal; `generate_deck` returns `{ cards, count }`. AS-BUILT: errors and the deck scope do not follow the request.
- **Rules and edge cases:**
  1. `instantiate` needs both `templateId` and `goal`, else a 400 `templateId and goal are required`. An unknown template id returns a 404 naming it (`apps/web/src/server/handlers/implementation-intentions/route.ts:81`), before the engine is called.
  2. The new plan id is `plan-<templateId>`, so two goals built from one template share an id. The goal text is stored as given, with no length limit beyond non-empty.
  3. Trigger, action, obstacle and response come from the template's frames. The caller cannot override them in this call.
  4. The deck has one plan-anatomy card per template, then one card per obstacle in the library. When `templateIds` selects a subset, the obstacle cards are still all included, so a one-template export returns that card plus the whole obstacle set.
  5. Unknown template ids in `templateIds` are dropped without a signal.
  6. Cards have `front`, `back`, `tags` and `sourceRef` (`ii-template:<id>` or `ii-obstacle:<id>`), and no scheduler values.
  7. `generate_deck` is also the fall-through for any other action value, though the enum makes that unreachable.
- **Data:** None stored.
- **API and events:** `action: "instantiate"` and `action: "generate_deck"`.
- **UI:** Not confirmed.
- **Repo placement:** `packages/core/src/implementation-intentions/ii-engine.ts` (`instantiateTemplate`, `generateIIFSRSCards`), the route file, `apps/web/src/lib/api.ts`.
- **Dependencies:** IMI-101.
- **Acceptance:**
  - [ ] An unknown template id returns a 404 naming it (fails today, returns 500).
  - [ ] A deck for one template id returns that template's card and only the obstacles the request asked for, or documents that all are included.
  - [ ] Two goals from one template get distinct plan ids (fails today).
- **Test plan:** Handler and engine tests for the three checks.
- **Sources:** `packages/core/src/implementation-intentions/ii-engine.ts` (read, lines 322 to 381), `apps/web/src/server/handlers/implementation-intentions/route.ts` (read), `apps/web/src/lib/api.ts` (read, `withRoute` catch branch).
- **Baseline:** [~] both functions work on the happy path; error mapping and deck scope diverge.
- **Arabic and RTL:** Template frames and card text are English content.

### IMI-104 CLOSED: Arabic plans are scored on Arabic markers (Dec 5)

IMI-101 rule 6 no longer holds. `evaluatePlanQuality` folds the plan text with `normalizeArabic` and checks whole-word Arabic time markers, event markers, vague words and concrete verbs beside the English lists, so an Arabic plan can reach the same 93 as its English twin and an Arabic trigger is no longer capped at 60. English scoring is unchanged and still pinned at 93. IMI-102 and the IMI-103 404 and plan-id acceptance were already on main. Pinned by `packages/core/tests/implementation-intentions-arabic.test.ts`.
