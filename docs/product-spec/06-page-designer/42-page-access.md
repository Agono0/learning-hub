# 06.42 Page designer: who can see and change a page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the sharing and page ownership code plus `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. Guest link mechanics are DSG-2900; this covers the access states behind them.

### DSG-4200 The three access states of a page

- **Parent / sub-features:** child of DSG-3100, children DSG-4200.1 (states), DSG-4200.2 (transitions), DSG-4200.3 (limits)
- **What it does:** Names the only three states a page can be in, so access is never a matter of guessing from a toggle.
- **Rules and edge cases:**
  - 1. The states are private, shared view only, and shared with edit.
  - 2. A page starts private and can only move between states through an explicit action that names the state it is moving to.
  - 3. Every state change is recorded with the time and the state, and the record is shown in page settings.
  - 4. A page in shared view only cannot be changed by a viewer, and the viewer's app shows no editing controls at all rather than disabled ones.
  - 5. A page in shared with edit lets a viewer change blocks, and every change records who made it by display name.
  - 6. There is no fourth state, no per block permission and no comment only mode.
  - 7. A test asserts a viewer in view only mode has no path to a write request.
- **Data:** page access state and change log.
- **API and events:** none.
- **UI:** an access state control in page settings.
- **Repo placement:** sharing, page settings.
- **Dependencies:** DSG-3100, DSG-2900.
- **Acceptance:**
  - [ ] Three states only.
  - [ ] Explicit transitions, recorded with time.
  - [ ] View only hides editing controls.
  - [ ] Edit state records who changed what.
- **Test plan:** unit (state machine), integration (viewer write attempt refused).
- **Sources:** our design.
- **Baseline:** `[ ]` no access states.
- **Arabic and RTL:** State names translated; the control mirrors.

### DSG-4201 Turning access off again

- **Parent / sub-features:** child of DSG-4200, children DSG-4201.1 (revoke), DSG-4201.2 (effect), DSG-4201.3 (limits)
- **What it does:** Makes taking access away immediate and complete, including for someone who has the page open.
- **Rules and edge cases:**
  - 1. Returning a page to private takes effect on the next request, and a page open in a viewer's app stops working within one refresh.
  - 2. The old link stops working immediately and shows a plain line saying access was turned off, with no page content.
  - 3. No copy of the page is left readable at the old link, including a cached view.
  - 4. Edits a viewer made before access was turned off stay on the page, and the owner sees them attributed.
  - 5. Revoking access does not delete the page, its history or its guest links record (DSG-2900).
  - 6. Turning access back on produces a new link, never the old one.
  - 7. A test asserts the old link returns no content after revocation.
- **Data:** revocation record.
- **API and events:** none.
- **UI:** a return to private action with one confirmation.
- **Repo placement:** sharing.
- **Dependencies:** DSG-4200.
- **Acceptance:**
  - [ ] Immediate effect on next request.
  - [ ] Old link shows no content.
  - [ ] Prior edits kept and attributed.
  - [ ] New link after re-enabling.
- **Test plan:** integration (revoke while open), unit (old link response).
- **Sources:** our design.
- **Baseline:** `[ ]` no revocation path.
- **Arabic and RTL:** The line and confirmation are translated.

### DSG-4202 Two people editing at once

- **Parent / sub-features:** child of DSG-4200, children DSG-4202.1 (concurrency), DSG-4202.2 (conflict), DSG-4202.3 (limits)
- **What it does:** Keeps two editors from silently overwriting each other on a shared page with edit access.
- **Rules and edge cases:**
  - 1. Each block is edited as a unit, so two people editing different blocks both succeed.
  - 2. Two people editing the same block is resolved by the later save winning, and the earlier editor is told once that their change was replaced.
  - 3. Moving or resizing a block while someone edits its settings does not conflict, since they are separate operations.
  - 4. Deleting a block another person is editing ends their edit with one line stating the block was removed.
  - 5. There is no lock, no presence indicator and no cursor sharing, since none of those exist here.
  - 6. The page shows a change count since the editor last opened it, so a stale view is visible.
  - 7. A test asserts two editors on different blocks both persist.
- **Data:** per block versions.
- **API and events:** none.
- **UI:** a change count line and one replaced change notice.
- **Repo placement:** sharing, page save.
- **Dependencies:** DSG-4200.
- **Acceptance:**
  - [ ] Different blocks both persist.
  - [ ] Same block later save wins with a notice.
  - [ ] No locks or presence.
  - [ ] Deleted block ends the edit cleanly.
- **Test plan:** integration (two editor fixture), unit (per block version).
- **Sources:** our design.
- **Baseline:** `[ ]` no concurrency handling.
- **Arabic and RTL:** Notices translated; counts use locale digits.

### DSG-4203 A shared page and the user's own data

- **Parent / sub-features:** child of DSG-4200, children DSG-4203.1 (bindings), DSG-4203.2 (editor), DSG-4203.3 (limits)
- **What it does:** Keeps an editor of a shared page from reading the owner's data through the page's bindings.
- **Rules and edge cases:**
  - 1. A shared page with edit access never grants a read of the owner's source, and bound values are frozen for the editor as they are for a viewer (DSG-3804).
  - 2. An editor can change a block's static value but cannot rebind it to a source field.
  - 3. The editor's own sources are never substituted for the owner's, since that would change the page's meaning silently.
  - 4. The page states once, for an editor, that bound values are a snapshot taken by the owner.
  - 5. Removing a block that has a binding is allowed and removes the binding with it.
  - 6. The owner sees which blocks an editor touched, by display name.
  - 7. A test asserts an editor cannot trigger a source read on a shared page.
- **Data:** frozen values, edit attribution.
- **API and events:** none.
- **UI:** a snapshot line for editors.
- **Repo placement:** sharing, block binding.
- **Dependencies:** DSG-4200, DSG-3804.
- **Acceptance:**
  - [ ] No source read for editors.
  - [ ] No rebinding by editors.
  - [ ] Snapshot stated once.
  - [ ] Edit attribution visible to the owner.
- **Test plan:** unit (no read for editor), integration (editor edit and owner view).
- **Sources:** our design.
- **Baseline:** `[ ]` no editor binding rules.
- **Arabic and RTL:** The line is translated; attribution names keep their script.

### DSG-4204 What access does not include

- **Parent / sub-features:** child of DSG-4200, children DSG-4204.1 (no accounts), DSG-4204.2 (no roles), DSG-4204.3 (limits)
- **What it does:** States that access is per page and per link, not a permission system, so nobody expects roles that do not exist.
- **Rules and edge cases:**
  - 1. There are no viewer accounts, no invitations and no email addresses tied to access.
  - 2. There are no roles, groups or per person permissions.
  - 3. Access is granted by holding a link, and the only distinction is the state the page is in.
  - 4. No copy calls a shared page collaborative, a workspace or team access.
  - 5. The sharing screen states the link based model in one sentence.
  - 6. Revoking is the only way to remove access, and it removes it for everyone holding the link.
  - 7. A test asserts no access record holds an email address or a person identifier.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one sentence on the sharing screen.
- **Repo placement:** sharing, strings.
- **Dependencies:** DSG-4200.
- **Acceptance:**
  - [ ] No accounts, invitations or roles.
  - [ ] Link based, stated.
  - [ ] No collaborative wording.
  - [ ] Revocation is all or nothing.
- **Test plan:** copy review, unit (record schema).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated with the same limits.
