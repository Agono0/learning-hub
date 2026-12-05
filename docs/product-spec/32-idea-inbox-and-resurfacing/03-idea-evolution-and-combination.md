# 32.3 Idea evolution and combination

**Status:** reachable - `apps/web/src/components/ideas/IdeaLinksPanel.tsx` exists and the import graph reaches it; `packages/core/tests/ideas.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 57ec4eb of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/ideas.ts` (evolveIdeas, manualHybrid), `packages/db/src/repos/ideas.ts` (createHybridIdea, createIdeaLink), `apps/web/src/server/handlers/ideas/evolve/route.ts`, and `apps/mcp/src/tools/ideas.ts`.

### IDE-105 Combinatorial evolution of two ideas into a hybrid

- **Parent / sub-features:** area 32. Children IDE-106, IDE-111.
- **What it does:** Two ideas combine into one offspring. With AI configured, the model writes the title and content under a system instruction that requires a concrete mechanism inherited from each parent and a first experiment to try. Without AI, `manualHybrid` builds a deterministic offspring that quotes both parents and poses the crossover question. The offspring is inserted at stage seed tagged `hybrid`, linked from both parents with `parent-of` links, and XP source `idea` (ideaEvolve, 25) is awarded, all in one transaction.
- **Rules and edge cases:**
  1. Both parent ids must exist, or the route returns 404 `idea not found`.
  2. Each parent's content is truncated to 400 characters in the model request.
  3. A failed AI call falls back to `manualHybrid`; when no AI client exists at all, the manual guidance text is appended to the offspring content.
  4. The manual title is `Hybrid: A x B` (multiplication sign) cut at 120 characters.
  5. The response names the mode, `ai` or `manual`, and the Ideas page toast says which produced the offspring.
  6. MCP `idea_evolve` goes through the same transactional repository path as the web route, so offspring, links and XP cannot diverge between hosts (this was a past parity bug, fixed per the header note in `apps/mcp/src/tools/ideas.ts`).
- **Data:** new `ideas` row plus two `idea_links` rows with context `evolution parent A` and `evolution parent B`; one `xp_events` row.
- **API and events:** `POST /api/ideas/evolve { aId, bId }`; MCP `idea_evolve`. No domain events.
- **UI:** select two cards on the board, then the Evolve into hybrid button; a success toast names the mode and the offspring title.
- **Repo placement:** core `packages/core/src/ideas.ts`; repository `packages/db/src/repos/ideas.ts`; handler `apps/web/src/server/handlers/ideas/evolve/route.ts`; MCP `apps/mcp/src/tools/ideas.ts`; tests `packages/core/tests/ideas.test.ts` and `packages/db/tests/quotes-ideas-repo.test.ts`.
- **Dependencies:** ECO-201 and ECO-204 for the evolve XP amount; IDE-106 for parent-of links.
- **Acceptance:**
  - [ ] Evolving two existing ideas creates one offspring with two parent-of links and one XP row in a single transaction.
  - [ ] With AI off, the offspring content contains both parent titles and the crossover question.
  - [ ] A missing parent returns 404.
- **Test plan:** core unit tests (guardrailed request text, manual hybrid keeps parent references); repository test for offspring plus links plus XP; manual run with AI configured and unconfigured.
- **Sources:** repo verified at 57ec4eb: `packages/core/src/ideas.ts`, `packages/db/src/repos/ideas.ts`, `apps/web/src/server/handlers/ideas/evolve/route.ts`, `apps/mcp/src/tools/ideas.ts`.
- **Baseline:** [x] implemented: evolveIdeas, manualHybrid and createHybridIdea ship.
- **Arabic and RTL:** parent content is quoted unchanged, including Arabic text; the 400 character cut counts UTF-16 code units and can split a combining sequence, which is cosmetic only inside model request text.

### IDE-106 Typed directed links between ideas

- **Parent / sub-features:** IDE-103, IDE-105.
- **What it does:** Ideas connect through directed typed links in the spirit of a Zettelkasten: related, supports, contradicts, refines, parent-of. A link carries an optional context string explaining why the two ideas connect.
- **Rules and edge cases:**
  1. Both endpoints reference `ideas.id` with `onDelete: cascade`; deleting an idea also removes all of its links inside the same transaction.
  2. Deletion registers a pending tombstone for the idea, so a synced device cannot resurrect it (see DISC-394).
  3. The link type defaults to `related`; the five types are enforced by zod enums on the web and headless server routes.
  4. Indexes exist on both `from_idea_id` and `to_idea_id`, so both directions read cheaply.
  5. `getIdeaDetail` returns forward links, incoming links and the computed decay score in one call.
  6. `listIdeaLinks` caps at 400 rows; there is no link-creation control on the Ideas page, only MCP and the headless server expose it (gap, see IDE-115).
- **Data:** `idea_links(id, from_idea_id, to_idea_id, type, context, created_at)` in `packages/db/src/schema.ts`.
- **API and events:** MCP `idea_connect`; `POST /ideas/link`; `GET /api/ideas/[id]` returns links and incoming. No events.
- **UI:** each card lists its links with direction, type and context, a remove button and an add form (EN and AR, logical spacing for RTL).
- **Repo placement:** repository `packages/db/src/repos/ideas.ts` (createIdeaLink, listIdeaLinks, deleteIdeaLink); MCP `apps/mcp/src/tools/ideas.ts`; server `apps/server/src/routes/ideas.ts`.
- **Dependencies:** IDE-103; DISC-394 describes the same repository.
- **Acceptance:**
  - [ ] Creating a link with an omitted type stores `related`.
  - [ ] Deleting an idea removes both its outgoing and incoming links.
  - [ ] A deleted idea does not reappear after a sync merge.
- **Test plan:** repository tests in `packages/db/tests/quotes-ideas-repo.test.ts` (create, list, cascade delete); sync tombstone test.
- **Sources:** repo verified at 57ec4eb: `packages/db/src/schema.ts`, `packages/db/src/repos/ideas.ts`, `apps/server/src/routes/ideas.ts`, `apps/mcp/src/tools/ideas.ts`.
- **Baseline:** [x] implemented: storage, repository, MCP and server routes, `GET/POST/DELETE /api/ideas/links` and the link panel on each board card (`apps/web/src/components/ideas/IdeaLinksPanel.tsx`). A self link and a link to a missing idea are refused, a repeat of the same pair and type returns the existing row, and migration 361 enforces it in the table.
- **Arabic and RTL:** context is free Unicode text with no direction-specific handling.
