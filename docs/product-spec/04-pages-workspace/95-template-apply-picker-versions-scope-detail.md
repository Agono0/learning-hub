# 04.95 State and error detail for template apply modes, the template picker, template versions and template scope

Per state and per error detail that deepens PGS-262, PGS-263, PGS-264 and PGS-265. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-03-templates.md`. Behavior only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-262 to 265 give the main rules; mode availability, picker states, draft conflicts and demotion states are not written out.

### PGS-1090 [ ] Apply mode availability

- **Parent / sub-features:** deepens PGS-262. Children .1 rules, .2 states, .3 errors.
- **What it does:** New page mode creates the page, expands tokens and opens it with the caret at the cursor token or title, per PGS-262 rule 1.
- **Rules and edge cases:**
  1. New page mode creates the page, expands tokens and opens it with the caret at the cursor token or title, per PGS-262 rule 1.
  2. Insert mode places blocks after the caret block and selects them so one undo removes them, per rule 2.
  3. Replace is offered only when the body is empty or one empty paragraph, per rule 3.
  4. Apply on a locked page is refused with the lock name shown and announced, per rule 6.
  5. A page that gains content while the dialog is open turns replace off.
  6. The default mode follows the entry point.
  7. A mode that is unavailable states why.
  8. A refused apply keeps the picker open.
- **Data:** none new.
- **API and events:** apply endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/apply-modes.ts` (new).
- **Dependencies:** PGS-262
- **Acceptance:**
  - [ ] Replace only on empty page.
  - [ ] Insert is one undo.
  - [ ] Lock refusal announced.
- **Test plan:** apply mode tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1091 [ ] Merge, database and transaction

- **Parent / sub-features:** deepens PGS-262. Children .1 rules, .2 states, .3 errors.
- **What it does:** Template properties merge so an empty property takes the template value and a filled one is kept, per PGS-262 rule 4.
- **Rules and edge cases:**
  1. Template properties merge so an empty property takes the template value and a filled one is kept, per PGS-262 rule 4.
  2. A template with a database creates a new database in insert mode and never links to the template's own, per rule 5.
  3. The apply is one transaction and a part way failure rolls back with one error and retry, per rule 7.
  4. The page records applied_template_id and template_version, per rule 8.
  5. A rollback leaves no new database.
  6. A retry applies once.
  7. The dropped template values are listed in the result.
  8. A property type mismatch keeps the page value and notes it.
- **Data:** none new.
- **API and events:** apply endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/apply-merge.ts` (new).
- **Dependencies:** PGS-262
- **Acceptance:**
  - [ ] Filled property kept.
  - [ ] New database created.
  - [ ] Rollback complete.
- **Test plan:** apply merge tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1092 [ ] Picker groups and search

- **Parent / sub-features:** deepens PGS-263. Children .1 rules, .2 states, .3 errors.
- **What it does:** The picker has pinned, workspace and personal groups in fixed order and a template appears once in the first group, per PGS-263 rule 1.
- **Rules and edge cases:**
  1. The picker has pinned, workspace and personal groups in fixed order and a template appears once in the first group, per PGS-263 rule 1.
  2. Search matches the name by prefix then substring case folded and no body text is searched, per rule 2.
  3. An archived template does not appear and a template whose workspace was left shows unavailable and cannot apply, per rule 6.
  4. An empty list shows one sentence and a create template action, per rule 8.
  5. Search ignores Arabic diacritics in names.
  6. A search with no match offers the create action.
  7. Group headers have counts.
  8. A pinned template removed from pins moves to its own group.
- **Data:** none new.
- **API and events:** picker endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/templates/picker.ts` (new).
- **Dependencies:** PGS-263
- **Acceptance:**
  - [ ] Once in first group.
  - [ ] Unavailable cannot apply.
  - [ ] Empty state action.
- **Test plan:** picker tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1093 [ ] Preview, entry points and memory

- **Parent / sub-features:** deepens PGS-263. Children .1 rules, .2 states, .3 errors.
- **What it does:** A preview shows the first 40 blocks read only with tokens as sample values, per PGS-263 rule 3.
- **Rules and edge cases:**
  1. A preview shows the first 40 blocks read only with tokens as sample values, per PGS-263 rule 3.
  2. The picker opens from new page, slash menu Template and the palette, per rule 4.
  3. Arrows move, Enter applies with the entry point default mode and Escape returns focus, per rule 5.
  4. The last used template is remembered per workspace and offered first, per rule 7.
  5. A preview failure shows preview unavailable and still allows apply.
  6. A preview never runs scripts.
  7. The remembered template is skipped when archived.
  8. Entry points announce the picker name.
- **Data:** none new.
- **API and events:** picker endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/templates/picker-preview.ts` (new).
- **Dependencies:** PGS-263
- **Acceptance:**
  - [ ] 40 block preview.
  - [ ] Three entry points.
  - [ ] Last used first.
- **Test plan:** preview tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1094 [ ] Version rows and drafts

- **Parent / sub-features:** deepens PGS-264. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each saved edit bumps version by one and keeps the previous body for 30 days, per PGS-264 rule 1.
- **Rules and edge cases:**
  1. Each saved edit bumps version by one and keeps the previous body for 30 days, per PGS-264 rule 1.
  2. The editor autosaves a draft and publishes on explicit Save and a draft is not in the picker, per rule 3.
  3. A page made from a template never changes when the template is edited, per rule 2.
  4. A draft older than 30 days is offered for discard as a proposal.
  5. A failed publish keeps the draft.
  6. The version number shows in the editor header.
  7. A publish with no change makes no version.
  8. A version row older than 30 days is deleted.
- **Data:** none new.
- **API and events:** template endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/versions.ts` (new).
- **Dependencies:** PGS-264
- **Acceptance:**
  - [ ] Version bump by one.
  - [ ] Draft not in picker.
  - [ ] Pages unchanged.
- **Test plan:** version tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1095 [ ] Conflict, restore and delete

- **Parent / sub-features:** deepens PGS-264. Children .1 rules, .2 states, .3 errors.
- **What it does:** Two people editing see a banner and the later save wins with the earlier body kept as a version, per PGS-264 rule 4.
- **Rules and edge cases:**
  1. Two people editing see a banner and the later save wins with the earlier body kept as a version, per PGS-264 rule 4.
  2. Restoring a version creates a new version equal to the old one, per rule 5.
  3. Deleting archives for 30 days and restore returns it with versions, per rule 6.
  4. Versions are hidden from people without edit rights, per rule 7.
  5. A bulk action cannot re apply a template to existing pages, per rule 8.
  6. The banner names the other editor.
  7. A restore of a version older than 30 days is unavailable and says why.
  8. A delete asks once.
- **Data:** none new.
- **API and events:** template endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/restore.ts` (new).
- **Dependencies:** PGS-264
- **Acceptance:**
  - [ ] Later save wins with version.
  - [ ] Restore makes new version.
  - [ ] No bulk reapply.
- **Test plan:** restore tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1096 [ ] Scope changes

- **Parent / sub-features:** deepens PGS-265. Children .1 rules, .2 states, .3 errors.
- **What it does:** A new template is personal and visible to its owner only, per PGS-265 rule 1.
- **Rules and edge cases:**
  1. A new template is personal and visible to its owner only, per PGS-265 rule 1.
  2. Promoting needs the right to manage templates and lists who will see it as a member count, per rule 2.
  3. Demoting keeps it for the owner and hides it from others and made pages stay, per rule 3.
  4. Promote and demote are logged with actor and time, per rule 7.
  5. A promote without the right shows the reason.
  6. A demote that hides a template in use by an open dialog closes it with a note.
  7. The member count is a number.
  8. A demote asks for confirmation.
- **Data:** none new.
- **API and events:** template endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/scope.ts` (new).
- **Dependencies:** PGS-265
- **Acceptance:**
  - [ ] Personal by default.
  - [ ] Count shown on promote.
  - [ ] Logged.
- **Test plan:** scope tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1097 [ ] Locks, spaces, guests and removal

- **Parent / sub-features:** deepens PGS-265. Children .1 rules, .2 states, .3 errors.
- **What it does:** A workspace template can be locked so only managers edit and an unlocked one is editable by its creator and managers, per PGS-265 rule 4.
- **Rules and edge cases:**
  1. A workspace template can be locked so only managers edit and an unlocked one is editable by its creator and managers, per PGS-265 rule 4.
  2. Templates in a restricted space show only to its members, per rule 5.
  3. A guest sees only templates shared into their space, per rule 6.
  4. Deleting a person removes their personal templates after 30 days and keeps workspace templates reassigned to the workspace, per rule 8.
  5. A locked template shows a lock badge with text.
  6. A guest with no shared templates sees an empty state.
  7. The reassignment is logged.
  8. Archived personal templates of a removed person are not restorable by others.
- **Data:** none new.
- **API and events:** template endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/access.ts` (new).
- **Dependencies:** PGS-265
- **Acceptance:**
  - [ ] Lock limits editors.
  - [ ] Guest sees shared only.
  - [ ] Workspace templates reassigned.
- **Test plan:** access tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
