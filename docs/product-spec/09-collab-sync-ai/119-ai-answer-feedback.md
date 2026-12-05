# 09.119 AI answer feedback

Repo facts checked at commit 37105ab against COL-041 and COL-107. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Ratings never change an answer.

### COL-1220 Rate an AI answer

- **Parent / sub-features:** parent COL-041, children COL-1220.1 to COL-1220.2
- **What it does:** A member marks an answer as helpful or not.
- **Rules and edge cases:**
  1. Choices are helpful and not helpful.
  2. A not helpful choice offers a short reason list.
  3. One rating per answer per member.
  4. A rating can be changed within 24 hours (proposal).
  5. The rating never changes the answer.
  6. A test asserts one rating per answer.
- **Data:** rating rows; new migration, number assigned at implementation.
- **API and events:** `PUT /api/ai/answers/:id/rating`.
- **UI:** two buttons.
- **Repo placement:** `packages/core/src/ai/rating.ts` (new)
- **Dependencies:** COL-041
- **Acceptance:**
  - [ ] One rating.
  - [ ] Change window holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rating exists.
- **Arabic and RTL:** Labels are translated.

### COL-1221 Regenerate an answer

- **Parent / sub-features:** parent COL-1220, children COL-1221.1 to COL-1221.2
- **What it does:** Asks for another answer to the same question.
- **Rules and edge cases:**
  1. Regenerate keeps the old answer visible as a previous version.
  2. At most 3 versions are kept per question (proposal).
  3. Regenerate counts toward the daily limit in COL-1203.
  4. Citations are recomputed per version.
  5. The member can switch between versions.
  6. A test asserts the 3 version cap.
- **Data:** none; versions live in the chat.
- **API and events:** `POST /api/ai/answers/:id/regenerate`.
- **UI:** a version switch.
- **Repo placement:** `packages/core/src/ai/regenerate.ts` (new)
- **Dependencies:** COL-1220, COL-1203
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Counts toward limit.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No regenerate exists.
- **Arabic and RTL:** The switch flips in RTL.

### COL-1222 Report an AI answer

- **Parent / sub-features:** parent COL-1220, children COL-1222.1 to COL-1222.2
- **What it does:** Lets a member flag a harmful or wrong answer.
- **Rules and edge cases:**
  1. A report holds the answer and the question only.
  2. It goes to the workspace owner and to a review queue.
  3. The reporter can add 300 characters of note.
  4. A report is acknowledged within the app, not by email.
  5. A member can report once per answer.
  6. A test asserts that only the question and answer are included.
- **Data:** report rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/ai/answers/:id/report`.
- **UI:** a report action.
- **Repo placement:** `packages/core/src/ai/report.ts` (new)
- **Dependencies:** COL-1220
- **Acceptance:**
  - [ ] Scope limited.
  - [ ] Once per answer.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No AI report exists.
- **Arabic and RTL:** Note takes its own direction.

### COL-1223 Feedback privacy

- **Parent / sub-features:** parent COL-1220, children COL-1223.1 to COL-1223.2
- **What it does:** States how feedback is stored.
- **Rules and edge cases:**
  1. Ratings are linked to the member for 30 days, then kept as counts (proposal).
  2. Reasons are not linked after 30 days.
  3. Owners see counts, not names, for ratings.
  4. Reports keep the member id.
  5. Feedback is deleted with the workspace.
  6. A test asserts that names are unlinked after 30 days.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ai/feedback-privacy.ts` (new)
- **Dependencies:** COL-1220, COL-107
- **Acceptance:**
  - [ ] Unlink runs.
  - [ ] Counts kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] COL-107 covers request storage; no feedback rule.
- **Arabic and RTL:** None.

### COL-1224 Feedback in shared chats

- **Parent / sub-features:** parent COL-1220, children COL-1224.1 to COL-1224.2
- **What it does:** States how it works when a chat is shared.
- **Rules and edge cases:**
  1. Each member rates for themselves.
  2. Ratings of others are not shown.
  3. Regenerate in a shared chat shows to all members as a new version.
  4. Only the asker can regenerate.
  5. A report in a shared chat names the reporter only to owners.
  6. A test asserts that only the asker can regenerate.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ai/feedback-shared.ts` (new)
- **Dependencies:** COL-1220, COL-041
- **Acceptance:**
  - [ ] Asker only.
  - [ ] Ratings private.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rule exists.
- **Arabic and RTL:** None.

### COL-1225 Feedback and young mode

- **Parent / sub-features:** parent COL-1220, children COL-1225.1 to COL-1225.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. Young members can rate but reasons are a fixed list.
  2. Reports from young members go to the teacher.
  3. A teacher can disable regenerate for a class.
  4. Blocked answers cannot be regenerated by young members.
  5. Teachers see counts per class, not names.
  6. A test asserts that blocked answers cannot be regenerated by young members.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ai/feedback-young.ts` (new)
- **Dependencies:** COL-1220
- **Acceptance:**
  - [ ] Routing right.
  - [ ] Block holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young feedback rule exists.
- **Arabic and RTL:** Text is translated.
