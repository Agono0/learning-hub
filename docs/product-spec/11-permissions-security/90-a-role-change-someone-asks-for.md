# 11.90 A role change someone asks for

A person can ask for a different role instead of asking for one item. These entries say who decides and what the request shows.

### PRM-940 A role change request names a role and a reason

- **Parent / sub-features:** children PRM-941 (form), PRM-946 (record), PRM-949 (limits)
- **What it does:** A member asks for a named role, and the request carries a reason and the person's current role.
- **Rules and edge cases:**
  - 1. The request names one role from the workspace's roles, and the form shows what that role can do before sending.
  - 2. The reason is required and capped at a stated length, since an admin decides on it.
  - 3. The request shows the current role, so an admin sees the difference.
  - 4. A test asserts that a request without a reason is refused.
  - 5. The request goes to the person who can grant the role, per the admin rule (PRM-410).
  - 6. A person cannot request owner, since an owner change is a transfer (ENC-290).
  - 7. The limits say that a role change request is visible to admins and is not a private note.
- **Data:** the role request record.
- **API and events:** the role requested event.
- **UI:** The request form.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-410.
- **Acceptance:**
  - [ ] One role is named.
  - [ ] The reason is required and capped.
  - [ ] The current role is shown.
  - [ ] The no reason test exists.
  - [ ] It reaches the right admin.
  - [ ] Owner cannot be requested.
  - [ ] The visible to admins limit is stated.
- **Test plan:** a form test, a reason test, a routing test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no role request model.
- **Arabic and RTL:** The form is Arabic.

### PRM-941 What the role form shows before sending

- **Parent / sub-features:** parent PRM-940
- **What it does:** The form lists what the requested role adds and what it does not, so a person asks for the right thing.
- **Rules and edge cases:**
  - 1. The form shows the added permissions as a short list of capabilities in plain words.
  - 2. It shows nothing the requested role removes, since a request is for more.
  - 3. It says that the admin decides and that the request may be refused.
  - 4. A test asserts that the form lists the added capabilities for each role.
  - 5. The list comes from the same source as the permission check, so a form and a check cannot disagree (PRM-020).
  - 6. The form links to the workspace's role list, which is readable by members.
  - 7. The limits say that the form describes the role as it is now, and a role change after the request makes the description stale.
- **Data:** none new.
- **API and events:** none.
- **UI:** The capability list.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-020, PRM-430.
- **Acceptance:**
  - [ ] Added capabilities are listed.
  - [ ] Removals are not listed.
  - [ ] The decision line appears.
  - [ ] The list test exists.
  - [ ] One source for the list.
  - [ ] The role list is linked.
  - [ ] The stale description limit is stated.
- **Test plan:** a list test, a source test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-942 A role request from a guest

- **Parent / sub-features:** parent PRM-940; children PRM-800
- **What it does:** A guest cannot ask for a member role, since membership is a different thing from access.
- **Rules and edge cases:**
  - 1. The request form is not offered to a guest.
  - 2. A guest who needs more access asks the owner of the item, per the guest rule (PRM-801).
  - 3. The guest's help says that becoming a member is an invitation from an admin.
  - 4. A test asserts that a guest sees no role request action.
  - 5. A guest who is invited as a member gets the member role list, and the guest row is converted (PRM-820).
  - 6. The refusal message for a direct call names the invitation path.
  - 7. The limits say that a guest cannot escalate by request, and the product has no path for it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The absent action and the refusal.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-800, PRM-801.
- **Acceptance:**
  - [ ] Guests see no form.
  - [ ] The item owner path is named.
  - [ ] The help names the invitation path.
  - [ ] The absent action test exists.
  - [ ] An invited guest gets member roles.
  - [ ] The refusal names the path.
  - [ ] The no escalation limit is stated.
- **Test plan:** a guest test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-943 A request that waits while the admin is away

- **Parent / sub-features:** parent PRM-940
- **What it does:** An unanswered request stays open for a stated period and then expires, and the requester can send it again.
- **Rules and edge cases:**
  - 1. The request stays open for fourteen days, which is our number.
  - 2. An admin reminder goes out once at seven days, per the nudge rule (PRM-751).
  - 3. On expiry the requester gets one line saying the request ended, and the record is kept.
  - 4. A test asserts that a request expires at fourteen days.
  - 5. A second request on the same role within thirty days reuses the open or recent record and does not create a duplicate row.
  - 6. The requester can withdraw the request at any time before a decision.
  - 7. The limits say that an expiry is not a refusal, and the person can ask again.
- **Data:** the expiry time on the request.
- **API and events:** the role request ended event.
- **UI:** The end line.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-751, PRM-946.
- **Acceptance:**
  - [ ] Fourteen days is stated.
  - [ ] One reminder at seven days.
  - [ ] Expiry sends one line.
  - [ ] The expiry test exists.
  - [ ] A repeat request reuses the record.
  - [ ] Withdrawal works before a decision.
  - [ ] The not a refusal limit is stated.
- **Test plan:** an expiry test, a reminder test, a duplicate test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-944 An admin who decides a role request

- **Parent / sub-features:** parent PRM-940; children PRM-410
- **What it does:** The admin approves or refuses with one required line, and an approval applies the role through the same path as a direct change.
- **Rules and edge cases:**
  - 1. Approval requires a line of text, since the requester should know why.
  - 2. A refusal requires a line, and the line is shown to the requester.
  - 3. The approval calls the same role change path as the admin's own action, so the checks cannot diverge (PRM-420).
  - 4. A test asserts that an approval goes through the shared change path.
  - 5. An admin who cannot grant the requested role sees the request as read only.
  - 6. The decision is recorded with the admin's name and the time.
  - 7. The limits say that an approval can be reverted by the same admin, and the revert follows the role change rules.
- **Data:** the decision and its line.
- **API and events:** the role decided event.
- **UI:** The decision screen.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-410, PRM-420.
- **Acceptance:**
  - [ ] Approval needs a line.
  - [ ] Refusal needs a line.
  - [ ] The shared change path is used.
  - [ ] The path test exists.
  - [ ] Read only without the grant.
  - [ ] The decision is recorded.
  - [ ] The revert limit is stated.
- **Test plan:** a decision test, a path test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The decision screen is Arabic.

### PRM-945 A role request for a role that does not exist yet

- **Parent / sub-features:** parent PRM-940; children PRM-430
- **What it does:** A request names a role by id, and a role removed after the request leaves the request refused with a stated reason.
- **Rules and edge cases:**
  - 1. The request stores the role id and not only its name.
  - 2. A decision on a removed role is refused with a line saying the role no longer exists.
  - 3. The requester sees the same line.
  - 4. A test asserts that a decision on a removed role is refused.
  - 5. A renamed role keeps its id, so a request still resolves after a rename.
  - 6. The record keeps the role name as it was at the time, for later reading.
  - 7. The limits say that a request can become meaningless while it waits, and the product says so instead of granting a similar role.
- **Data:** the role id and the name at request time.
- **API and events:** none.
- **UI:** The refusal line.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-430, PRM-944.
- **Acceptance:**
  - [ ] The role id is stored.
  - [ ] A removed role is refused.
  - [ ] The requester sees the line.
  - [ ] The removed role test exists.
  - [ ] A rename resolves by id.
  - [ ] The old name is kept.
  - [ ] The no similar grant limit is stated.
- **Test plan:** a removal test, a rename test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-946 The record of a role request

- **Parent / sub-features:** parent PRM-940
- **What it does:** The record holds the requester, the role, the reason, the decision and its line, and it is readable by admins.
- **Rules and edge cases:**
  - 1. The record has the requester, the role id, the reason, the state, the decision line, and the times.
  - 2. Admins read the record, and the requester reads their own.
  - 3. The record is kept after the decision, so a later review can see why a role was granted.
  - 4. A test asserts that a decided record keeps its line.
  - 5. The record appears in the audit log as two lines, one for the request and one for the decision (PRM-460).
  - 6. The record is removed with the workspace and not with the requester's membership.
  - 7. The limits say that a reason is read by admins and stays in the audit log, and the form says so before sending.
- **Data:** the request record.
- **API and events:** none.
- **UI:** The admin list and the requester's own view.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-460, PRM-944.
- **Acceptance:**
  - [ ] Six fields are recorded.
  - [ ] Admins and the requester can read it.
  - [ ] It is kept after the decision.
  - [ ] The line test exists.
  - [ ] Two audit lines appear.
  - [ ] Removal follows the workspace.
  - [ ] The reason visibility limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The views are Arabic.

### PRM-947 A request made for someone else

- **Parent / sub-features:** parent PRM-940
- **What it does:** A member cannot request a role for another person, and an admin changes a role directly instead.
- **Rules and edge cases:**
  - 1. The form has no person field, since a request is a person's own.
  - 2. A direct call naming another person is refused with a stated error.
  - 3. An admin's change goes through the direct path and is recorded as an admin action (PRM-421).
  - 4. A test asserts that a request naming another person is refused.
  - 5. A manager role can read requests and cannot decide them unless it also holds the grant (PRM-410).
  - 6. The refusal message names the direct change as the path for an admin.
  - 7. The limits say that a person's own request is the only way a request exists, which keeps the reason attributable.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-410, PRM-421.
- **Acceptance:**
  - [ ] No person field.
  - [ ] A direct call is refused.
  - [ ] Admin changes use the direct path.
  - [ ] The refusal test exists.
  - [ ] Reading does not imply deciding.
  - [ ] The message names the direct path.
  - [ ] The attribution limit is stated.
- **Test plan:** a form test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-948 A role request in an archived workspace

- **Parent / sub-features:** parent PRM-940; children PRM-850
- **What it does:** An archived workspace accepts no new request and expires the open ones with a stated line.
- **Rules and edge cases:**
  - 1. The form is not offered after an archive.
  - 2. Open requests are marked ended with the archive reason at the archive time.
  - 3. The requester gets one line per ended request, batched into one message if several end at once (PRM-864).
  - 4. A test asserts that an archive ends open requests.
  - 5. The records stay readable, so a later review can see what was asked.
  - 6. An unarchive does not reopen the requests, and a person asks again.
  - 7. The limits say that an archive can end a request someone was waiting on, and the line says why.
- **Data:** the end reason.
- **API and events:** the role request ended event.
- **UI:** The end line.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-850, PRM-864.
- **Acceptance:**
  - [ ] No new form after archive.
  - [ ] Open requests end.
  - [ ] One batched line per person.
  - [ ] The archive test exists.
  - [ ] Records stay readable.
  - [ ] No reopen on unarchive.
  - [ ] The archive end limit is stated.
- **Test plan:** an archive test, a line test, an unarchive test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-949 What a role request cannot promise

- **Parent / sub-features:** parent PRM-940
- **What it does:** The limits are stated, because a request feels like a queue that will eventually be served.
- **Rules and edge cases:**
  - 1. It cannot grant anything by itself, and only an admin's decision changes a role.
  - 2. It cannot be private from admins, since they decide on it.
  - 3. It cannot be anonymous, and the requester is named on the record.
  - 4. It cannot grant a similar role when the requested one is gone.
  - 5. It cannot outlive an archive or the fourteen day expiry.
  - 6. It cannot be filed for another person.
  - 7. Nothing here weakens a permission check, and a conflict between a pending request and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the request help.
- **Repo placement:** `packages/core/src/permissions/roles.ts` (new).
- **Dependencies:** PRM-940, PRM-945, PRM-948.
- **Acceptance:**
  - [ ] The no grant limit is stated.
  - [ ] The admin visibility limit is stated.
  - [ ] The anonymous limit is stated.
  - [ ] The similar role limit is stated.
  - [ ] The expiry limit is stated.
  - [ ] The other person limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
