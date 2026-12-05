# 09.102 Follow mode in shared pages

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing) and apps/worker/src/validation.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Follow state is live and never stored.

### COL-1050 Follow mode

- **Parent / sub-features:** parent COL-010, children COL-1050.1 to COL-1050.2
- **What it does:** A member follows another member's scroll position in a shared page.
- **Rules and edge cases:**
  1. Follow shows the followed member's top visible block in the follower's view.
  2. A follower can follow one member at a time.
  3. Scrolling by hand ends follow.
  4. A member can refuse to be followed in settings.
  5. Position is sent at most 2 times per second (proposal).
  6. A test asserts that manual scroll ends follow.
- **Data:** none; live state only.
- **API and events:** presence message `view_position`.
- **UI:** a follow button on the avatar.
- **Repo placement:** `packages/core/src/presence/follow.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Follow works.
  - [ ] Manual scroll ends it.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No follow mode exists.
- **Arabic and RTL:** Scroll axis and block order follow the page direction.

### COL-1051 Follow permissions

- **Parent / sub-features:** parent COL-1050, children COL-1051.1 to COL-1051.2
- **What it does:** States who can be followed.
- **Rules and edge cases:**
  1. Only members with page access can follow or be followed.
  2. The followed member sees a small count of followers, not names.
  3. A page owner can turn follow off for the page.
  4. Young members can follow only a teacher.
  5. A refusal is not shown to the asker as a reason.
  6. A test asserts that young members can follow only teachers.
- **Data:** page flag; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/:id` field `follow_enabled`.
- **UI:** a count badge.
- **Repo placement:** `packages/core/src/presence/follow-policy.ts` (new)
- **Dependencies:** COL-1050
- **Acceptance:**
  - [ ] Roles enforced.
  - [ ] Count only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No follow policy exists.
- **Arabic and RTL:** Badge label is translated.

### COL-1052 Follow and different layouts

- **Parent / sub-features:** parent COL-1050, children COL-1052.1 to COL-1052.2
- **What it does:** Handles devices with different screens.
- **Rules and edge cases:**
  1. The follower is placed on the same block, not the same pixel.
  2. A block missing on the follower's device shows the next one.
  3. Collapsed sections in the follower's view stay collapsed.
  4. A follow target in a collapsed section shows a jump hint.
  5. Hint is not auto expanded.
  6. A test asserts that collapsed state is kept.
- **Data:** none.
- **API and events:** none.
- **UI:** a jump hint.
- **Repo placement:** `packages/core/src/presence/follow-layout.ts` (new)
- **Dependencies:** COL-1050
- **Acceptance:**
  - [ ] Block anchor used.
  - [ ] Collapsed kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No layout rule exists.
- **Arabic and RTL:** None.

### COL-1053 Follow on reconnect

- **Parent / sub-features:** parent COL-1050, children COL-1053.1 to COL-1053.2
- **What it does:** States what happens after a drop.
- **Rules and edge cases:**
  1. Follow resumes if the followed member returns within 30 seconds (proposal).
  2. After 30 seconds follow ends with a short note.
  3. The follower's own position is kept.
  4. A followed member on a new device keeps followers.
  5. Follow never survives a page close.
  6. A test asserts the 30 second rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a short note.
- **Repo placement:** `packages/core/src/presence/follow-resume.ts` (new)
- **Dependencies:** COL-1050
- **Acceptance:**
  - [ ] Resume in window.
  - [ ] Ends after.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No resume rule exists.
- **Arabic and RTL:** Note text is translated.

### COL-1054 Presenter mode

- **Parent / sub-features:** parent COL-1050, children COL-1054.1 to COL-1054.2
- **What it does:** A host asks everyone to follow them.
- **Rules and edge cases:**
  1. Presenter mode is started by a host or teacher.
  2. Participants follow by default and can leave.
  3. Leaving does not stop presenter mode for others.
  4. The host sees how many follow.
  5. Only one presenter per page.
  6. A test asserts one presenter per page.
- **Data:** none.
- **API and events:** presence message `presenter_start`.
- **UI:** a presenter banner.
- **Repo placement:** `packages/core/src/presence/presenter.ts` (new)
- **Dependencies:** COL-1050
- **Acceptance:**
  - [ ] One presenter.
  - [ ] Leave works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No presenter mode exists.
- **Arabic and RTL:** Banner text is translated.

### COL-1055 Follow rate and cost

- **Parent / sub-features:** parent COL-1050, children COL-1055.1 to COL-1055.2
- **What it does:** Bounds traffic.
- **Rules and edge cases:**
  1. Position updates are dropped when unchanged.
  2. A page with more than 50 viewers stops follower updates beyond the first 50, the room limit in apps/worker/src/validation.ts.
  3. Updates are tiny: block id and offset only.
  4. Updates are never stored.
  5. Updates stop when the tab is hidden.
  6. A test asserts that hidden tabs send nothing.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/presence/follow-rate.ts` (new)
- **Dependencies:** COL-1050
- **Acceptance:**
  - [ ] Unchanged dropped.
  - [ ] Hidden silent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ROOM_MAX_PARTICIPANTS exists; no follow cost rule.
- **Arabic and RTL:** None.
