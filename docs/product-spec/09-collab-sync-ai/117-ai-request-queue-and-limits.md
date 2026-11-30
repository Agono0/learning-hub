# 09.117 AI request queue and limits

Repo facts checked at commit 37105ab against COL-040, COL-054, COL-107 and COL-134. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Queue state is live only.

### COL-1200 AI request queue

- **Parent / sub-features:** parent COL-040, children COL-1200.1 to COL-1200.2
- **What it does:** Orders and bounds AI work for a member.
- **Rules and edge cases:**
  1. A member has at most 3 AI requests running at once (proposal).
  2. Extra requests wait in order.
  3. A queue holds at most 10 requests.
  4. Over 10 returns a plain refusal.
  5. Each request shows its state: waiting, running, done or failed.
  6. A test asserts that the fourth request waits.
- **Data:** none; state is live only.
- **API and events:** none.
- **UI:** a queue list.
- **Repo placement:** `packages/core/src/ai/queue.ts` (new)
- **Dependencies:** COL-040
- **Acceptance:**
  - [ ] Limit holds.
  - [ ] States shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No AI queue exists.
- **Arabic and RTL:** The list order flips in RTL.

### COL-1201 Cancel an AI request

- **Parent / sub-features:** parent COL-1200, children COL-1201.1 to COL-1201.2
- **What it does:** Lets a member stop work.
- **Rules and edge cases:**
  1. A waiting request cancels at once.
  2. A running request cancels within 2 seconds on the client and stops reading its result.
  3. A cancelled request stores nothing.
  4. Cancel never undoes an accepted edit.
  5. A cancelled request still counts toward limits if it already ran.
  6. A test asserts that cancelled requests store nothing.
- **Data:** none.
- **API and events:** `DELETE /api/ai/requests/:id`.
- **UI:** a cancel button.
- **Repo placement:** `packages/core/src/ai/cancel.ts` (new)
- **Dependencies:** COL-1200
- **Acceptance:**
  - [ ] Cancel works.
  - [ ] Nothing stored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cancel exists.
- **Arabic and RTL:** None.

### COL-1202 AI retry and failure

- **Parent / sub-features:** parent COL-1200, children COL-1202.1 to COL-1202.2
- **What it does:** States what happens on errors.
- **Rules and edge cases:**
  1. A failed request retries once after 3 seconds.
  2. A second failure shows a plain error with no model details.
  3. A timeout is 60 seconds (proposal).
  4. Offline requests are not queued; they show the offline note from COL-054.
  5. Failures never block editing.
  6. A test asserts that offline requests are not queued.
- **Data:** none.
- **API and events:** error code `ai_failed`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/ai/retry.ts` (new)
- **Dependencies:** COL-1200, COL-054
- **Acceptance:**
  - [ ] One retry.
  - [ ] Offline note.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] COL-054 covers offline behavior; no retry rule.
- **Arabic and RTL:** Error text is translated.

### COL-1203 AI fair use limit

- **Parent / sub-features:** parent COL-1200, children COL-1203.1 to COL-1203.2
- **What it does:** Bounds daily use.
- **Rules and edge cases:**
  1. A member has a daily request limit set by the workspace owner.
  2. The default is 100 per day (proposal).
  3. The count resets at midnight in the member's zone.
  4. The member sees remaining count.
  5. A limit reached shows when it resets.
  6. A test asserts the midnight reset in the member's zone.
- **Data:** usage counters; new migration, number assigned at implementation.
- **API and events:** error code `ai_daily_limit`.
- **UI:** a remaining count.
- **Repo placement:** `packages/core/src/ai/limit.ts` (new)
- **Dependencies:** COL-1200, COL-134
- **Acceptance:**
  - [ ] Limit holds.
  - [ ] Reset right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] COL-134 sets workspace defaults; no per member counter.
- **Arabic and RTL:** Digits follow the locale.

### COL-1204 AI usage view for owners

- **Parent / sub-features:** parent COL-1200, children COL-1204.1 to COL-1204.2
- **What it does:** Shows owners how AI is used.
- **Rules and edge cases:**
  1. The view shows counts per member per day.
  2. It holds no request text.
  3. It covers the last 30 days.
  4. Owners can export it as a file.
  5. Members can see their own row.
  6. A test asserts that no request text is shown.
- **Data:** none.
- **API and events:** `GET /api/ai/usage`.
- **UI:** a usage table.
- **Repo placement:** `packages/core/src/ai/usage-view.ts` (new)
- **Dependencies:** COL-1200, COL-107
- **Acceptance:**
  - [ ] Counts right.
  - [ ] No text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] COL-107 says what is stored; no usage view.
- **Arabic and RTL:** The table order flips in RTL.

### COL-1205 AI queue across tabs

- **Parent / sub-features:** parent COL-1200, children COL-1205.1 to COL-1205.2
- **What it does:** Avoids double counting.
- **Rules and edge cases:**
  1. Two tabs of one member share one limit.
  2. A request started in one tab shows in the other.
  3. Closing a tab cancels its waiting requests, not running ones.
  4. Running requests finish and store their result only if accepted.
  5. A reload loses unaccepted results.
  6. A test asserts that tabs share one limit.
- **Data:** none.
- **API and events:** none.
- **UI:** a shared list.
- **Repo placement:** `packages/core/src/ai/queue-tabs.ts` (new)
- **Dependencies:** COL-1200
- **Acceptance:**
  - [ ] Shared limit.
  - [ ] Waiting cancelled on close.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No tab rule exists.
- **Arabic and RTL:** None.
