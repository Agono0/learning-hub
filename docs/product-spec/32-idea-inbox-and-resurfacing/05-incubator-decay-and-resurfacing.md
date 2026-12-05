# 32.5 Incubator decay and resurfacing

**Status:** reachable - `apps/web/app/ideas/page.tsx` exists and the import graph reaches it; `packages/core/tests/ideas.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 57ec4eb of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/ideas.ts` (incubatorScore, ideasToResurface), `packages/db/src/repos/ideas.ts` (updateIdea resurface path), and the Incubator panel in `apps/web/app/ideas/page.tsx`.

### IDE-109 Incubator decay score

- **Parent / sub-features:** area 32. Child IDE-110.
- **What it does:** Every idea carries a decay weight, and `incubatorScore` computes its current freshness as `base * e^(-days / cadence)` clamped to [0, 1]. Days count from the last resurface, or from creation if the idea was never resurfaced. The score answers one question: how much has this idea faded.
- **Rules and edge cases:**
  1. The cadence `resurfaceEveryDays` defaults to 14 and is floored at 1, so a stored 0 cannot divide by zero.
  2. The base weight is the stored `decayScore`, default 1; resurfacing resets that column to 1.0.
  3. Unparseable or future dates contribute zero days, and the result is clamped, so the score can never exceed 1 or go negative.
  4. The function is strictly decreasing in days, property-tested with fast-check over 100 runs.
  5. The function is pure: hosts pass `today`, which keeps tests deterministic and avoids clock coupling.
  6. `getIdeaDetail` recomputes the score at read time; the stored `decay_score` column is the weight, not the live score.
- **Data:** `ideas.resurface_every_days`, `ideas.last_resurfaced_at`, `ideas.decay_score` in `packages/db/src/schema.ts`.
- **API and events:** the computed score rides `GET /api/ideas/[id]` and `GET /ideas/detail?id=` through `getIdeaDetail`. No events.
- **UI:** the Incubator panel bars (see IDE-110).
- **Repo placement:** core `packages/core/src/ideas.ts`; repository `packages/db/src/repos/ideas.ts`; tests `packages/core/tests/ideas.test.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] A fresher idea always scores higher than an older one with the same settings.
  - [ ] A never-resurfaced idea decays from its creation date.
  - [ ] The score stays within [0, 1] for any stored values.
- **Test plan:** property test on monotonic decrease and unit tests on the creation-date fallback in `packages/core/tests/ideas.test.ts`.
- **Sources:** repo verified at 57ec4eb: `packages/core/src/ideas.ts`, `packages/db/src/repos/ideas.ts`, `packages/core/tests/ideas.test.ts`.
- **Baseline:** [x] implemented: incubatorScore ships with property tests.
- **Arabic and RTL:** no direction-specific behavior; dates are ISO strings.

### IDE-110 Resurfacing the most decayed ideas

- **Parent / sub-features:** IDE-109.
- **What it does:** `ideasToResurface` picks the ideas that most need attention: stage not `project`, score strictly below 0.5, most decayed first, top five by default. Resurfacing an idea PATCHes `resurface: true`, which sets `last_resurfaced_at` to now and resets `decay_score` to 1.0, so the idea starts fading again from full strength.
- **Rules and edge cases:**
  1. Ideas at stage `project` are excluded; a promoted idea never nags.
  2. A score of exactly 0.5 is not stale enough; the filter is strictly below.
  3. The Ideas page renders its own inline copy of the decay math and treats a never-resurfaced idea as a flat 14 days old instead of measuring from creation, so fresh creations can look staler than the core function scores them. The divergence is open (see IDE-115).
  4. The page panel applies no 0.5 threshold, so a healthy inbox still lists five rows.
  5. No server route, MCP tool or scheduled job calls `ideasToResurface`; the selection exists only in core and its test (gap, see IDE-115).
  6. `updateIdea` applies resurface before any other field in the same PATCH, all in one transaction.
- **Data:** same columns as IDE-109; resurface writes `last_resurfaced_at`, `decay_score`, `updated_at`.
- **API and events:** `PATCH /api/ideas/[id] { resurface: true }`; `POST /ideas/update { id, resurface: true }`. No events.
- **UI:** Incubator panel titled most decayed on `/ideas`: an amber bar per idea showing the score, plus a Resurface button.
- **Repo placement:** core `packages/core/src/ideas.ts`; repository `packages/db/src/repos/ideas.ts` (updateIdea); handler `apps/web/src/server/handlers/ideas/[id]/route.ts`; page `apps/web/app/ideas/page.tsx`.
- **Dependencies:** IDE-109; IDE-111 for the project-stage exclusion.
- **Acceptance:**
  - [ ] Resurfacing resets the stored decay score to 1.0 and stamps the resurface time.
  - [ ] The core selector returns the most decayed non-project ideas first and skips anything at 0.5 or above.
  - [ ] The page panel never lists a promoted idea.
- **Test plan:** unit test for the selector ordering and exclusions; repository test for the resurface write; manual pass on the panel.
- **Sources:** repo verified at 57ec4eb: `packages/core/src/ideas.ts`, `packages/db/src/repos/ideas.ts`, `apps/web/app/ideas/page.tsx`.
- **Baseline:** [x] implemented: the core selector, the resurface write, `GET /api/ideas/resurface` (`apps/web/src/server/handlers/ideas/resurface/route.ts`) and the headless `GET /ideas/resurface`; the page already calls the core `incubatorScore` and `ideasToResurface` (covered by `apps/web/tests/ideas-api.test.ts`).
- **Arabic and RTL:** the bar width is a percentage and mirrors naturally in RTL. No other direction-specific behavior.
