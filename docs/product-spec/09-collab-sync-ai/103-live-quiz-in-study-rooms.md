# 09.103 Live quiz in study rooms

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The server clock decides timing.

### COL-1060 Live quiz in a room

- **Parent / sub-features:** parent COL-010, children COL-1060.1 to COL-1060.2
- **What it does:** A host runs a short quiz that participants answer in real time.
- **Rules and edge cases:**
  1. A quiz has 1 to 50 questions (proposal).
  2. Each question has 2 to 6 options and one correct answer.
  3. Questions show one at a time.
  4. A host starts, pauses and ends the quiz.
  5. Only one quiz runs per room.
  6. A test asserts one quiz per room.
- **Data:** quiz rows; new migration, number assigned at implementation.
- **API and events:** room message `quiz_start`.
- **UI:** a quiz panel.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Quiz runs.
  - [ ] One at a time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] A study room exists; no quiz.
- **Arabic and RTL:** Question text keeps its direction per option.

### COL-1061 Quiz answers and timing

- **Parent / sub-features:** parent COL-1060, children COL-1061.1 to COL-1061.2
- **What it does:** States how answers are taken.
- **Rules and edge cases:**
  1. Each question has a time limit from 5 to 120 seconds (proposal).
  2. A participant can answer once per question.
  3. Answers after the limit are refused.
  4. The server clock decides the limit, not the device.
  5. Unanswered counts as no answer, not wrong.
  6. A test asserts that late answers are refused.
- **Data:** answer rows kept until quiz ends; new migration, number assigned at implementation.
- **API and events:** room message `quiz_answer`.
- **UI:** option buttons and a timer.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1060
- **Acceptance:**
  - [ ] Once only.
  - [ ] Late refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No answer rule exists.
- **Arabic and RTL:** Digits follow the locale.

### COL-1062 Quiz scoring

- **Parent / sub-features:** parent COL-1060, children COL-1062.1 to COL-1062.2
- **What it does:** Turns answers into scores.
- **Rules and edge cases:**
  1. A correct answer scores 1 point.
  2. Optional speed bonus up to 1 point (proposal).
  3. The host sees per question counts.
  4. Participants see only their own score until the host reveals.
  5. Scores are never compared across rooms.
  6. A test asserts that scores stay hidden until reveal.
- **Data:** none.
- **API and events:** room message `quiz_reveal`.
- **UI:** a score view.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1060
- **Acceptance:**
  - [ ] Hidden until reveal.
  - [ ] Bonus bounded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No scoring exists.
- **Arabic and RTL:** Score order follows the room direction.

### COL-1063 Quiz results and privacy

- **Parent / sub-features:** parent COL-1060, children COL-1063.1 to COL-1063.2
- **What it does:** Decides what is kept.
- **Rules and edge cases:**
  1. Results are shown to the host as a table.
  2. Per participant results are deleted 7 days after the quiz (proposal).
  3. Aggregate counts may stay.
  4. A participant can see only their own answers afterward.
  5. The host can export results as a file.
  6. A test asserts the 7 day deletion.
- **Data:** result rows; new migration, number assigned at implementation.
- **API and events:** `GET /api/quizzes/:id/results`.
- **UI:** a results table and export.
- **Repo placement:** `packages/core/src/quizzes/results.ts` (new)
- **Dependencies:** COL-1060
- **Acceptance:**
  - [ ] Deletion runs.
  - [ ] Own view only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No results exist.
- **Arabic and RTL:** The table order flips in RTL.

### COL-1064 Quiz reconnect and late join

- **Parent / sub-features:** parent COL-1060, children COL-1064.1 to COL-1064.2
- **What it does:** Handles drops.
- **Rules and edge cases:**
  1. A participant who rejoins sees the current question.
  2. Time already passed is not given back.
  3. A late joiner starts at the current question.
  4. A participant who left has earlier questions as no answer.
  5. The host sees who is connected.
  6. A test asserts that time is not given back.
- **Data:** none.
- **API and events:** none.
- **UI:** a connected list.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1060
- **Acceptance:**
  - [ ] Rejoin works.
  - [ ] No time refund.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rejoin rule exists.
- **Arabic and RTL:** None.

### COL-1065 Quiz and young mode

- **Parent / sub-features:** parent COL-1060, children COL-1065.1 to COL-1065.2
- **What it does:** Sets safety limits.
- **Rules and edge cases:**
  1. Young members join only quizzes hosted by a teacher.
  2. Names are hidden from other participants.
  3. Quiz text passes the content safety filter in packages/core/src/online/index.ts.
  4. A blocked question stops the quiz start.
  5. The host sees which question was blocked.
  6. A test asserts that a blocked question stops the start.
- **Data:** none.
- **API and events:** error code `quiz_blocked`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/quizzes/policy.ts` (new)
- **Dependencies:** COL-1060
- **Acceptance:**
  - [ ] Filter applies.
  - [ ] Names hidden.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] filterContentSafety exists; not used here.
- **Arabic and RTL:** Filter covers Arabic.
