# 04.07 Workspace settings, templates and databases inside pages

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Three page lane surfaces that touch other lanes: the workspace settings page, the template system beyond the creation flow, and the rules for a database that lives inside a page. PGS-007 defines workspaces, PGS-006 defines template creation, PGS-010 defines page properties, and PGS-034 defines the settings store. This file specifies the screens and the placement rules so the page lane is complete without taking over the databases lane.

Research: `../research/notion-inventory-03-templates.md` (templates, database templates and repeating templates, fetched 2026-11-29), `../research/appflowy-inventory-05-templates.md`, `../research/appflowy-inventory-11-settings.md` and `../research/notion-inventory-01-databases.md` (inline and full page databases). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `apps/web/app/settings/page.tsx` holds app settings in an untyped store with `lib/updates.ts`. There is no workspace settings surface and no workspace entity.
- `SUPERTAG_TEMPLATES` in `packages/core/src/notes.ts` provides six fixed note templates (bibliographic, definition, theorem, person, book, Cornell) with `cornellLayout`. There is no template gallery, no variables and no saved template.
- Notes carry `fields` JSON, a `supertag` and an optional `deck_id`. There are no databases, so nothing is embedded in a page today.

### PGS-120 [ ] Workspace settings surface

- **Parent / sub-features:** parent PGS-007. Children PGS-120.1 to PGS-120.2.
- **What it does:** A settings page scoped to one workspace: name, icon, default page location, new page rules, calendar and week start, member list, sharing defaults, danger actions and storage usage. App level preferences stay in the app settings page, and the two pages never mix their keys.
- **Rules and edge cases:**
  1. Every row states its scope (this workspace, this device, this account), because a setting that looks global but is local is the most common confusion in this area.
  2. Only an owner or admin can change workspace rows; a member sees them read only with a reason, and a guest does not see the page at all.
  3. A change saves on blur or on explicit save per section, and a section with unsaved changes shows a marker and blocks navigation with a confirm.
  4. The storage usage row shows the sum of content and assets with the two numbers separated, and a refresh action, never a single opaque total.
  5. Danger actions (delete workspace, rotate sync key, leave workspace) are grouped at the bottom and each requires typed confirmation.
  6. A setting whose value is inherited from an app level default shows "default" next to it with a reset action.
  7. The page is deep linkable per section, and a link to a section the viewer cannot see lands on the top with a notice.
- **Data:** workspace settings as typed keys in the settings registry (PGS-034), scoped `workspace`; no new table beyond PGS-007.
- **API and events:** `GET /api/workspaces/[id]/settings`, `PATCH` per section; emits `workspace.settings.changed`.
- **UI:** a two column layout with section navigation, per row scope chips, and a sticky save bar only when a section is dirty.
- **Repo placement:** page `apps/web/app/settings/workspace/page.tsx` (new), rows in `apps/web/src/components/settings/WorkspaceSections.tsx` (new), tests `apps/web/tests/workspace-settings.test.ts` (new).
- **Dependencies:** PGS-007, PGS-034, PGS-021.
- **Acceptance:**
  - [ ] Every row shows its scope.
  - [ ] A member sees workspace rows read only with a reason.
  - [ ] Unsaved changes block navigation with a confirm.
  - [ ] Storage shows content and assets separately.
- **Test plan:** permission matrix test per role; dirty navigation test; storage number test with a fixture.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (settings surfaces, verified at the claim level).
- **Baseline:** [ ] there is an app settings page only.
- **Arabic and RTL:** The section navigation sits at the reading start and mirrors in RTL, and the week start and calendar rows are the ones that drive Arabic date behavior across the app.

### PGS-121 [ ] Workspace identity and defaults

- **Parent / sub-features:** parent PGS-120. Children PGS-121.1 to PGS-121.2.
- **What it does:** A workspace has a name, an icon, a color, a default page template and a default landing page. These are the values that appear in the switcher, the window title and the empty states.
- **Rules and edge cases:**
  1. The name is required, capped at 60 characters, and two workspaces may share a name, because the switcher shows the icon to tell them apart.
  2. The icon accepts an emoji or a built in icon, and the color comes from a fixed palette of eight that pass contrast in both themes.
  3. The default landing page is one of Today, the last opened page, or a chosen page, and a chosen page that is later deleted falls back to Today with a notice.
  4. The default page template is applied only when a new page is created without an explicit template, and a template that fails validation falls back to blank with a notice.
  5. Changing the icon or color updates the switcher, the window title and the browser title without a reload.
  6. The workspace name appears in exported archives and in share invitations, and a rename never rewrites existing share messages.
  7. A guest workspace view hides identity editing entirely.
- **Data:** `workspaces.name`, `icon`, `color`, `landing` and `default_template_id`.
- **API and events:** `PATCH /api/workspaces/[id]` with identity fields; emits `workspace.updated`.
- **UI:** an identity section with a live preview of the switcher row, an icon picker and a landing page picker.
- **Repo placement:** `apps/web/src/components/settings/WorkspaceIdentity.tsx` (new), tests `apps/web/tests/workspace-identity.test.ts` (new).
- **Dependencies:** PGS-120, PGS-006.
- **Acceptance:**
  - [ ] A duplicate name is allowed and the icon distinguishes the rows.
  - [ ] A deleted landing page falls back to Today with a notice.
  - [ ] An invalid default template falls back to blank with a notice.
  - [ ] An icon change updates the title without a reload.
- **Test plan:** duplicate name test; deleted landing page test; invalid template test.
- **Sources:** our design; `../research/appflowy-inventory-11-settings.md` covers settings but not workspace identity.
- **Baseline:** [ ] no workspace entity exists.
- **Arabic and RTL:** The name renders in its own direction in the switcher and the title, and the icon picker follows the interface direction.

### PGS-122 [ ] New page rules

- **Parent / sub-features:** parent PGS-001. Children PGS-122.1 to PGS-122.2.
- **What it does:** Where a new page goes and what it is called: a default parent, an optional title template with a date, an optional default template, and whether the title is focused on creation.
- **Rules and edge cases:**
  1. The default parent is Inbox unless the workspace sets another page, and creating a child from a page's menu always uses that page as parent regardless of the default.
  2. A title template supports date tokens and a counter token, and an empty title template falls back to an untitled page named with the localized word for "Untitled".
  3. Two pages created from the same title template in one second both succeed, with the second getting a numeric suffix, because a template must not create a collision error.
  4. The title is focused with the text selected on creation, so typing replaces it, and the body is not focused.
  5. Creating a page from the palette, the tree, the sidebar and a slash command all go through one creation function, so the rules cannot diverge.
  6. A default template with learning blocks asks once per workspace whether cards should be created automatically, and the answer is stored.
  7. A new page created offline uses the same rules and reconciles its parent on sync, moving if the parent changed on another device.
- **Data:** workspace settings `default_parent_id`, `title_template`, `default_template_id`, `autofocus_title`.
- **API and events:** `POST /api/pages` applies the rules server side so a client bug cannot bypass them.
- **UI:** a small section in workspace settings with a parent picker, a title template field with token help, and a preview line.
- **Repo placement:** `packages/core/src/pages/new-page.ts` (new), tests `packages/core/tests/new-page-rules.test.ts` (new).
- **Dependencies:** PGS-001, PGS-006, PGS-007.
- **Acceptance:**
  - [ ] A child created from a page menu ignores the workspace default parent.
  - [ ] Two creations in one second both succeed with a suffix on the second.
  - [ ] Title focus and selection happen on creation.
  - [ ] An offline page reconciles its parent on sync.
- **Test plan:** unit test for title template tokens including Arabic date tokens; collision test; offline parent change test.
- **Sources:** our design informed by `../research/notion-inventory-03-templates.md` (default new page behavior is listed as uncertain there, so this is our own rule).
- **Baseline:** [ ] notes are created by a form with a typed title and no placement rules.
- **Arabic and RTL:** The title template uses the user's calendar and numeral setting for date tokens, and the "Untitled" fallback is localized.

### PGS-123 [ ] Template variables and prompts

- **Parent / sub-features:** parent PGS-006. Children PGS-123.1 to PGS-123.2.
- **What it does:** A template declares variables with a name, a type, a default and an optional prompt. Using the template asks for the prompted ones, and the rest fill with defaults or with the variable name in brackets.
- **Rules and edge cases:**
  1. Variable types are text, date, number, person and page, and the form uses the matching editor for each.
  2. A variable used in the template body but not declared is treated as a text variable with its name as the prompt, so a template is never broken by an undeclared use.
  3. A date variable defaults to today in the workspace calendar, and a date typed in a different calendar is converted and shown in the workspace calendar with the original on hover.
  4. A page variable picker searches pages by title with the same ranking as jump mode (PGS-063).
  5. A required variable with no value blocks the create action with a field level message, and an optional one left empty renders as the bracketed name.
  6. The form remembers the last values used per template per user, so a repeated weekly use is fast, and a reset action clears them.
  7. Variables never execute code or expressions: a token that looks like a formula is text, because a template must not become a scripting surface.
- **Data:** `variables` in the template record: `[{name, type, default, prompt, required}]`.
- **API and events:** the create endpoint accepts `values` keyed by variable name.
- **UI:** a form with typed fields, required markers, remembered values and a reset.
- **Repo placement:** `packages/core/src/templates/variables.ts` (new), tests `packages/core/tests/template-variables.test.ts` (new).
- **Dependencies:** PGS-006.
- **Acceptance:**
  - [ ] An undeclared variable becomes a text prompt instead of an error.
  - [ ] A date typed in Hijri converts and shows both.
  - [ ] A required empty variable blocks creation with a field message.
  - [ ] A formula-like token is treated as text.
- **Test plan:** unit tests per variable type; calendar conversion test; remembered values test.
- **Sources:** `../research/obsidian-inventory-13-templates.md` (template variables, verified), `../research/appflowy-inventory-05-templates.md` (template behavior, verified at the claim level).
- **Baseline:** [~] `SUPERTAG_TEMPLATES` produce fixed text with no variables.
- **Arabic and RTL:** Variable names stay ASCII identifiers in the template body, their values render in their own direction, and prompts are localized.

### PGS-124 [ ] Template gallery and search

- **Parent / sub-features:** parent PGS-006. Children PGS-124.1 to PGS-124.2.
- **What it does:** A gallery lists built in, personal and imported templates with categories, search, previews and a use action. It is reachable from the new page flow and from the workspace settings page.
- **Rules and edge cases:**
  1. Categories are fixed (Study, Courses, Exam prep, Projects, Journals, Reading, Planning) plus the personal category, and a template may appear in more than one.
  2. Search matches title, description and category with the same Arabic folding as workspace search, and results rank personal templates above built in ones at equal score.
  3. A preview shows the first screen of the template rendered with placeholders visible, and never the author's private content when the template came from an import.
  4. A template from a pack that failed validation appears with an error chip and a use action that is disabled with the reason.
  5. Using a template from the gallery closes the gallery and opens the created page, and the gallery remembers the last category.
  6. An empty search result shows the query and a clear action, and a category with no templates shows an explanation of what belongs there.
  7. The gallery is keyboard navigable as a grid with row and column announcements, and each card states its category in its accessible name.
- **Data:** `page_templates` from PGS-006 with `category` and `description`.
- **API and events:** `GET /api/templates?category=&q=`; emits nothing.
- **UI:** a grid of cards with a preview thumbnail, category chips, a search field and a use action per card.
- **Repo placement:** `apps/web/src/components/templates/TemplateGallery.tsx` (extend from PGS-006), tests `apps/web/tests/template-gallery.test.ts` (new).
- **Dependencies:** PGS-006, PGS-123.
- **Acceptance:**
  - [ ] Arabic search matches with letter folding.
  - [ ] Personal templates rank above built in at equal score.
  - [ ] A template from a failed pack is disabled with the reason.
  - [ ] Cards state their category in the accessible name.
- **Test plan:** search ranking test; keyboard grid test; failed pack test.
- **Sources:** `../research/appflowy-inventory-05-templates.md` (template gallery, verified at the claim level).
- **Baseline:** [~] The gallery exists (`apps/web/src/components/pages/TemplateGallery.tsx`): search, the fixed categories with counts, previews, the variable form and create-from-template. It listed only workspace templates, so `page_templates.builtIn` was always false and a new workspace opened on "No templates yet"; the built-in starter set now ships as package data and is listed after the workspace's own templates. Not yet: the gallery is reachable from the page workspace panels only, not from the workspace settings page, and rule 6's empty-state copy is one generic line.
- **Arabic and RTL:** The grid runs in the interface direction, cards render titles in their own direction, and category names are localized.

### PGS-125 [ ] Template packs

- **Parent / sub-features:** parent PGS-006. Children PGS-125.1 to PGS-125.2.
- **What it does:** Export a set of templates as one pack file and import a pack into another workspace. A pack is a documented zip with a manifest, template files and optional assets.
- **Rules and edge cases:**
  1. The manifest declares format version, pack name, author, license and the template list, and a pack without a license is imported with a warning that its terms are unknown.
  2. A pack that contains a script, an external fetch, an absolute path or a file outside its folder is refused as a whole with the offending entry named.
  3. Importing a pack never overwrites an existing template; a name collision creates a copy with a suffix and the report states it.
  4. Assets are imported into the workspace asset store and referenced, never linked by path.
  5. A pack over 50 MB or over 200 templates is refused with the measured size and count.
  6. The import is one undoable step for the whole pack, and the report lists created templates, copies and refusals.
  7. Export includes only templates the user can read, and a pack never contains page content that the template did not declare.
- **Data:** pack format documented in `docs/template-pack.md`; no new table.
- **API and events:** `POST /api/templates/pack/import` and `GET /api/templates/pack/export?ids=`.
- **UI:** an import dialog with the pack summary and license line, and an export dialog with a template picker.
- **Repo placement:** `packages/core/src/templates/pack.ts` (new), tests `packages/core/tests/template-pack.test.ts` (new).
- **Dependencies:** PGS-006, PGS-124.
- **Acceptance:**
  - [ ] A pack with a script is refused with the entry named.
  - [ ] A name collision creates a copy and reports it.
  - [ ] A pack over the size or count limit is refused with the measured value.
  - [ ] Import is one undoable step.
- **Test plan:** hostile pack fixtures (script, absolute path, oversized); collision test; undo test.
- **Sources:** `../research/appflowy-inventory-05-templates.md` (template distribution, verified at the claim level).
- **Baseline:** [ ] no pack format exists.
- **Arabic and RTL:** Pack names and template titles keep their characters, and the license warning text is localized.

### PGS-126 [ ] Database in a page: inline and full page

- **Parent / sub-features:** parent PGS-001. Children PGS-126.1 to PGS-126.2.
- **What it does:** A database can live inside a page as an inline block or as a full page that appears in the tree. The page lane owns the placement and the surrounding page behavior; the databases lane owns the database itself.
- **Rules and edge cases:**
  1. An inline database is a block in the page body, and a full page database is a page of kind `database` that appears in the tree as a child of the page it was created in.
  2. Converting inline to full page moves the block's database to a new child page and replaces the block with a link to it, in one transaction, so there is never a moment with two live copies.
  3. Converting a full page database to inline requires the page to have a parent page, and a database page at the workspace root cannot be inlined with the reason stated.
  4. A database row page has the database as its parent in the breadcrumb and shows its properties above the body (PGS-010).
  5. Deleting a page that contains an inline database moves the database and its rows to trash with the page, and restoring the page restores both.
  6. A page may contain at most 20 inline databases, and the twenty first is refused with the count, because a page with more is a workspace.
  7. The page outline lists an inline database as a single entry with its title, and never lists its rows.
- **Data:** the inline form is a block with `database_id`; the full page form is a page row with `kind = database` and a `database_id` column on pages. New migration, number assigned at implementation.
- **API and events:** conversion uses `POST /api/pages/[id]/database/convert`; emits `database.moved`.
- **UI:** an inline block frame with a header and a menu offering convert to page, and a page header action offering convert to inline.
- **Repo placement:** `packages/core/src/pages/database-placement.ts` (new), tests `packages/core/tests/database-placement.test.ts` (new).
- **Dependencies:** DBS-001, PGS-001, PGS-010.
- **Acceptance:**
  - [ ] Conversion happens in one transaction with no moment of two live copies.
  - [ ] A root level database page cannot be inlined and says why.
  - [ ] A row page breadcrumb names the database.
  - [ ] The 20 inline database cap is enforced and stated.
- **Test plan:** transaction test with a mid conversion failure; breadcrumb test; cap test.
- **Sources:** `../research/notion-inventory-01-databases.md` (inline and full page databases, including the note that an inline block can be dragged to the sidebar to become a page, verified).
- **Baseline:** [ ] there are no databases, so nothing is embedded.
- **Arabic and RTL:** The inline frame follows the page direction, the database title renders in its own direction, and the outline entry aligns to the reading start.

### PGS-127 [ ] Creating an inline database from a page

- **Parent / sub-features:** parent PGS-126. Children PGS-127.1 to PGS-127.2.
- **What it does:** A slash command or the block menu creates an inline database with a title, a default set of properties and a default table view, placed at the caret.
- **Rules and edge cases:**
  1. The default properties are Name (title) plus three empty ones the user names, and the default view is a table with those columns, because an empty database with no columns is a dead end.
  2. The new database is placed at the caret block position and receives focus on its title, so naming it is the first action.
  3. Creating a database inside a locked page is refused with the locked notice.
  4. A database created from a template (PGS-006) carries the template's properties and views, and a template with a linked view is created with the link removed and a notice.
  5. The creation is one undo step, and undoing it removes the database and its views together.
  6. Creating a database with a title that already exists in the page is allowed, because two tables in one page are common, and the outline shows both with their titles.
  7. The default view's sort and filter are empty, and the database states "no rows yet" with a row creation action.
- **Data:** created through the databases lane repositories; the page block references `database_id`.
- **API and events:** `POST /api/databases` with `{page_id, block_position}`; emits `database.created`.
- **UI:** a slash command entry, a creation dialog with three property name fields, and an empty state inside the new database.
- **Repo placement:** `apps/web/src/components/blocks/DatabaseCreate.tsx` (new), tests `apps/web/tests/database-create.test.ts` (new).
- **Dependencies:** PGS-126, DBS-001.
- **Acceptance:**
  - [ ] The new database has Name plus three named properties and a table view.
  - [ ] Focus lands on the title after creation.
  - [ ] A template with a linked view creates without the link and says so.
  - [ ] Undo removes database and views together.
- **Test plan:** creation test with property names; undo test; locked page refusal test.
- **Sources:** `../research/notion-inventory-01-databases.md` (database creation and default view, verified at the claim level).
- **Baseline:** [ ] no database creation exists.
- **Arabic and RTL:** Property name fields follow the page direction, and Arabic property names are stored as typed with the same normalization as tag uniqueness.

### PGS-128 [ ] Linked database views inside pages

- **Parent / sub-features:** parent PGS-126. Children PGS-128.1 to PGS-128.2.
- **What it does:** A page can show a view of an existing database without owning it, filtered by a condition such as a page relation or a property value. The rows live in the source database.
- **Rules and edge cases:**
  1. A linked view stores the source database id, the view configuration and an optional relation filter, and never copies rows.
  2. A relation filter commonly means "rows that link to this page", and the page lane provides that filter as a first class option named after the page.
  3. Editing a cell in a linked view writes to the source database, and the permission check is the source database's, not the host page's.
  4. A viewer who can read the host page but not the source database sees the linked view as a locked block with no row data.
  5. Deleting the source database leaves the linked view with a "source deleted" state and a remove action.
  6. A linked view cannot be converted to an inline database, because that would silently duplicate rows, and the action explains that.
  7. The host page's outline lists a linked view with the source database's title and a link marker.
- **Data:** block props `{database_id, view_id, relation_filter?}`.
- **API and events:** reads go through the databases lane query endpoint with the permission check on the source.
- **UI:** a block frame with the source title, a link marker, and a locked state.
- **Repo placement:** `apps/web/src/components/blocks/LinkedView.tsx` (new), tests `apps/web/tests/linked-view.test.ts` (new).
- **Dependencies:** PGS-126, DBS-030, PGS-021.
- **Acceptance:**
  - [ ] The relation filter "links to this page" works without configuration.
  - [ ] Cell edits write to the source database.
  - [ ] A viewer without source access sees a locked block with no rows.
  - [ ] Convert to inline is refused with the reason.
- **Test plan:** relation filter test; permission test with two roles; deleted source test.
- **Sources:** `../research/notion-inventory-01-databases.md` (linked views and the source list, verified).
- **Baseline:** [ ] no databases and no linked views.
- **Arabic and RTL:** The frame header renders the source title in its own direction, and the rows follow the database's own direction settings.

### PGS-129 [ ] Database row pages and the page lane contract

- **Parent / sub-features:** parent PGS-010. Children PGS-129.1 to PGS-129.2.
- **What it does:** A row can be opened as a page with its properties above the body, backlinks, comments and history, exactly like any other page. This entry fixes what the page lane guarantees to the databases lane.
- **Rules and edge cases:**
  1. A row page has the database as its parent and shows a properties area with the database's properties in their configured order.
  2. A row page body is a normal block document, so blocks, mentions and embeds work with no row specific code.
  3. A row page appears in search, in the graph and in backlinks only when the viewer can read the database, and its title comes from the title property.
  4. Deleting a row page from the page surface is the same action as deleting the row, and both land in trash with the same restore path.
  5. A row page never shows a page icon or cover unless the database enables them, so a table stays visually consistent.
  6. The page lane guarantees that a row page renders even when a property value is invalid, showing the property in an error state rather than failing the page.
  7. History for a row page covers both properties and body in one timeline, because a user thinks of the row as one object.
- **Data:** none new; the page lane contract is enforced by shared components.
- **API and events:** row pages use the page read endpoint with a row resolver.
- **UI:** properties area above the body, a database breadcrumb, and a row badge in the header.
- **Repo placement:** `apps/web/src/components/pages/RowPage.tsx` (new), tests `apps/web/tests/row-page.test.ts` (new).
- **Dependencies:** PGS-010, DBS-001, PGS-033.
- **Acceptance:**
  - [ ] A row page body supports blocks, mentions and embeds.
  - [ ] An invalid property value renders in an error state without failing the page.
  - [ ] Row history merges properties and body in one timeline.
  - [ ] Deleting from either surface lands in the same trash entry.
- **Test plan:** invalid property fixture; history merge test; delete parity test.
- **Sources:** `../research/notion-inventory-01-databases.md` (rows open as pages with the same editor, verified).
- **Baseline:** [ ] no row pages exist.
- **Arabic and RTL:** The properties area follows the page direction, and property values render in their own direction with dates in the workspace calendar.

### PGS-130 [ ] Workspace archive and reset actions

- **Parent / sub-features:** parent PGS-120. Children PGS-130.1 to PGS-130.2.
- **What it does:** Danger actions on the workspace settings page: archive a workspace, delete it, rotate the sync key and leave it. Each states what happens to data and what is reversible.
- **Rules and edge cases:**
  1. Archive makes a workspace read only and hides it from the switcher by default, and it is reversible by an owner at any time.
  2. Delete moves the workspace to a 30 day recovery window, rotates its sync key immediately, and requires typing the workspace name.
  3. Rotating the sync key invalidates every other device's key, and those devices show a re-pair state on next sync rather than silently failing.
  4. Leave is available to a member and transfers nothing; an owner must transfer ownership first, and the action explains that.
  5. Every danger action writes an audit entry with the actor and the time, and the audit list is visible to owners.
  6. A destructive action in progress shows a progress state and blocks a second submission, because a double click must not double delete.
  7. The confirmation dialog lists the data that will be affected with counts (pages, assets, members), so the decision is informed.
- **Data:** `workspace_audit(id, workspace_id, actor, action, at, details JSON)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/[id]/archive`, `DELETE`, `POST /api/workspaces/[id]/rotate-key`, `POST /api/workspaces/[id]/leave`; emits `workspace.archived`, `workspace.deleted`, `workspace.key.rotated`.
- **UI:** a danger zone with four actions, typed confirmation, an affected data summary and an audit list.
- **Repo placement:** `apps/web/src/components/settings/DangerZone.tsx` (new), tests `apps/web/tests/workspace-danger.test.ts` (new).
- **Dependencies:** PGS-120, PGS-007, PGS-031.
- **Acceptance:**
  - [ ] Delete requires typing the workspace name and rotates the key immediately.
  - [ ] A rotated key puts other devices into a re-pair state.
  - [ ] An owner must transfer ownership before leaving.
  - [ ] A double submission of a destructive action is blocked.
- **Test plan:** key rotation test with a second device; ownership transfer test; double submit test.
- **Sources:** our design; `../research/todoist-inventory-04-admin-billing-security.md` is vendor claims and is not used as support.
- **Baseline:** [ ] no workspace exists, so no danger actions exist.
- **Arabic and RTL:** Confirmation copy follows the interface language, the typed name comparison uses the exact characters, and the audit list renders names in their own direction.

### PGS-131 [ ] Workspace settings accessibility and RTL

- **Parent / sub-features:** parent PGS-120. Children PGS-131.1 to PGS-131.2.
- **What it does:** The settings page, the gallery, the pack dialogs and the danger zone are keyboard operable, labelled, and correct in Arabic and RTL.
- **Rules and edge cases:**
  1. Section navigation is a list of links with `aria-current` on the active section, and the content region is labelled by the section heading.
  2. Every switch is a real checkbox with a visible label, and a switch whose change is unsaved is announced as pending.
  3. The typed confirmation field states the exact string to type in its label, and a mismatch is announced on blur rather than on every keystroke.
  4. In RTL the section navigation moves to the right, switches mirror so the on position is at the reading end, and the save bar mirrors.
  5. Arabic workspace names and template names render in their own direction, and a mixed name does not reorder the surrounding labels.
  6. Numeric fields (caps, retention days) accept Arabic-Indic digits and normalize them to Latin on save, and display them in the user's numeral setting.
  7. A danger action confirmation is a dialog with a labelled heading and a described consequence, and focus starts on the cancel action, not on confirm.
- **Data:** none.
- **API and events:** none.
- **UI:** labelled sections, real checkboxes, mirrored layout, described dialogs.
- **Repo placement:** `apps/web/src/components/settings/SettingsA11y.tsx` (new), tests `apps/web/tests/settings-a11y.test.ts` (new).
- **Dependencies:** PGS-120, PGS-012.
- **Acceptance:**
  - [ ] The active section is marked with `aria-current`.
  - [ ] A mismatch in the typed confirmation is announced on blur only.
  - [ ] Arabic-Indic digits are accepted and normalized on save.
  - [ ] Focus starts on cancel in a danger dialog.
- **Test plan:** axe pass on the settings page and the three dialogs; keyboard script through a full workspace rename and archive; RTL visual check.
- **Sources:** `../research/gap3-rtl-arabic-locale.md` (RTL and numerals, verified at the claim level), `../research/gap7-pkm-accessibility-offline-performance.md` (accessibility, verified at the claim level).
- **Baseline:** [ ] the app settings page has no section navigation and no RTL audit.
- **Arabic and RTL:** This entry is the direction authority for the settings surfaces: mirrored navigation and switches, preserved name direction, numeral normalization on input, and cancel first focus in destructive dialogs.
