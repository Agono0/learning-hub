# 09.87 Workspaces with young members

Repo facts checked at commit 37105ab against COL-031 (roles and permission matrix), COL-032 (guest access) and COL-250 (moderation). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A workspace for a school class may include members who are minors. This is a set of product guard rails the owner can switch on. It makes no legal claim; legal wording is `[unverified]`.

### COL-900 A young members mode

- **Parent / sub-features:** parent COL-031, children COL-900.1 to COL-900.2
- **What it does:** An owner marks a workspace as including young members.
- **Rules and edge cases:**
  1. Only owners can switch the mode on or off.
  2. The mode is a flag with an adult supervisor named as an owner.
  3. Turning it on shows the changes it makes before confirm.
  4. The mode does not collect any birth date.
  5. The mode is shown to members in plain words.
  6. A test asserts that no birth date field exists.
- **Data:** a workspace flag; new migration, number assigned at implementation.
- **API and events:** `PUT /api/workspaces/:id/young-mode`.
- **UI:** a switch with a summary.
- **Repo placement:** `packages/core/src/young/mode.ts` (new).
- **Dependencies:** COL-031
- **Acceptance:**
  - [ ] Owner only.
  - [ ] No birth date.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young members mode exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### COL-901 What changes in the mode

- **Parent / sub-features:** parent COL-900, children COL-901.1 to COL-901.2
- **What it does:** States the changed defaults.
- **Rules and edge cases:**
  1. Direct messages between members are off.
  2. Guest access is off (COL-032).
  3. Public links to content are off.
  4. Member names in shared content show as first name only.
  5. Presence shows only inside shared pages.
  6. A test asserts the five defaults.
- **Data:** none.
- **API and events:** none.
- **UI:** a changed defaults list.
- **Repo placement:** `packages/core/src/young/defaults.ts` (new).
- **Dependencies:** COL-900, COL-032
- **Acceptance:**
  - [ ] Five defaults.
  - [ ] Owners can see the list.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young mode defaults exist.
- **Arabic and RTL:** First name rule respects name order in Arabic.

### COL-902 Supervisor tools

- **Parent / sub-features:** parent COL-900, children COL-902.1 to COL-902.2
- **What it does:** States what adult owners can do.
- **Rules and edge cases:**
  1. Owners can see reported items first (COL-250).
  2. Owners can remove any comment.
  3. Owners cannot read private study records.
  4. Owners can set a quiet window for notifications such as nights.
  5. Every owner action is recorded (HIS-220).
  6. A test asserts that private study records stay private.
- **Data:** none.
- **API and events:** none.
- **UI:** a supervisor panel.
- **Repo placement:** `packages/core/src/young/supervisor.ts` (new).
- **Dependencies:** COL-900, COL-250, HIS-220
- **Acceptance:**
  - [ ] Moderation tools.
  - [ ] Study records stay private.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No supervisor tools exist.
- **Arabic and RTL:** The panel is Arabic-ready.

### COL-903 Content and the assistant

- **Parent / sub-features:** parent COL-900, children COL-903.1 to COL-903.2
- **What it does:** States limits on generated content.
- **Rules and edge cases:**
  1. The assistant is off by default in the mode.
  2. When owners turn it on, content safety filtering applies to requests and answers (`filterContentSafety`).
  3. Saved answers need an editor review before members see them (COL-720).
  4. Free text from members to the assistant is not stored beyond the session.
  5. Owners can see counts of assistant use, not texts.
  6. A test asserts that texts are not stored.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/young/assistant.ts` (new).
- **Dependencies:** COL-900, COL-720
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Texts not stored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `filterContentSafety` exists in `packages/core/src/online/index.ts`; the mode does not use it.
- **Arabic and RTL:** None.

### COL-904 Invitations in the mode

- **Parent / sub-features:** parent COL-900, children COL-904.1 to COL-904.2
- **What it does:** States how members join.
- **Rules and edge cases:**
  1. Joining needs an owner-approved invitation, not a public link.
  2. Access requests are off (COL-770).
  3. The invitation shows the supervisor's name.
  4. Invitations expire in 7 days (proposal).
  5. A member cannot invite others.
  6. A test asserts that members cannot invite.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/young/invite.ts` (new).
- **Dependencies:** COL-900, COL-770
- **Acceptance:**
  - [ ] Owner approval.
  - [ ] No member invites.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young mode invitation rule exists.
- **Arabic and RTL:** None.

### COL-905 Leaving the mode

- **Parent / sub-features:** parent COL-900, children COL-905.1 to COL-905.2
- **What it does:** States turning it off.
- **Rules and edge cases:**
  1. Turning it off needs a confirm and lists what becomes allowed again.
  2. Settings changed by the mode are restored only if the owner chooses.
  3. Members are told once.
  4. The mode state is recorded (HIS-220).
  5. The change does not delete anything.
  6. A test asserts that nothing is deleted.
- **Data:** none.
- **API and events:** none.
- **UI:** a confirm.
- **Repo placement:** `packages/core/src/young/leave.ts` (new).
- **Dependencies:** COL-900, HIS-220
- **Acceptance:**
  - [ ] Confirm lists changes.
  - [ ] Nothing is deleted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No leaving rule exists.
- **Arabic and RTL:** The confirm is Arabic-ready.
