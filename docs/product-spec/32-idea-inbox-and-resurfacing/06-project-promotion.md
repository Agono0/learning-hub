# 32.6 Project promotion

**Status:** reachable - `apps/web/app/ideas/page.tsx` exists and the import graph reaches it; `packages/core/tests/ideas.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 57ec4eb of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/ideas.ts` (promoteToProject), `packages/db/src/repos/ideas.ts` (updateIdea promote path), `packages/db/src/schema.ts` (projects table), and `apps/web/app/ideas/page.tsx`.

### IDE-111 Promoting an idea to a project

- **Parent / sub-features:** IDE-105.
- **What it does:** AS-BUILT. Owned entry DISC-394 (`docs/product-spec/26-local-sync-device-discovery/103-db-repos-learning.md`) states that promotion to a project goes through core's `promoteToProject`, never a direct status flip. Shipped code allows both paths. The promote path builds and inserts a `projects` row (title, content as description, status active, four starter milestones all undone), sets the idea's stage to `project` and stores `projectId`, all in one transaction. The Ideas page stage advance button can also PATCH stage `project` directly on a validated idea, which flips the stage with no project row and no `projectId`. The divergence stays open for reconciliation.
- **Rules and edge cases:**
  1. `promoteToProject` always starts status `active` with four milestones: define the smallest shippable version, first working draft or prototype, feedback from one real user, ship v0.
  2. The project description falls back to `''` when the idea has no content.
  3. The project keeps `ideaId` and the idea keeps `projectId`, so the link between them is traceable in both directions.
  4. Nothing guards against promoting twice; a second promote inserts a second project row (gap, see IDE-115).
  5. The PATCH response includes the created project so the host can open it.
  6. A direct stage flip to `project` skips milestone creation entirely, and the idea still leaves the incubator because stage `project` is excluded from resurfacing (see IDE-110).
- **Data:** `projects(id, title, description, idea_id, track_id, status, due_date, milestones json, created_at)` in `packages/db/src/schema.ts`; the idea's `stage` and `project_id` columns change.
- **API and events:** `PATCH /api/ideas/[id] { promote: true }`; `POST /ideas/update { id, promote: true }`. No events.
- **UI:** a Project button on every idea card; the stage advance button is the unguarded alternate path.
- **Repo placement:** core `packages/core/src/ideas.ts` (promoteToProject); repository `packages/db/src/repos/ideas.ts` (updateIdea); handler `apps/web/src/server/handlers/ideas/[id]/route.ts`; page `apps/web/app/ideas/page.tsx`; tests `packages/core/tests/ideas.test.ts` and `packages/db/tests/quotes-ideas-repo.test.ts`.
- **Dependencies:** IDE-103; DISC-394 for the conflicting claim; area 19 or the owning planning area for what a project is downstream.
- **Acceptance:**
  - [ ] Promoting creates one project row with four undone milestones and links both sides.
  - [ ] The PATCH response carries the created project.
  - [ ] The reconciliation question (direct stage flip versus promote) is answered and one path is removed or guarded.
- **Test plan:** core unit test for the built fields; repository test for the transactional promote; manual pass over both UI paths to confirm the divergence.
- **Sources:** repo verified at 57ec4eb: `packages/core/src/ideas.ts`, `packages/db/src/repos/ideas.ts`, `apps/web/app/ideas/page.tsx`, `packages/db/src/schema.ts`.
- **Baseline:** [x] implemented: promoteToProject and the transactional updateIdea promote path ship, with the noted divergence.
- **Arabic and RTL:** milestone labels are English strings stored in JSON; no direction-specific behavior.

### IDE-121 The projects table as the promotion target

- **Parent / sub-features:** IDE-111.
- **What it does:** The `projects` table is where promoted ideas land: title, description, optional `ideaId` and `trackId`, status active, done or dropped, an optional due date, and milestones as a JSON array of label and done pairs. Promotion is the table's only writer in the idea flow.
- **Rules and edge cases:**
  1. Milestones default to an empty array; promotion always writes the four starter milestones instead (see IDE-111).
  2. Status defaults to `active`; `done` and `dropped` exist in the type but nothing in the idea flow sets them.
  3. `ideaId` is a plain integer column, not a schema-level foreign key; the sync layer maps `idea_id` to `ideas` with `strictParent: false`, so a project can sync onto a device before its idea exists there.
  4. The sync fingerprint for a project is `title:created_at` (`packages/db/src/sync.ts`).
  5. Unified search indexes the table as kind `project` through `fts_projects` (migration 018) with a LIKE fallback over title and description, but the hit links to `/courses`, which does not list promoted projects; a promoted project is findable but its target page does not show it (gap, see IDE-115).
  6. The `apps/web/app/tasks/projects` pages are the separate `task_projects` surface and never read this table.
- **Data:** `projects(id, title, description, idea_id, track_id, status, due_date, milestones json, created_at)` in `packages/db/src/schema.ts`.
- **API and events:** rows appear through the promote PATCH response (IDE-111) and unified search kind `project`. No events.
- **UI:** a "Projects from ideas" section under the board lists them through `GET /api/ideas/projects`; search hits link to `/ideas?project=<id>`, which highlights the row.
- **Repo placement:** schema `packages/db/src/schema.ts`; writer `packages/db/src/repos/ideas.ts` (updateIdea promote path); search `packages/db/src/repos/search.ts`; FTS `packages/db/src/migrations/018-fts-omni.ts`.
- **Dependencies:** IDE-111; the owning planning area for what a project becomes downstream.
- **Acceptance:**
  - [ ] A promoted idea produces exactly one row with the four milestones and status active.
  - [ ] A unified search for the project title returns a kind `project` hit.
  - [ ] The wrong-target link (`/courses`) is recorded as a gap until a projects page exists.
- **Test plan:** repository test for the inserted row; search test that a promoted project is findable; manual click-through showing the link lands on `/courses`.
- **Sources:** repo verified at 57ec4eb: `packages/db/src/schema.ts`, `packages/db/src/repos/ideas.ts`, `packages/db/src/repos/search.ts`, `packages/db/src/sync.ts`, `packages/db/src/migrations/018-fts-omni.ts`.
- **Baseline:** [x] implemented: the table, writer, sync mapping, search indexing, the reading route and list (`listPromotedProjects`, `PromotedProjects.tsx`). The search hit already pointed at `/ideas` on main, not `/courses` as this entry said; it now carries the project id.
- **Arabic and RTL:** milestone labels are English strings in JSON; no direction-specific behavior.
