# 04.10 Page creation flow and date pages

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `packages/core/tests/page-slug.test.ts` imports it; not driven in a browser.

How a page comes into existence: from the tree, from the palette, from a link that points at nothing, from a database row, and from a date. PGS-001 owns the page entity, PGS-005 duplicate and move, PGS-006 templates, PGS-122 new page rules and PGS-149 the mobile tree. This file specifies the creation flow itself, the untitled and draft states, the date page family, and the failure paths.

Research: `../research/obsidian-inventory-09-daily-notes.md` (daily and periodic notes, date formats and templates), `../research/obsidian-inventory-13-templates.md` (template application on create), `../research/logseq-inventory-03-journals-graph-search.md` (journals as the default landing page), `../research/notion-inventory-01-databases.md` (row pages created from a view). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `notes` in `packages/db/src/schema.ts` (line 40) requires `title` (not null) and defaults `content` to an empty string, with `supertag`, `fields`, `status` and `updatedAt`. There is no parent, no slug, no alias, no icon, no cover and no draft state.
- `apps/web/app/notes/page.tsx` lists notes and `apps/web/app/notes/[id]/page.tsx` is the editor route. `apps/web/app/journal/page.tsx` exists as a journal surface.
- `SUPERTAG_TEMPLATES` in `packages/core/src/notes.ts` provides six fixed note templates and `cornellLayout`. There is no page template applied at creation.
- There is no page creation API route in `apps/web/src/server/handlers`, and no date page concept beyond the journal page.

### PGS-160 [ ] Create a page from the tree, the palette and a link

- **Parent / sub-features:** parent PGS-001. Children PGS-160.1 from the tree, PGS-160.2 from the palette, PGS-160.3 from an unresolved link, PGS-160.4 from a template choice.
- **What it does:** Four entry points create a page, and each ends in the same state: the page exists, is open, and the title field has focus with the default title selected so typing replaces it. The parent, the template and the placement are decided by where the create started.
- **Rules and edge cases:**
  1. A create from the tree places the page as a sibling of the selected page, or as a child when the create came from the expand control, and the tree opens the parent so the new page is visible.
  2. A create from the palette uses the typed query as the title when the query is not empty and there is no match, and the title field keeps that text selected so a user can keep or replace it.
  3. A create from an unresolved link uses the exact link text as the title, without trimming or case folding, so the link resolves on save.
  4. A create from a template applies the template body and properties before the first save, and the page records which template created it.
  5. Every create returns the new page id, and the client navigates by id, never by title, because two pages may share a title.
  6. A create inside a folder places the page in that folder; a create at the root of a workspace with a default location setting places it there instead, and the setting is named in the create menu.
  7. A create while offline creates a local page with a pending badge and syncs on reconnect, and the page is usable immediately.
  8. A create that fails leaves no orphan: either the page exists with the typed title or the dialog stays open with the reason and the typed text intact.
- **Data:** `pages(id, workspace_id, parent_id, title, slug, position, template_id, created_by, created_at)`; the existing `notes` row stays the body store and gains `page_id`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages` with `{title, parentId, templateId, folderId}`; emits `page.created` with the id and the origin (`tree`, `palette`, `link`, `template`).
- **UI:** a create menu with the three placements and a template submenu, an inline title field with the default text selected, and a pending badge offline.
- **Repo placement:** `packages/core/src/pages/create.ts` (new), `packages/db/src/repos/pages.ts` (new), handler `apps/web/src/server/handlers/pages/route.ts` (new), tests `packages/core/tests/page-create.test.ts` (new).
- **Dependencies:** PGS-001, PGS-006, PGS-122, PGS-060.
- **Acceptance:**
  - [ ] A create from a link uses the exact link text as the title.
  - [ ] A create from the palette keeps the typed query selected in the title field.
  - [ ] A create returns an id and navigation uses the id.
  - [ ] A failed create leaves either a page or an open dialog with the reason.
- **Test plan:** four entry-point tests; link text fidelity test with mixed case and trailing space; offline create then reconnect; failure injection test.
- **Sources:** `../research/obsidian-inventory-13-templates.md` and `../research/notion-inventory-01-databases.md` (creation entry points, behavior only); our placement rules.
- **Baseline:** [~] `apps/web/app/notes/page.tsx` can add a note; there is no page, no parent, no placement and no origin record.
- **Arabic and RTL:** The create menu follows the interface direction, a typed Arabic title is inserted without direction marks, and the selected default title keeps its own direction while selected.

### PGS-161 [ ] Untitled page lifecycle and auto title

- **Parent / sub-features:** parent PGS-160. Children PGS-161.1 empty title rule, PGS-161.2 first line promotion, PGS-161.3 rename from the tree.
- **What it does:** A page created without a title shows "Untitled" in the tree and the header, and the first non-empty line typed into the body becomes the title once, with the body keeping that line. A user can rename at any time and the tree updates in place.
- **Rules and edge cases:**
  1. An empty title is stored as an empty string, never as the literal "Untitled", so the display word follows the interface language and two untitled pages are not duplicates by title.
  2. First line promotion happens once per page, on the first save after the first non-empty line, and never again, so a later edit to that line does not silently rename the page.
  3. Promotion is skipped when the user already typed a title, when the page came from a template with a fixed title pattern, and when the first line is a heading marker only.
  4. A promoted title is trimmed, keeps internal spacing, and is capped at 200 characters with the rest left in the body.
  5. Rename from the tree is inline, saves on blur or Enter, cancels on Escape, and restores the previous title on cancel.
  6. A rename to a title that already exists in the same parent asks whether to keep both, and never merges pages.
  7. A rename updates every link that used the old title or an alias, which is KNW-004, and the rename is one undo step that restores the title and the links together.
  8. The tree sorts untitled pages under a single "Untitled" group by creation time, so a burst of empty pages does not scatter through the list.
- **Data:** none beyond `pages.title`; promotion state is `pages.title_source` with values `user`, `promoted` or `template`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]` with `{title}`; emits `page.renamed` with `{from, to, source}`.
- **UI:** inline tree rename, header title field, an "Untitled" display word, and a duplicate title prompt.
- **Repo placement:** `packages/core/src/pages/title.ts` (new), handler `apps/web/src/server/handlers/pages/[id]/route.ts` (new), tests `packages/core/tests/page-title.test.ts` (new).
- **Dependencies:** PGS-160, KNW-004, PGS-002.
- **Acceptance:**
  - [ ] An empty title is stored empty and the display word follows the interface language.
  - [ ] First line promotion happens once and never again.
  - [ ] A rename updates links and undoes as one step.
  - [ ] A duplicate title prompts and never merges.
- **Test plan:** promotion test across three saves; heading-only first line; rename with two inbound links; Escape cancel test.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (title from first line behavior only); our once-only rule.
- **Arabic and RTL:** The display word for an untitled page is localized. A promoted Arabic title is stored as typed, and the 200 character cap counts grapheme clusters so an Arabic word is never cut inside a letter join.

### PGS-162 [ ] First save, draft recovery and abandoned drafts

- **Parent / sub-features:** parent PGS-160. Children PGS-162.1 first save, PGS-162.2 draft recovery, PGS-162.3 abandoned draft cleanup.
- **What it does:** A new page is a draft until its first save. A draft survives a crash, a reload and a closed tab, and reopening the app offers it back with the time it was last edited. A draft nobody returns to is cleaned up after a stated window.
- **Rules and edge cases:**
  1. A new page writes a draft locally on the first keystroke, and the draft carries the page id so recovery never creates a second page.
  2. Recovery after a crash shows a banner naming the page and the time, with two actions: open the draft or discard it, and the draft is not applied without one of them.
  3. A draft whose page was saved by another device shows the same banner with "already saved elsewhere" and offers a comparison before applying.
  4. Drafts are kept for 7 days and then removed by a local cleanup, and the cleanup never removes a draft whose page still has unsaved changes.
  5. A draft for a page that was deleted or trashed is offered once with a "the page is gone" note and a create-new-page action, and it is not silently dropped.
  6. The draft store is bounded: the 20 most recent drafts are kept and the oldest is dropped first, with the count stated in the settings row.
  7. A draft never syncs to the server, so a draft is per device and the banner says so.
  8. Closing a tab with unsaved changes uses the browser's own leave confirmation, and it does not fire when the draft was already written within the last second.
- **Data:** device local store `drafts(pageId, body, updatedAt, deviceId)`; no table.
- **API and events:** none; drafts are local.
- **UI:** recovery banner with the time and two actions, comparison view for a remote save, settings row for the draft limit, and a leave confirmation.
- **Repo placement:** `apps/web/src/lib/drafts.ts` (new), `apps/web/src/components/pages/DraftBanner.tsx` (new), tests `apps/web/tests/drafts.test.ts` (new).
- **Dependencies:** PGS-160, PGS-031, PGS-030.
- **Acceptance:**
  - [ ] A recovered draft never creates a second page.
  - [ ] A draft is applied only after an explicit choice.
  - [ ] Drafts are kept 7 days and capped at 20.
  - [ ] Drafts never sync and the banner says they are per device.
- **Test plan:** simulated crash with a stored draft; remote save comparison; cleanup with a clock; cap test with 21 drafts.
- **Sources:** our design; `../research/obsidian-inventory-05-sync.md` for the local-first draft idea only.
- **Arabic and RTL:** The banner follows the interface language, the recovered text keeps its own direction, and the comparison view aligns both sides by interface direction while isolating each body.

### PGS-163 [ ] Daily page creation and the date page rule

- **Parent / sub-features:** parent PGS-160. Children PGS-163.1 open today, PGS-163.2 create on first open, PGS-163.3 date title format.
- **What it does:** A daily page exists per calendar day. Opening today's page creates it on first open with the daily template, and opening a date that has no page offers to create it with that date, never with today's.
- **Rules and edge cases:**
  1. The page title is the formatted date from the date format setting, and the page stores the ISO date separately so a format change does not orphan the page.
  2. The page is created on first open, not by a midnight job, so a user who never opens a day does not accumulate empty pages.
  3. A date page created for a past date uses that date in the title and in the template's date variables, and the header shows the date, not the creation time.
  4. A second open of the same date never creates a second page, even from two devices at once, because creation is keyed by the ISO date per workspace.
  5. A daily page that the user deleted is not recreated silently; the next open offers to recreate it and names the deletion date.
  6. A daily page is placed in the configured daily folder, and changing the folder setting moves existing pages only when the user confirms the move with a count.
  7. A timezone change does not rename existing pages; the ISO date recorded at creation stays, and the calendar shows which timezone a page was created in when it differs from the current one.
  8. The template applied is the daily template at creation time, and a later edit to the template does not rewrite existing pages.
- **Data:** `date_pages(id, workspace_id, kind, iso_date, page_id, created_at)` with a unique index on `(workspace_id, kind, iso_date)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/date?kind=daily&date=2026-11-29` creates when missing and returns the page; emits `page.date.created` with the kind and the ISO date.
- **UI:** a today control in the header and the palette, a create prompt for a date with no page, a date in the page header, and a folder setting row.
- **Repo placement:** `packages/core/src/pages/date-pages.ts` (new), `packages/db/src/repos/date-pages.ts` (new), handler `apps/web/src/server/handlers/pages/date/route.ts` (new), page `apps/web/app/journal/page.tsx` (exists, extended), tests `packages/core/tests/date-pages.test.ts` (new).
- **Dependencies:** PGS-160, PGS-006, PGS-121, KNW-032.
- **Acceptance:**
  - [ ] Opening a past date offers that date and never today's.
  - [ ] Two devices opening the same date create one page.
  - [ ] A deleted daily page is offered back with the deletion date.
  - [ ] A format change does not orphan existing pages.
- **Test plan:** unit tests for the title format and the ISO key; concurrent create test; deleted page test; timezone change test.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (daily note creation and format settings, behavior only); our create-on-open rule.
- **Baseline:** [~] `apps/web/app/journal/page.tsx` exists as a journal surface; there is no date page, no ISO key and no daily template.
- **Arabic and RTL:** The date title follows the interface calendar and language, Arabic date formats render in their own direction, and a page created under a Hijri display keeps its ISO date so a calendar switch does not create a duplicate.

### PGS-164 [ ] Weekly, monthly and quarterly period pages

- **Parent / sub-features:** parent PGS-163. Children PGS-164.1 weekly page, PGS-164.2 monthly page, PGS-164.3 quarterly and yearly page.
- **What it does:** The same date page mechanism covers a week, a month, a quarter and a year, each with its own template, its own folder and its own title format, and each period page links to its children periods.
- **Rules and edge cases:**
  1. A period is keyed by its first day in the workspace week start setting, so a week page's key changes when the week start setting changes only for pages created after the change.
  2. A period page links to its contained period pages and to its daily pages that exist, as a generated list that updates when a child page is created, and the list is not editable text.
  3. A month page shows the count of daily pages in that month and the count of days with no page, so an empty stretch is visible.
  4. A quarter page is defined by the workspace fiscal setting when one is set, and by calendar quarters otherwise, and the header says which rule is in use.
  5. A year page is created only on request and never by a midnight job.
  6. Deleting a period page never deletes its children; the generated list is rebuilt on the next open.
  7. Two period kinds cannot share a folder path with the same title format, and the settings page refuses that combination with the colliding example.
  8. A period page for a week that spans two months is placed in the folder of the month containing its first day, and the header names both months.
- **Data:** reuse `date_pages` with `kind` values `daily`, `weekly`, `monthly`, `quarterly`, `yearly`, and `period_start`, `period_end`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/date?kind=monthly&date=2026-11-01`; emits `page.period.created`.
- **UI:** period controls next to the today control, a generated child list, a coverage count on a month page, and a settings collision error.
- **Repo placement:** `packages/core/src/pages/date-pages.ts` (new), handler reuse of `apps/web/src/server/handlers/pages/date/route.ts` (new), tests `packages/core/tests/period-pages.test.ts` (new).
- **Dependencies:** PGS-163, PGS-006, PGS-121.
- **Acceptance:**
  - [ ] A period key follows the week start setting at creation.
  - [ ] The child list is generated and not editable text.
  - [ ] A month page states its daily coverage counts.
  - [ ] A folder and title format collision is refused with an example.
- **Test plan:** week start change test; generated list rebuild test; quarter under a fiscal setting; collision test with two kinds.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (periodic notes, behavior only); our coverage counts.
- **Arabic and RTL:** Period titles follow the interface calendar, the generated child list follows the interface direction, and month names render in the interface language.

### PGS-165 [ ] Page slug, URL and alias resolution on create

- **Parent / sub-features:** parent PGS-160. Children PGS-165.1 slug generation, PGS-165.2 slug collision, PGS-165.3 alias at creation.
- **What it does:** Every page gets a URL slug at creation, derived from its title when the title is Latin, and a stable id based URL as the canonical form. Aliases can be declared at creation from a template or a link.
- **Rules and edge cases:**
  1. The canonical URL uses the page id, and the slug URL is an additional route that resolves to the same page, so a title change never breaks an existing link.
  2. A slug is generated from the title by lowercasing, removing diacritics and punctuation, and joining words with a hyphen; an Arabic title produces an empty slug and the page uses its id URL only, with no transliteration invented.
  3. A slug collision appends `-2`, `-3` and so on, and the suffix is stable for the life of the page.
  4. A slug is not regenerated on rename by default; the page keeps its first slug and offers a "update slug" action with a note that old links keep working.
  5. An alias declared at creation is stored with the page and resolves in links and in search, and a duplicate alias across two pages is refused with both page titles named.
  6. A slug longer than 80 characters is truncated at a word boundary, and the id URL remains available.
  7. A slug that collides with a reserved route (`api`, `settings`, `graph`, `canvas`, `trash`) is refused and suffixed, so a page title cannot shadow an app route.
  8. A slug containing only digits is refused because it is indistinguishable from a page id, and the page falls back to the id URL.
- **Data:** `pages.slug` unique per workspace, `page_aliases(page_id, alias, normalized, created_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/by-slug/[slug]`, `POST /api/pages/[id]/aliases`; emits `page.alias.added`.
- **UI:** a slug row in the page information panel with an update action, an alias list, and a collision message naming both pages.
- **Repo placement:** `packages/core/src/pages/slug.ts` (new), handler `apps/web/src/server/handlers/pages/by-slug/route.ts` (new), tests `packages/core/tests/page-slug.test.ts` (new).
- **Dependencies:** PGS-160, PGS-083, PGS-084, KNW-031.
- **Acceptance:**
  - [ ] The id URL stays canonical and a title change never breaks a slug URL.
  - [ ] An Arabic title produces no invented transliteration.
  - [ ] A reserved route word is refused as a slug.
  - [ ] A duplicate alias is refused with both titles named.
- **Test plan:** slug table test with 12 titles including Arabic, digits only and a reserved word; collision test; rename test; alias duplicate test.
- **Sources:** `../research/obsidian-inventory-18-uri-cli.md` (URI and link forms, behavior only); our reserved word rule.
- **Arabic and RTL:** Slugs are ASCII only and the page never transliterates Arabic. An Arabic title shows in its own direction next to the ASCII slug, and the slug input is forced left to right.

### PGS-166 [ ] Create a page from a database row or a board card

- **Parent / sub-features:** parent PGS-160. Children PGS-166.1 row page, PGS-166.2 card page, PGS-166.3 backlink from the source.
- **What it does:** A database row and a board card can own a page. Creating one from the row or card creates a page that carries the row's property values or the card's text, and the source gains a link to it.
- **Rules and edge cases:**
  1. A row page takes the row's title property as the page title and copies its property values into page properties with the same names and types.
  2. A card page takes the card text as the body, the first line as the title, and records the board and card ids in the page's properties.
  3. The source row or card stores the page id, and the page stores the source id, so opening from either side is one click.
  4. Deleting the page does not delete the row; the row shows a "page deleted" state and offers to create a new one.
  5. Deleting the row leaves the page alive with a "source removed" property, because a page can hold writing that outlives the row.
  6. A row page created while the row is filtered out of the view is still created and the view says the page exists.
  7. Creating a page for a row that already has one opens the existing page and never creates a second.
  8. The page is placed in the configured row page folder, and the setting row shows the folder name.
- **Data:** `page_sources(page_id, source_kind, source_id, created_at)` where kind is `database_row` or `board_card`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/from-row`, `POST /api/pages/from-card`; emits `page.created` with origin `row` or `card`.
- **UI:** an open-or-create control on the row and the card, a source link in the page header, and a source removed state.
- **Repo placement:** `packages/core/src/pages/page-sources.ts` (new), handlers `apps/web/src/server/handlers/pages/from-row/route.ts` and `from-card/route.ts` (new), tests `packages/core/tests/page-sources.test.ts` (new).
- **Dependencies:** PGS-160, PGS-126, KNW-062, PGS-129.
- **Acceptance:**
  - [ ] A row page copies property names and types.
  - [ ] A second create for the same row opens the existing page.
  - [ ] Deleting the page keeps the row with a deleted state.
  - [ ] Deleting the row keeps the page with a source removed property.
- **Test plan:** round trip test row to page and back; double create test; delete on each side; filtered row test.
- **Sources:** `../research/notion-inventory-01-databases.md` (row pages, behavior only); our keep-the-page rule.
- **Arabic and RTL:** Copied property values keep their own direction. The card text becomes the body unchanged, and the source link label follows the interface language.

### PGS-167 [ ] Create limits, duplicate titles and burst creation

- **Parent / sub-features:** parent PGS-160. Children PGS-167.1 per workspace limits, PGS-167.2 burst handling, PGS-167.3 duplicate title policy.
- **What it does:** Creation is bounded and honest about it. A workspace has a page limit, a burst of creates is coalesced into a visible list rather than a wall of toasts, and duplicate titles are allowed with a warning instead of being blocked.
- **Rules and edge cases:**
  1. The page limit is a workspace setting with a stated default, and reaching it disables the create controls with the number and a link to the setting, rather than failing at save.
  2. A burst of more than 5 creates within 10 seconds groups into one progress item naming the count, and each page still gets its own tree row when it lands.
  3. Duplicate titles are allowed and the create menu shows a "title already used" hint with the count and the option to open the existing page.
  4. The limit counts pages, not trashed pages, and the settings row states which.
  5. A create refused by the limit is not retried automatically, and the typed title is kept in the dialog.
  6. A bulk create from an import is one job with one progress item and its own limit check, and it reports how many pages were skipped by the limit.
  7. A create from a link that would exceed the limit keeps the link unresolved and shows the reason on the link, so the body is not left pointing at a page that does not exist.
- **Data:** `workspace_limits(workspace_id, max_pages)` with a default; no per page rows. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages` returns `429` style `page_limit_reached` with the current count and the limit; emits `page.limit.reached` once per session.
- **UI:** disabled create controls with the count, a grouped burst progress item, a duplicate title hint, and a reason on a refused link.
- **Repo placement:** `packages/core/src/pages/limits.ts` (new), handler check inside `apps/web/src/server/handlers/pages/route.ts` (new), tests `packages/core/tests/page-limits.test.ts` (new).
- **Dependencies:** PGS-160, PGS-130, PGS-105.
- **Acceptance:**
  - [ ] Reaching the limit disables create with the count shown.
  - [ ] A burst of 6 creates is one progress item.
  - [ ] Duplicate titles are allowed with a hint, never blocked.
  - [ ] A refused link create shows the reason on the link.
- **Test plan:** limit boundary test; burst grouping test; duplicate hint test; import skip count test.
- **Sources:** our design; the default limit is a proposal and is not taken from any vendor page.
- **Arabic and RTL:** Counts use the interface numerals, the hint text follows the interface language, and page titles in the hint keep their own direction.

### PGS-168 [ ] Create failure, offline create and queued pages

- **Parent / sub-features:** parent PGS-160. Children PGS-168.1 offline create, PGS-168.2 sync conflict on a new page, PGS-168.3 failure and retry.
- **What it does:** A page created offline exists and behaves normally, with a pending badge, and a create that fails on the server leaves a recoverable state rather than a lost title.
- **Rules and edge cases:**
  1. An offline created page gets a temporary local id, and the id is replaced by the server id on sync with every local reference updated, so a link to it made while offline still resolves.
  2. Two devices creating pages with the same title offline produce two pages, and the sync report names both so a user can merge by hand; the app never merges pages automatically.
  3. A create that fails on the server after the body was typed keeps the body in a draft, and the retry uses the same draft.
  4. A create refused by a permission check shows the reason and offers no retry, because a retry cannot succeed.
  5. A create that times out is retried once automatically, and a second failure shows the retry action with the elapsed time.
  6. The pending badge on a new page states "not synced yet" and is distinct from the "syncing" and "failed" badges.
  7. Closing the app with pending creates keeps them queued, and the next open shows the count of pages still pending.
- **Data:** local queue `pending_creates(localId, payload, attempts, lastError)`; no table.
- **API and events:** `POST /api/pages` with an idempotency key per create, so a retry cannot create two pages; emits `page.create.queued`, `page.create.failed`.
- **UI:** pending badge with a label, a sync report naming duplicate titles, a retry with elapsed time, and a pending count on next open.
- **Repo placement:** `apps/web/src/lib/pending-creates.ts` (new), handler idempotency check in `apps/web/src/server/handlers/pages/route.ts` (new), tests `apps/web/tests/pending-creates.test.ts` (new).
- **Dependencies:** PGS-160, PGS-030, PGS-031, PGS-032.
- **Acceptance:**
  - [ ] A retried create cannot make two pages because of the idempotency key.
  - [ ] A local id is replaced on sync and local links still resolve.
  - [ ] Two offline pages with one title are reported, never merged.
  - [ ] A permission refusal offers no retry.
- **Test plan:** idempotency test with a repeated key; local id replacement with an inbound link; two device duplicate test; permission refusal test.
- **Sources:** our design; `../research/obsidian-inventory-05-sync.md` for conflict visibility only.
- **Arabic and RTL:** Badge words follow the interface language. A pending Arabic title keeps its own direction, and the sync report lists titles isolated from the surrounding sentence.

### PGS-169 [ ] Create states: loading, denied and locked parent

- **Parent / sub-features:** parent PGS-160. Children PGS-169.1 loading, PGS-169.2 denied, PGS-169.3 locked parent.
- **What it does:** Every create surface has four states and each states its reason: ready, working, refused and done. A locked parent refuses a child create and names the lock.
- **Rules and edge cases:**
  1. The create action shows a working state until the id comes back, and a second click during that state does not create a second page.
  2. A refused create keeps the dialog open with the typed title, the reason in one sentence, and the one action that can change the outcome.
  3. Creating under a structurally locked parent is refused with the parent's title and the lock level, and the create control under that parent is absent rather than disabled, with one reason line in the tree header.
  4. Creating a sibling of a locked page is allowed unless the parent is locked, and the menu says which rule applies.
  5. A create into a folder that was deleted a moment ago resolves to the nearest live ancestor and says so, rather than failing.
  6. A create into a database row that is being edited by someone else does not block; the row page is created and the edit is unaffected.
  7. A done state shows the new page immediately and never a toast that the user must dismiss, because the page itself is the confirmation.
- **Data:** none new.
- **API and events:** none new; the create route returns typed reasons `locked_parent`, `limit_reached`, `denied`, `parent_missing`.
- **UI:** working state on the button, refusal dialog with one action, tree header reason line under a locked parent, and no confirmation toast on success.
- **Repo placement:** `apps/web/src/components/pages/CreatePageDialog.tsx` (new), reason mapping in `packages/core/src/pages/create.ts` (new), tests `apps/web/tests/create-states.test.ts` (new).
- **Dependencies:** PGS-160, PGS-143, PGS-167.
- **Acceptance:**
  - [ ] A double click during the working state creates one page.
  - [ ] A locked parent hides the create control and states the reason once.
  - [ ] A create into a deleted folder lands in the nearest live ancestor with a notice.
  - [ ] Success shows the page, not a toast.
- **Test plan:** double click test; locked parent test at two levels; deleted folder test; refusal reason test for each of the four reasons.
- **Sources:** our design; `../research/notion-inventory-04-sharing.md` for locked parent behavior only.
- **Arabic and RTL:** Reason sentences follow the interface language, the locked parent's title keeps its own direction inside the sentence, and the tree header reason line follows the interface direction.

### PGS-170 [ ] Creation accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children PGS-170.1 create menu, PGS-170.2 title field, PGS-170.3 date and period controls, PGS-170.4 states.
- **What it does:** The creation surfaces are operable by keyboard, announce their state changes, and keep Arabic text and Arabic numerals correct from the create dialog through the first save.
- **Rules and edge cases:**
  1. The create menu is a menu with roving tabindex, opens with Enter or Space, closes on Escape, and returns focus to the control that opened it.
  2. The title field announces "title, required" and its default text is selected, so typing replaces it and Delete clears it.
  3. A create in progress announces once through a polite live region with the page title, and a refusal is announced as an alert.
  4. The date control is a date input with a text fallback that accepts the interface language date format and Arabic month names, and an invalid date names the expected format.
  5. A period control announces the period it will open (for example "week of 24 November") before the user confirms.
  6. Every control in the flow has a visible focus ring that survives in both directions and on a dark theme.
  7. At 200 percent zoom the create dialog reflows to one column and the title field stays visible above the keyboard on a phone.
  8. The template submenu names each template with its description as the accessible description, and no template is reachable only by hover.
- **Data:** none.
- **API and events:** none.
- **UI:** menu and dialog semantics, live regions for working and refused states, a date text fallback, and a reflow rule.
- **Repo placement:** `apps/web/src/components/pages/CreatePageDialog.tsx` (new), tests `apps/web/tests/create-a11y.test.ts` (new).
- **Dependencies:** PGS-160 to PGS-169, PGS-012.
- **Acceptance:**
  - [ ] The create flow completes with the keyboard alone.
  - [ ] A refusal is announced as an alert once.
  - [ ] The date text fallback accepts Arabic month names and names the expected format on error.
  - [ ] At 200 percent zoom the dialog reflows and the title stays visible.
- **Test plan:** keyboard script for four entry points; axe run on the dialog; date fallback test with three formats; zoom check on a 375 px viewport.
- **Sources:** our design; `../research/obsidian-inventory-09-daily-notes.md` for the date format surface only.
- **Arabic and RTL:** The dialog follows the interface direction, the title field isolates its own direction, the date fallback accepts Arabic month names, and period labels use the interface calendar and numerals.
