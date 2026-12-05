# 32.8 Idea limits and gaps

**Status:** reachable - `apps/web/app/ideas/page.tsx` exists and the import graph reaches it; `packages/core/tests/ideas.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 57ec4eb of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/db/src/limits.ts`, the zod schemas in `apps/server/src/routes/ideas.ts` and `apps/web/src/server/handlers/ideas/`, and the gap evidence cited per item.

### IDE-114 Limits and validation bounds

- **Parent / sub-features:** area 32.
- **What it does:** Bounded reads and writes keep the inbox cheap. `rowLimit` clamps every list read to a finite integer in [0, 10,000]. List reads default to 200 ideas and 400 links, search defaults to 25, the headless server bounds field sizes, and brainwriting bounds its paid model request.
- **Rules and edge cases:**
  1. `listIdeas` defaults to 200 rows; a larger inbox truncates silently because the board has no pagination.
  2. The headless server list accepts a limit up to 500 and treats `status` as an alias of `stage`.
  3. The web create schema has no title or content maximum; the headless server adds title max 200, content max 20,000, tags 20 of 40. The hosts diverge and the divergence is open.
  4. Brainwriting caps: topic 500 characters, 50 user ideas of 1,000 characters each (see IDE-107).
  5. The server search route caps the query at 200 characters and the limit at 100.
  6. `rowLimit` always returns a finite integer within [0, max], so a hostile or corrupt limit cannot become an unbounded read.
- **Data:** no columns; bounds live in validation and repository defaults.
- **API and events:** applies to every route and MCP tool in this folder. No events.
- **UI:** no limit indicators; truncation is invisible to the user.
- **Repo placement:** `packages/db/src/limits.ts`; `packages/db/src/repos/ideas.ts`; `apps/server/src/routes/ideas.ts`; `apps/web/src/server/handlers/ideas/route.ts` and `brainwrite/route.ts`.
- **Dependencies:** IDE-103, IDE-104, IDE-107, IDE-113.
- **Acceptance:**
  - [ ] A list call above the cap returns at most the capped number of rows.
  - [ ] Over-limit fields are rejected with a validation error on the headless server.
  - [ ] The web and server bounds either match or the divergence is recorded here.
- **Test plan:** unit test for rowLimit edges; handler validation tests at each cap; manual check of board behavior past 200 ideas.
- **Sources:** repo verified at 57ec4eb: `packages/db/src/limits.ts`, `packages/db/src/repos/ideas.ts`, `apps/server/src/routes/ideas.ts`, `apps/web/src/server/handlers/ideas/brainwrite/route.ts`.
- **Baseline:** [x] implemented: limits and schemas ship; host divergence recorded.
- **Arabic and RTL:** no direction-specific behavior.

### IDE-115 Known gaps in the idea system

- **Parent / sub-features:** area 32.
- **What it does:** AS-BUILT. This entry is the honest register of shipped gaps found while grounding this folder; each item names its evidence, and none is silently worked around in the other entries. Two items contradict owned entries: ECO-204 (`docs/product-spec/31-learning-economy-and-forest-world/02-reward-table-and-xp-sources.md`) says an idea capture pays ten XP, but no call site awards `XP_REWARDS.ideaCapture`; DISC-394's never-a-direct-flip claim is contradicted by the stage button (see IDE-111). Both divergences stay open for reconciliation.
- **Rules and edge cases:** the gaps, each with its evidence:
  1. `ideasToResurface` has no caller outside `packages/core/tests/ideas.test.ts`; the Ideas page reimplements the decay math inline and diverges for never-resurfaced ideas, which it scores as a flat 14 days old (see IDE-110).
  2. Capture pays no XP: `XP_REWARDS.ideaCapture` (10) in `packages/core/src/xp.ts` is defined but unused, and `XP_SOURCES` in `packages/db/src/repos/xp.ts` maps `idea` to ideaEvolve only (contradicts ECO-204, noted above).
  3. Tags are stored but never rendered or searched (see IDE-112).
  4. The council feature on the Ideas page (four personas, `chat_sessions` kind `council`, route `apps/web/src/server/handlers/ideas/council/route.ts`) has no assigned file in this folder; its AI transport entries are covered by folder 13 (AIF-004) and session storage by folder 26.
  5. Re-promoting an idea inserts a second project row; no guard exists (see IDE-111).
  6. Web `DELETE /api/ideas/[id]` returns ok true even when nothing was deleted, while the headless server returns 404 for the same case; the hosts diverge.
  7. Unified search indexes promoted projects as kind `project`, but the hit links to `/courses`, which does not list them (see IDE-121).
  8. The Ideas page has no delete button; deletion is reachable only through the API (see IDE-119).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** evidence files named per item above.
- **Dependencies:** IDE-110, IDE-111, IDE-112; ECO-204; DISC-394.
- **Acceptance:**
  - [ ] Each gap links to the file that proves it.
  - [ ] The two owned-entry contradictions are recorded with their entry IDs.
  - [ ] Each gap is either fixed or explicitly accepted by the spec owner.
- **Test plan:** none; this is a tracking entry. Fixes get their own tests in the entries that own the behavior.
- **Sources:** repo verified at 57ec4eb: `packages/core/src/xp.ts`, `packages/db/src/repos/xp.ts`, `packages/core/src/ideas.ts`, `apps/web/app/ideas/page.tsx`, `apps/web/src/server/handlers/ideas/[id]/route.ts`, `apps/server/src/routes/ideas.ts`.
- **Baseline:** [~] partly: items 1, 3, 5, 6, 7 and 8 are fixed on main (core selector route and page, tag chips and search, re-promote guard, 404 on a missing delete, project search link, delete button). Item 2, capture XP, is open and belongs to ECO-204 in folder 31.
- **Arabic and RTL:** no direction-specific behavior.
