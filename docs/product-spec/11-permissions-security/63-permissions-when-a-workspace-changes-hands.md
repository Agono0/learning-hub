# 11.63 Permissions when a workspace changes hands

A company can buy another company, and the workspace goes with it. These entries say what a buyer may see before the deal, and what changes on the day.

### PRM-670 A data room is not a workspace share

- **Parent / sub-features:** children PRM-671 (room rules), PRM-674 (the day), PRM-679 (limits)
- **What it does:** Due diligence happens in a separate room with its own access rules, and the buyer never gets a role in the workspace being sold.
- **Rules and edge cases:**
  - 1. The room is a workspace of its own, created for the deal, with its own members and its own audit log.
  - 2. Documents are copied into the room deliberately, and no folder is shared into it by reference.
  - 3. A copy in the room is a new item with its own shares, so revoking the room's access does not touch the original.
  - 4. The room is owned by the seller and the buyer gets a guest role with read access to named folders only.
  - 5. The room has a stated end date and is deleted on that date, with an export available to both parties before it.
  - 6. A test asserts that no room member can reach the seller's workspace through the room.
  - 7. The room's creation and deletion are recorded in both workspaces' audit logs.
- **Data:** the room record.
- **API and events:** none.
- **UI:** The room as a separate workspace.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-010, PRM-671, PRM-674.
- **Acceptance:**
  - [ ] The room is its own workspace.
  - [ ] Documents are copied, not shared by reference.
  - [ ] A copy has its own shares.
  - [ ] The buyer is a guest with named folders.
  - [ ] The room has an end date and an export.
  - [ ] The no reach test exists.
  - [ ] Both audit logs record it.
- **Test plan:** a room isolation test, a copy test, an end date test.
- **Sources:** our design.
- **Baseline:** `[ ]` no deal room exists.
- **Arabic and RTL:** The room labels are Arabic and the workspace name keeps its own script.

### PRM-671 Rules a data room enforces

- **Parent / sub-features:** parent PRM-670
- **What it does:** A room forbids download, printing, and sharing by default, and every change to those rules is recorded.
- **Rules and edge cases:**
  - 1. Download and print are off by default, and the seller can turn download on per folder.
  - 2. Watermarking of viewed pages is on by default where the viewer supports it, and its absence is stated on the folder.
  - 3. Sharing out of the room is refused for every member, including the seller's own admins.
  - 4. Every view of a document is recorded with the person and the time, because a room is expected to be watched.
  - 5. A per person view limit can be set, and reaching it blocks further views with a stated reason.
  - 6. A test asserts that a share out of the room is refused for every role.
  - 7. The room's rule set is copied into both parties' audit exports on deletion.
- **Data:** the room rules and the view log.
- **API and events:** none.
- **UI:** The rule panel and the view log.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-670, PRM-040, PRM-679.
- **Acceptance:**
  - [ ] Download and print default off.
  - [ ] Watermark default on with the absence stated.
  - [ ] Sharing out is refused for all.
  - [ ] Views are recorded.
  - [ ] The view limit exists.
  - [ ] The share refusal test exists.
  - [ ] Rules are exported on deletion.
- **Test plan:** a rule default test, a view log test, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The rule labels are short Arabic phrases.

### PRM-672 What the buyer may not see

- **Parent / sub-features:** parent PRM-670
- **What it does:** Personal data, internal investigations, and anything under a legal hold stay out of the room, and the exclusion is stated rather than silent.
- **Rules and edge cases:**
  - 1. The seller marks excluded classes before the room opens, and the room shows a list of what is excluded without naming items.
  - 2. A document under a legal hold cannot be copied into a room, and the attempt is refused with the hold reason.
  - 3. An investigation record (PRM-150) is never copyable into a room, by any role.
  - 4. Personal data about employees is excluded by default, and including it needs an explicit decision by the seller's owner.
  - 5. A test asserts that a held document cannot be copied into a room.
  - 6. The exclusion list is part of the room's record and is shown to the buyer before they join.
  - 7. The limits say that the seller decides what is relevant, and the product does not audit that judgement.
- **Data:** the exclusion list.
- **API and events:** none.
- **UI:** The exclusion list.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-670, PRM-330, PRM-150.
- **Acceptance:**
  - [ ] Excluded classes are listed.
  - [ ] Held documents are refused.
  - [ ] Investigation records never copy.
  - [ ] Personal data is excluded by default.
  - [ ] The held copy test exists.
  - [ ] The list is shown before joining.
  - [ ] The judgement limit is stated.
- **Test plan:** a held copy test, an exclusion list test, a default test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The exclusion list is Arabic.

### PRM-673 Access for the buyer's advisers

- **Parent / sub-features:** parent PRM-670; children PRM-110
- **What it does:** Advisers get their own named access, and the seller can see every adviser by name and revoke one without touching the rest.
- **Rules and edge cases:**
  - 1. Each adviser is a named guest with their own access, and no shared account is allowed in a room.
  - 2. A shared account attempt is refused when the address is one the seller marked as a group address.
  - 3. The seller sees every adviser with their last view time and can revoke one person.
  - 4. Revoking one adviser does not end the room or affect others.
  - 5. An adviser cannot invite another adviser, and the seller adds each one.
  - 6. A test asserts that a group address is refused as a room member.
  - 7. The adviser list is exported with the room record on deletion.
- **Data:** the adviser list.
- **API and events:** the revocation event.
- **UI:** The adviser list with last view times.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-110, PRM-670, PRM-460.
- **Acceptance:**
  - [ ] Advisers are named guests.
  - [ ] Group addresses are refused.
  - [ ] The seller sees last view times.
  - [ ] One revocation is independent.
  - [ ] Advisers cannot invite.
  - [ ] The group address test exists.
  - [ ] The list is exported.
- **Test plan:** a group address test, a revocation test, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The adviser list is Arabic and addresses stay in Latin characters.

### PRM-674 The day the workspace changes owner

- **Parent / sub-features:** parent PRM-670; children PRM-013
- **What it does:** Ownership moves in one recorded action, and the previous owner keeps a read only window rather than instant removal.
- **Rules and edge cases:**
  - 1. The transfer needs both owners to accept, per the transfer rules (PRM-655).
  - 2. The previous owner keeps read access for 30 days and no edit access, and the window is stated on the transfer screen.
  - 3. The new owner sees the member list, the open reviews, and the plan before accepting.
  - 4. All shares granted by the previous owner stay, and the new owner can review them in one list.
  - 5. The audit log is not reset, and the new owner can read the history from before the transfer.
  - 6. A test asserts that the previous owner cannot edit after the transfer.
  - 7. The transfer is recorded in both audit logs with both owners and the time.
- **Data:** the transfer record and the window.
- **API and events:** the transfer events.
- **UI:** The transfer screen and the review list.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-013, PRM-655, PRM-040.
- **Acceptance:**
  - [ ] Both owners accept.
  - [ ] The 30 day read window applies.
  - [ ] The new owner sees three facts.
  - [ ] Shares survive and are listed.
  - [ ] The audit history is kept.
  - [ ] The no edit test exists.
  - [ ] Both audit logs record it.
- **Test plan:** a transfer test, a window test, a history test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The transfer screen is Arabic.

### PRM-675 A workspace with two owners in different companies

- **Parent / sub-features:** parent PRM-670
- **What it does:** A workspace can have owners from two companies only during a stated transition period, and the period ends with one owner.
- **Rules and edge cases:**
  - 1. The transition period is set at the transfer and is at most 90 days.
  - 2. During the period both owners have full rights, and each sees the other's actions in the audit log.
  - 3. The period ends automatically, and the previous owner's access ends with it even if they object.
  - 4. The end date is shown to both owners on every admin screen during the period, in one line.
  - 5. A test asserts that the period cannot be extended past 90 days in one step.
  - 6. A dispute during the period is handled by the disagreement rules (PRM-650) and does not pause the end date.
  - 7. The end of the period is recorded with both owners.
- **Data:** the transition period.
- **API and events:** the period end event.
- **UI:** The one line on admin screens.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-674, PRM-650, PRM-013.
- **Acceptance:**
  - [ ] The period is at most 90 days.
  - [ ] Both owners have full rights.
  - [ ] The end is automatic.
  - [ ] The end date is shown on admin screens.
  - [ ] The 90 day test exists.
  - [ ] A dispute does not pause it.
  - [ ] The end is recorded.
- **Test plan:** a period test, an automatic end test, a dispute test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The one line is Arabic with the date in Arabic digits.

### PRM-676 What happens to the previous company's people

- **Parent / sub-features:** parent PRM-670; children PRM-110
- **What it does:** Members of the selling company are removed at the end of the transition unless the new owner adds them, and their content is not deleted with them.
- **Rules and edge cases:**
  - 1. Members are not removed automatically at the transfer, only at the end of the transition period.
  - 2. The new owner gets a list of members with their roles and last activity, and chooses who stays.
  - 3. A removed member's content stays, because content belongs to the workspace.
  - 4. A removed member's personal items in the workspace become owned by the workspace, and the person is told.
  - 5. A test asserts that removal deletes no content.
  - 6. A member who is kept gets a notice that the workspace changed owner, once.
  - 7. A guest from the selling company is removed at the same time as members, and the guest list is included in the review.
- **Data:** the member review list.
- **API and events:** the removal events.
- **UI:** The member review list.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-110, PRM-674, PRM-460.
- **Acceptance:**
  - [ ] Removal happens at period end only.
  - [ ] The new owner chooses who stays.
  - [ ] Content stays.
  - [ ] Personal items transfer to the workspace and the person is told.
  - [ ] The no content deletion test exists.
  - [ ] Kept members get one notice.
  - [ ] Guests are in the review list.
- **Test plan:** a removal test, a content retention test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The review list is Arabic.

### PRM-677 A workspace sold twice

- **Parent / sub-features:** parent PRM-670
- **What it does:** A second transfer cannot start while a transition period is open, and the refusal is stated rather than queued.
- **Rules and edge cases:**
  - 1. A transfer request during an open period is refused with the reason and the end date.
  - 2. The new owner can request a transfer to a third party only after the period ends.
  - 3. A queued request is not accepted, so nobody is waiting on an invisible promise.
  - 4. A test asserts that a second transfer during a period is refused.
  - 5. The refusal is recorded with the requesting person and the open period.
  - 6. The seller's previous owner cannot start a transfer after the period, since they no longer own the workspace.
  - 7. The limits say that the product does not check whether a sale is legally complete, only who holds the owner role.
- **Data:** the refusal record.
- **API and events:** none.
- **UI:** The refusal with the end date.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-675, PRM-674, PRM-679.
- **Acceptance:**
  - [ ] A second transfer is refused.
  - [ ] A third party transfer waits for the end.
  - [ ] No queueing.
  - [ ] The refusal test exists.
  - [ ] The refusal is recorded.
  - [ ] The previous owner cannot start one.
  - [ ] The legal completeness limit is stated.
- **Test plan:** a second transfer test, a recording test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic with the date in Arabic digits.

### PRM-678 The room's end and what survives

- **Parent / sub-features:** parent PRM-670; children PRM-510
- **What it does:** The room is deleted on its end date, and both parties keep an export of its record and its view log.
- **Rules and edge cases:**
  - 1. Deletion removes the room's documents and its members, and the export is generated first.
  - 2. The export is offered to both parties and includes the view log, the adviser list, and the rule set.
  - 3. The export carries no document content, only names, times and counts.
  - 4. A party that does not download the export within 30 days loses access to it, and the notice says so.
  - 5. A test asserts that the export contains no document bytes.
  - 6. The deletion is recorded in both workspaces' audit logs with the counts.
  - 7. A room cannot be kept open past its end date, and a new deal means a new room.
- **Data:** the room export.
- **API and events:** the deletion events.
- **UI:** The export download and the notice.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-510, PRM-670, PRM-671.
- **Acceptance:**
  - [ ] The export is generated before deletion.
  - [ ] Both parties get it.
  - [ ] It has the view log, adviser list and rules.
  - [ ] No document content in it.
  - [ ] The 30 day window is stated.
  - [ ] The no bytes test exists.
  - [ ] Both audit logs record the deletion.
- **Test plan:** an export test, a byte scan test, a deletion record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The export notice is Arabic.

### PRM-679 What a sale cannot promise

- **Parent / sub-features:** parent PRM-670
- **What it does:** The limits are stated, because a workspace sale sounds like a clean handover of everything.
- **Rules and edge cases:**
  - 1. It cannot decide what a buyer is entitled to see, and the seller's exclusions are their judgement.
  - 2. It cannot stop a buyer's adviser copying what they can read, and the room's rules reduce rather than prevent it.
  - 3. It cannot move a person's own account or their personal workspace, only the workspace being sold.
  - 4. It cannot check that a sale is legally complete, and it acts on who holds the owner role.
  - 5. It cannot keep the previous owner's access past the transition, even if a contract says otherwise.
  - 6. It cannot undo a transfer once the period ends, and a reversal is a new transfer.
  - 7. Nothing here weakens a permission check, and a conflict between a smoother handover and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the admin help.
- **Repo placement:** `packages/core/src/permissions/deal-room.ts` (new).
- **Dependencies:** PRM-670, PRM-672, PRM-674.
- **Acceptance:**
  - [ ] The entitlement limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The account scope limit is stated.
  - [ ] The legal completeness limit is stated.
  - [ ] The transition limit is stated.
  - [ ] The no undo limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
