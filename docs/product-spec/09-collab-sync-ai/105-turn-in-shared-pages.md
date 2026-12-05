# 09.105 Turn in shared pages

Repo facts checked at commit 37105ab against COL-010 and packages/core/src/share-channels/engine.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The server sets all times.

### COL-1080 Turn in a shared page

- **Parent / sub-features:** parent COL-010, children COL-1080.1 to COL-1080.2
- **What it does:** A member submits a page as finished work to a teacher.
- **Rules and edge cases:**
  1. Turn in freezes a copy of the page as a version.
  2. The member can keep editing the page after.
  3. The teacher sees only the frozen copy.
  4. A page can be turned in once per assignment unless the teacher reopens it.
  5. The turn in time is set by the server.
  6. A test asserts that the server sets the time.
- **Data:** submission rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/assignments/:id/submissions`.
- **UI:** a turn in button.
- **Repo placement:** `packages/core/src/assignments/submit.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Copy frozen.
  - [ ] Server time used.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No turn in exists.
- **Arabic and RTL:** Times use the locale calendar.

### COL-1081 Late and deadline rules

- **Parent / sub-features:** parent COL-1080, children COL-1081.1 to COL-1081.2
- **What it does:** States how due dates work.
- **Rules and edge cases:**
  1. A due date has a time and a time zone.
  2. A turn in after the due date is marked late, not refused.
  3. A teacher can set a hard close after which turn in is refused.
  4. The server compares in UTC.
  5. A reopened submission gets a new time.
  6. A test asserts that late is marked, not refused.
- **Data:** due and close columns; new migration, number assigned at implementation.
- **API and events:** error code `assignment_closed`.
- **UI:** a due label.
- **Repo placement:** `packages/core/src/assignments/deadline.ts` (new)
- **Dependencies:** COL-1080
- **Acceptance:**
  - [ ] Late marked.
  - [ ] Close enforced.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No deadline exists.
- **Arabic and RTL:** Dates use the locale calendar.

### COL-1082 Group turn in

- **Parent / sub-features:** parent COL-1080, children COL-1082.1 to COL-1082.2
- **What it does:** Lets a shared page count for several members.
- **Rules and edge cases:**
  1. A group turn in lists all members of the page at that time.
  2. A member added later is not on the list.
  3. Any member can turn in; the others are told.
  4. The teacher can split credit by hand.
  5. Only one group submission counts.
  6. A test asserts that later members are not listed.
- **Data:** member list column; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a member list.
- **Repo placement:** `packages/core/src/assignments/group.ts` (new)
- **Dependencies:** COL-1080
- **Acceptance:**
  - [ ] List fixed.
  - [ ] One counts.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No group submission exists.
- **Arabic and RTL:** Names keep their direction.

### COL-1083 Withdraw and reopen

- **Parent / sub-features:** parent COL-1080, children COL-1083.1 to COL-1083.2
- **What it does:** Allows a correction before grading.
- **Rules and edge cases:**
  1. A member can withdraw until the teacher opens the submission.
  2. A teacher can reopen at any time.
  3. Reopening keeps the old copy as history.
  4. Withdraw is logged with a time.
  5. A withdrawn page is not shown to the teacher.
  6. A test asserts that the old copy is kept.
- **Data:** none.
- **API and events:** `POST /api/submissions/:id/withdraw`.
- **UI:** withdraw and reopen actions.
- **Repo placement:** `packages/core/src/assignments/reopen.ts` (new)
- **Dependencies:** COL-1080
- **Acceptance:**
  - [ ] Old copy kept.
  - [ ] Withdrawn hidden.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No withdraw exists.
- **Arabic and RTL:** None.

### COL-1084 Submission size and attachments

- **Parent / sub-features:** parent COL-1080, children COL-1084.1 to COL-1084.2
- **What it does:** Bounds a submission.
- **Rules and edge cases:**
  1. A frozen copy follows the same limits as a share version: at most 100,000 nodes and depth 32 in packages/core/src/share-channels/engine.ts.
  2. Over the limit shows which limit failed.
  3. Attachments are included by reference, not copied.
  4. A removed attachment shows as missing in the copy.
  5. Total size is shown before turn in.
  6. A test asserts that attachments are by reference.
- **Data:** none.
- **API and events:** error code `submission_too_large`.
- **UI:** a size note.
- **Repo placement:** `packages/core/src/assignments/limits.ts` (new)
- **Dependencies:** COL-1080
- **Acceptance:**
  - [ ] Limits enforced.
  - [ ] Reference used.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The engine has MAX_CONTENT_NODES and MAX_CONTENT_DEPTH; no submission use.
- **Arabic and RTL:** Sizes use locale digits.

### COL-1085 Submission privacy

- **Parent / sub-features:** parent COL-1080, children COL-1085.1 to COL-1085.2
- **What it does:** States who can see work.
- **Rules and edge cases:**
  1. Only the member, group members and the teacher see a submission.
  2. Other students never see it.
  3. A teacher can share a submission as an example only with the member's yes.
  4. Each view by a teacher is not shown to the member (proposal).
  5. Submissions are deleted with the class after the retention period.
  6. A test asserts that other students cannot read it.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/assignments/privacy.ts` (new)
- **Dependencies:** COL-1080
- **Acceptance:**
  - [ ] Access limited.
  - [ ] Share needs yes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No submission privacy exists.
- **Arabic and RTL:** None.
