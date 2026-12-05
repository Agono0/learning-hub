# 32.2 Idea capture and inbox

**Status:** reachable - `apps/web/app/api/ideas/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/branched-nav.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 57ec4eb of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/ideas.ts`, `packages/db/src/schema.ts`, the web handlers under `apps/web/src/server/handlers/ideas/`, `apps/server/src/routes/ideas.ts`, `apps/mcp/src/tools/ideas.ts`, `apps/cli/src/commands/capture.ts`, and `apps/web/app/ideas/page.tsx`.

### IDE-103 Capture into the idea inbox from four hosts

- **Parent / sub-features:** area 32. Children IDE-104, IDE-106.
- **What it does:** An idea is captured as one row in the `ideas` table, stage `seed` by default. Four hosts share a single repository function: the capture field on the Ideas page, the CLI `capture` command, the MCP `idea_create` tool and the headless server `POST /ideas`.
- **Rules and edge cases:**
  1. Title is required; the web schema trims it and rejects an empty title with `title required`.
  2. The CLI truncates the title at 120 characters but keeps the full text in content.
  3. The headless server adds bounds the web schema does not: title max 200, content max 20,000, at most 20 tags of 40 characters each (see IDE-114).
  4. Create can wire one link atomically through `linkedTo { ideaId, type, context }`, written in the same transaction as the idea.
  5. Defaults: content `''`, stage `seed`, tags `[]`, resurfaceEveryDays 14, decayScore 1.0.
  6. Capture awards no XP. `XP_REWARDS.ideaCapture` (10) exists in `packages/core/src/xp.ts` but no call site uses it; this contradicts ECO-204, which says an idea capture pays ten. See IDE-115.
- **Data:** `ideas(id, title, content, stage, project_id, tags json, resurface_every_days, last_resurfaced_at, decay_score, created_at, updated_at)` in `packages/db/src/schema.ts`, runtime DDL generated in `packages/db/src/schema-ddl.ts`, index `ideas_stage_idx`.
- **API and events:** `POST /api/ideas` (`apps/web/src/server/handlers/ideas/route.ts`), `POST /ideas` (`apps/server/src/routes/ideas.ts`), MCP `idea_create` (`apps/mcp/src/tools/ideas.ts`), CLI `learning-hub capture` (`apps/cli/src/commands/capture.ts`). No events emitted.
- **UI:** capture input on `/ideas` with Enter-to-save and a Capture button; errors surface in a warning callout.
- **Repo placement:** repository `packages/db/src/repos/ideas.ts` (createIdea); hosts above; tests `packages/db/tests/quotes-ideas-repo.test.ts`.
- **Dependencies:** IDE-106 for the linkedTo link type; ECO-204 for the unpaid capture XP.
- **Acceptance:**
  - [ ] An empty title is rejected on web and server.
  - [ ] A capture with linkedTo creates the idea and the link in one transaction.
  - [ ] All four hosts land the same row shape with stage seed.
- **Test plan:** repository tests in `packages/db/tests/quotes-ideas-repo.test.ts`; manual CLI run; handler test posting with linkedTo.
- **Sources:** repo verified at 57ec4eb: `packages/db/src/repos/ideas.ts`, `apps/cli/src/commands/capture.ts`, `apps/server/src/routes/ideas.ts`, `apps/mcp/src/tools/ideas.ts`.
- **Baseline:** [x] implemented: `packages/db/src/repos/ideas.ts` createIdea and all four hosts ship.
- **Arabic and RTL:** titles and content store Unicode text unchanged; the input follows content direction. No numerals or calendar behavior.

### IDE-104 Inbox board lists ideas by stage

- **Parent / sub-features:** IDE-103.
- **What it does:** The Ideas page renders a four-column board (Seeds, Growing, Validated, Projects) fed by `GET /api/ideas`, which returns ideas most recently updated first plus every idea link. A `?stage=` query narrows the list.
- **Rules and edge cases:**
  1. The stage filter passes through only the four valid stage values; an unknown value is treated as unfiltered, never as an error.
  2. The list is capped at 200 rows through `rowLimit` (`packages/db/src/limits.ts`); a larger inbox truncates silently because the board has no pagination (see IDE-114).
  3. The stage advance button moves an idea exactly one step up the ladder and stops at project; on a validated idea it writes stage `project` directly (see IDE-111).
  4. An empty board shows an EmptyState ("No ideas yet"); loading shows four skeleton columns; a failed fetch shows a warning callout.
  5. A card shows title and two clamped lines of content; tags are not rendered (see IDE-112).
  6. The MCP `idea_list_inbox` tool reuses the same repository ordering and filter, limited to 50 seeds.
- **Data:** the `ideas` row shape; the full `idea_links` list rides the same response.
- **API and events:** `GET /api/ideas?stage=`, `GET /ideas?stage=|status=&limit=`, MCP `idea_list_inbox`. No events.
- **UI:** `/ideas` board with per-stage SectionHeader counts; nav entry in `apps/web/src/components/nav.ts` (label Ideas).
- **Repo placement:** repository `packages/db/src/repos/ideas.ts` (listIdeas); handler `apps/web/src/server/handlers/ideas/route.ts`; page `apps/web/app/ideas/page.tsx`.
- **Dependencies:** IDE-103.
- **Acceptance:**
  - [ ] The board groups every listed idea under its stage column with correct counts.
  - [ ] An invalid stage query returns the unfiltered list.
  - [ ] Empty, loading and error states render as specified.
- **Test plan:** repository test for ordering and stage filter in `packages/db/tests/quotes-ideas-repo.test.ts`; manual pass over the three UI states.
- **Sources:** repo verified at 57ec4eb: `packages/db/src/repos/ideas.ts`, `apps/web/app/ideas/page.tsx`, `apps/web/src/components/nav.ts`.
- **Baseline:** [x] implemented: listIdeas and the board ship.
- **Arabic and RTL:** column order should mirror in RTL layout; titles render in content direction. No folding or numeral behavior.

### IDE-116 CLI quick capture command

- **Parent / sub-features:** IDE-103.
- **What it does:** `learning-hub capture "idea text"` writes an idea into the inbox from a shell, through the same shared repository the web, MCP and server hosts use. It is the fastest capture path: one command, one row.
- **Rules and edge cases:**
  1. Empty or whitespace-only text prints the usage line to stderr and exits with code 1; nothing is written.
  2. The title is the trimmed text cut at 120 characters; the full untruncated text is kept in content, so nothing is lost.
  3. The command sets no tags, stage or resurface cadence, so repository defaults apply (stage seed, 14 days).
  4. On success it prints a confirmation naming the new idea id and the truncated title.
  5. Arguments are joined with single spaces, so shell quoting only matters for preserving spacing.
- **Data:** one `ideas` row; no links, no tags.
- **API and events:** CLI command `capture` in `apps/cli/src/commands/capture.ts`, registered in `apps/cli/src/commands/registry.ts` with usage `"text"`. No events.
- **UI:** terminal output only: usage on misuse, a one-line confirmation on success.
- **Repo placement:** `apps/cli/src/commands/capture.ts`; `apps/cli/src/commands/registry.ts`; repository `packages/db/src/repos/ideas.ts`.
- **Dependencies:** IDE-103.
- **Acceptance:**
  - [ ] Capturing text creates one idea at stage seed with the full text in content.
  - [ ] An empty invocation exits 1 and writes nothing.
  - [ ] A text longer than 120 characters keeps the full body in content.
- **Test plan:** manual: run with and without text, then confirm the row through `GET /ideas` or the board.
- **Sources:** repo verified at 57ec4eb: `apps/cli/src/commands/capture.ts`, `apps/cli/src/commands/registry.ts`, `packages/db/src/repos/ideas.ts`.
- **Baseline:** [x] implemented: the capture command ships.
- **Arabic and RTL:** Arabic text passes through unchanged; the 120 character title cut counts UTF-16 code units. Terminal direction follows the emulator.

### IDE-117 MCP idea tools

- **Parent / sub-features:** IDE-103.
- **What it does:** Five MCP tools expose the idea system to model clients: `idea_create`, `idea_search`, `idea_connect`, `idea_evolve` and `idea_list_inbox`. All persistence goes through the shared repository, so MCP, web and CLI share one set of queries and one XP semantics.
- **Rules and edge cases:**
  1. `idea_create` captures at stage seed with optional tags and content.
  2. `idea_search` wraps the repository `ideaSearch` with a required non-empty query string.
  3. `idea_connect` defaults the link type to `related` and its context parameter is documented as why the two ideas connect.
  4. `idea_evolve` resolves the AI client through `aiClientOrNull`: on any registration or usage error it logs and falls back to the deterministic manual merge, so the tool never fails for lack of AI.
  5. `idea_evolve` returns ok false naming the missing parent id instead of throwing when a parent does not exist.
  6. `idea_list_inbox` lists seed-stage ideas only, limit 50, most recently updated first, the repository ordering shared with the web inbox.
  7. The tools file header records a fixed parity bug: `idea_evolve` previously inserted offspring and links inline, bypassing the transactional repository path and awarding no XP.
- **Data:** same rows as IDE-103, IDE-105 and IDE-106.
- **API and events:** the five tool names above, registered in `apps/mcp/src/tools/ideas.ts`. No events.
- **UI:** none; MCP clients render the returned JSON.
- **Repo placement:** `apps/mcp/src/tools/ideas.ts`; repository `packages/db/src/repos/ideas.ts`; core `packages/core/src/ideas.ts`.
- **Dependencies:** IDE-103, IDE-105, IDE-106.
- **Acceptance:**
  - [ ] Each tool performs the same write or read as its web counterpart.
  - [ ] `idea_evolve` with no AI configured still returns an offspring with mode manual.
  - [ ] `idea_evolve` with a missing parent returns ok false and writes nothing.
- **Test plan:** tool-level tests with a stub client; manual run through an MCP client for all five tools.
- **Sources:** repo verified at 57ec4eb: `apps/mcp/src/tools/ideas.ts`, `packages/db/src/repos/ideas.ts`.
- **Baseline:** [x] implemented: all five tools ship.
- **Arabic and RTL:** no direction-specific behavior; tool inputs and outputs are plain Unicode text.

### IDE-118 Headless server idea routes

- **Parent / sub-features:** IDE-103.
- **What it does:** The headless server exposes seven idea routes as a `Route[]` table: `POST /ideas`, `GET /ideas`, `GET /ideas/detail`, `GET /ideas/search`, `POST /ideas/update`, `POST /ideas/link` and `POST /ideas/delete`, composed in `apps/server/src/routes/index.ts`.
- **Rules and edge cases:**
  1. The table has no DELETE method, so deletion is a POST on `/ideas/delete` with an id query parameter.
  2. Deleting a missing idea returns 404 `idea not found`, unlike the web route which always answers ok true (divergence, see IDE-115).
  3. `GET /ideas` accepts `status` as an alias of `stage`, and a limit up to 500.
  4. Every body validates through zod: title max 200, content max 20,000, at most 20 tags of 40 characters, link context max 1,000.
  5. `POST /ideas/update` returns the created project or null in its project field, matching the web PATCH shape.
  6. The file header records the split from the former routes monolith (TD-11) with handlers, validation and table pattern unchanged.
- **Data:** same rows as IDE-103, IDE-105, IDE-106 and IDE-111.
- **API and events:** the seven routes above. No events.
- **UI:** none; this is the headless surface other apps can sit on.
- **Repo placement:** `apps/server/src/routes/ideas.ts`; composition `apps/server/src/routes/index.ts`; repository `packages/db/src/repos/ideas.ts`.
- **Dependencies:** IDE-103, IDE-104, IDE-106, IDE-111, IDE-113, IDE-119.
- **Acceptance:**
  - [ ] All seven routes validate input and reach the shared repository.
  - [ ] `?status=` filters exactly like `?stage=`.
  - [ ] Delete of an unknown id returns 404.
- **Test plan:** route tests over the table with a temporary database; manual curl pass over all seven.
- **Sources:** repo verified at 57ec4eb: `apps/server/src/routes/ideas.ts`.
- **Baseline:** [x] implemented: the route table ships.
- **Arabic and RTL:** no direction-specific behavior.

### IDE-119 Idea deletion and sync tombstones

- **Parent / sub-features:** IDE-103, IDE-106.
- **What it does:** `deleteIdea` removes an idea and every link that touches it in one transaction, and records a pending tombstone so the deletion survives sync merges across devices instead of the idea reappearing.
- **Rules and edge cases:**
  1. Links where the idea is either endpoint (`from_idea_id` or `to_idea_id`) are deleted first, then the idea row, all in one transaction.
  2. `pendingTombstone('ideas', id)` is prepared before the write and committed only when the delete actually removed a row, so a no-op delete leaves no tombstone.
  3. The repository returns whether a row was deleted; the web handler ignores that and always answers ok true, while the headless server answers 404 (divergence, see IDE-115).
  4. Sync fingerprints identify an idea as `title:created_at` and a link as `from:to:type` (`packages/db/src/sync.ts`), which is what lets a tombstone cancel a re-arriving copy.
  5. The `idea_links` table itself is not tombstoned per link; deleting the idea covers its links through the cascade.
- **Data:** deletes from `ideas` and `idea_links`; tombstone state in `packages/db/src/sync.ts`.
- **API and events:** `DELETE /api/ideas/[id]`; `POST /ideas/delete?id=`. No events.
- **UI:** no delete button on the Ideas page; deletion is reachable through the API only (see IDE-115).
- **Repo placement:** repository `packages/db/src/repos/ideas.ts` (deleteIdea); sync `packages/db/src/sync.ts` (pendingTombstone, fingerprint keys); handlers `apps/web/src/server/handlers/ideas/[id]/route.ts` and `apps/server/src/routes/ideas.ts`.
- **Dependencies:** IDE-106; folder 26 owns the sync engine.
- **Acceptance:**
  - [ ] Deleting an idea removes its incoming and outgoing links in the same transaction.
  - [ ] A tombstone is recorded exactly when a row was deleted.
  - [ ] A synced device does not resurrect the deleted idea.
- **Test plan:** repository cascade test in `packages/db/tests/quotes-ideas-repo.test.ts`; sync merge test with a tombstone.
- **Sources:** repo verified at 57ec4eb: `packages/db/src/repos/ideas.ts`, `packages/db/src/sync.ts`, `apps/web/src/server/handlers/ideas/[id]/route.ts`, `apps/server/src/routes/ideas.ts`.
- **Baseline:** [x] implemented: deleteIdea with cascade and tombstone ships.
- **Arabic and RTL:** no direction-specific behavior.

### IDE-120 Web handler layer: runtime-neutral handlers, shims and the registry

- **Parent / sub-features:** IDE-103.
- **What it does:** Every `/api/ideas` route exists twice: a runtime-neutral handler under `apps/web/src/server/handlers/ideas/` that holds all logic, and a thin shim under `apps/web/app/api/ideas/` that re-exports it. The hub registry `apps/web/src/hub/handlers-registry.ts` registers all five handler modules by path so the hub runtime can serve the same handlers.
- **Rules and edge cases:**
  1. Shims contain no logic, only re-exports, so behavior lives in exactly one file per route.
  2. All five shims pin `export const runtime = 'nodejs'`.
  3. The registry maps `ideas`, `ideas/[id]`, `ideas/brainwrite`, `ideas/council` and `ideas/evolve` to their modules.
  4. Adding a route means one handler, one shim and one registry line; missing any of the three leaves the route unreachable in one runtime.
  5. Handlers import repository and core packages directly; the shim boundary is what keeps the app-router surface free of that graph.
- **Data:** none.
- **API and events:** the five `/api/ideas` routes. No events.
- **UI:** none.
- **Repo placement:** handlers `apps/web/src/server/handlers/ideas/`; shims `apps/web/app/api/ideas/`; registry `apps/web/src/hub/handlers-registry.ts`.
- **Dependencies:** IDE-103, IDE-105, IDE-107.
- **Acceptance:**
  - [ ] Each shim re-exports the same verbs its handler defines.
  - [ ] Each registry entry resolves to an existing handler module.
  - [ ] No logic lives in a shim.
- **Test plan:** import test asserting shim and handler verb parity; registry smoke test.
- **Sources:** repo verified at 57ec4eb: `apps/web/app/api/ideas/route.ts`, `apps/web/app/api/ideas/[id]/route.ts`, `apps/web/app/api/ideas/brainwrite/route.ts`, `apps/web/app/api/ideas/evolve/route.ts`, `apps/web/app/api/ideas/council/route.ts`, `apps/web/src/hub/handlers-registry.ts`.
- **Baseline:** [x] implemented: all five shims and registry entries ship.
- **Arabic and RTL:** no direction-specific behavior.
