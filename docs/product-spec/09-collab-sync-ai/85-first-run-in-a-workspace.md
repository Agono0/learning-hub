# 09.85 First run in a shared workspace

Repo facts checked at commit 37105ab against COL-155 (onboarding a group) and COL-131 (default role). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. What a new member sees in their first minutes, without a tour that blocks work.

### COL-880 The first screen

- **Parent / sub-features:** parent COL-155, children COL-880.1 to COL-880.2
- **What it does:** States what a new member sees on joining.
- **Rules and edge cases:**
  1. The first screen shows the workspace name, the member's role in plain words and three actions: open a deck, open a page, invite someone if allowed.
  2. Actions the role cannot do are hidden, not greyed.
  3. No modal blocks the screen.
  4. The screen shows once and is reachable from help later.
  5. A member who joined by an invitation sees who invited them as text.
  6. A test asserts that no modal opens.
- **Data:** a seen flag per member and workspace.
- **API and events:** none.
- **UI:** a welcome card.
- **Repo placement:** `packages/core/src/firstrun/screen.ts` (new).
- **Dependencies:** COL-155, COL-131
- **Acceptance:**
  - [ ] Three actions.
  - [ ] No blocking modal.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No first run card exists.
- **Arabic and RTL:** The card is Arabic-ready.

### COL-881 Empty states

- **Parent / sub-features:** parent COL-880, children COL-881.1 to COL-881.2
- **What it does:** States empty views.
- **Rules and edge cases:**
  1. An empty deck list says how an editor can create a deck and tells a reader that none exist yet.
  2. An empty comment list says that nobody has commented.
  3. An empty members list for owners offers invitation.
  4. Empty states never show fake data.
  5. Each empty state has one action at most.
  6. A test asserts no fake data.
- **Data:** none.
- **API and events:** none.
- **UI:** empty state components.
- **Repo placement:** `packages/core/src/firstrun/empty-states.ts` (new).
- **Dependencies:** COL-880
- **Acceptance:**
  - [ ] No fake data.
  - [ ] One action.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No empty state rules exist.
- **Arabic and RTL:** Text and illustration mirror in RTL.

### COL-882 A sample deck

- **Parent / sub-features:** parent COL-880, children COL-882.1 to COL-882.2
- **What it does:** States an optional example for editors.
- **Rules and edge cases:**
  1. A new owner can add a sample deck of 5 cards written by us, with one action.
  2. The sample is plain content in the repo, in English and Arabic.
  3. The sample is a normal deck that can be deleted.
  4. It is never added without the action.
  5. It carries no ratings, flags or goals.
  6. A test asserts that it is never added by default.
- **Data:** none.
- **API and events:** none.
- **UI:** an add sample action.
- **Repo placement:** `packages/core/src/firstrun/sample-deck.ts` (new).
- **Dependencies:** COL-880
- **Acceptance:**
  - [ ] Opt-in only.
  - [ ] Normal deck.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sample deck exists.
- **Arabic and RTL:** The sample exists in both languages.

### COL-883 Hints

- **Parent / sub-features:** parent COL-880, children COL-883.1 to COL-883.2
- **What it does:** States small in-place hints.
- **Rules and edge cases:**
  1. A hint is a one-line note shown next to a feature the first time it is available to the member.
  2. At most one hint shows per screen.
  3. A hint is dismissed with one tap and never returns.
  4. Hints never appear during a live session.
  5. All hints can be switched off at once.
  6. A test asserts one hint per screen.
- **Data:** a dismissed list per member.
- **API and events:** none.
- **UI:** hint chips.
- **Repo placement:** `packages/core/src/firstrun/hints.ts` (new).
- **Dependencies:** COL-880, COL-203
- **Acceptance:**
  - [ ] One per screen.
  - [ ] Never in a session.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No hints exist.
- **Arabic and RTL:** Hints are Arabic-ready and sit on the start side.

### COL-884 Joining mid-activity

- **Parent / sub-features:** parent COL-880, children COL-884.1 to COL-884.2
- **What it does:** States what a member joining a busy workspace sees.
- **Rules and edge cases:**
  1. Past comments and announcements show per the history rule of the workspace (HIS-146).
  2. Past digests are not delivered to the new member.
  3. Open polls and sessions show if the role allows (COL-530, COL-540).
  4. The member is not mentioned in older threads.
  5. Notification defaults follow the workspace defaults (COL-131).
  6. A test asserts that no old digests are sent.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/firstrun/join-mid.ts` (new).
- **Dependencies:** COL-880, HIS-146
- **Acceptance:**
  - [ ] No old digests.
  - [ ] History rule honored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No mid join rule exists.
- **Arabic and RTL:** None.

### COL-885 Leaving and returning

- **Parent / sub-features:** parent COL-880, children COL-885.1 to COL-885.2
- **What it does:** States what a returning member sees.
- **Rules and edge cases:**
  1. A returning member within 30 days sees the first run card as already seen (proposal).
  2. After 30 days the card shows again once.
  3. Hints stay dismissed.
  4. The role is the one granted at return, not the old one.
  5. Old private study state is restored if it is still retained (HIS-430 rules).
  6. A test asserts the 30-day window.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/firstrun/return.ts` (new).
- **Dependencies:** COL-880, HIS-430
- **Acceptance:**
  - [ ] 30 days.
  - [ ] New role applies.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No return rule exists.
- **Arabic and RTL:** None.

### COL-886 Measuring first run without tracking people

- **Parent / sub-features:** parent COL-880, children COL-886.1 to COL-886.2
- **What it does:** States how success is judged.
- **Rules and edge cases:**
  1. Success is judged from local counts such as how many first run cards reached an action, kept as totals per workspace without member ids.
  2. No third-party analytics are used.
  3. Totals are visible to owners only.
  4. Totals reset monthly.
  5. An owner can turn counts off.
  6. A test asserts that no member id is stored.
- **Data:** monthly totals.
- **API and events:** none.
- **UI:** a totals line for owners.
- **Repo placement:** `packages/core/src/firstrun/metrics.ts` (new).
- **Dependencies:** COL-880, COL-295
- **Acceptance:**
  - [ ] No member ids.
  - [ ] Owners can switch off.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No first run totals exist.
- **Arabic and RTL:** Numbers use Western digits.
