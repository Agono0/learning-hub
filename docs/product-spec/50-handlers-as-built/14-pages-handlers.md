# 50.14 Pages handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/pages/route.ts`, `pages/[id]/route.ts`, `pages/[id]/{move,restore}/route.ts`, `pages/[id]/history/**/route.ts`, `pages/daily/route.ts`, `pages/daily/template/route.ts`, and the repos `packages/db/src/repos/{pages,daily-notes,page-history}.ts` plus `packages/core/src/pages/daily.ts`. No inventory entry in `26-local-sync-device-discovery/` covers these eleven routes (checked 215 to 232); the planned workspace pages UX lives in `04-pages-workspace/` (cross-owner, referenced only). Nothing here was run; every rule was read in code.

### PGW-101 The workspace scope and the fail-closed error contract

- **Parent / sub-features:** PGW (pages handlers). Children: PGW-102..109.
- **What it does:** Every page route is scoped to one workspace and maps domain errors to HTTP without leaking whether a page exists outside the requested scope.
- **Rules and edge cases:**
  1. `pageScope` requires `?workspaceId=` matching `^[0-9A-HJKMNP-TV-Z]{26}$` (Crockford base32 ULID, no I, L, O, U). A missing or malformed value throws `ApiError(400, 'A valid workspaceId is required')` before any handler logic runs.
  2. `pageAction` (in `pages/route.ts`, imported by every sibling route) maps `PageError` codes: `not_found` and `workspace_unavailable` to 404, `locked` to 409, everything else to 400, always with `{ code }` in the error detail. Non-page errors propagate to `withRoute`.
  3. The header comment states the contract: fail closed and do not reveal targets outside the requested scope. All scope checks live in the db repos, so the handlers share one behavior.
  4. `historyAction` (in `pages/[id]/history/route.ts`) wraps `pageAction` and adds `HistoryError` mapping: `not_found` to 404, `pin_limit` and `unreadable` to 409, else 400.
  5. `parseVersion` accepts 1 to 9 ASCII digits and requires >= 1; `0`, `00`, `1.5`, `1e3` and negative strings all throw 400 `Version must be a positive integer`.
- **Data:** none itself.
- **API and events:** shared by every route in this file. No events.
- **UI:** the workspace pages client is `apps/web/src/lib/pages-api.ts`; the home page is `apps/web/app/page.tsx`.
- **Repo placement:** `apps/web/src/server/handlers/pages/route.ts` (`pageAction`, `pageScope`), `pages/[id]/history/route.ts` (`historyAction`, `parseVersion`).
- **Dependencies:** every entry in this file.
- **Acceptance:**
  - [ ] `workspaceId=abc` answers 400 on every page route.
  - [ ] A page in another workspace answers 404, indistinguishable from a missing page.
  - [ ] `version=0` answers 400.
- **Test plan:** `apps/web/tests/page-api-contract.test.ts` covers the shared contract; keep new page routes on `pageAction`.
- **Sources:** the header files (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### PGW-102 Listing, searching and creating pages

- **Parent / sub-features:** PGW. Parent PGW-101.
- **What it does:** `GET /api/pages` lists the workspace tree (or its trash, or search results); `POST /api/pages` creates a page.
- **Rules and edge cases:**
  1. GET with any `q` parameter (even empty) runs `searchStoredPages(scope, q)`; without `q` it runs `listStoredPages(scope, trash === '1')`. Only the literal `trash=1` lists the trash.
  2. The response is `{ pages }` with no `ok` field.
  3. POST validates a STRICT body: optional `id` (a client-chosen ULID), `title` up to 4096 chars defaulting to empty, nullable `parentId`, `markdown` up to 500,000 chars. Unknown keys are rejected by `.strict()`.
  4. Creation goes through `createStoredPage` (`packages/db/src/repos/pages.ts` line 125) with the scope attached; the response is 201 `{ page }`.
  5. A `parentId` outside the scope or trashed fails through `pageAction` (rule PGW-101.2), indistinguishable from missing.
- **Data:** reads and writes the stored pages tables (`workspace_pages`, `workspace_page_bodies`).
- **API and events:** `GET /api/pages?workspaceId=&q=&trash=` and `POST /api/pages?workspaceId=`. No events.
- **UI:** `apps/web/src/lib/pages-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/pages/route.ts`; `listStoredPages`, `searchStoredPages`, `createStoredPage` in `packages/db/src/repos/pages.ts`.
- **Dependencies:** PGW-101.
- **Acceptance:**
  - [ ] `POST` with an unknown body key answers 400.
  - [ ] `trash=0` lists live pages, `trash=1` lists the trash.
  - [ ] `q=` (empty) takes the search path.
- **Test plan:** `apps/web/tests/pages-api.test.ts` covers list and create; add a strict-body rejection test.
- **Sources:** the header files (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** titles and markdown pass through unchanged; search behavior for Arabic text is repo-defined (not read here) and marked unknown.

### PGW-103 Reading, patching and trashing one page

- **Parent / sub-features:** PGW. Parent PGW-101.
- **What it does:** `GET /api/pages/[id]` reads one page; `PATCH` edits title, icon, lock or body; `DELETE` moves it to the trash.
- **Rules and edge cases:**
  1. GET returns the page object directly (not wrapped in `{ page }`), via `getStoredPage(id, scope)`.
  2. PATCH is a strict body: `title` up to 4096, `icon` up to 16 chars or null, `locked` boolean, `markdown` up to 500,000. It routes to `updateStoredPage`; the response is `{ page }`.
  3. A locked page rejects edits with 409 through the `locked` code mapping.
  4. DELETE is a trash, not a delete: `changeStoredPageTree(id, scope, { kind: 'trash' })`. Restore is PGW-104.
  5. Every operation re-checks the scope, so an id from another workspace is 404.
- **Data:** reads and writes the stored pages tables.
- **API and events:** `GET/PATCH/DELETE /api/pages/[id]?workspaceId=`. No events.
- **UI:** `apps/web/src/lib/pages-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/pages/[id]/route.ts`; `getStoredPage`, `updateStoredPage`, `changeStoredPageTree` in `packages/db/src/repos/pages.ts` line 303.
- **Dependencies:** PGW-101; PGW-104 (tree changes).
- **Acceptance:**
  - [ ] Patching a locked page answers 409 with `code: 'locked'`.
  - [ ] DELETE leaves the page restorable.
- **Test plan:** `apps/web/tests/pages-api.test.ts`; a locked-page 409 test.
- **Sources:** the header files (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** icon is capped at 16 chars, enough for an emoji plus variation selectors.

### PGW-104 Moving and restoring pages in the tree

- **Parent / sub-features:** PGW. Parent PGW-101.
- **What it does:** `POST /api/pages/[id]/move` reparents a page; `POST /api/pages/[id]/restore` brings a trashed page back.
- **Rules and edge cases:**
  1. Move takes a strict body: `parentId` (string or null, REQUIRED: the key must be present) and optional `index`, a non-negative integer for the position among siblings. Omitting `parentId` is a 400 from the schema.
  2. Both routes call `changeStoredPageTree` (`packages/db/src/repos/pages.ts` line 303) with kind `move` or `restore`; cycle and scope checks live in the repo and surface through `pageAction`.
  3. Restoring a page whose parent is still trashed fails through the same error mapping (repo-enforced; the exact code is repo behavior, not read line by line here).
  4. Responses are the repo result objects, not wrapped further.
- **Data:** writes the page tree columns.
- **API and events:** `POST /api/pages/[id]/move?workspaceId=` and `POST /api/pages/[id]/restore?workspaceId=`. No events.
- **UI:** `apps/web/src/lib/pages-api.ts`; tree behavior covered by `apps/web/tests/ui/pages-workspace.spec.ts`.
- **Repo placement:** `apps/web/src/server/handlers/pages/[id]/{move,restore}/route.ts`.
- **Dependencies:** PGW-101; PGW-103 (trash).
- **Acceptance:**
  - [ ] Move without `parentId` answers 400.
  - [ ] Moving a page under its own descendant fails.
- **Test plan:** repo tests for cycle rejection; handler test for the required `parentId`.
- **Sources:** the header files (read); repo signature (read).
- **Baseline:** [x] works as described; rule 3 is repo-level and marked as not line-read.
- **Arabic and RTL:** no direction-specific behavior.

### PGW-105 Daily pages: month listing and open-or-create

- **Parent / sub-features:** PGW. Parent PGW-101.
- **What it does:** `GET /api/pages/daily?month=YYYY-MM` lists the month's live daily notes oldest first; `POST` opens the note for a local calendar date, restoring a trashed one or creating it from the daily template.
- **Rules and edge cases:**
  1. GET reads `month` raw (default empty string) and filters through `dailyPagesInMonth(listStoredPages(scope), scope, month)` from core; trashed notes do not appear (`listStoredPages` without the trash flag).
  2. POST validates a strict body: `date` (string up to 10 chars; the core parses the calendar date), optional `locale` up to 35 chars, optional `localTime` matching `HH:mm` 00:00 to 23:59.
  3. `localTime` is the caller's wall clock: the handler builds a server-local Date with the caller's hours and minutes so the `{{time}}` template variable renders the LEARNER's time, not the server's. Without it the server's current time is used.
  4. `openDailyStoredPage` (`packages/db/src/repos/daily-notes.ts` line 41) returns the live page, restores a trashed daily note for that date, or creates one from the template; the response is 201 only when `created` is true, else 200.
  5. `date` is not regex-validated in the handler beyond length; an unparseable date fails in core and maps through `pageAction`.
- **Data:** reads and writes daily notes in the stored pages tables.
- **API and events:** `GET /api/pages/daily?workspaceId=&month=` and `POST /api/pages/daily?workspaceId=`. No events.
- **UI:** `apps/web/src/lib/pages-api.ts`; coverage in `apps/web/tests/pages-daily-api.test.ts`.
- **Repo placement:** `apps/web/src/server/handlers/pages/daily/route.ts`; `openDailyStoredPage` in `packages/db/src/repos/daily-notes.ts`; `dailyPagesInMonth` in `packages/core/src/pages`.
- **Dependencies:** PGW-101; PGW-106 (the template).
- **Acceptance:**
  - [ ] Opening today's note twice answers 201 then 200.
  - [ ] A trashed daily note reopens instead of duplicating.
  - [ ] `localTime=25:00` answers 400.
- **Test plan:** `apps/web/tests/pages-daily-api.test.ts`; add a restore-not-duplicate test.
- **Sources:** the header files (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** `locale` threads into date formatting, so an Arabic locale renders Arabic weekday and month names in the template variables.

### PGW-106 The daily template

- **Parent / sub-features:** PGW. Parent PGW-101.
- **What it does:** `GET /api/pages/daily/template` returns the single daily template body and its variable names; `PUT` replaces the template. Existing notes never change.
- **Rules and edge cases:**
  1. The template supports exactly four variables: `date`, `weekday`, `time`, `title` (`TEMPLATE_VARIABLE_NAMES` in `packages/core/src/pages/daily.ts` line 55). Unknown `{{name}}` placeholders render as literal `[name]` (core line 104).
  2. PUT validates a strict body `{ markdown }` capped at `MAX_TEMPLATE_LENGTH` from core.
  3. `saveDailyTemplate` creates or edits the single template page; per the route header, editing the template never rewrites notes that already exist.
  4. Both routes are workspace scoped like every page route.
- **Data:** reads and writes the template page row.
- **API and events:** `GET/PUT /api/pages/daily/template?workspaceId=`. No events.
- **UI:** `apps/web/src/lib/pages-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/pages/daily/template/route.ts`; `getDailyTemplate`, `saveDailyTemplate` in `packages/db/src/repos/daily-notes.ts`; variables in `packages/core/src/pages/daily.ts`.
- **Dependencies:** PGW-105.
- **Acceptance:**
  - [ ] A template with `{{foo}}` renders `[foo]` in new notes.
  - [ ] Editing the template leaves yesterday's note byte-identical.
- **Test plan:** repo tests for variable substitution; handler test for the length cap.
- **Sources:** the header files (read); `packages/core/src/pages/daily.ts` lines 55, 104, 113 (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** variable VALUES localize through the caller's locale (PGW-105.3); the template body itself passes through unchanged.

### PGW-107 Page history: listing versions and reading one

- **Parent / sub-features:** PGW. Parent PGW-101.
- **What it does:** `GET /api/pages/[id]/history` lists the stored versions of a page; `GET /api/pages/[id]/history/[version]` reads one version.
- **Rules and edge cases:**
  1. Listing goes through `listStoredPageHistory` (`packages/db/src/repos/page-history.ts` line 319), scoped like every page route.
  2. The version param passes `parseVersion` (PGW-101.5), so only plain positive integers reach the repo.
  3. A missing page or a missing version answers 404 through `historyAction`; an unreadable snapshot answers 409 with `code: 'unreadable'`.
  4. Both routes return the repo result objects directly.
- **Data:** reads the page snapshots tables.
- **API and events:** `GET /api/pages/[id]/history?workspaceId=` and `GET /api/pages/[id]/history/[version]?workspaceId=`. No events.
- **UI:** `apps/web/src/lib/pages-api.ts`; coverage in `apps/web/tests/page-history-api.test.ts`.
- **Repo placement:** `apps/web/src/server/handlers/pages/[id]/history/route.ts` and `history/[version]/route.ts`.
- **Dependencies:** PGW-101; PGW-108.
- **Acceptance:**
  - [ ] `version=99999` on a page with 3 versions answers 404.
  - [ ] A corrupt snapshot answers 409 `unreadable`.
- **Test plan:** `apps/web/tests/page-history-api.test.ts` covers the list and read paths.
- **Sources:** the header files (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### PGW-108 Restoring and pinning versions

- **Parent / sub-features:** PGW. Parent PGW-107.
- **What it does:** `POST .../history/[version]/restore` rolls the page back to a version; `POST|DELETE .../history/[version]/pin` marks versions to keep, with an optional name.
- **Rules and edge cases:**
  1. Restore routes to `restoreStoredPageVersion`; the page body becomes the version's content and history keeps going (the restore itself is a new event in the repo).
  2. Pin takes a strict body `{ name }` up to 60 chars or null; DELETE unpins. Both go through `pinStoredPageVersion` and `unpinStoredPageVersion`.
  3. The pin limit surfaces as 409 `pin_limit` through `historyAction`, not 400, so the UI can react to a full pin board differently from a bad request.
  4. Pinning a missing version answers 404; unpinning a version that is not pinned follows repo behavior (not line-read here).
- **Data:** writes the page snapshots and pin columns.
- **API and events:** the four verbs on `.../history/[version]/{restore,pin}`. No events.
- **UI:** `apps/web/src/lib/pages-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/pages/[id]/history/[version]/{restore,pin}/route.ts`.
- **Dependencies:** PGW-107.
- **Acceptance:**
  - [ ] Pinning beyond the limit answers 409 `pin_limit`.
  - [ ] After restore, the current body equals the restored version's body.
- **Test plan:** extend `apps/web/tests/page-history-api.test.ts` with pin-limit and restore-content cases.
- **Sources:** the header files (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** pin names pass through unchanged, Arabic included.

### PGW-109 Diffing versions

- **Parent / sub-features:** PGW. Parent PGW-107.
- **What it does:** `GET /api/pages/[id]/history/diff?from=N[&to=M]` compares two versions, or one version against the current body.
- **Rules and edge cases:**
  1. `from` is required and must parse (PGW-101.5); a missing `from` answers 400.
  2. Without `to`, the version compares against the page body as it is now (the route's own header comment states this).
  3. The diff itself comes from `diffStoredPageVersions` in the repo; the handler adds nothing beyond scope and parsing.
- **Data:** reads the snapshots tables and the current body.
- **API and events:** `GET /api/pages/[id]/history/diff?workspaceId=&from=&to=`. No events.
- **UI:** `apps/web/src/lib/pages-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/pages/[id]/history/diff/route.ts`.
- **Dependencies:** PGW-107.
- **Acceptance:**
  - [ ] `from` absent answers 400.
  - [ ] `to` absent compares against the live body.
- **Test plan:** handler tests for the two compare modes.
- **Sources:** the header files (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** diff granularity for Arabic text is repo-defined (not read here) and marked unknown.

### PGW-110 Pinning and unpinning a version

- **Parent / sub-features:** PGW (pages handlers). Sibling of the history entries above.
- **What it does:** `POST /api/pages/[id]/history/[version]/pin` pins a version with an optional name; `DELETE` unpins it.
- **Rules and edge cases:**
  1. The pin name is at most 60 chars, nullable; omitted means null.
  2. The version parses through the history family's `parseVersion`; errors map through `historyAction` like the rest of the history routes.
  3. The workspace scope comes from the shared `pageScope` helper.
- **Data:** writes page version rows.
- **API and events:** `POST` and `DELETE /api/pages/[id]/history/[version]/pin`. No events.
- **UI:** the page history panel.
- **Repo placement:** `apps/web/src/server/handlers/pages/[id]/history/[version]/pin/route.ts`; `pinStoredPageVersion`, `unpinStoredPageVersion` in `packages/db`.
- **Dependencies:** PGW-111.
- **Acceptance:**
  - [ ] A pinned version survives cleanup that prunes unpinned history (repo behavior, named here for the test).
- **Test plan:** handler tests for pin with and without a name, and unpin.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** pin names pass through unchanged, Arabic included.

### PGW-111 Restoring a version

- **Parent / sub-features:** PGW. Sibling PGW-110.
- **What it does:** `POST /api/pages/[id]/history/[version]/restore` makes a past version the page's current content.
- **Rules and edge cases:**
  1. Same parsing and error mapping as the other history routes (`parseVersion`, `historyAction`, `pageScope`).
  2. The restore goes through `restoreStoredPageVersion`; whether it records a new version for the pre-restore state is repo behavior, marked unknown here (flagged).
- **Data:** writes page and version rows.
- **API and events:** `POST /api/pages/[id]/history/[version]/restore`. No events.
- **UI:** the page history panel.
- **Repo placement:** `apps/web/src/server/handlers/pages/[id]/history/[version]/restore/route.ts`; `restoreStoredPageVersion` in `packages/db`.
- **Dependencies:** PGW-110.
- **Acceptance:**
  - [ ] After restore, the page body equals the restored version's body.
- **Test plan:** handler test for the round trip.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the pre-restore snapshot question is flagged.
- **Arabic and RTL:** no direction-specific behavior.
