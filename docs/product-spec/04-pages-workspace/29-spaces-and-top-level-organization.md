# 04.29 Spaces and top level organization

**Status:** reachable - `apps/web/src/components/AppShell.tsx` exists and the import graph reaches it; `packages/core/tests/tasks-trash.test.ts` imports it; not driven in a browser.

Spaces group pages at the top of the tree: kinds of space, membership, defaults, moving pages across spaces, and archiving. PGS-050 and PGS-130 own the tree and workspace settings; this file owns space level rules and the checks on moves.

Research: `../research/notion-inventory-04-sharing.md` (teamspaces), `../research/anytype-inventory-03-collaboration-sharing.md` (spaces and members), `../research/appflowy-inventory-07-collaboration-sharing.md` (workspaces and members). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The repo has no space concept. Notes are a flat set with parent links. `apps/web/src/components/AppShell.tsx` shows one tree.

### PGS-400 [ ] Space kinds

- **Parent / sub-features:** parent PGS-400. Children .1 open, .2 closed, .3 private.
- **What it does:** A space is open, closed or private, with exact visibility for each.
- **Rules and edge cases:**
  1. Open means every workspace member sees and can join the space; closed means members see it in the list but join by request; private means only members see it exist.
  2. A personal space exists for each person and is private and cannot be changed to another kind.
  3. The default kind of a new space is closed.
  4. Changing from open to private asks confirmation and states how many non-members lose sight of it.
  5. Changing from private to open is allowed only to admins.
  6. A space has a name of 1 to 60 characters, an icon and a color.
  7. A workspace can hold up to 100 spaces.
  8. A space kind is shown as a glyph and a word in the list.
- **Data:** `spaces(id, workspace_id, name, kind, icon, color, owner_id, archived_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/spaces`, `PATCH /api/spaces/[id]`; emits `space.created`.
- **UI:** a create dialog and a kind selector.
- **Repo placement:** `apps/web/src/components/spaces/SpaceKind.tsx` (new).
- **Dependencies:** PGS-050.
- **Acceptance:**
  - [ ] Default kind is closed.
  - [ ] Personal spaces cannot change.
  - [ ] Private to open needs an admin.
- **Test plan:** visibility matrix test; limit test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our space rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Kind words are translated; names keep their script.

### PGS-401 [ ] Space membership roles

- **Parent / sub-features:** parent PGS-400. Children .1 roles, .2 add, .3 last owner.
- **What it does:** A space has owners, members and viewers with set powers.
- **Rules and edge cases:**
  1. Owners manage membership, settings and pins; members create and edit pages; viewers read and comment per page level.
  2. Each space has at least 1 owner, and the last owner cannot leave or be demoted without naming a new owner.
  3. Adding a person by name or email shows their current role in other spaces for context.
  4. A member list shows 50 per page with a search.
  5. Removing a member keeps their pages in the space and shows their name as former member.
  6. A person can leave an open or closed space, not their personal space.
  7. Role changes are logged with actor and time.
  8. A role change takes effect within 60 seconds on open sessions.
- **Data:** `space_members(space_id, user_id, role, added_by, added_at)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/spaces/[id]/members/[userId]`; emits `space.member.changed`.
- **UI:** a member list with role select.
- **Repo placement:** `apps/web/src/components/spaces/Members.tsx` (new).
- **Dependencies:** PGS-400.
- **Acceptance:**
  - [ ] The last owner is protected.
  - [ ] Removed members' pages stay.
  - [ ] Role changes apply in 60 seconds.
- **Test plan:** last owner test; removal test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our space rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Role names are translated; lists mirror.

### PGS-402 [ ] Move pages between spaces

- **Parent / sub-features:** parent PGS-400. Children .1 check, .2 children, .3 access change.
- **What it does:** A page can move to another space, with a check of what changes for each person.
- **Rules and edge cases:**
  1. The move dialog lists the target space, and states how many people gain and lose access as two counts.
  2. A page moves with all its children unless Move only this page is chosen, which leaves children under the old parent.
  3. Links to the moved page keep working, and people without access to the new space see the no access screen.
  4. Published state and share links stay with the page and the dialog warns when a publish link will point into a space where some readers lose context.
  5. Comments and history move with the page.
  6. Move needs edit rights on the page and member rights on the target space.
  7. A move of more than 500 pages runs as a job with progress.
  8. A move can be undone for 10 minutes with the activity list.
- **Data:** uses `pages.space_id`.
- **API and events:** `POST /api/pages/[id]/move-space`; emits `page.space.moved`.
- **UI:** a move dialog with counts.
- **Repo placement:** `apps/web/src/components/spaces/MovePage.tsx` (new).
- **Dependencies:** PGS-400, PGS-401.
- **Acceptance:**
  - [ ] Counts of gain and loss are shown.
  - [ ] Children can stay.
  - [ ] Undo lasts 10 minutes.
- **Test plan:** count test; undo test; large job test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our space rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting.

### PGS-403 [ ] Space home page and defaults

- **Parent / sub-features:** parent PGS-400. Children .1 home, .2 default template, .3 default permissions.
- **What it does:** A space has a home page and defaults for new pages.
- **Rules and edge cases:**
  1. A space home page is a normal page chosen by an owner, and a new space gets one with a short starter text.
  2. The home page opens when the space is selected in the sidebar.
  3. A default template (PGS-262) can be set so new pages in the space use it.
  4. A default permission for new pages is set to inherit or to creator only.
  5. Changing a default never changes existing pages.
  6. Deleting the home page resets to the starter page on next open, with a notice.
  7. A space can show up to 6 pinned pages on its home page.
  8. Defaults are shown in a settings section with one sentence each.
- **Data:** `spaces.home_page_id`, `default_template_id`, `default_permission`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/spaces/[id]`.
- **UI:** a space settings section.
- **Repo placement:** `apps/web/src/components/spaces/SpaceSettings.tsx` (new).
- **Dependencies:** PGS-400, PGS-262.
- **Acceptance:**
  - [ ] Defaults do not change old pages.
  - [ ] Home page deletion resets.
  - [ ] 6 pins show.
- **Test plan:** defaults test; reset test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our space rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Starter text is translated.

### PGS-404 [ ] Archive and delete a space

- **Parent / sub-features:** parent PGS-400. Children .1 archive, .2 delete, .3 restore.
- **What it does:** A space can be archived to hide it, or deleted with a waiting period.
- **Rules and edge cases:**
  1. Archive hides the space from lists and search and keeps it read only for 365 days.
  2. An archived space can be restored by an owner.
  3. Delete moves the space and its pages to trash for 30 days, matching the trash window.
  4. Delete needs the owner to type the space name to confirm.
  5. Deleting a space with published pages unpublishes them first and lists the count.
  6. Pages linked from outside the space show as dead links after delete, with a mark.
  7. The personal space cannot be deleted.
  8. Delete and archive are logged in the audit log.
- **Data:** uses `spaces.archived_at`, `deleted_at`.
- **API and events:** `POST /api/spaces/[id]/archive`, `DELETE /api/spaces/[id]`; emits `space.deleted`.
- **UI:** an archive action, a delete confirm.
- **Repo placement:** `apps/web/src/components/spaces/DeleteSpace.tsx` (new).
- **Dependencies:** PGS-400, `packages/core/src/tasks/trash.ts` window.
- **Acceptance:**
  - [ ] The name must be typed.
  - [ ] Published pages are unpublished.
  - [ ] The personal space cannot be deleted.
- **Test plan:** typed name test; unpublish test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our space rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Typed name comparison uses the normalized form.

### PGS-405 [ ] Space switcher and quick filters

- **Parent / sub-features:** parent PGS-400. Children .1 list, .2 order, .3 unread.
- **What it does:** A switcher lists spaces with order, search and unread marks.
- **Rules and edge cases:**
  1. The list shows personal first, then spaces by manual order, then the rest by name.
  2. A person can reorder their spaces by drag with a keyboard alternative.
  3. An unread dot shows when a followed page in the space has an unread notice.
  4. A search box filters by name.
  5. The switcher shows up to 8 spaces and a View all action opens the full list.
  6. Archived spaces are in a separate group shown only on request.
  7. The list is cached locally and updates within 30 seconds.
  8. The switcher is a menu with arrow key navigation.
- **Data:** `space_order(user_id, space_id, position)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/spaces/order`.
- **UI:** a menu with dots.
- **Repo placement:** `apps/web/src/components/spaces/SpaceSwitcher.tsx` (new).
- **Dependencies:** PGS-400, PGS-391.
- **Acceptance:**
  - [ ] Personal is first.
  - [ ] Unread dots appear.
  - [ ] Keyboard reorder works.
- **Test plan:** order test; unread test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our space rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The menu mirrors; names keep script.
