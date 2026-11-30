# 09.104 Peer review of shared pages

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Reviewers get comment only access.

### COL-1070 Peer review request

- **Parent / sub-features:** parent COL-010, children COL-1070.1 to COL-1070.2
- **What it does:** An author asks classmates to review a shared page.
- **Rules and edge cases:**
  1. A request names 1 to 5 reviewers (proposal).
  2. Reviewers get comment only access to the page.
  3. The author cannot review their own request.
  4. A request has an optional due date.
  5. The author can cancel a request; access ends at once.
  6. A test asserts that access ends on cancel.
- **Data:** review request rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/pages/:id/reviews`.
- **UI:** a request dialog.
- **Repo placement:** `packages/core/src/reviews/request.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Reviewers limited.
  - [ ] Cancel ends access.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No review request exists.
- **Arabic and RTL:** Names keep their direction.

### COL-1071 Review rubric

- **Parent / sub-features:** parent COL-1070, children COL-1071.1 to COL-1071.2
- **What it does:** Gives reviewers a short list of criteria.
- **Rules and edge cases:**
  1. A rubric has 1 to 10 criteria (proposal).
  2. Each criterion has a name and a score from 1 to 4.
  3. A reviewer must score each criterion to submit.
  4. A comment per criterion is optional, up to 500 characters.
  5. A rubric is fixed once the first review is submitted.
  6. A test asserts that the rubric is fixed after the first review.
- **Data:** rubric rows; new migration, number assigned at implementation.
- **API and events:** `PUT /api/reviews/:id/rubric`.
- **UI:** a rubric form.
- **Repo placement:** `packages/core/src/reviews/rubric.ts` (new)
- **Dependencies:** COL-1070
- **Acceptance:**
  - [ ] All scored.
  - [ ] Fixed after first.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rubric exists.
- **Arabic and RTL:** Score order follows the page direction.

### COL-1072 Anonymous review

- **Parent / sub-features:** parent COL-1070, children COL-1072.1 to COL-1072.2
- **What it does:** Lets an author hide reviewer names.
- **Rules and edge cases:**
  1. The author picks named or anonymous when asking.
  2. In anonymous mode the author sees Reviewer 1, 2 and so on.
  3. The mapping is kept only by the system for owner moderation.
  4. A teacher can see names for moderation.
  5. The choice cannot change after the first review.
  6. A test asserts that names are hidden from the author.
- **Data:** mode column; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a mode toggle.
- **Repo placement:** `packages/core/src/reviews/anonymous.ts` (new)
- **Dependencies:** COL-1070
- **Acceptance:**
  - [ ] Names hidden.
  - [ ] Choice fixed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No anonymous mode exists.
- **Arabic and RTL:** Labels are translated.

### COL-1073 Review submit and edit

- **Parent / sub-features:** parent COL-1070, children COL-1073.1 to COL-1073.2
- **What it does:** States how a review is finished.
- **Rules and edge cases:**
  1. A review is a draft until submitted.
  2. A submitted review can be edited for 15 minutes (proposal).
  3. After that it is locked.
  4. The author sees only submitted reviews.
  5. A reviewer can withdraw before the author opens it.
  6. A test asserts the 15 minute lock.
- **Data:** none.
- **API and events:** `POST /api/reviews/:id/submit`.
- **UI:** submit and withdraw actions.
- **Repo placement:** `packages/core/src/reviews/submit.ts` (new)
- **Dependencies:** COL-1070
- **Acceptance:**
  - [ ] Lock works.
  - [ ] Drafts hidden.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No review submit exists.
- **Arabic and RTL:** Times use the locale.

### COL-1074 Review changes to the page

- **Parent / sub-features:** parent COL-1070, children COL-1074.1 to COL-1074.2
- **What it does:** States what happens when the page changes.
- **Rules and edge cases:**
  1. A review records the version it saw.
  2. The author sees a changed since review mark.
  3. Comments anchor like other comments.
  4. A reviewer can ask to review again.
  5. Re-review starts a new draft, not an edit.
  6. A test asserts that the version is recorded.
- **Data:** version id on review; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a changed mark.
- **Repo placement:** `packages/core/src/reviews/version.ts` (new)
- **Dependencies:** COL-1070, COL-010
- **Acceptance:**
  - [ ] Version stored.
  - [ ] Mark shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No review versioning exists.
- **Arabic and RTL:** None.

### COL-1075 Review safety and young mode

- **Parent / sub-features:** parent COL-1070, children COL-1075.1 to COL-1075.2
- **What it does:** Sets limits for young members.
- **Rules and edge cases:**
  1. Young members review only within a class group.
  2. Reviews pass the content safety filter in packages/core/src/online/index.ts.
  3. A blocked review is not saved and the reviewer is told why in plain words.
  4. A teacher can remove any review.
  5. Removal is logged.
  6. A test asserts that blocked reviews are not saved.
- **Data:** none.
- **API and events:** error code `review_blocked`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/reviews/policy.ts` (new)
- **Dependencies:** COL-1070
- **Acceptance:**
  - [ ] Filter applies.
  - [ ] Removal logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] filterContentSafety exists; not used here.
- **Arabic and RTL:** Filter covers Arabic.
