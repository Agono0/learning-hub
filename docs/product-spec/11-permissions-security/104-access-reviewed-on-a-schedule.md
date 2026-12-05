# 11.104 Access reviewed on a schedule

A workspace reviews who can read what. These entries say how a review runs and what it cannot do.

### PRM-1080 A review is a list of people and their access

- **Parent / sub-features:** children PRM-1081 (review), PRM-1086 (record), PRM-1089 (limits)
- **What it does:** An owner can start a review that lists every person in a workspace with their roles and the items they can manage.
- **Rules and edge cases:**
  - 1. The review lists each member with their role, their guest rows, and the count of items they can manage.
  - 2. It lists each item's audience count, so an owner can see a folder that is wider than expected.
  - 3. A test asserts that the review lists every member.
  - 4. The review can be scoped to one folder or to the whole workspace.
  - 5. The review is read only until the owner records a decision per person.
  - 6. The owner can schedule a review every ninety days, which is our number, and the schedule is recorded.
  - 7. The limits say that a review is a snapshot and a decision, and it does not verify that a person still needs access.
- **Data:** the review record.
- **API and events:** the review started event.
- **UI:** The review screen.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1081.
- **Acceptance:**
  - [ ] Members and counts are listed.
  - [ ] Item audiences are listed.
  - [ ] The member test exists.
  - [ ] Scoping works.
  - [ ] It is read only until decisions.
  - [ ] A ninety day schedule can be set.
  - [ ] The snapshot limit is stated.
- **Test plan:** a review test, a scoping test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no review model.
- **Arabic and RTL:** The screen is Arabic.

### PRM-1081 A decision per person in a review

- **Parent / sub-features:** parent PRM-1080
- **What it does:** Each person in the review gets one decision: keep, lower, or remove, and a decision applies at the end of the review.
- **Rules and edge cases:**
  - 1. The three decisions are keep, lower, and remove, and each needs no reason for keep.
  - 2. Lower and remove need one line, since the person will notice.
  - 3. A test asserts that a lower decision needs a line.
  - 4. Decisions apply together at the end, so a person is not removed halfway through a review.
  - 5. The owner can change a decision until the review is closed.
  - 6. A person with no decision at the close is kept, and the record says so, since a silent removal would be a mistake.
  - 7. The limits say that a default keep is a choice about how a review fails, and the record says which people were left undecided.
- **Data:** the decisions.
- **API and events:** the review decided event.
- **UI:** The decision controls.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-410, PRM-1086.
- **Acceptance:**
  - [ ] Three decisions exist.
  - [ ] Lower and remove need a line.
  - [ ] The line test exists.
  - [ ] Decisions apply together.
  - [ ] They can change before close.
  - [ ] Undecided means kept.
  - [ ] The default keep limit is stated.
- **Test plan:** a decision test, an apply test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The controls are Arabic.

### PRM-1082 A review that a person can answer

- **Parent / sub-features:** parent PRM-1080
- **What it does:** A person can confirm that their access is still needed, and their answer appears in the review as a claim the owner weighs.
- **Rules and edge cases:**
  - 1. The person gets one notice with a link to their own line in the review.
  - 2. Their answer is one of still needed, no longer needed, and no answer, and it is a claim and not a decision.
  - 3. A test asserts that a person's answer does not change their access.
  - 4. A person answering no longer needed shows in the review with that answer, so the owner can remove them.
  - 5. The notice goes once and is not repeated, per the nudge rule (PRM-751).
  - 6. A person can answer until the review closes.
  - 7. The limits say that a person's answer is evidence and not a decision, and the owner's decision is what applies.
- **Data:** the person's answer.
- **API and events:** the review answered event.
- **UI:** The person's line.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-751, PRM-1081.
- **Acceptance:**
  - [ ] One notice goes out.
  - [ ] Three answers exist.
  - [ ] The no access change test exists.
  - [ ] The answer appears in the review.
  - [ ] No repeat notice.
  - [ ] Answers stay open until close.
  - [ ] The claim limit is stated.
- **Test plan:** an answer test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1083 A review that finds an owner in it

- **Parent / sub-features:** parent PRM-1080
- **What it does:** The owner's own row is shown and cannot be lowered or removed by the review, since only a transfer changes an owner.
- **Rules and edge cases:**
  - 1. The owner's row is read only with a stated line.
  - 2. The remedy is a transfer, per the owner rule (PRM-1000).
  - 3. A test asserts that the owner's row has no decision control.
  - 4. An admin who is also the reviewer can decide their own row, since an admin's role is ordinary.
  - 5. The product does not warn about a self decision, since an admin's own access is theirs to hold.
  - 6. The review's record shows the owner's row as read only.
  - 7. The limits say that an owner is outside the review, and the transfer is the only path that changes them.
- **Data:** none new.
- **API and events:** none.
- **UI:** The read only row.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-1000, PRM-1081.
- **Acceptance:**
  - [ ] The owner's row is read only.
  - [ ] The transfer is named.
  - [ ] The absent control test exists.
  - [ ] An admin decides their own row.
  - [ ] No self warning.
  - [ ] The record shows it.
  - [ ] The outside the review limit is stated.
- **Test plan:** a read only test, a self decision test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The row is Arabic.

### PRM-1084 A review of a folder only

- **Parent / sub-features:** parent PRM-1080; children PRM-050
- **What it does:** A folder review lists the people on the folder and its items, and a decision changes only those grants.
- **Rules and edge cases:**
  - 1. The folder review lists the folder's audience and each item's own audience, since an item can have a grant of its own.
  - 2. A removal in a folder review removes the folder grant and the item grants inside it, which the confirmation names.
  - 3. A test asserts that a folder review removal reaches item grants.
  - 4. The workspace role is shown and cannot be changed from a folder review.
  - 5. A guest in the folder is listed with the guest marker (PRM-812).
  - 6. The review does not list items outside the folder.
  - 7. The limits say that a folder review narrows a folder and cannot fix a role, and a workspace review is the other tool.
- **Data:** none new.
- **API and events:** none.
- **UI:** The folder review.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-050, PRM-812.
- **Acceptance:**
  - [ ] Both audiences are listed.
  - [ ] Removal reaches item grants.
  - [ ] The removal test exists.
  - [ ] The role is read only here.
  - [ ] Guests are marked.
  - [ ] Items outside are absent.
  - [ ] The other tool limit is stated.
- **Test plan:** a folder review test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The review is Arabic.

### PRM-1085 A review that a person does not answer

- **Parent / sub-features:** parent PRM-1080
- **What it does:** A silent person is kept by default and marked as silent in the record, and the owner sees the count of silent people.
- **Rules and edge cases:**
  - 1. The review's header shows the count of people who have not answered.
  - 2. A silent person's row is marked, so the owner can decide on the evidence they have.
  - 3. A test asserts that a silent person is kept when the owner records no decision.
  - 4. The owner can remove a silent person with a line, which the person reads (PRM-1081).
  - 5. A silent person gets no second notice, per the answer rule (PRM-1082).
  - 6. The record keeps the silence so a later review sees a pattern.
  - 7. The limits say that silence is common and is not evidence of anything, and the default keep is the choice.
- **Data:** none new.
- **API and events:** none.
- **UI:** The silent count.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-1082, PRM-1081.
- **Acceptance:**
  - [ ] The count is shown.
  - [ ] Silent rows are marked.
  - [ ] The default keep test exists.
  - [ ] Removal needs a line.
  - [ ] No second notice.
  - [ ] Silence is recorded.
  - [ ] The not evidence limit is stated.
- **Test plan:** a silence test, a default test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The count uses Arabic digits.

### PRM-1086 The record of a review

- **Parent / sub-features:** parent PRM-1080
- **What it does:** The record keeps the scope, the reviewer, each decision with its line, and each answer, and it is kept for two years.
- **Rules and edge cases:**
  - 1. The record has the scope, the reviewer, the open and close times, each decision, and each answer.
  - 2. The owner and the admins read it, and each person reads their own line.
  - 3. A test asserts that a person reads their own line and not another's.
  - 4. The audit log gets one line for the start, one per applied decision, and one for the close (PRM-460).
  - 5. The record is kept for two years, which is our number.
  - 6. The record is exported as a table for an outside auditor, with ids, roles and decisions and no item text.
  - 7. The limits say that the record shows a review happened and what it decided, and it cannot show that the decision was right.
- **Data:** the review record.
- **API and events:** none.
- **UI:** The record view.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-460, PRM-1081.
- **Acceptance:**
  - [ ] Five kinds of fact are recorded.
  - [ ] Two audiences can read it.
  - [ ] The own line test exists.
  - [ ] Audit lines follow.
  - [ ] Two years is stated.
  - [ ] An export exists.
  - [ ] The right decision limit is stated.
- **Test plan:** a record test, an export test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-1087 A review in an archived workspace

- **Parent / sub-features:** parent PRM-1080; children PRM-850
- **What it does:** An archived workspace cannot start a review, and a scheduled review waits until an unarchive.
- **Rules and edge cases:**
  - 1. The start action is disabled while archived, with a stated reason.
  - 2. A scheduled review that falls due while archived is recorded as skipped and runs at the next unarchive.
  - 3. A test asserts that a due review is skipped while archived.
  - 4. A review already open at the archive time closes with the archive and applies no decisions, since a role change is a write.
  - 5. The skip is recorded with the archive as the reason.
  - 6. An unarchive does not apply a closed review's decisions, and a new review starts.
  - 7. The limits say that an archive pauses a review cycle and does not cancel it, and the skip record says so.
- **Data:** the skip record.
- **API and events:** the review skipped event.
- **UI:** The disabled action.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-850, PRM-1081.
- **Acceptance:**
  - [ ] The start is disabled.
  - [ ] A due review is skipped.
  - [ ] The skip test exists.
  - [ ] An open review closes without applying.
  - [ ] The skip is recorded.
  - [ ] A new review starts after unarchive.
  - [ ] The pause limit is stated.
- **Test plan:** an archive test, a skip test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason is Arabic.

### PRM-1088 A review that an admin runs for the owner

- **Parent / sub-features:** parent PRM-1080
- **What it does:** An admin with the member management grant can run a review and cannot apply a decision that lowers another admin.
- **Rules and edge cases:**
  - 1. The review start needs the member management grant, per the role rule (PRM-410).
  - 2. An admin's decision on another admin is recorded as a recommendation that the owner applies.
  - 3. A test asserts that an admin cannot apply a decision on another admin.
  - 4. An admin's decision on a member applies at the close, per the decision rule (PRM-1081).
  - 5. The reviewer is named on the record, so an owner sees who ran it.
  - 6. An admin cannot run a review of their own access beyond deciding their own row (PRM-1083).
  - 7. The limits say that two admins cannot lower each other, and the owner is the tie break.
- **Data:** the recommendation flag.
- **API and events:** none.
- **UI:** The recommendation state.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-410, PRM-1083.
- **Acceptance:**
  - [ ] The grant is required.
  - [ ] An admin to admin decision is a recommendation.
  - [ ] The recommendation test exists.
  - [ ] Member decisions apply.
  - [ ] The reviewer is named.
  - [ ] Own rows are separate.
  - [ ] The tie break limit is stated.
- **Test plan:** a recommendation test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The state is Arabic.

### PRM-1089 What an access review cannot promise

- **Parent / sub-features:** parent PRM-1080
- **What it does:** The limits are stated, because a review looks like a control that proves access is right.
- **Rules and edge cases:**
  - 1. It cannot verify that a person still needs their access, and the answer and the decision are human.
  - 2. It cannot apply a decision on the owner, and a transfer is the only path.
  - 3. It cannot make two admins lower each other, and the owner is the tie break.
  - 4. It cannot run while a workspace is archived, and a due review is skipped.
  - 5. It cannot prevent a person from answering untruthfully.
  - 6. It cannot reach a vault's content, since a review is about grants and not items.
  - 7. Nothing here weakens a permission check, and a conflict between a quick review and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the review help.
- **Repo placement:** `packages/core/src/permissions/review.ts` (new).
- **Dependencies:** PRM-1080, PRM-1083, PRM-1088.
- **Acceptance:**
  - [ ] The need limit is stated.
  - [ ] The owner limit is stated.
  - [ ] The admin limit is stated.
  - [ ] The archive limit is stated.
  - [ ] The truth limit is stated.
  - [ ] The vault limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
