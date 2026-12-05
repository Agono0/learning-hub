# 09.123 Badges and push for collab

Repo facts checked at commit 37105ab against apps/web/public/sw.js (push handler at line 111). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Reactions never count toward the badge.

### COL-1260 App badge for collab events

- **Parent / sub-features:** parent COL-010, children COL-1260.1 to COL-1260.2
- **What it does:** Shows a count of things that need attention on the app icon.
- **Rules and edge cases:**
  1. The badge counts unread mentions, replies and access requests.
  2. It never counts reactions or status changes.
  3. The count caps at 99.
  4. Opening the item lowers the count.
  5. The badge is per device and recomputed on start.
  6. A test asserts that reactions are not counted.
- **Data:** none.
- **API and events:** none.
- **UI:** an icon badge.
- **Repo placement:** `apps/web/src/notify/badge.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Counts right.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] apps/web/public/sw.js has a push handler that sets a badge icon for reminder pushes; no icon badge count for collab events exists.
- **Arabic and RTL:** Digits follow the locale.

### COL-1261 Push for mentions

- **Parent / sub-features:** parent COL-1260, children COL-1261.1 to COL-1261.2
- **What it does:** Sends a push for a mention.
- **Rules and edge cases:**
  1. A push is sent only to members who turned push on.
  2. The text holds the author name and the first 80 characters.
  3. Text of private pages is not placed in push for members with a privacy setting on.
  4. An active member gets no push.
  5. Pushes for one page batch within 30 seconds (proposal).
  6. A test asserts that active members get no push.
- **Data:** push subscription rows; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a push setting.
- **Repo placement:** `apps/worker/src/push.ts` (new)
- **Dependencies:** COL-1260, COL-1162
- **Acceptance:**
  - [ ] Rules apply.
  - [ ] Batching holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] apps/web/public/sw.js receives pushes from the reminder engine; no collab mention push is sent.
- **Arabic and RTL:** Text takes the message direction.

### COL-1262 Push permission flow

- **Parent / sub-features:** parent COL-1260, children COL-1262.1 to COL-1262.2
- **What it does:** Asks for permission at a good time.
- **Rules and edge cases:**
  1. The ask appears after the member's first mention, not on first run.
  2. It explains what will be sent.
  3. A refusal is remembered for 30 days (proposal).
  4. The setting page can re-ask.
  5. Young members' ask goes to the teacher setting first.
  6. A test asserts that first run shows no ask.
- **Data:** none.
- **API and events:** none.
- **UI:** a pre ask card.
- **Repo placement:** `apps/web/src/notify/push-ask.ts` (new)
- **Dependencies:** COL-1260
- **Acceptance:**
  - [ ] Timing right.
  - [ ] Refusal remembered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No push ask exists.
- **Arabic and RTL:** Card text is translated.

### COL-1263 Push token hygiene

- **Parent / sub-features:** parent COL-1260, children COL-1263.1 to COL-1263.2
- **What it does:** Keeps subscriptions clean.
- **Rules and edge cases:**
  1. A subscription is removed after a 410 response.
  2. A member has at most 10 subscriptions (proposal).
  3. Oldest are dropped first.
  4. Sign out removes the device subscription.
  5. Subscriptions hold no page data.
  6. A test asserts that a 410 removes the subscription.
- **Data:** subscription rows; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/push-cleanup.ts` (new)
- **Dependencies:** COL-1260
- **Acceptance:**
  - [ ] Cleanup runs.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cleanup exists.
- **Arabic and RTL:** None.

### COL-1264 Badge and push sync

- **Parent / sub-features:** parent COL-1260, children COL-1264.1 to COL-1264.2
- **What it does:** Keeps counts the same across devices.
- **Rules and edge cases:**
  1. Read state syncs through HIS-810.
  2. A push for an item already read elsewhere is withheld.
  3. A late sync can leave a stale badge for up to 1 minute.
  4. Start recomputes the badge.
  5. Clearing all sets the badge to zero on all devices.
  6. A test asserts that a read item is withheld.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/notify/badge-sync.ts` (new)
- **Dependencies:** COL-1260, HIS-810
- **Acceptance:**
  - [ ] Withheld when read.
  - [ ] Recompute at start.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No badge sync exists.
- **Arabic and RTL:** None.

### COL-1265 Push content safety

- **Parent / sub-features:** parent COL-1260, children COL-1265.1 to COL-1265.2
- **What it does:** Keeps pushes safe on lock screens.
- **Rules and edge cases:**
  1. A privacy setting hides text and shows only New mention.
  2. The default for young members is hidden text.
  3. Pushes never hold file names.
  4. Pushes never hold names of private notes.
  5. The title is the workspace name.
  6. A test asserts that file names are never in pushes.
- **Data:** none.
- **API and events:** none.
- **UI:** a privacy setting.
- **Repo placement:** `apps/worker/src/push-content.ts` (new)
- **Dependencies:** COL-1260
- **Acceptance:**
  - [ ] Hidden text works.
  - [ ] No file names.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No push content rule exists.
- **Arabic and RTL:** Text takes the member language.
