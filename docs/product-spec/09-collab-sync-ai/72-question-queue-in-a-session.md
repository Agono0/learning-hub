# 09.72 Question queue in a group session

Repo facts checked at commit 37105ab against `apps/worker/src/study-room.ts`, `apps/worker/src/validation.ts` (`ROOM_MAX_PARTICIPANTS=50`, `WS_MAX_MESSAGE_CHARS=4096`) and COL-080 to COL-084 (rooms, shared timer). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Participants queue questions for the host in a live room.

### COL-750 Asking a question

- **Parent / sub-features:** parent COL-080, children COL-750.1 to COL-750.2
- **What it does:** A participant adds a question to the room queue.
- **Rules and edge cases:**
  1. A question is at most 500 characters (proposal), well under the 4,096 room message limit.
  2. A participant has at most 3 open questions (proposal).
  3. A room holds at most 100 open questions (proposal).
  4. A question shows the asker unless they choose anonymous.
  5. Asking works only while the room is open.
  6. A test asserts the caps.
- **Data:** question rows in room state; new migration, number assigned at implementation, if stored after the session.
- **API and events:** room message type `question.add`.
- **UI:** an ask box in the room.
- **Repo placement:** `apps/worker/src/question-queue.ts` (new).
- **Dependencies:** COL-080
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Anonymous option works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No question queue exists; `apps/worker/src/study-room.ts` holds chat and presence only.
- **Arabic and RTL:** The question keeps its own direction.

### COL-751 Voting up

- **Parent / sub-features:** parent COL-750, children COL-751.1 to COL-751.2
- **What it does:** Participants raise a question's priority.
- **Rules and edge cases:**
  1. Each participant has one vote per question and can remove it.
  2. The asker's own vote is counted once.
  3. The queue order is votes, then time.
  4. Votes are shown as a count, not by name.
  5. A host can freeze votes.
  6. A test asserts one vote per person.
- **Data:** vote rows.
- **API and events:** `question.vote`.
- **UI:** an upvote control.
- **Repo placement:** `apps/worker/src/question-vote.ts` (new).
- **Dependencies:** COL-750
- **Acceptance:**
  - [ ] One vote each.
  - [ ] Order is votes then time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No votes exist.
- **Arabic and RTL:** Counts use Western digits.

### COL-752 The host answers

- **Parent / sub-features:** parent COL-750, children COL-752.1 to COL-752.2
- **What it does:** States host actions.
- **Rules and edge cases:**
  1. A host marks a question answered, skipped or pinned.
  2. Only one question is pinned at a time.
  3. An answered question stays visible, greyed, until the room closes.
  4. A host can merge two questions; votes add up once per person.
  5. A co-host has the same actions if the host gave the role.
  6. A test asserts one pin at a time.
- **Data:** state on question rows.
- **API and events:** `question.mark`.
- **UI:** host actions on each question.
- **Repo placement:** `apps/worker/src/question-host.ts` (new).
- **Dependencies:** COL-750, COL-080
- **Acceptance:**
  - [ ] Three marks.
  - [ ] One pin.
  - [ ] Merge dedupes votes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No host actions exist.
- **Arabic and RTL:** Menu mirrors in RTL.

### COL-753 Moderation

- **Parent / sub-features:** parent COL-750, children COL-753.1 to COL-753.2
- **What it does:** States how bad questions are handled.
- **Rules and edge cases:**
  1. A host can remove a question; the asker sees it as removed, with no reason.
  2. Content safety filtering applies (`filterContentSafety`).
  3. A report goes through moderation (COL-250).
  4. A removed participant's open questions are removed.
  5. A muted participant cannot ask.
  6. A test asserts removal on participant removal.
- **Data:** none.
- **API and events:** none.
- **UI:** a remove action.
- **Repo placement:** `apps/worker/src/question-moderation.ts` (new).
- **Dependencies:** COL-750, COL-250
- **Acceptance:**
  - [ ] Removal is silent.
  - [ ] Muted cannot ask.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `filterContentSafety` exists in `packages/core/src/online/index.ts`; the queue does not use it.
- **Arabic and RTL:** The notice is Arabic-ready.

### COL-754 The queue after the session

- **Parent / sub-features:** parent COL-750, children COL-754.1 to COL-754.2
- **What it does:** States what remains.
- **Rules and edge cases:**
  1. Open questions can be saved to the workspace as a list when the host chooses.
  2. Saved questions keep text and vote counts, not names.
  3. Unsaved questions are dropped at room close.
  4. Saving is one action with a count shown first.
  5. Saved questions link to the session record (COL-088).
  6. A test asserts that names are not saved.
- **Data:** saved question rows.
- **API and events:** `POST /api/sessions/:id/questions/save`.
- **UI:** a save action at close.
- **Repo placement:** `packages/core/src/sessions/question-save.ts` (new).
- **Dependencies:** COL-750, COL-088
- **Acceptance:**
  - [ ] Names dropped.
  - [ ] Unsaved are dropped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No question saving exists.
- **Arabic and RTL:** None.

### COL-755 Limits and reconnects

- **Parent / sub-features:** parent COL-750, children COL-755.1 to COL-755.2
- **What it does:** States robustness.
- **Rules and edge cases:**
  1. A participant who reconnects keeps their questions and votes (COL-086).
  2. Rate limit is 5 questions per minute per participant (proposal).
  3. Room full rules apply as for chat (COL-082).
  4. A host leaving hands the queue to the next host or co-host (COL-084 authority rules).
  5. With no host the queue is read-only.
  6. A test asserts the read-only fallback.
- **Data:** none.
- **API and events:** none.
- **UI:** a read-only banner.
- **Repo placement:** `apps/worker/src/question-limits.ts` (new).
- **Dependencies:** COL-750, COL-086, COL-082
- **Acceptance:**
  - [ ] Reconnect keeps state.
  - [ ] No host means read-only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No queue limits exist.
- **Arabic and RTL:** The banner is Arabic-ready.
