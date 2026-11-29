# 09.109 Idle and away status

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Status is live and never stored.

### COL-1120 Idle and away status

- **Parent / sub-features:** parent COL-010, children COL-1120.1 to COL-1120.2
- **What it does:** Shows whether an active member is likely at the screen.
- **Rules and edge cases:**
  1. A member is active when they used the page in the last 2 minutes (proposal).
  2. After 2 minutes without input they show as idle.
  3. After 10 minutes they show as away (proposal).
  4. A hidden tab shows as away at once.
  5. Input returns the member to active within 2 seconds.
  6. A test asserts that a hidden tab shows as away.
- **Data:** none; live state only.
- **API and events:** presence message `status`.
- **UI:** a status dot.
- **Repo placement:** `packages/core/src/presence/status.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Thresholds hold.
  - [ ] Hidden is away.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Participants carry a status of studying, break or idle set at join (COL-1333); no automatic idle or away detection exists.
- **Arabic and RTL:** The dot sits at the logical start of the name.

### COL-1121 Status privacy

- **Parent / sub-features:** parent COL-1120, children COL-1121.1 to COL-1121.2
- **What it does:** Lets a member hide their status.
- **Rules and edge cases:**
  1. A member can show only online or nothing.
  2. Hiding sends no status updates.
  3. Hiding applies to all pages in the workspace.
  4. Young members' status shows only to teachers.
  5. A page owner cannot force status visible.
  6. A test asserts that hidden members send no updates.
- **Data:** setting; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a privacy setting.
- **Repo placement:** `packages/core/src/presence/status-privacy.ts` (new)
- **Dependencies:** COL-1120
- **Acceptance:**
  - [ ] Hidden sends nothing.
  - [ ] Young rule holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No status privacy exists.
- **Arabic and RTL:** Setting label is translated.

### COL-1122 Status update rate

- **Parent / sub-features:** parent COL-1120, children COL-1122.1 to COL-1122.2
- **What it does:** Bounds traffic.
- **Rules and edge cases:**
  1. Changes send only on state change, not on a timer.
  2. A flapping member sends at most 1 change per 5 seconds (proposal).
  3. Updates carry the member id and a state byte.
  4. Updates are never stored.
  5. Pages with over 50 members drop idle updates beyond the first 50.
  6. A test asserts the 1 per 5 seconds rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/presence/status-rate.ts` (new)
- **Dependencies:** COL-1120
- **Acceptance:**
  - [ ] Rate holds.
  - [ ] No storage.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No status rate rule exists.
- **Arabic and RTL:** None.

### COL-1123 Status after reconnect

- **Parent / sub-features:** parent COL-1120, children COL-1123.1 to COL-1123.2
- **What it does:** Handles drops.
- **Rules and edge cases:**
  1. A dropped connection shows the member as offline after 30 seconds (proposal).
  2. Within 30 seconds the last status is kept.
  3. A returning member is active until input says otherwise.
  4. Two tabs of a member show the most active state.
  5. A closed last tab shows offline at once.
  6. A test asserts the most active tab rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/presence/status-reconnect.ts` (new)
- **Dependencies:** COL-1120
- **Acceptance:**
  - [ ] Window holds.
  - [ ] Most active wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No reconnect rule exists.
- **Arabic and RTL:** None.

### COL-1124 Away and notifications

- **Parent / sub-features:** parent COL-1120, children COL-1124.1 to COL-1124.2
- **What it does:** Links status to notices.
- **Rules and edge cases:**
  1. An away member gets mention notices as push or email per their settings.
  2. An active member gets in app notices only.
  3. The switch uses the member's own status.
  4. A notice is not repeated when the status changes.
  5. Quiet hours still apply.
  6. A test asserts that active members get in app notices only.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/presence/status-notify.ts` (new)
- **Dependencies:** COL-1120
- **Acceptance:**
  - [ ] Routing right.
  - [ ] No repeat.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No status routing exists.
- **Arabic and RTL:** None.

### COL-1125 Status accessibility

- **Parent / sub-features:** parent COL-1120, children COL-1125.1 to COL-1125.2
- **What it does:** Makes status readable to all.
- **Rules and edge cases:**
  1. Status has a text label, not only color.
  2. Screen readers hear changes at most once per 30 seconds (proposal).
  3. The label list is available as plain text.
  4. Reduced motion removes the dot pulse.
  5. The dot meets a 3 to 1 contrast ratio.
  6. A test asserts the announcement rate.
- **Data:** none.
- **API and events:** none.
- **UI:** labels.
- **Repo placement:** `packages/core/src/presence/status-a11y.ts` (new)
- **Dependencies:** COL-1120
- **Acceptance:**
  - [ ] Label present.
  - [ ] Rate holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No status accessibility exists.
- **Arabic and RTL:** Labels exist in Arabic.
