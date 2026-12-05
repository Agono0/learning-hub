# 05.31 Cross workspace links

Links between pages in different workspaces of the same person: addressing, display, permission checks, and what happens when a person has no access. PGS-204 owns cross workspace search and PGS-220 the switcher. This file owns link rules across workspaces.

Research: `../research/anytype-inventory-03-collaboration-sharing.md` (spaces as separate scopes), `../research/notion-inventory-04-sharing.md` (links across workspaces), `../research/obsidian-inventory-05-sync.md` (separate vaults). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The data model has one workspace scope. Links point to note ids in that scope. No cross workspace addressing exists.

### KNW-450 [ ] Cross workspace address

- **Parent / sub-features:** parent KNW-450. Children .1 form, .2 stability, .3 parse.
- **What it does:** A link can point to a page in another workspace by a stable address.
- **Rules and edge cases:**
  1. The address holds the workspace id and the page id, both opaque.
  2. A typed form `[[ws:Name/Title]]` is resolved to the ids when the link is created.
  3. The stored link never holds the workspace name or page title.
  4. A rename of either does not break the link.
  5. The address is the same for every person; access decides what they see.
  6. A link to a deleted workspace shows Unavailable.
  7. An address with an unknown workspace id shows the same state as no access.
  8. The parser rejects names with a slash inside the workspace part.
- **Data:** `note_links.target_workspace_id` nullable. New migration, number assigned at implementation.
- **API and events:** `GET /api/links/resolve?ws=&page=`.
- **UI:** a link chip with a workspace tag.
- **Repo placement:** `packages/core/src/links/cross-address.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] Ids are stored not names.
  - [ ] Unknown and no access look alike.
  - [ ] Renames do not break links.
- **Test plan:** parse tests; rename tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Workspace names keep script and isolate bidi.

### KNW-451 [ ] Display and hover across workspaces

- **Parent / sub-features:** parent KNW-450. Children .1 chip, .2 peek, .3 badge.
- **What it does:** A cross workspace link looks different so a person knows it leaves the workspace.
- **Rules and edge cases:**
  1. The chip shows the target page title and a small workspace label with the workspace name or icon.
  2. Clicking opens the other workspace and the page; the switch is announced.
  3. The peek works only if the person is signed in to the target workspace.
  4. A peek of a target the person cannot read shows No access.
  5. Backlinks in the target workspace show the source workspace label if the person can read the source.
  6. The chip has an accessible name including the workspace.
  7. Opening in a new tab keeps the current workspace in this tab.
  8. A link to the same workspace is displayed as a normal link.
- **Data:** none.
- **API and events:** resolve route.
- **UI:** a workspace badge.
- **Repo placement:** `apps/web/src/components/editor/CrossLinkChip.tsx` (new).
- **Dependencies:** KNW-450.
- **Acceptance:**
  - [ ] The switch is announced.
  - [ ] Peek requires sign in.
  - [ ] Chip names the workspace.
- **Test plan:** chip tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Badge sits at the inline end.

### KNW-452 [ ] Permissions and leaks across workspaces

- **Parent / sub-features:** parent KNW-450. Children .1 target, .2 source, .3 audit.
- **What it does:** Cross links never reveal more than each workspace allows.
- **Rules and edge cases:**
  1. Resolving a link needs read access in the target workspace for the current person.
  2. Readers of the source who lack access to the target see No access, with no title.
  3. Creating a cross link needs read access to the target at creation time.
  4. Losing access later leaves the link intact and shows No access.
  5. The target workspace shows backlinks from other workspaces only to people who can read the source.
  6. Workspace admins can turn off cross workspace links for members.
  7. Turning off leaves existing links as plain text with the label.
  8. Each creation of a cross link is logged in the source workspace audit log.
- **Data:** `workspaces.allow_cross_links`. New migration, number assigned at implementation.
- **API and events:** resolve and create routes.
- **UI:** a workspace setting.
- **Repo placement:** `packages/core/src/links/cross-access.ts` (new).
- **Dependencies:** KNW-450, KNW-410.
- **Acceptance:**
  - [ ] No title leaks.
  - [ ] Admin can turn off.
  - [ ] Creation is logged.
- **Test plan:** access matrix tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-453 [ ] Moving and copying across workspaces

- **Parent / sub-features:** parent KNW-450. Children .1 move, .2 copy, .3 links.
- **What it does:** Moving or copying a page to another workspace keeps links meaningful.
- **Rules and edge cases:**
  1. Copy to another workspace makes a new page with new ids and turns links to pages left behind into cross links.
  2. Links inside the copied set are rewritten to the new ids.
  3. Move is copy plus archive of the original with a redirect to the new place.
  4. Attachments are copied, and limits of the target apply with a report of skipped files.
  5. Aliases that clash in the target get a suffix and are listed.
  6. Tags are matched by normalized name and created if missing, with a count shown.
  7. The result lists counts of pages, links rewritten, cross links created and skipped items.
  8. The action needs edit rights in the source and create rights in the target.
- **Data:** uses `page_redirects` with cross workspace target.
- **API and events:** `POST /api/pages/[id]/copy-to-workspace`; emits `page.copied.workspace`.
- **UI:** a copy dialog with a report.
- **Repo placement:** `packages/core/src/links/cross-copy.ts` (new).
- **Dependencies:** KNW-450, PGS-402.
- **Acceptance:**
  - [ ] Links inside the set are rewritten.
  - [ ] Left behind links become cross links.
  - [ ] Report has counts.
- **Test plan:** copy fixtures.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog is translated.

### KNW-454 [ ] Cross workspace graph and search

- **Parent / sub-features:** parent KNW-450. Children .1 graph, .2 search, .3 limits.
- **What it does:** Cross links appear in graph and search under clear limits.
- **Rules and edge cases:**
  1. The graph shows cross links as dashed edges to a stub node labelled with the workspace.
  2. Stub nodes show no page title unless the person can read the target.
  3. A cross workspace graph over several workspaces is opt in per view and limited to 3 workspaces.
  4. Search can include other workspaces by the scope control (PGS-204) and results show the workspace label.
  5. Each workspace is queried under its own permissions.
  6. The total node cap of the graph applies across workspaces.
  7. Cross workspace results never mix ranking scores unless normalized per workspace first.
  8. Offline, only workspaces available offline contribute.
- **Data:** none.
- **API and events:** graph query with `workspaces` list.
- **UI:** stub nodes and labels.
- **Repo placement:** `packages/core/src/knowledge-graph/cross-workspace.ts` (new).
- **Dependencies:** KNW-450, PGS-204.
- **Acceptance:**
  - [ ] Stubs show no title without access.
  - [ ] 3 workspaces at most.
  - [ ] Scores are normalized.
- **Test plan:** stub test; cap test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels isolate bidi.

### KNW-455 [ ] Workspace separation guarantees

- **Parent / sub-features:** parent KNW-450. Children .1 tests, .2 logs, .3 failure.
- **What it does:** Tests and logs prove that separate workspaces stay separate.
- **Rules and edge cases:**
  1. A test suite creates two workspaces with distinct people and asserts no title, text or id from one is in responses to the other without a cross link and access.
  2. A log line for a cross request holds both workspace ids and no content.
  3. A failure to resolve returns the same shape as no access.
  4. Rate limits apply per person for cross resolves, 60 per minute.
  5. Caches are keyed by workspace and person.
  6. An export of one workspace never includes cross link target titles.
  7. A backup restores cross links as unresolved if the target workspace is absent.
  8. The test suite runs in CI on every change to link code.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/workspace-separation.test.ts` (new).
- **Dependencies:** KNW-450 to KNW-452.
- **Acceptance:**
  - [ ] Separation tests exist.
  - [ ] Rate limit is 60 per minute.
  - [ ] Exports omit target titles.
- **Test plan:** two workspace fixture suite.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.
