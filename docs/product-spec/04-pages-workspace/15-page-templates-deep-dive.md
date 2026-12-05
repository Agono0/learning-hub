# 04.15 Page templates deep dive

**Status:** reachable - `apps/web/app/api/pages/[id]/apply-template/route.ts` exists and the import graph reaches it; `packages/core/tests/template-tokens.test.ts` imports it; not driven in a browser.

Templates for pages as a lifecycle: making one from a page, placeholders that fill on use, where templates live, how a template applies to a new page versus an existing one, and how a template is retired. PGS-054 and PGS-130 own the basic template list and the workspace template settings. This file owns the placeholder language, apply modes, template versions and the picker.

Research: `../research/notion-inventory-03-templates.md` (template behavior), `../research/appflowy-inventory-05-templates.md` (template storage), `../research/obsidian-inventory-09-daily-notes.md` (date placeholders in templates). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/db/src/schema.ts` has a `notes` table (line 40) with no template flag and no template table. Pages are created blank.
- `apps/web/app/notes/new` creates an empty note. There is no picker, no placeholder expansion and no apply action.

### PGS-260 [ ] Placeholder grammar for templates

- **Parent / sub-features:** parent PGS-054. Children .1 token syntax, .2 unknown tokens, .3 escaping.
- **What it does:** A template body can hold tokens in double braces that expand when the template is applied, such as the date, the title or the current user.
- **Rules and edge cases:**
  1. A token is written `{{name}}` or `{{name:format}}`, where name is one of a closed list: date, time, title, user, workspace, uuid, cursor.
  2. The date token takes a format string from a fixed list of named formats (iso, short, long, weekday) and never a free pattern, so output is checkable.
  3. The cursor token marks where the caret lands after apply, and only the first cursor token counts; later ones are removed.
  4. An unknown token is left as literal text and the template editor flags it with a warning, so a typo is visible before it is used.
  5. A literal double brace is written with a backslash before the first brace, and the editor shows the escape as plain text.
  6. Tokens expand in text, headings, list items, property values and link text, and never inside code blocks or inline code.
  7. Expansion uses the page owner's timezone and the workspace first day of week setting, and the zone is the one on the apply request, not the server zone.
  8. Applying a template twice to the same page expands tokens again only in newly inserted content, never in text already present.
- **Data:** none new; token list is a constant in `packages/core/src/pages/template-tokens.ts` (new).
- **API and events:** pure function `expandTemplate(body, ctx)`; no endpoint of its own.
- **UI:** a token insert menu in the template editor, a warning marker on unknown tokens, a preview with sample values.
- **Repo placement:** `packages/core/src/pages/template-tokens.ts` (new), tests `packages/core/tests/template-tokens.test.ts` (new).
- **Dependencies:** PGS-054, PGS-130.
- **Acceptance:**
  - [ ] The seven tokens expand and unknown tokens stay literal with a warning.
  - [ ] Code blocks and inline code never expand.
  - [ ] The cursor token places the caret once.
- **Test plan:** table driven token tests; timezone test with two zones; escape test.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our placeholder grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Date formats use the user locale and calendar for names; digits follow the digit setting; token names stay in English and are shown left to right.

### PGS-261 [ ] Create a template from an existing page

- **Parent / sub-features:** parent PGS-054. Children .1 copy rules, .2 what is dropped, .3 undo.
- **What it does:** A page can be saved as a template; the copy keeps structure and drops identity, comments and history.
- **Rules and edge cases:**
  1. Save as template copies blocks, properties and the page icon and cover, and records the source page id for reference only.
  2. The copy drops comments, suggestions, share links, lock state, version history and backlinks, and the dialog lists these as a fixed sentence.
  3. A property value is kept only when the property is marked reusable; person and date properties are cleared unless they hold a token.
  4. The template gets a name defaulting to the page title plus the word Template, and a name collision gets a numeric suffix.
  5. Saving a template does not change the source page, and later edits to the source do not flow to the template.
  6. A template is stored in the workspace it was made in; moving a template to another workspace copies it and keeps a note of the origin.
  7. Undo within 10 seconds removes the new template and shows a confirmation toast; after that the template must be deleted from the template list.
  8. A page with more than 500 blocks can be saved, but the dialog warns that apply time will be longer.
- **Data:** `templates(id, workspace_id, name, body_json, source_page_id, scope, version, archived_at, created_by, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/templates` with `{pageId, name}`; emits `template.created`.
- **UI:** a Save as template item in the page menu, a dialog with the dropped-items sentence, an undo toast.
- **Repo placement:** `apps/web/src/components/templates/SaveAsTemplate.tsx` (new), `packages/core/src/pages/templates.ts` (new).
- **Dependencies:** PGS-260, PGS-054.
- **Acceptance:**
  - [ ] Comments, shares, locks and history are not in the copy.
  - [ ] A name collision gets a suffix.
  - [ ] Undo inside the window removes the template.
- **Test plan:** copy fidelity test; collision test; undo timing test with a fake clock.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our placeholder grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The default name suffix is localised; the dialog sentence is translated; imported bidi text in names is isolated.

### PGS-262 [ ] Apply modes: new page, insert, and replace

- **Parent / sub-features:** parent PGS-054. Children .1 new page, .2 insert at caret, .3 replace body.
- **What it does:** A template can start a new page, be inserted at the caret of an open page, or replace the body of a blank page.
- **Rules and edge cases:**
  1. New page mode creates the page, expands tokens and opens it with the caret at the cursor token or the title.
  2. Insert mode places the expanded blocks after the block holding the caret and selects them so one undo removes the whole insertion.
  3. Replace mode is offered only when the page body is empty or holds one empty paragraph, and is never offered on a page with content.
  4. Properties from the template merge into the page: an empty property takes the template value, a filled property is kept and the template value is dropped.
  5. A template with a database inside creates a new database in insert mode, never a link to the template's own database.
  6. Apply on a locked page is refused with the lock name shown, and the refusal is announced.
  7. The apply is one transaction; a failure part way rolls back and shows one error with a retry action.
  8. The result records `applied_template_id` and `template_version` on the page so support can trace a bad apply.
- **Data:** `pages.applied_template_id` and `pages.template_version` columns. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/apply-template` with `{templateId, mode}`; emits `page.template.applied`.
- **UI:** a template picker with three actions, a selected-blocks highlight after insert, a refusal message for a locked page.
- **Repo placement:** `apps/web/src/components/templates/ApplyTemplate.tsx` (new), `apps/web/app/api/pages/[id]/apply-template/route.ts` (new).
- **Dependencies:** PGS-260, PGS-261.
- **Acceptance:**
  - [ ] Replace is hidden on a page with content.
  - [ ] Insert is one undo step.
  - [ ] A failure leaves the page unchanged.
- **Test plan:** transaction rollback test; merge test for properties; lock refusal test.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our placeholder grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Inserted blocks take the page direction unless the template block carries its own; the selection highlight mirrors in RTL.

### PGS-263 [ ] Template picker and search

- **Parent / sub-features:** parent PGS-054. Children .1 list, .2 filter, .3 keyboard.
- **What it does:** One picker lists templates from the workspace and the person, searchable by name, with a preview.
- **Rules and edge cases:**
  1. The picker has three groups in fixed order: pinned, workspace and personal, and a template appears once, in the first group that holds it.
  2. Search matches the name by prefix then by substring, and is case folded; no body text is searched in this surface.
  3. A preview shows the first 40 blocks read only, with tokens shown as sample values.
  4. The picker opens from the new page action, from the slash menu command Template, and from the command palette.
  5. Arrow keys move through the list, Enter applies with the default mode for the entry point, and Escape closes with focus returned.
  6. An archived template does not appear, and a template whose source workspace was left shows an unavailable badge and cannot be applied.
  7. The last used template is remembered per workspace and offered first in the new page menu.
  8. An empty list shows one sentence and a create template action.
- **Data:** `template_usage(user_id, template_id, last_used_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/templates?q=&group=`; emits `template.picker.opened` for diagnostics only.
- **UI:** a modal list with groups, a preview pane, a search box, keyboard hints.
- **Repo placement:** `apps/web/src/components/templates/TemplatePicker.tsx` (new).
- **Dependencies:** PGS-260, PGS-262, PGS-040.
- **Acceptance:**
  - [ ] A template shows once across groups.
  - [ ] Escape returns focus to the trigger.
  - [ ] Archived templates are hidden.
- **Test plan:** grouping test; keyboard test; empty state test.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our placeholder grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The list order follows the interface direction; search matches Arabic with diacritics and letter-form folding as PGS-120 defines.

### PGS-264 [ ] Template versions and safe edits

- **Parent / sub-features:** parent PGS-054. Children .1 version counter, .2 edit session, .3 pages made earlier.
- **What it does:** Editing a template creates a new version, and pages already made from an older version stay as they are.
- **Rules and edge cases:**
  1. Each saved edit of a template bumps `version` by one and keeps the previous body for 30 days in a version row.
  2. A page made from a template never changes when the template is edited, and the page records the version it used.
  3. The template editor autosaves a draft and publishes the draft on an explicit Save; unsaved drafts are not offered in the picker.
  4. Two people editing one template see a banner and the later save wins with the earlier body kept as a version.
  5. Restoring a template version creates a new version whose body equals the old one.
  6. Deleting a template archives it for 30 days, and restore returns it with its version rows.
  7. Template versions are not shown to people without edit rights on the template.
  8. A bulk page action cannot re-apply a template to existing pages, since that would silently rewrite content.
- **Data:** `template_versions(template_id, version, body_json, created_at, created_by)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/templates/[id]/versions`, `POST /api/templates/[id]/restore`; emits `template.version.created`.
- **UI:** a version list in the template editor, a draft banner, a restore confirmation.
- **Repo placement:** `packages/core/src/pages/template-versions.ts` (new).
- **Dependencies:** PGS-260, PGS-261.
- **Acceptance:**
  - [ ] An edit bumps the version by one.
  - [ ] Earlier pages are untouched.
  - [ ] Restore creates a new version.
- **Test plan:** version bump test; restore test; retention test with a fake clock.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our placeholder grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Version timestamps use the user calendar and digits; the banner text is translated.

### PGS-265 [ ] Template scope and sharing

- **Parent / sub-features:** parent PGS-130. Children .1 personal, .2 workspace, .3 promote.
- **What it does:** A template is personal or workspace wide, and can be promoted or demoted with a clear rule on who can use it.
- **Rules and edge cases:**
  1. A new template is personal by default and visible to its owner only.
  2. Promoting to workspace needs the right to manage templates, and the dialog lists who will see it as a count of members.
  3. Demoting a workspace template to personal keeps it for its owner and hides it from others; pages already made stay.
  4. A workspace template can be locked so only managers edit it; an unlocked one is editable by its creator and managers.
  5. Templates in a restricted space are visible only to that space's members.
  6. A guest never sees workspace templates and sees only templates shared into their space.
  7. Promote and demote are logged with the actor and time in the workspace audit log.
  8. Deleting a person removes their personal templates after the 30 day archive and keeps workspace templates, reassigning the creator to the workspace.
- **Data:** `templates.scope` values personal, workspace, space; `templates.space_id`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/templates/[id]/scope`; emits `template.scope.changed`.
- **UI:** a scope selector, a member count line, a lock toggle.
- **Repo placement:** `apps/web/src/components/templates/TemplateScope.tsx` (new).
- **Dependencies:** PGS-260, PGS-130.
- **Acceptance:**
  - [ ] Demote hides from others but keeps made pages.
  - [ ] Guests see only shared templates.
  - [ ] The audit log records promote and demote.
- **Test plan:** visibility matrix test; audit test; member removal test.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our placeholder grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting; scope names are translated and keep their order in RTL.
