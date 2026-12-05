# 09.82 Live rooms on weak devices

Repo facts checked at commit 37105ab against `apps/worker/src/study-room.ts`, `apps/worker/src/validation.ts` (`ROOM_MAX_PARTICIPANTS=50`) and COL-203 (reduced motion). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A live room should stay usable on a low-power phone or a slow link.

### COL-850 Light mode for a room

- **Parent / sub-features:** parent COL-080, children COL-850.1 to COL-850.2
- **What it does:** A room view that sends and draws less.
- **Rules and edge cases:**
  1. Light mode turns on by member choice or when the device reports a low-power state.
  2. In light mode presence updates arrive at most once every 10 seconds (proposal).
  3. Typing marks and cursor positions are not shown.
  4. Chat and timer still work in full.
  5. The member can turn light mode off.
  6. A test asserts the update interval.
- **Data:** a local preference.
- **API and events:** none.
- **UI:** a light mode toggle and a mark.
- **Repo placement:** `packages/core/src/rooms/light-mode.ts` (new).
- **Dependencies:** COL-080
- **Acceptance:**
  - [ ] Presence is throttled.
  - [ ] Chat is unchanged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No light mode exists; COL-203 covers motion only.
- **Arabic and RTL:** The mark is direction neutral.

### COL-851 Large rooms

- **Parent / sub-features:** parent COL-850, children COL-851.1 to COL-851.2
- **What it does:** States how a 50-person room is shown.
- **Rules and edge cases:**
  1. Above 20 participants the list shows names for the speaker, host and the member's pairs only, plus a count.
  2. The full list opens on demand and pages at 25 (proposal).
  3. The capacity is the existing 50 (`ROOM_MAX_PARTICIPANTS`).
  4. Joining a full room is refused (COL-082).
  5. Scrolling a long list never blocks chat.
  6. A test asserts the 20-name threshold.
- **Data:** none.
- **API and events:** none.
- **UI:** a collapsed list.
- **Repo placement:** `packages/core/src/rooms/large-room.ts` (new).
- **Dependencies:** COL-850, COL-082
- **Acceptance:**
  - [ ] Threshold holds.
  - [ ] Cap is unchanged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `ROOM_MAX_PARTICIPANTS=50` exists in `apps/worker/src/validation.ts`; the collapsed list does not.
- **Arabic and RTL:** Names sort by locale.

### COL-852 Slow links

- **Parent / sub-features:** parent COL-850, children COL-852.1 to COL-852.2
- **What it does:** States behavior on poor connections.
- **Rules and edge cases:**
  1. Chat messages show a sending, sent or failed state.
  2. A failed message can be retried once with a tap.
  3. Messages over 4,096 characters are refused before send (`WS_MAX_MESSAGE_CHARS`).
  4. The client holds at most 50 unsent messages (proposal) and then blocks new ones with a note.
  5. Duplicate sends are dropped by message id.
  6. A test asserts the unsent cap.
- **Data:** none.
- **API and events:** none.
- **UI:** message states.
- **Repo placement:** `packages/core/src/rooms/slow-link.ts` (new).
- **Dependencies:** COL-850, COL-710
- **Acceptance:**
  - [ ] Three states.
  - [ ] Unsent cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `WS_MAX_MESSAGE_CHARS=4096` exists in `apps/worker/src/validation.ts`; the client states do not.
- **Arabic and RTL:** Numbers use Western digits.

### COL-853 Background and return

- **Parent / sub-features:** parent COL-850, children COL-853.1 to COL-853.2
- **What it does:** States what happens when the app goes to the background.
- **Rules and edge cases:**
  1. After 60 seconds in the background the member shows as away (proposal).
  2. After 5 minutes the connection closes and the member leaves quietly.
  3. Returning within the grace time restores the view (COL-086).
  4. A shared timer continues for everyone (COL-084).
  5. Notices missed meanwhile arrive as one summary.
  6. A test asserts the away and close times.
- **Data:** none.
- **API and events:** none.
- **UI:** an away mark.
- **Repo placement:** `packages/core/src/rooms/background.ts` (new).
- **Dependencies:** COL-850, COL-086, COL-084
- **Acceptance:**
  - [ ] Away at 60 s.
  - [ ] Close at 5 min.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No background rule exists.
- **Arabic and RTL:** The mark is direction neutral.

### COL-854 Battery and wake-ups

- **Parent / sub-features:** parent COL-850, children COL-854.1 to COL-854.2
- **What it does:** States limits on activity.
- **Rules and edge cases:**
  1. The room never keeps the screen awake unless the member chooses it.
  2. No polling loop runs faster than every 5 seconds in light mode (proposal).
  3. Reduced motion also reduces room animations (COL-203).
  4. The member sees a hint when light mode could help after 3 failed sends.
  5. The hint appears once per session.
  6. A test asserts that the hint shows once.
- **Data:** none.
- **API and events:** none.
- **UI:** a hint.
- **Repo placement:** `packages/core/src/rooms/battery.ts` (new).
- **Dependencies:** COL-850, COL-203
- **Acceptance:**
  - [ ] No forced wake.
  - [ ] Hint once.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No battery rule exists.
- **Arabic and RTL:** The hint is Arabic-ready.

### COL-855 Testing on weak devices

- **Parent / sub-features:** parent COL-850, children COL-855.1 to COL-855.2
- **What it does:** States the checks.
- **Rules and edge cases:**
  1. The test plan includes a throttled network profile and a 4x CPU slowdown.
  2. Room join to first presence must complete within 5 seconds on the slow profile (proposal).
  3. A 50-participant simulated room must not drop chat messages.
  4. The checks run in the existing test setup, with no paid service.
  5. Failures list the profile and step.
  6. A test asserts that the checks exist in the plan.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/rooms/weak-device.test.ts` (new).
- **Dependencies:** COL-850
- **Acceptance:**
  - [ ] Profiles are listed.
  - [ ] Join time is checked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No weak device checks exist.
- **Arabic and RTL:** None.
