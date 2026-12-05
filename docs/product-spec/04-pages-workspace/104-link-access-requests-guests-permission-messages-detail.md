# 04.104 State and error detail for link access states, access requests, guests and permission messages

Per state and per error detail that deepens PGS-322, PGS-323, PGS-324 and PGS-325. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/notion-inventory-04-sharing.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-322 to 325 give the main rules; link states, request decisions, guest lifecycle and message catalog behavior are not written out.

### PGS-1180 [ ] Off, workspace and anyone states

- **Parent / sub-features:** deepens PGS-322. Children .1 rules, .2 states, .3 errors.
- **What it does:** Off means only listed people and groups can open the page by address, per PGS-322 rule 1.
- **Rules and edge cases:**
  1. Off means only listed people and groups can open the page by address, per PGS-322 rule 1.
  2. Workspace lets any signed in member open at the chosen level and excludes guests, per rule 2.
  3. Anyone with the link needs no sign in and allows view or comment only, per rule 3.
  4. An attempt to set edit for anyone is refused with the reason.
  5. Choosing anyone shows a one line warning that the link can be forwarded, per rule 4.
  6. The warning needs a confirm before the state changes.
  7. A person opening an off link without access sees the request access screen.
  8. A guest opening a workspace link sees the no access screen.
- **Data:** none new.
- **API and events:** PATCH link state.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-322
- **Acceptance:**
  - [ ] Off closed.
  - [ ] Anyone never edit.
  - [ ] Warning confirmed.
- **Test plan:** link state tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1181 [ ] Link address, vault block and analytics

- **Parent / sub-features:** deepens PGS-322. Children .1 rules, .2 states, .3 errors.
- **What it does:** Changing the link state keeps the address, per PGS-322 rule 6.
- **Rules and edge cases:**
  1. Changing the link state keeps the address, per PGS-322 rule 6.
  2. Revoke link makes a new address and the old one stops working at once.
  3. Anyone with the link is disabled on a page with a private vault item and shows the reason, per rule 5.
  4. A page that gains a vault item while the link is anyone is moved to workspace and the owner is told.
  5. A link level can differ from the best direct level and the higher applies, per rule 7.
  6. The row shows people who opened by link in the last 7 days when analytics are on, per rule 8.
  7. With analytics off the row shows no count and no placeholder number.
  8. Revoke needs full access.
- **Data:** none new.
- **API and events:** POST revoke link.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-322
- **Acceptance:**
  - [ ] Revoke new address.
  - [ ] Vault blocks anyone.
  - [ ] Higher level applies.
- **Test plan:** link address and vault tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1182 [ ] Request content and no access screen

- **Parent / sub-features:** deepens PGS-323. Children .1 rules, .2 states, .3 errors.
- **What it does:** The no access screen shows the page only if the viewer holds a link, and shows no title, per PGS-323 rule 1.
- **Rules and edge cases:**
  1. The no access screen shows the page only if the viewer holds a link, and shows no title, per PGS-323 rule 1.
  2. A request holds an optional note up to 300 characters and the level requested, per rule 2.
  3. A note over 300 characters is refused with the count.
  4. At most 1 open request per page per person, per rule 7.
  5. A second request shows the open one and its age.
  6. A viewer with no link sees the same not found screen as a missing page.
  7. The request form is a dialog with focus trap and Escape closes it.
  8. A request sent with no network is queued and sent on reconnect, or fails with retry.
- **Data:** none new.
- **API and events:** POST access request.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-323
- **Acceptance:**
  - [ ] No title shown.
  - [ ] Note limit.
  - [ ] One open request.
- **Test plan:** request form tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1183 [ ] Decision, denial and expiry

- **Parent / sub-features:** deepens PGS-323. Children .1 rules, .2 states, .3 errors.
- **What it does:** The owner and managers are notified and the first to decide closes the request, per PGS-323 rule 3.
- **Rules and edge cases:**
  1. The owner and managers are notified and the first to decide closes the request, per PGS-323 rule 3.
  2. A later decision by another manager is refused with the first decision shown.
  3. Approve sets the level chosen by the approver, per rule 4.
  4. Deny sends one neutral message and blocks a new request for 24 hours, per rule 5.
  5. The 24 hours is a labeled proposal.
  6. A request expires after 14 days and the person is told, per rule 6.
  7. Requests are listed in the dialog with requester name and time, per rule 8.
  8. A request from a deleted account is dropped from the list.
- **Data:** none new.
- **API and events:** POST decide request.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-323
- **Acceptance:**
  - [ ] First decision wins.
  - [ ] Deny neutral.
  - [ ] Expiry notice.
- **Test plan:** decision and expiry tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1184 [ ] Guest invite and visibility

- **Parent / sub-features:** deepens PGS-324. Children .1 rules, .2 states, .3 errors.
- **What it does:** A guest is invited by email at can comment or can view, and at can edit if the plan allows, per PGS-324 rule 1.
- **Rules and edge cases:**
  1. A guest is invited by email at can comment or can view, and at can edit if the plan allows, per PGS-324 rule 1.
  2. A guest sees only pages shared to them and their children, per rule 2.
  3. A guest never sees the workspace sidebar, member list, workspace name list or other guests, per rule 3.
  4. The dialog shows a Guest badge and the count of reachable pages, per rule 4.
  5. An invalid email is refused before sending.
  6. Inviting an existing member shows that they are a member and sets the level directly.
  7. A guest cannot be given full access, per rule 8.
  8. The refusal names the rule.
- **Data:** none new.
- **API and events:** POST invite guest.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-324
- **Acceptance:**
  - [ ] Limited visibility.
  - [ ] Badge count.
  - [ ] No full access.
- **Test plan:** guest visibility tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1185 [ ] Invite expiry, conversion and removal

- **Parent / sub-features:** deepens PGS-324. Children .1 rules, .2 states, .3 errors.
- **What it does:** An invite expires after 7 days and can be resent, per PGS-324 rule 5.
- **Rules and edge cases:**
  1. An invite expires after 7 days and can be resent, per PGS-324 rule 5.
  2. A resend resets the expiry.
  3. An expired invite link shows an expired screen with a request new invite action.
  4. Converting a guest to a member needs an admin and keeps access as direct rows, per rule 6.
  5. Removing a guest ends sessions on those pages within 60 seconds, per rule 7.
  6. The 60 seconds is a labeled proposal.
  7. Removal keeps comments by the guest and shows the author as removed.
  8. Removal is logged in the audit log.
- **Data:** none new.
- **API and events:** POST resend, convert and remove guest.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-324
- **Acceptance:**
  - [ ] Resend resets.
  - [ ] Convert keeps rows.
  - [ ] Removal ends sessions.
- **Test plan:** guest lifecycle tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1186 [ ] Message structure and catalog

- **Parent / sub-features:** deepens PGS-325. Children .1 rules, .2 states, .3 errors.
- **What it does:** A refusal names the action, the reason and one next step, per PGS-325 rule 1.
- **Rules and edge cases:**
  1. A refusal names the action, the reason and one next step, per PGS-325 rule 1.
  2. Messages come from one catalog with stable keys, per rule 2.
  3. A server refusal maps to the same key as a client check, per rule 7.
  4. The catalog test requires every key in English and Arabic, per rule 8.
  5. A key missing in Arabic fails the test and names the key.
  6. Messages with a number use a plural form per language.
  7. A message never names a person the viewer cannot see, per rule 3.
  8. An unknown server code falls back to a generic key with a request id.
- **Data:** none new.
- **API and events:** none; catalog.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` message catalog (new).
- **Dependencies:** PGS-325
- **Acceptance:**
  - [ ] Stable keys.
  - [ ] Server maps to key.
  - [ ] Arabic complete.
- **Test plan:** catalog tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1187 [ ] Lock, plan limit and announcement

- **Parent / sub-features:** deepens PGS-325. Children .1 rules, .2 states, .3 errors.
- **What it does:** A locked page message names the lock type and who can unlock if the viewer may know, per PGS-325 rule 4.
- **Rules and edge cases:**
  1. A locked page message names the lock type and who can unlock if the viewer may know, per PGS-325 rule 4.
  2. A viewer who may not know sees the lock type only.
  3. A plan limit message names the limit and links to the plan page, per rule 5.
  4. A viewer without access to the plan page sees the limit and who to ask.
  5. Messages are announced through a live region, per rule 6.
  6. A message is not shown only as color.
  7. Two refusals in a row show one message with a count, not a stack.
  8. A message clears on the next successful action.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` message catalog (new).
- **Dependencies:** PGS-325
- **Acceptance:**
  - [ ] Lock names type.
  - [ ] Live region.
  - [ ] Not color only.
- **Test plan:** message display tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
