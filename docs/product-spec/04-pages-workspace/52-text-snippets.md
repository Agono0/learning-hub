# 04.52 Text snippets

Short saved text expanded by a trigger. Page templates are 04.15; this is for small inline text.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No snippet feature exists.

### PGS-620 [ ] Snippet object

- **Parent / sub-features:** parent PGS-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** A snippet has a trigger of 2 to 20 characters and a body up to 2000 characters.
- **Rules and edge cases:**
  1. A snippet has a trigger of 2 to 20 characters and a body up to 2000 characters.
  2. Triggers start with a semicolon and contain letters, digits and hyphen.
  3. Triggers are unique per person.
  4. Up to 200 snippets per person.
  5. A snippet body is plain text or simple inline formatting.
  6. Names are optional labels up to 60 characters.
  7. Deleting a snippet never edits pages.
  8. Snippets are private by default.
- **Data:** `snippets(id, owner_id, trigger, body, label)`. New migration, number assigned at implementation.
- **API and events:** `/api/snippets`.
- **UI:** settings list with add and edit.
- **Repo placement:** `packages/core/src/snippets/model.ts` (new).
- **Dependencies:** settings (04.07)
- **Acceptance:**
  - [ ] Duplicate trigger is refused.
  - [ ] 201st snippet is refused.
  - [ ] Body over 2000 is refused.
- **Test plan:** CRUD tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Body keeps its direction.

### PGS-621 [ ] Expansion in the editor

- **Parent / sub-features:** parent PGS-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** Typing a trigger then space or enter expands it.
- **Rules and edge cases:**
  1. Typing a trigger then space or enter expands it.
  2. Undo restores the trigger text.
  3. Expansion does not occur inside code blocks.
  4. Expansion is off while using an IME composition.
  5. A trigger inside a word does not expand.
  6. Cursor ends after the expanded text.
  7. Expansion is limited to one per keystroke.
  8. A setting turns expansion off.
- **Data:** none.
- **API and events:** none; client side.
- **UI:** inline expansion.
- **Repo placement:** `packages/editor/src/snippets.ts` (new).
- **Dependencies:** editor package
- **Acceptance:**
  - [ ] Code blocks do not expand.
  - [ ] IME composition is respected.
  - [ ] Undo restores trigger.
- **Test plan:** editor tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Cursor lands at the logical end.

### PGS-622 [ ] Variables

- **Parent / sub-features:** parent PGS-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** Variables are date, time, page title and cursor marker.
- **Rules and edge cases:**
  1. Variables are date, time, page title and cursor marker.
  2. Date uses the user calendar and format.
  3. Unknown variables stay as typed.
  4. Cursor marker places the cursor and is removed.
  5. Only one cursor marker is used.
  6. Page title is plain text.
  7. Variables are listed in the editor help.
  8. Variables never read other pages.
- **Data:** none.
- **API and events:** none.
- **UI:** help list in the editor.
- **Repo placement:** `packages/core/src/snippets/variables.ts` (new).
- **Dependencies:** reading modes (04.14)
- **Acceptance:**
  - [ ] Unknown stays literal.
  - [ ] Only first cursor marker is used.
  - [ ] No cross page reads.
- **Test plan:** variable tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates localize.

### PGS-623 [ ] Shared snippets

- **Parent / sub-features:** parent PGS-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** An admin can publish snippets to the workspace.
- **Rules and edge cases:**
  1. An admin can publish snippets to the workspace.
  2. Personal triggers win over shared ones.
  3. Shared snippets are read only for members.
  4. Up to 100 shared snippets.
  5. Removing a shared snippet removes it for all at once.
  6. Shared snippets show an owner and date.
  7. Changes are audit events.
  8. Guests do not get shared snippets.
- **Data:** `snippets.shared`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/workspaces/[id]/snippets`.
- **UI:** shared tab in settings.
- **Repo placement:** `packages/core/src/snippets/shared.ts` (new).
- **Dependencies:** audit log (PGS-540)
- **Acceptance:**
  - [ ] Personal wins on clash.
  - [ ] 101st is refused.
  - [ ] Guests get none.
- **Test plan:** shared tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Tab mirrors.

### PGS-624 [ ] Import and export of snippets

- **Parent / sub-features:** parent PGS-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** Export is JSON with trigger, label and body.
- **Rules and edge cases:**
  1. Export is JSON with trigger, label and body.
  2. Import checks triggers and reports clashes.
  3. Clashes are skipped unless replace is chosen.
  4. Import limit is 200 per file.
  5. File size limit is 1 MB.
  6. Invalid entries are listed with line numbers.
  7. Import is a dry run first.
  8. Round trip preserves all fields.
- **Data:** none.
- **API and events:** `POST /api/snippets/import`, `GET /api/snippets/export`.
- **UI:** import dialog.
- **Repo placement:** `packages/core/src/snippets/io.ts` (new).
- **Dependencies:** page import, export and print (04.06)
- **Acceptance:**
  - [ ] Over 200 is refused.
  - [ ] Dry run changes nothing.
  - [ ] Round trip is lossless.
- **Test plan:** io tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** JSON is UTF-8.
