# 11.132 Peer review where reviewers may stay unnamed

A review between learners can be named or anonymous. These entries say how identity is handled on each side.

### PRM-1306 Anonymity is set by the assignment

- **Parent / sub-features:** children PRM-1307, PRM-1308, PRM-1309, PRM-1313
- **What it does:** The teacher sets whether reviewers and authors are named, and the setting is fixed once reviews start.
- **Rules and edge cases:**
  - 1. The choices are named, reviewer hidden, author hidden, or both hidden.
  - 2. The setting cannot change after the first review is submitted.
  - 3. A test asserts that a change after start is refused.
  - 4. Hidden identities are stored apart from the review text.
  - 5. The teacher can always see names.
  - 6. A reviewer is told the rule before writing.
  - 7. The limits say that writing style can reveal a person.
- **Data:** an assignment setting.
- **API and events:** assignment set event.
- **UI:** The setup.
- **Repo placement:** `packages/core/src/permissions/peer-review.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1307, PRM-1308, PRM-1309, PRM-1313
- **Acceptance:**
  - [ ] Four choices exist.
  - [ ] The setting is fixed after start.
  - [ ] The refusal test exists.
  - [ ] Identities are stored apart.
  - [ ] The teacher sees names.
  - [ ] Reviewers are told.
  - [ ] The style limit is stated.
- **Test plan:** a setting test, a store test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no review module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1307 Assigning reviewers

- **Parent / sub-features:** parent PRM-1306
- **What it does:** The service assigns reviewers so that no one reviews themselves and groups stay apart if the teacher says so.
- **Rules and edge cases:**
  - 1. Each author gets 3 reviewers by default, our number.
  - 2. A person never gets their own work.
  - 3. A test asserts that no self review is made.
  - 4. The teacher can set that friends or groups do not review each other.
  - 5. An assignment can be redone before the due date.
  - 6. The limits say that the assignment can be uneven when the group is small.
- **Data:** an assignment list.
- **API and events:** reviewers assigned event.
- **UI:** The assignment view.
- **Repo placement:** `packages/core/src/permissions/peer-review.ts` (new).
- **Dependencies:** PRM-1306
- **Acceptance:**
  - [ ] The default is 3 reviewers.
  - [ ] No self review.
  - [ ] The test exists.
  - [ ] Group separation is possible.
  - [ ] Redo works before due.
  - [ ] The uneven limit is stated.
- **Test plan:** an assignment test, a group test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1308 What a reviewer can read

- **Parent / sub-features:** parent PRM-1306
- **What it does:** A reviewer reads the assigned work only, for the review period only.
- **Rules and edge cases:**
  - 1. The grant is read and comment on the one item.
  - 2. The grant ends when the review is submitted or the period ends.
  - 3. A test asserts that a reviewer cannot read other work.
  - 4. The work shows no author name when author hidden.
  - 5. Metadata that names the author is removed from the view.
  - 6. The limits say that the content can name the author.
- **Data:** a review grant.
- **API and events:** review grant ended event.
- **UI:** The review page.
- **Repo placement:** `packages/core/src/permissions/peer-review.ts` (new).
- **Dependencies:** PRM-1306, PRM-1307
- **Acceptance:**
  - [ ] The grant is one item.
  - [ ] It ends with the review.
  - [ ] The test exists.
  - [ ] Names are hidden.
  - [ ] Metadata is stripped.
  - [ ] The content limit is stated.
- **Test plan:** a grant test, a metadata test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1309 Reviews and the author

- **Parent / sub-features:** parent PRM-1306
- **What it does:** An author reads reviews only after the teacher releases them, or at once if the assignment says so.
- **Rules and edge cases:**
  - 1. The default is release by the teacher.
  - 2. An author sees reviews without names when reviewer hidden.
  - 3. A test asserts that no reviewer id is in the author payload.
  - 4. A review is shown as received.
  - 5. An author cannot reply to a hidden reviewer.
  - 6. The limits say that tone can be hard to read.
- **Data:** a release state.
- **API and events:** reviews released event.
- **UI:** The reviews page.
- **Repo placement:** `packages/core/src/permissions/peer-review.ts` (new).
- **Dependencies:** PRM-1306
- **Acceptance:**
  - [ ] The default is a teacher release.
  - [ ] Names are hidden when set.
  - [ ] The test exists.
  - [ ] Reviews show as received.
  - [ ] Replies are blocked.
  - [ ] The tone limit is stated.
- **Test plan:** a release test, a payload test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1310 Flagging a review

- **Parent / sub-features:** parent PRM-1306
- **What it does:** An author or the teacher can flag a review as harmful, and a flag reaches staff without naming the author to the reviewer.
- **Rules and edge cases:**
  - 1. A flag names the review and a reason.
  - 2. The reviewer is not told who flagged.
  - 3. A test asserts that the flag is not in the reviewer payload.
  - 4. Staff can hide a review from the author.
  - 5. A hidden review is kept for staff for 90 days, our number.
  - 6. The limits say that a reviewer can guess a flag.
- **Data:** a flag row.
- **API and events:** review flagged event.
- **UI:** The flag button.
- **Repo placement:** `packages/core/src/permissions/peer-review.ts` (new).
- **Dependencies:** PRM-1306
- **Acceptance:**
  - [ ] Flags name a review.
  - [ ] The flagger is hidden.
  - [ ] The test exists.
  - [ ] Staff can hide reviews.
  - [ ] Hidden reviews are kept 90 days.
  - [ ] The guess limit is stated.
- **Test plan:** a flag test, a hide test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1311 Grades from reviews

- **Parent / sub-features:** parent PRM-1306
- **What it does:** A grade based on reviews shows an average without the individual scores of hidden reviewers.
- **Rules and edge cases:**
  - 1. The author sees an average and a count.
  - 2. A count under three shows a range.
  - 3. A test asserts that no single score is shown for hidden reviewers.
  - 4. The teacher sees every score.
  - 5. A change by the teacher is recorded (PRM-1226).
  - 6. The limits say that a small count can reveal a score.
- **Data:** none.
- **API and events:** grade computed event.
- **UI:** The grade card.
- **Repo placement:** `packages/core/src/permissions/peer-review.ts` (new).
- **Dependencies:** PRM-1306, PRM-1226
- **Acceptance:**
  - [ ] The author sees an average.
  - [ ] Small counts show a range.
  - [ ] The test exists.
  - [ ] The teacher sees all.
  - [ ] Changes are recorded.
  - [ ] The count limit is stated.
- **Test plan:** a range test, a score test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1312 Reviews after the course

- **Parent / sub-features:** parent PRM-1306
- **What it does:** After the course ends, reviews are kept for the teacher and the author sees them for 365 days, our number.
- **Rules and edge cases:**
  - 1. The author's access ends at 365 days.
  - 2. The teacher's access follows the retention line.
  - 3. A test asserts that author access ends on time.
  - 4. Names remain hidden after the course.
  - 5. A request to erase goes through the data request path.
  - 6. The limits say that an author may have saved reviews.
- **Data:** an access end time.
- **API and events:** review access ended event.
- **UI:** The retention line.
- **Repo placement:** `packages/core/src/permissions/peer-review.ts` (new).
- **Dependencies:** PRM-1306, PRM-1130
- **Acceptance:**
  - [ ] Author access lasts 365 days.
  - [ ] The teacher follows retention.
  - [ ] The test exists.
  - [ ] Names stay hidden.
  - [ ] Erasure uses requests.
  - [ ] The saved limit is stated.
- **Test plan:** a time test, a hidden test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1313 What this cannot promise

- **Parent / sub-features:** parent PRM-1306
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. Anonymity cannot hide a writing style.
  - 2. Anonymity cannot stop a reviewer naming themselves.
  - 3. Anonymity cannot protect a small review group.
  - 4. Anonymity cannot hide names from the teacher.
  - 5. Anonymity cannot recall a saved review.
  - 6. Anonymity cannot make reviews fair.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/peer-review.ts` (new).
- **Dependencies:** PRM-1306
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
