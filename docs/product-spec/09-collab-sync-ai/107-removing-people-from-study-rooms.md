# 09.107 Removing people from study rooms

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Block state is live; logs and bans are stored.

### COL-1100 Remove a participant

- **Parent / sub-features:** parent COL-010, children COL-1100.1 to COL-1100.2
- **What it does:** A host removes a person from a room.
- **Rules and edge cases:**
  1. Only hosts and teachers can remove.
  2. A removed person is disconnected at once.
  3. They get a plain message with no reason shown to others.
  4. The host cannot remove themselves; they leave instead.
  5. A removal is logged with actor and time.
  6. A test asserts that the host cannot remove themselves.
- **Data:** log rows; new migration, number assigned at implementation.
- **API and events:** room message `participant_remove`.
- **UI:** a remove action.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Disconnect works.
  - [ ] Log written.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No removal exists.
- **Arabic and RTL:** Names keep their direction.

### COL-1101 Block rejoin

- **Parent / sub-features:** parent COL-1100, children COL-1101.1 to COL-1101.2
- **What it does:** Stops a removed person from returning.
- **Rules and edge cases:**
  1. Block lasts until the room ends by default.
  2. A host can set it for 1 hour or the room's life.
  3. The block uses the member id, not the device.
  4. A blocked invite token is refused.
  5. A host can lift the block.
  6. A test asserts that the member id is used.
- **Data:** none; live state only.
- **API and events:** error code `participant_blocked`.
- **UI:** a block choice.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1100
- **Acceptance:**
  - [ ] Rejoin refused.
  - [ ] Lift works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No block exists.
- **Arabic and RTL:** Error text is translated.

### COL-1102 Mute a participant

- **Parent / sub-features:** parent COL-1100, children COL-1102.1 to COL-1102.2
- **What it does:** Silences chat from one person.
- **Rules and edge cases:**
  1. A host can mute for 1, 5 or 15 minutes (proposal).
  2. A muted person can read but not send.
  3. The muted person sees a plain notice.
  4. Mute ends when the time ends or the host lifts it.
  5. Mute resets when the person leaves.
  6. A test asserts that muted people cannot send.
- **Data:** none.
- **API and events:** room message `participant_mute`.
- **UI:** a mute menu.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1100
- **Acceptance:**
  - [ ] Send refused.
  - [ ] Timer ends mute.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No mute exists.
- **Arabic and RTL:** Notice text is translated.

### COL-1103 Report from a room

- **Parent / sub-features:** parent COL-1100, children COL-1103.1 to COL-1103.2
- **What it does:** Lets a participant report another.
- **Rules and edge cases:**
  1. Any participant can report with a short reason from a list.
  2. A report holds the last 20 messages of context (proposal).
  3. The reported person is not told who reported.
  4. A teacher or owner sees reports for the room.
  5. A report does not remove anyone by itself.
  6. A test asserts that the reporter is not shown.
- **Data:** report rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/rooms/:id/reports`.
- **UI:** a report dialog.
- **Repo placement:** `packages/core/src/rooms/report.ts` (new)
- **Dependencies:** COL-1100
- **Acceptance:**
  - [ ] Context stored.
  - [ ] Reporter hidden.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No room report exists.
- **Arabic and RTL:** Reason labels are translated.

### COL-1104 Removal by an owner after the fact

- **Parent / sub-features:** parent COL-1100, children COL-1104.1 to COL-1104.2
- **What it does:** Lets an owner act on a report later.
- **Rules and edge cases:**
  1. An owner can ban a member from future rooms of a workspace.
  2. A ban can be lifted.
  3. A ban hides the member from room invites.
  4. The member sees a plain notice on joining.
  5. Each ban and lift is logged.
  6. A test asserts that a ban is logged.
- **Data:** ban rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/bans`.
- **UI:** a bans list.
- **Repo placement:** `packages/core/src/rooms/bans.ts` (new)
- **Dependencies:** COL-1100
- **Acceptance:**
  - [ ] Ban works.
  - [ ] Lift works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No ban exists.
- **Arabic and RTL:** Names keep their direction.

### COL-1105 Removal and young mode

- **Parent / sub-features:** parent COL-1100, children COL-1105.1 to COL-1105.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. A teacher can remove any young member.
  2. Young members cannot remove anyone.
  3. Reports from young members go to the teacher first.
  4. Reports about teachers go to the workspace owner.
  5. A removal is never silent to the teacher's log.
  6. A test asserts that young members cannot remove.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/rooms/young-moderation.ts` (new)
- **Dependencies:** COL-1100
- **Acceptance:**
  - [ ] Roles enforced.
  - [ ] Routing right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young removal rule exists.
- **Arabic and RTL:** None.
