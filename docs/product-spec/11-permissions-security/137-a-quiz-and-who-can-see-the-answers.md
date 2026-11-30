# 11.137 A quiz and who can see the answers

A quiz has questions, learner answers, and an answer key. These entries say who sees each.

### PRM-1346 The key is staff only

- **Parent / sub-features:** children PRM-1347, PRM-1348, PRM-1349, PRM-1353
- **What it does:** The answer key is readable by the quiz's staff only, and learners never receive it in any payload before release.
- **Rules and edge cases:**
  - 1. A question holds a prompt, options, and a key.
  - 2. The key is stored apart from the prompt.
  - 3. A test asserts that no payload to a learner holds the key.
  - 4. The key is released to learners at the time the staff set.
  - 5. A release shows each learner their own answers and the key.
  - 6. A staff member can export the key only with the export grant.
  - 7. The limits say that a learner who takes the quiz twice can learn from it.
- **Data:** a key table apart from questions.
- **API and events:** key released event.
- **UI:** The quiz editor.
- **Repo placement:** `packages/core/src/permissions/quiz.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1347, PRM-1348, PRM-1349, PRM-1353
- **Acceptance:**
  - [ ] Keys are stored apart.
  - [ ] Learners never get keys early.
  - [ ] The payload test exists.
  - [ ] Release time is set.
  - [ ] Release shows own answers.
  - [ ] Export needs the grant.
  - [ ] The retake limit is stated.
- **Test plan:** a payload test, a release test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no quiz module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1347 Answers belong to the learner

- **Parent / sub-features:** parent PRM-1346
- **What it does:** A learner's answers are read by the learner and by staff, and never by other learners.
- **Rules and edge cases:**
  - 1. An answer row has the learner and the time.
  - 2. Staff of the group read answers.
  - 3. A test asserts that another learner cannot read an answer.
  - 4. An answer saved before submit is a draft and is private to the learner.
  - 5. A submit is final unless staff reopen.
  - 6. The limits say that a learner can share their own answers.
- **Data:** an answer row.
- **API and events:** answer submitted event.
- **UI:** The quiz page.
- **Repo placement:** `packages/core/src/permissions/quiz.ts` (new).
- **Dependencies:** PRM-1346
- **Acceptance:**
  - [ ] Answers have a learner and a time.
  - [ ] Staff read answers.
  - [ ] The other learner test exists.
  - [ ] Drafts are private.
  - [ ] Submit is final.
  - [ ] The share limit is stated.
- **Test plan:** an answer test, a draft test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1348 A timed quiz

- **Parent / sub-features:** parent PRM-1346
- **What it does:** A timer is kept on the server, and a late answer is marked and not discarded.
- **Rules and edge cases:**
  - 1. The server records the start and the end time.
  - 2. A late answer is kept with a late mark.
  - 3. A test asserts that a client clock change does not extend the time.
  - 4. Staff can accept a late answer.
  - 5. The timer shows the server time left.
  - 6. The limits say that a slow network can cost seconds.
- **Data:** a start time.
- **API and events:** quiz started event.
- **UI:** The timer.
- **Repo placement:** `packages/core/src/permissions/quiz.ts` (new).
- **Dependencies:** PRM-1346, PRM-1347
- **Acceptance:**
  - [ ] The server keeps times.
  - [ ] Late answers are kept.
  - [ ] The clock test exists.
  - [ ] Staff can accept late answers.
  - [ ] The timer shows server time.
  - [ ] The network limit is stated.
- **Test plan:** a timer test, a late test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1349 Question banks

- **Parent / sub-features:** parent PRM-1346
- **What it does:** A question bank has an audience, and a quiz draws from it without showing the bank to learners.
- **Rules and edge cases:**
  - 1. A bank is read by staff of its audience.
  - 2. A quiz stores the drawn question ids.
  - 3. A test asserts that learners never see the bank.
  - 4. A question shared between banks keeps one key.
  - 5. A change to a question after use makes a new version.
  - 6. The limits say that a drawn set shows part of the bank.
- **Data:** a bank audience.
- **API and events:** bank drawn event.
- **UI:** The bank view.
- **Repo placement:** `packages/core/src/permissions/quiz.ts` (new).
- **Dependencies:** PRM-1346
- **Acceptance:**
  - [ ] Banks have audiences.
  - [ ] Quizzes store ids.
  - [ ] The test exists.
  - [ ] Shared questions keep one key.
  - [ ] Changes make versions.
  - [ ] The part limit is stated.
- **Test plan:** a bank test, a version test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1350 Feedback to learners

- **Parent / sub-features:** parent PRM-1346
- **What it does:** Feedback is shown per answer after release and never includes other learners' answers.
- **Rules and edge cases:**
  - 1. Feedback is a text per option or per answer.
  - 2. A summary shows class counts without names.
  - 3. A test asserts that no name appears in a summary.
  - 4. A small class under five shows a range.
  - 5. Staff can hide the summary.
  - 6. The limits say that counts can hint at a person in a small class.
- **Data:** a feedback text.
- **API and events:** feedback shown event.
- **UI:** The result page.
- **Repo placement:** `packages/core/src/permissions/quiz.ts` (new).
- **Dependencies:** PRM-1346, PRM-410
- **Acceptance:**
  - [ ] Feedback is per answer.
  - [ ] Summaries have no names.
  - [ ] The test exists.
  - [ ] Small classes show a range.
  - [ ] Staff can hide it.
  - [ ] The hint limit is stated.
- **Test plan:** a summary test, a range test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1351 Integrity records

- **Parent / sub-features:** parent PRM-1346
- **What it does:** The service records timing and focus events only if the staff turn it on, and tells the learner before starting.
- **Rules and edge cases:**
  - 1. The setting is off by default.
  - 2. The learner sees a notice before starting.
  - 3. A test asserts that no focus events are kept when off.
  - 4. Records are kept for 90 days, our number.
  - 5. A record is a count and times and no screen content.
  - 6. The limits say that a record shows behaviour and not intent.
- **Data:** a record per attempt.
- **API and events:** integrity setting changed event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/permissions/quiz.ts` (new).
- **Dependencies:** PRM-1346
- **Acceptance:**
  - [ ] The default is off.
  - [ ] A notice is shown.
  - [ ] The off test exists.
  - [ ] Records last 90 days.
  - [ ] Records hold counts.
  - [ ] The intent limit is stated.
- **Test plan:** a setting test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1352 Quiz results export

- **Parent / sub-features:** parent PRM-1346
- **What it does:** An export of results follows the grades rules and lists only the exporter's group.
- **Rules and edge cases:**
  - 1. The export follows the progress rules (PRM-1226).
  - 2. The key is not in a results export.
  - 3. A test asserts that a results export has no key.
  - 4. An export is logged.
  - 5. A learner can export their own results.
  - 6. The limits say that a sheet is outside the product.
- **Data:** none.
- **API and events:** results exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/permissions/quiz.ts` (new).
- **Dependencies:** PRM-1346, PRM-1226
- **Acceptance:**
  - [ ] Progress rules apply.
  - [ ] The key is excluded.
  - [ ] The test exists.
  - [ ] Exports are logged.
  - [ ] Learners can export their own.
  - [ ] The sheet limit is stated.
- **Test plan:** an export test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1353 What this cannot promise

- **Parent / sub-features:** parent PRM-1346
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A quiz cannot stop a learner learning from a retake.
  - 2. A quiz cannot stop a learner sharing answers.
  - 3. A quiz cannot make a timer exact on a slow network.
  - 4. A quiz cannot hide a bank part in a draw.
  - 5. A quiz cannot hide a person in a small class.
  - 6. A quiz cannot show intent from behaviour.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/quiz.ts` (new).
- **Dependencies:** PRM-1346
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
