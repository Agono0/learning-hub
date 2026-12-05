# 32.7 Idea tags and search

**Status:** reachable - `apps/web/app/ideas/page.tsx` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 57ec4eb of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/db/src/schema.ts` (tags column), `packages/db/src/repos/ideas.ts` (ideaSearch), `packages/db/src/repos/search.ts` (unified search kind idea), `packages/db/src/migrations/003-fts-search.ts` (fts_ideas), and `apps/server/src/routes/ideas.ts`.

### IDE-112 Idea tags as stored metadata

- **Parent / sub-features:** IDE-103.
- **What it does:** Every idea carries a `tags` array, stored as a JSON text column with default `[]`, settable at create and at patch time from any host that accepts tags.
- **Rules and edge cases:**
  1. Tags are a JSON array of strings; there is no tag table and no referential integrity.
  2. The headless server bounds tags to 20 entries of 40 characters each; the web create schema accepts tags without bounds (see IDE-114).
  3. A hybrid offspring is tagged `hybrid` automatically by `createHybridIdea`.
  4. Tags are not rendered on the Ideas page and are not matched by idea search, so today they are write-only metadata (gap, see IDE-115).
  5. The MCP `idea_create` tool accepts tags; the CLI capture command sets none.
  6. A patch that omits tags leaves them unchanged; an explicit empty array clears them.
- **Data:** `ideas.tags` JSON `string[]` in `packages/db/src/schema.ts`.
- **API and events:** tags ride `POST /api/ideas`, `PATCH /api/ideas/[id]`, `POST /ideas`, `POST /ideas/update` and MCP `idea_create`. No events.
- **UI:** none; the page's Idea interface declares tags but renders no chip or filter.
- **Repo placement:** schema `packages/db/src/schema.ts`; repository `packages/db/src/repos/ideas.ts`; hybrid tagging in `packages/db/src/repos/ideas.ts` (createHybridIdea).
- **Dependencies:** IDE-103.
- **Acceptance:**
  - [ ] Tags round-trip unchanged through create and patch.
  - [ ] A hybrid offspring carries the `hybrid` tag.
  - [ ] The spec records the missing UI as a gap rather than implying one exists.
- **Test plan:** repository test for tag persistence; manual check that the page renders no tag UI.
- **Sources:** repo verified at 57ec4eb: `packages/db/src/schema.ts`, `packages/db/src/repos/ideas.ts`, `apps/web/app/ideas/page.tsx`.
- **Baseline:** [x] implemented: storage and API, tag chips and the exact-tag board filter (`listIdeas` `tag`), and `ideaSearch` now matches tags (tests in `packages/db/tests/idea-links-projects.test.ts`). Unified-search FTS over tags stays with IDE-113.
- **Arabic and RTL:** tags are free Unicode strings with no normalization or direction handling.

### IDE-113 Finding ideas: keyword search, FTS and unified search

- **Parent / sub-features:** IDE-103.
- **What it does:** Three read paths find ideas. `ideaSearch` runs a LIKE query over title and content, most recently updated first, default limit 25. Migration 003 maintains an FTS5 table `fts_ideas` over title plus content, kept in sync by insert, update and delete triggers. Unified search (`/api/search`, the command palette) includes kind `idea` through `packages/db/src/repos/search.ts` with the FTS table and a LIKE fallback, linking hits to `/ideas`.
- **Rules and edge cases:**
  1. The LIKE pattern is not escaped, so a query containing `%` or `_` acts as a wildcard rather than literal text.
  2. `ideaSearch` has one shared definition in the repository; the MCP `idea_search` tool previously carried an inline copy and now calls the repository (per the header note in `packages/db/src/repos/ideas.ts`).
  3. The headless server bounds the query to 200 characters and the limit to 100.
  4. Search matches title and content only; tags and link context are not indexed.
  5. The FTS triggers rebuild the row on every insert, update and delete, so the index cannot drift from the table within one database.
  6. Unified search labels the kind `Ideas` in `apps/web/src/lib/search-kinds.ts`.
- **Data:** `fts_ideas(ref UNINDEXED, text)` virtual table from `packages/db/src/migrations/003-fts-search.ts`.
- **API and events:** `GET /ideas/search?q=&limit=`, MCP `idea_search`, `GET /api/search?q=`. No events.
- **UI:** the global search palette and `/search` page render idea hits; the ideas board itself has no local search box.
- **Repo placement:** repository `packages/db/src/repos/ideas.ts` (ideaSearch) and `packages/db/src/repos/search.ts`; migration `packages/db/src/migrations/003-fts-search.ts`; server `apps/server/src/routes/ideas.ts`; handler `apps/web/src/server/handlers/search/route.ts`.
- **Dependencies:** IDE-103; the unified search surface belongs to its owning area.
- **Acceptance:**
  - [ ] A keyword in a title or content finds the idea through all three paths.
  - [ ] Insert, edit and delete of an idea are reflected in FTS results.
  - [ ] A query with wildcard characters does not error; it matches as a pattern.
- **Test plan:** repository test for ideaSearch ordering and limit; migration test for trigger sync; manual palette search for an idea title.
- **Sources:** repo verified at 57ec4eb: `packages/db/src/repos/ideas.ts`, `packages/db/src/repos/search.ts`, `packages/db/src/migrations/003-fts-search.ts`, `apps/web/src/server/handlers/search/route.ts`.
- **Baseline:** [x] implemented: ideaSearch, fts_ideas with triggers, and the unified search kind all ship.
- **Arabic and RTL:** LIKE matching is substring-based and works for Arabic text; FTS5's unicode61 tokenizer segments Arabic script but applies no stemming or diacritic folding, so matches are literal-form matches.
