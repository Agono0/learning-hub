# 09.113 Snooze notifications

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Quiet hours always win over snooze.

### COL-1160 Snooze a notification

- **Parent / sub-features:** parent COL-010, children COL-1160.1 to COL-1160.2
- **What it does:** Delays a notice until a later time.
- **Rules and edge cases:**
  1. Snooze choices are 1 hour, until tonight, until tomorrow and a custom time.
  2. Tonight is 18:00 and tomorrow is 08:00 local time (proposal).
  3. A snoozed notice returns once at the chosen time.
  4. At most 50 snoozed notices per member (proposal).
  5. A snoozed notice that became obsolete is dropped.
  6. A test asserts that obsolete notices are dropped.
- **Data:** snooze rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/notifications/:id/snooze`.
- **UI:** a snooze menu.
- **Repo placement:** `packages/core/src/notify/snooze.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Returns once.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snooze exists.
- **Arabic and RTL:** Times use the locale.

### COL-1161 Snooze a page

- **Parent / sub-features:** parent COL-1160, children COL-1161.1 to COL-1161.2
- **What it does:** Silences a page for a time.
- **Rules and edge cases:**
  1. A page can be snoozed for 1 hour, 1 day or 1 week.
  2. Mentions still notify during page snooze.
  3. Replies to the member's comments still notify.
  4. Snooze ends on its own.
  5. A snoozed page shows a small moon icon.
  6. A test asserts that mentions still notify.
- **Data:** page snooze rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/pages/:id/snooze`.
- **UI:** a moon icon.
- **Repo placement:** `packages/core/src/notify/page-snooze.ts` (new)
- **Dependencies:** COL-1160
- **Acceptance:**
  - [ ] Mentions pass.
  - [ ] Ends on time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No page snooze exists.
- **Arabic and RTL:** Icon has a translated label.

### COL-1162 Snooze and quiet hours

- **Parent / sub-features:** parent COL-1160, children COL-1162.1 to COL-1162.2
- **What it does:** Orders the two rules.
- **Rules and edge cases:**
  1. Quiet hours hold notices; snooze delays them further.
  2. A snooze that ends inside quiet hours waits for the end of them.
  3. Urgent teacher notices ignore snooze but not quiet hours.
  4. The order is checked at send time.
  5. The member can see why a notice is late.
  6. A test asserts that a snooze ending in quiet hours waits.
- **Data:** none.
- **API and events:** none.
- **UI:** a reason line.
- **Repo placement:** `packages/core/src/notify/order.ts` (new)
- **Dependencies:** COL-1160
- **Acceptance:**
  - [ ] Order right.
  - [ ] Reason shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No ordering exists.
- **Arabic and RTL:** Reason text is translated.

### COL-1163 Snooze across devices

- **Parent / sub-features:** parent COL-1160, children COL-1163.1 to COL-1163.2
- **What it does:** States how snooze syncs.
- **Rules and edge cases:**
  1. A snooze applies on all the member's devices.
  2. The returning notice shows on the most active device only.
  3. Offline devices apply the snooze on reconnect.
  4. A device that missed the time shows the notice on reconnect.
  5. Cancelling a snooze on one device cancels it on all.
  6. A test asserts one notice on the most active device.
- **Data:** none.
- **API and events:** snooze ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/notify/snooze-sync.ts` (new)
- **Dependencies:** COL-1160
- **Acceptance:**
  - [ ] One notice.
  - [ ] Cancel syncs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snooze sync exists.
- **Arabic and RTL:** None.

### COL-1164 Snooze list

- **Parent / sub-features:** parent COL-1160, children COL-1164.1 to COL-1164.2
- **What it does:** Lets a member review snoozes.
- **Rules and edge cases:**
  1. The list shows notices and pages snoozed with end times.
  2. A member can wake any item now.
  3. Ended snoozes leave the list.
  4. The list is sorted by end time.
  5. It is empty with a plain note when nothing is snoozed.
  6. A test asserts the sort order.
- **Data:** none.
- **API and events:** `GET /api/me/snoozes`.
- **UI:** a snooze list.
- **Repo placement:** `packages/core/src/notify/snooze-list.ts` (new)
- **Dependencies:** COL-1160
- **Acceptance:**
  - [ ] Sorted.
  - [ ] Wake works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No list exists.
- **Arabic and RTL:** Order flips in RTL.

### COL-1165 Snooze and young mode

- **Parent / sub-features:** parent COL-1160, children COL-1165.1 to COL-1165.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. Young members can snooze for at most 1 day.
  2. Teacher notices cannot be snoozed past their due time.
  3. Parent linked notices cannot be snoozed.
  4. A refused snooze shows a plain reason.
  5. The limits are per role, not per member.
  6. A test asserts the 1 day cap.
- **Data:** none.
- **API and events:** error code `snooze_not_allowed`.
- **UI:** a reason note.
- **Repo placement:** `packages/core/src/notify/snooze-young.ts` (new)
- **Dependencies:** COL-1160
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Reason shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young snooze rule exists.
- **Arabic and RTL:** Reason text is translated.
