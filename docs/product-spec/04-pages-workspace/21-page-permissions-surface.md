# 04.21 Page permissions surface

**Status:** reachable - `packages/core/src/pages/permission-messages.ts` exists and the import graph reaches it; `packages/core/tests/pages-permission-messages.test.ts` imports it; not driven in a browser.

The part of sharing a person sees on a page: the share dialog, levels, inheritance, link access, request access, and the plain language messages. The permission model and enforcement are lane 11; this file owns what the dialog shows and the rules for each state.

Research: `../research/notion-inventory-04-sharing.md` (share levels and inheritance), `../research/anytype-inventory-03-collaboration-sharing.md` (member roles), `../research/appflowy-inventory-07-collaboration-sharing.md` (share dialog). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The app has a single user model today and no per page sharing. `packages/db/src/schema.ts` has no page permission table. Lane 11 owns the model when it lands.

### PGS-320 [ ] Share dialog layout and levels

- **Parent / sub-features:** parent PGS-320. Children .1 levels, .2 people list, .3 link row.
- **What it does:** One dialog shows who can do what on a page.
- **Rules and edge cases:**
  1. The levels are named full access, can edit, can comment and can view, in that order, and each has a one line description in the dialog.
  2. The dialog lists the owner first, then people by level, then groups, with a count in the heading.
  3. A person row shows the level, and whether it is direct or inherited from a parent page or space.
  4. The dialog shows the link row last with its current state: off, workspace only, or anyone with the link.
  5. Changing a level applies at once and shows an undo toast for 5 seconds.
  6. The dialog never shows an email for a person unless the viewer has the right to see members emails.
  7. The dialog is a modal with focus trap, focus on the add field, and Escape closes it.
  8. More than 50 rows load in pages of 50 with a Load more action.
- **Data:** none new; uses lane 11 tables.
- **API and events:** `GET /api/pages/[id]/permissions`; emits none.
- **UI:** a dialog with rows, a level select, a link row.
- **Repo placement:** `apps/web/src/components/share/ShareDialog.tsx` (new).
- **Dependencies:** lane 11.
- **Acceptance:**
  - [ ] The four levels have descriptions.
  - [ ] Inherited rows are labelled.
  - [ ] Undo lasts 5 seconds.
- **Test plan:** render test with inherited rows; undo test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our dialog rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Level names are translated and the select mirrors; emails stay left to right.

### PGS-321 [ ] Inheritance display and break

- **Parent / sub-features:** parent PGS-320. Children .1 show parent, .2 break, .3 restore.
- **What it does:** A page inherits access from its parent, and the dialog shows and lets a manager break that.
- **Rules and edge cases:**
  1. An inherited row says Inherited from and names the parent page or space with a link.
  2. Break inheritance copies the current effective permissions as direct rows and then stops following the parent.
  3. After a break, changes to the parent no longer reach the page, and the dialog says so in one line.
  4. Restore inheritance removes direct rows that the parent already grants and keeps extra direct rows, after confirming the count of rows that will change.
  5. A page broken from inheritance shows a small badge in the tree.
  6. Only a person with full access can break or restore.
  7. A child of a broken page inherits from the broken page.
  8. Break and restore are logged in the audit log.
- **Data:** `pages.inherit_permissions` boolean (lane 11 owns the column).
- **API and events:** `POST /api/pages/[id]/permissions/break`; emits `page.permissions.broken`.
- **UI:** a break action, a badge, a confirm dialog with counts.
- **Repo placement:** `apps/web/src/components/share/Inheritance.tsx` (new).
- **Dependencies:** PGS-320.
- **Acceptance:**
  - [ ] Break copies effective rows.
  - [ ] Restore confirms the count.
  - [ ] The tree shows a badge.
- **Test plan:** effective rows test; restore diff test; badge test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our dialog rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The badge is on the leading side of the tree row and mirrors.

### PGS-322 [ ] Link access states

- **Parent / sub-features:** parent PGS-320. Children .1 off, .2 workspace, .3 anyone.
- **What it does:** The link row has three states with exact meaning.
- **Rules and edge cases:**
  1. Off means only listed people and groups can open the page by address.
  2. Workspace means any signed in workspace member can open at the chosen level, and guests cannot.
  3. Anyone with the link means no sign in is needed, view or comment only, and never edit.
  4. Choosing anyone shows a one line warning that the link can be forwarded.
  5. Anyone with the link cannot be set on a page that holds a private vault item (lane 27); the option is disabled with the reason.
  6. Changing the link state keeps the link address; revoke link makes a new address.
  7. A link level can differ from the best direct level; the higher of the two applies to a person.
  8. The row shows how many people opened by link in the last 7 days when analytics are on.
- **Data:** uses lane 11 link table.
- **API and events:** `PATCH /api/pages/[id]/link-access`; emits `page.link.changed`.
- **UI:** a link row with a state select, a warning, a revoke action.
- **Repo placement:** `apps/web/src/components/share/LinkRow.tsx` (new).
- **Dependencies:** PGS-320.
- **Acceptance:**
  - [ ] Anyone cannot edit.
  - [ ] Vault pages disable anyone.
  - [ ] Revoke makes a new address.
- **Test plan:** state matrix test; vault disable test; revoke test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our dialog rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The address stays left to right; the warning is translated.

### PGS-323 [ ] Request access flow

- **Parent / sub-features:** parent PGS-320. Children .1 request, .2 approve, .3 expire.
- **What it does:** A person who opens a page they cannot read can ask for access.
- **Rules and edge cases:**
  1. The no access screen shows the page's existence only if the viewer holds a link to it, and shows no title.
  2. A request holds an optional note up to 300 characters and the level requested.
  3. The owner and managers are notified, and the first to decide closes the request for the rest.
  4. Approve sets the level chosen by the approver, which can differ from the requested one.
  5. Deny sends one neutral message, and the person cannot request again for 24 hours.
  6. A request expires after 14 days and the person is told.
  7. A person can have at most 1 open request per page.
  8. Requests are listed in the dialog with the requester name and time.
- **Data:** `access_requests(id, page_id, user_id, level, note, state, decided_by, decided_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/access-requests`; emits `access.requested`, `access.decided`.
- **UI:** a no access screen, a request form, a requests list.
- **Repo placement:** `apps/web/src/components/share/AccessRequest.tsx` (new).
- **Dependencies:** PGS-320.
- **Acceptance:**
  - [ ] No title is leaked on the no access screen.
  - [ ] Deny blocks for 24 hours.
  - [ ] One open request per page.
- **Test plan:** leak test; cooldown test with a fake clock; uniqueness test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our dialog rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The note field accepts Arabic and keeps its direction.

### PGS-324 [ ] Guests and external people

- **Parent / sub-features:** parent PGS-320. Children .1 invite, .2 limits, .3 convert.
- **What it does:** A person outside the workspace can be invited to one page with limits.
- **Rules and edge cases:**
  1. A guest is invited by email at can comment or can view, and at can edit if the workspace plan allows.
  2. A guest sees only pages shared to them and their children, and never the sidebar of the workspace.
  3. A guest cannot see the member list, the workspace name list or other guests.
  4. The dialog shows a Guest badge and the number of pages the guest can reach.
  5. An invite expires after 7 days and can be resent; a resend resets the expiry.
  6. Converting a guest to a member needs an admin and keeps their page access as direct rows.
  7. Removing a guest ends sessions on those pages within 60 seconds.
  8. A guest cannot be given full access.
- **Data:** uses lane 11 guest table.
- **API and events:** `POST /api/pages/[id]/guests`; emits `guest.invited`.
- **UI:** a guest badge, an invite form, a count.
- **Repo placement:** `apps/web/src/components/share/GuestInvite.tsx` (new).
- **Dependencies:** PGS-320, lane 11.
- **Acceptance:**
  - [ ] Guests never get full access.
  - [ ] Removal ends access in 60 seconds.
  - [ ] Invite expiry resets on resend.
- **Test plan:** role limit test; removal timing test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our dialog rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The invite email is sent in the language the owner chose for the invite.

### PGS-325 [ ] Plain language permission messages

- **Parent / sub-features:** parent PGS-320. Children .1 denied, .2 locked, .3 limit.
- **What it does:** Every refusal on a page uses a short fixed message with a reason and a next step.
- **Rules and edge cases:**
  1. A refusal names the action, the reason and one next step, such as ask the owner or request access.
  2. The messages come from one catalog with stable keys, so they can be translated and tested.
  3. A message never names a person the viewer cannot see.
  4. A locked page message names the lock type and who can unlock if the viewer may know.
  5. A plan limit message names the limit and links to the plan page.
  6. Messages are announced through a live region and are not shown only as color.
  7. A server refusal maps to the same catalog key as a client check so the text never differs.
  8. The catalog has a test that every key exists in English and Arabic.
- **Data:** none.
- **API and events:** error codes in responses.
- **UI:** toasts and inline messages.
- **Repo placement:** `packages/core/src/pages/permission-messages.ts` (new).
- **Dependencies:** PGS-320.
- **Acceptance:**
  - [ ] Every key exists in two languages.
  - [ ] No hidden person names.
  - [ ] Messages are announced.
- **Test plan:** catalog completeness test; leak test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our dialog rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The Arabic catalog is written as full sentences, not translated word by word, and reviewed by a native reader.
