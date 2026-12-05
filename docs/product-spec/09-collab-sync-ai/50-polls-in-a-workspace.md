# 09.50 Polls in a workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (no poll tables exist), `apps/worker/src/validation.ts` (`WS_MAX_MESSAGE_CHARS=4096`), COL-031 (roles and permission matrix), COL-090 to COL-099 (notification routing), COL-310 (workspace discussion). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A study group needs quick decisions: which night to meet, which chapter to cover. A poll is a small shared object with votes, a close time and a result. These entries state its rules.

### COL-530 Creating a poll

- **Parent / sub-features:** parent COL-310, children COL-530.1 to COL-530.3
- **What it does:** Lets a member post a question with a fixed set of options.
- **Rules and edge cases:**
  1. A poll has a question of at most 200 characters and 2 to 10 options of at most 80 characters each (proposal).
  2. A member with comment access can create a poll; a guest cannot (COL-031).
  3. Options cannot be edited after the first vote; the creator can only close the poll.
  4. A poll states whether it allows one choice or several, fixed at creation.
  5. A duplicate option text within one poll is refused.
  6. A test asserts the limits, the guest refusal and the edit lock.
- **Data:** poll rows (question, options, mode, closes_at, creator); no new table beyond poll and vote rows.
- **API and events:** `POST /api/workspaces/:id/polls`; event `poll.created`.
- **UI:** a poll composer in the discussion area.
- **Repo placement:** `packages/core/src/polls/create.ts` (new).
- **Dependencies:** COL-310, COL-031.
- **Acceptance:**
  - [ ] Limits are enforced.
  - [ ] Guests cannot create.
  - [ ] Options lock at the first vote.
  - [ ] Duplicate options are refused.
- **Test plan:** unit tests per rule; a lock test.
- **Sources:** none external; all limits are our proposals.
- **Baseline:** [ ] No poll object exists.
- **Arabic and RTL:** Question and options keep their own direction; counts use Western digits.

### COL-531 Casting and changing a vote

- **Parent / sub-features:** parent COL-530, children COL-531.1 to COL-531.2
- **What it does:** States how a member votes and whether they can change it.
- **Rules and edge cases:**
  1. A member has at most one vote set per poll, and in single mode one option.
  2. A vote can be changed until the poll closes; the earlier choice is replaced, not kept.
  3. A vote cast offline is queued and counted only if the poll was open when it was cast (HIS-034).
  4. A vote arriving after close is dropped and the member is told once.
  5. A member who left the workspace keeps their vote in the totals, shown as a former member.
  6. A test asserts the replace rule and the late-vote drop.
- **Data:** vote rows (poll, member, option); no new table beyond that.
- **API and events:** `PUT /api/polls/:id/vote`; event `poll.voted`.
- **UI:** option rows with a selected state.
- **Repo placement:** `packages/core/src/polls/vote.ts` (new).
- **Dependencies:** COL-530, HIS-034.
- **Acceptance:**
  - [ ] One vote set per member.
  - [ ] Changes replace the earlier choice.
  - [ ] Late votes are dropped with a notice.
  - [ ] Former members stay in totals.
- **Test plan:** unit tests per rule; an offline test.
- **Sources:** none external.
- **Baseline:** [ ] No voting path exists.
- **Arabic and RTL:** The late-vote notice is Arabic-ready.

### COL-532 Who sees who voted

- **Parent / sub-features:** parent COL-530, children COL-532.1 to COL-532.2
- **What it does:** States whether votes are public or anonymous.
- **Rules and edge cases:**
  1. The creator picks open or anonymous at creation, and it cannot change later.
  2. An open poll shows voter names per option to members.
  3. An anonymous poll shows counts only, and not even owners can read voter names.
  4. The poll states its mode on its face before the first vote.
  5. Export of an anonymous poll holds counts only (COL-441).
  6. A test asserts the owner cannot read anonymous voters.
- **Data:** none.
- **API and events:** read path filters by mode; no new event.
- **UI:** a mode label on the poll.
- **Repo placement:** `packages/core/src/polls/visibility.ts` (new).
- **Dependencies:** COL-530, COL-441.
- **Acceptance:**
  - [ ] Mode is fixed at creation.
  - [ ] Open polls show names.
  - [ ] Anonymous polls show counts only.
  - [ ] Exports follow the mode.
- **Test plan:** unit tests per mode; an owner-access test.
- **Sources:** none external.
- **Baseline:** [ ] No visibility rule exists for votes.
- **Arabic and RTL:** The mode label is Arabic-ready.

### COL-533 Closing a poll

- **Parent / sub-features:** parent COL-530, children COL-533.1 to COL-533.2
- **What it does:** States how a poll closes and what it shows afterwards.
- **Rules and edge cases:**
  1. A poll closes at its close time or when the creator or an owner closes it.
  2. A poll without a close time closes after 14 days (proposal).
  3. A closed poll shows final counts and cannot reopen; a new poll is the way to ask again.
  4. A tie is shown as a tie and no option is marked as the winner.
  5. Closing sends one notification to members who voted (COL-092).
  6. A test asserts the default close, the tie display and the no-reopen rule.
- **Data:** none.
- **API and events:** `POST /api/polls/:id/close`; event `poll.closed`.
- **UI:** a closed state with final counts.
- **Repo placement:** `packages/core/src/polls/close.ts` (new).
- **Dependencies:** COL-530, COL-092.
- **Acceptance:**
  - [ ] Three close paths work.
  - [ ] The 14-day default holds.
  - [ ] Ties are shown as ties.
  - [ ] No reopen exists.
- **Test plan:** unit tests per rule; a tie test.
- **Sources:** none external; the 14-day default is our proposal.
- **Baseline:** [ ] No close path exists.
- **Arabic and RTL:** Counts and dates use Western digits.

### COL-534 A poll and notifications

- **Parent / sub-features:** parent COL-530, children COL-534.1 to COL-534.2
- **What it does:** States who is notified about a poll and when.
- **Rules and edge cases:**
  1. A new poll notifies members as a mention-class event only when the creator chose to notify (COL-096).
  2. Otherwise it appears in the discussion with no push.
  3. A reminder goes once, 24 hours before close, to members who have not voted (proposal).
  4. A muted workspace sends no reminder (COL-099).
  5. A member who voted receives no reminder.
  6. A test asserts the single reminder and the mute rule.
- **Data:** none.
- **API and events:** notification path; no new event.
- **UI:** a notify toggle in the composer.
- **Repo placement:** `packages/core/src/polls/notify.ts` (new).
- **Dependencies:** COL-530, COL-096, COL-099.
- **Acceptance:**
  - [ ] Notify is opt-in.
  - [ ] One reminder is sent.
  - [ ] Muted workspaces get none.
  - [ ] Voters get none.
- **Test plan:** unit tests per rule; a reminder test.
- **Sources:** none external; the 24-hour reminder is our proposal.
- **Baseline:** [ ] Polls do not exist, so no class exists.
- **Arabic and RTL:** The reminder text is Arabic-ready.

### COL-535 A poll in trash, export and search

- **Parent / sub-features:** parent COL-530, children COL-535.1 to COL-535.2
- **What it does:** States how a poll behaves when its place in the workspace changes.
- **Rules and edge cases:**
  1. Deleting the discussion post that holds a poll moves the poll to trash with it (HIS-252).
  2. Restoring brings back the votes.
  3. Search finds the question text only, never voter names (COL-121).
  4. The workspace bundle includes polls as JSON with counts, and names only for open polls (COL-440).
  5. Duplicating a workspace copies polls as closed with no votes (COL-190 bounds apply).
  6. A test asserts the trash round trip and the duplicate rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond the poll itself.
- **Repo placement:** `packages/core/src/polls/lifecycle.ts` (new).
- **Dependencies:** COL-530, HIS-252, COL-121, COL-440.
- **Acceptance:**
  - [ ] Trash keeps votes.
  - [ ] Search never returns voter names.
  - [ ] Bundles follow the mode.
  - [ ] Duplicates copy closed and empty.
- **Test plan:** unit tests per rule; a duplicate test.
- **Sources:** none external.
- **Baseline:** [ ] No lifecycle rules exist for polls.
- **Arabic and RTL:** None beyond the question's own direction.
