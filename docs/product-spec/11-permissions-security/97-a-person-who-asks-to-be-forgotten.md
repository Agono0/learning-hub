# 11.97 A person who asks to be forgotten

A person asks for their data to be removed. These entries say what the product erases, what it keeps, and who decides.

### PRM-1010 An erasure request names the workspaces and the records

- **Parent / sub-features:** children PRM-1011 (request), PRM-1016 (record), PRM-1019 (limits)
- **What it does:** A request lists the workspaces the person is in and the kinds of record that hold their data, so the request is specific.
- **Rules and edge cases:**
  - 1. The request form lists each workspace with the person's role and whether they are the owner.
  - 2. It lists the record kinds: profile, memberships, comments, mentions, audit lines, notices, and opens (PRM-970).
  - 3. A test asserts that the form lists every workspace the person is in.
  - 4. The person picks what to erase, and the profile and memberships are always included.
  - 5. A workspace where the person is the only owner shows a stated warning, since erasure would leave it ownerless.
  - 6. The form states the review period and who reviews, which is an admin of each workspace.
  - 7. The limits say that a request is a request and not an action, and an admin decides per workspace.
- **Data:** the erasure request record.
- **API and events:** the erasure requested event.
- **UI:** The request form.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1011.
- **Acceptance:**
  - [ ] Workspaces are listed.
  - [ ] Record kinds are listed.
  - [ ] The listing test exists.
  - [ ] Profile and memberships are mandatory.
  - [ ] A sole owner warning appears.
  - [ ] The review period is stated.
  - [ ] The request limit is stated.
- **Test plan:** a form test, a listing test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no erasure model.
- **Arabic and RTL:** The form is Arabic.

### PRM-1011 What erasure removes

- **Parent / sub-features:** parent PRM-1010
- **What it does:** Erasure removes the profile, the memberships, the person's comments, and the person's mentions, and it leaves the record kinds that exist to hold others accountable.
- **Rules and edge cases:**
  - 1. The profile name and address are removed and replaced by a former member marker.
  - 2. Memberships and grants are removed, so the person loses access everywhere.
  - 3. The person's comments are removed from the items where they can be removed without breaking a thread, and replaced by a stated line where a reply depends on them.
  - 4. Mentions of the person are removed from item text where the mention is an id, and the name in plain text is not rewritten (PRM-964).
  - 5. A test asserts that an audit line survives erasure.
  - 6. Notices already sent stay in the recipient's own record, since a message is the recipient's.
  - 7. The limits say that erasure removes the person and not the history of what they did, and the audit lines are why.
- **Data:** none new.
- **API and events:** the erasure applied event.
- **UI:** The former member marker.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, PRM-964, PRM-460.
- **Acceptance:**
  - [ ] The profile is replaced by a marker.
  - [ ] Memberships and grants go.
  - [ ] Comments are removed or replaced.
  - [ ] Mentions are removed by id.
  - [ ] The audit test exists.
  - [ ] Sent notices stay.
  - [ ] The history limit is stated.
- **Test plan:** an erasure test, an audit test, a comment test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is Arabic.

### PRM-1012 What erasure must keep

- **Parent / sub-features:** parent PRM-1010
- **What it does:** Audit lines, access records, and a workspace's own items stay, and the request form says so before the person sends it.
- **Rules and edge cases:**
  - 1. Audit lines stay, with the person's id and the name as recorded (PRM-460).
  - 2. Open records stay with the person's id, since they are the item owner's record (PRM-971).
  - 3. Items the person created in a workspace stay, since an item belongs to the workspace and not to its author.
  - 4. A test asserts that an item survives its author's erasure.
  - 5. The form lists these three as kept, before the person sends.
  - 6. The person can ask a workspace admin to delete their items separately, and that is a separate request (PRM-1015).
  - 7. The limits say that erasure is not a full deletion of everything a person ever did, and the form is explicit.
- **Data:** none new.
- **API and events:** none.
- **UI:** The kept list on the form.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, PRM-460, PRM-971.
- **Acceptance:**
  - [ ] Audit lines stay.
  - [ ] Open records stay.
  - [ ] Items stay.
  - [ ] The item test exists.
  - [ ] The kept list is shown first.
  - [ ] A separate item request exists.
  - [ ] The not full deletion limit is stated.
- **Test plan:** a kept test, an item test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1013 An erasure that an admin refuses

- **Parent / sub-features:** parent PRM-1010; children PRM-410
- **What it does:** An admin can refuse for their workspace with a required reason, and the person sees the reason and can ask support to review it.
- **Rules and edge cases:**
  - 1. The refusal needs a reason, and the person reads it.
  - 2. The stated grounds are a legal hold, an open investigation, and a workspace that would be left without an owner.
  - 3. A test asserts that a refusal without a reason is refused.
  - 4. The person can ask support to review, and support reads the reason and the grounds and does not decide the erasure (PRM-480).
  - 5. A refusal applies to one workspace, and the other workspaces still apply their own decisions.
  - 6. The refusal and the review are recorded in the audit log.
  - 7. The limits say that an admin can refuse, and the product does not overrule a workspace's decision.
- **Data:** the refusal reason.
- **API and events:** the erasure refused event.
- **UI:** The reason and the review action.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, PRM-410, PRM-480.
- **Acceptance:**
  - [ ] A reason is required.
  - [ ] Three grounds are stated.
  - [ ] The no reason test exists.
  - [ ] Support can review.
  - [ ] Refusal is per workspace.
  - [ ] Both steps are audited.
  - [ ] The no overrule limit is stated.
- **Test plan:** a refusal test, a review test, an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason is Arabic.

### PRM-1014 An erasure request from a guest

- **Parent / sub-features:** parent PRM-1010; children PRM-800
- **What it does:** A guest's erasure removes their guest rows and leaves the items they read untouched.
- **Rules and edge cases:**
  - 1. The request lists the workspaces where the person is a guest, with the guest marker.
  - 2. Erasure removes the guest rows and the grants made to them (PRM-805).
  - 3. A test asserts that an item a guest read survives the guest's erasure.
  - 4. The workspace admin's decision applies, since a guest row is a workspace record.
  - 5. The guest's address is removed from the guest row, and the row keeps an id so a mention does not break.
  - 6. A guest who is also a member somewhere sees both kinds in one request.
  - 7. The limits say that a guest cannot erase an item's history, and the items are the workspace's.
- **Data:** none new.
- **API and events:** none.
- **UI:** The guest marker on the request.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, PRM-800, PRM-805.
- **Acceptance:**
  - [ ] Guest workspaces are listed.
  - [ ] Guest rows and grants go.
  - [ ] The item test exists.
  - [ ] The admin decision applies.
  - [ ] The address is removed and the id kept.
  - [ ] A dual role is one request.
  - [ ] The history limit is stated.
- **Test plan:** a guest test, an item test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is Arabic.

### PRM-1015 A separate request to delete items

- **Parent / sub-features:** parent PRM-1010
- **What it does:** A person can ask a workspace's admin to delete the items they created, and that request is separate from erasure.
- **Rules and edge cases:**
  - 1. The request lists the person's items in the workspace, with counts by folder.
  - 2. The admin decides, and a deletion goes through the normal delete path with its trash window (ENC-922).
  - 3. A test asserts that the item request and the erasure request are separate records.
  - 4. An item that others depend on shows a warning, since a delete removes it for everyone.
  - 5. A refusal needs a reason, per the refusal rule (PRM-1013).
  - 6. A person cannot delete an item they no longer manage, since the workspace owns it.
  - 7. The limits say that a person's items belong to the workspace, and the request is a courtesy the admin can grant.
- **Data:** the item request record.
- **API and events:** the items delete requested event.
- **UI:** The item list on the request.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, ENC-922, PRM-1013.
- **Acceptance:**
  - [ ] Counts by folder are listed.
  - [ ] The admin decides.
  - [ ] The separate record test exists.
  - [ ] A dependency warning appears.
  - [ ] A refusal needs a reason.
  - [ ] Only managed items are listed.
  - [ ] The ownership limit is stated.
- **Test plan:** a request test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1016 The record of an erasure

- **Parent / sub-features:** parent PRM-1010
- **What it does:** The record keeps the request, the decisions per workspace, and what was removed, and it is readable by the admins and by the person.
- **Rules and edge cases:**
  - 1. The record has the request time, the person, the workspaces, each decision, and each removal.
  - 2. The person reads their own record and sees what was kept and why.
  - 3. A test asserts that the person can read the kept list after the erasure.
  - 4. The record is kept for a stated period, which is three years in our design, since a later dispute needs it.
  - 5. The audit log gets one line per decision and one per removal.
  - 6. The record's own content holds ids and no personal text.
  - 7. The limits say that the record outlives the person's profile, and that is deliberate.
- **Data:** the erasure record.
- **API and events:** none.
- **UI:** The record view.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, PRM-460, PRM-1012.
- **Acceptance:**
  - [ ] Five facts are recorded.
  - [ ] The person reads their own.
  - [ ] The kept list test exists.
  - [ ] Three years is stated.
  - [ ] Audit lines follow the rule.
  - [ ] No personal text is stored.
  - [ ] The outliving limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-1017 An erasure that the person cancels

- **Parent / sub-features:** parent PRM-1010
- **What it does:** The person can cancel before any decision is applied, and a partial application is reported rather than reversed.
- **Rules and edge cases:**
  - 1. A cancel before any decision ends the request and tells each admin once.
  - 2. A cancel after one workspace applied stops the others and reports what was already removed.
  - 3. A test asserts that a cancel after a partial application does not reverse the removal.
  - 4. The report names the workspace where the erasure applied and the state of the others.
  - 5. A reversal is not offered, since a restored profile would need the person's data which was removed.
  - 6. The person can send a new request later, and it starts from their current state.
  - 7. The limits say that erasure is not reversible once applied, and the cancel window is before a decision.
- **Data:** none new.
- **API and events:** the erasure cancelled event.
- **UI:** The cancel action and the report.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, PRM-1016, PRM-1011.
- **Acceptance:**
  - [ ] An early cancel ends the request.
  - [ ] A partial cancel stops the rest.
  - [ ] The partial test exists.
  - [ ] The report names each workspace.
  - [ ] No reversal is offered.
  - [ ] A new request is possible.
  - [ ] The no reversal limit is stated.
- **Test plan:** a cancel test, a partial test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The report is Arabic.

### PRM-1018 An erasure while the person is the last admin

- **Parent / sub-features:** parent PRM-1010; children PRM-1000
- **What it does:** Erasure is refused for a workspace where the person is the last admin and not the owner, since the workspace would lose its admins.
- **Rules and edge cases:**
  - 1. The request form marks a workspace where the person is the last admin.
  - 2. The admin's decision is a refusal with the stated ground, per the refusal rule (PRM-1013).
  - 3. A test asserts that the last admin case is refused.
  - 4. The person's remedy is to promote another admin and then send a new request.
  - 5. A sole owner gets the owner transfer path instead, since the owner holds the two exclusive powers (PRM-1005).
  - 6. The refusal is per workspace, so erasure proceeds in the others.
  - 7. The limits say that a workspace needs an admin, and a person's erasure cannot empty the role.
- **Data:** none new.
- **API and events:** none.
- **UI:** The marked workspace on the form.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, PRM-1013, PRM-1005.
- **Acceptance:**
  - [ ] The case is marked.
  - [ ] The refusal ground applies.
  - [ ] The refusal test exists.
  - [ ] Promotion is the remedy.
  - [ ] A sole owner uses transfer.
  - [ ] Other workspaces proceed.
  - [ ] The needs an admin limit is stated.
- **Test plan:** a last admin test, a transfer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is Arabic.

### PRM-1019 What an erasure cannot promise

- **Parent / sub-features:** parent PRM-1010
- **What it does:** The limits are stated, because being forgotten feels like a complete removal.
- **Rules and edge cases:**
  - 1. It cannot remove audit lines, open records, or items the person created in a workspace.
  - 2. It cannot remove a notice already sent to someone else.
  - 3. It cannot undo a removal once it is applied.
  - 4. It cannot overrule a workspace's refusal.
  - 5. It cannot empty a workspace of its last admin or its owner.
  - 6. It cannot reach a vault's content, since the vault's key is the person's and the product cannot read it (ENC-929).
  - 7. Nothing here weakens a permission check, and a conflict between an erasure and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the erasure help.
- **Repo placement:** `packages/core/src/permissions/erasure.ts` (new).
- **Dependencies:** PRM-1010, PRM-1012, PRM-1017.
- **Acceptance:**
  - [ ] The kept records limit is stated.
  - [ ] The sent notice limit is stated.
  - [ ] The no undo limit is stated.
  - [ ] The refusal limit is stated.
  - [ ] The admin limit is stated.
  - [ ] The vault limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
