# 09.57 Shared study goals

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks, notes), COL-162 (assigning study to a member), COL-164 (group study session), HIS-470 (session record), HIS-471 (who sees a session record). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A group sets a goal such as "finish this deck by Friday". Progress belongs to each member, the goal to the group. These entries state what the group sees and what stays personal.

### COL-600 A group goal

- **Parent / sub-features:** parent COL-162, children COL-600.1 to COL-600.3
- **What it does:** Defines a goal on a deck with a target and a date.
- **Rules and edge cases:**
  1. A goal holds a deck, a target of cards reviewed or percent learned, an end date and a creator.
  2. Owners and editors can create goals; others cannot.
  3. A workspace holds at most 20 open goals (proposal).
  4. The end date must be in the future and within 1 year (proposal).
  5. A goal on a deck the creator cannot edit is refused.
  6. A test asserts the role rule and the date bounds.
- **Data:** goal rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/goals`; event `goal.created`.
- **UI:** a goals tab in the workspace.
- **Repo placement:** `packages/core/src/goals/model.ts` (new).
- **Dependencies:** COL-162, COL-164.
- **Acceptance:**
  - [ ] Goals hold five fields.
  - [ ] Only owners and editors create.
  - [ ] Caps hold.
  - [ ] Date bounds hold.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits are our proposals.
- **Baseline:** [ ] No goal object exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### COL-601 What the group sees of progress

- **Parent / sub-features:** parent COL-600, children COL-601.1 to COL-601.2
- **What it does:** States how progress is shown without exposing individuals.
- **Rules and edge cases:**
  1. The group sees one total: the share of members who reached the target.
  2. Individual progress is visible only to that member (HIS-471).
  3. A member can choose to share their own progress with the group; it shows as a name and a percent.
  4. Owners see totals and counts, never individual answers.
  5. A group of fewer than 3 members shows no percent, only whether the goal is met, to avoid revealing one person.
  6. A test asserts the small-group rule and the opt-in share.
- **Data:** none.
- **API and events:** read paths filter by viewer; no new event.
- **UI:** a progress bar for the total and an opt-in share toggle.
- **Repo placement:** `packages/core/src/goals/progress.ts` (new).
- **Dependencies:** COL-600, HIS-471.
- **Acceptance:**
  - [ ] The group sees a total only.
  - [ ] Individuals stay private by default.
  - [ ] Opt-in shows name and percent.
  - [ ] Small groups show met or not met.
- **Test plan:** unit tests per rule; a small-group test.
- **Sources:** none external; the 3-member threshold is our proposal.
- **Baseline:** [ ] No progress sharing exists.
- **Arabic and RTL:** Percent uses Western digits; the bar fills from the start side.

### COL-602 A member who joins mid-goal

- **Parent / sub-features:** parent COL-600, children COL-602.1 to COL-602.2
- **What it does:** States how a new or leaving member counts.
- **Rules and edge cases:**
  1. A member who joins after the goal started counts from their join date, with a target scaled to the days left (proposal).
  2. A member who leaves is removed from the total and the total is recomputed.
  3. A member with no study in the period counts as not reached, not as excluded.
  4. A member on pause or vacation can opt out of one goal, which removes them from its total.
  5. Opt-out is private; the group sees only the count of members in the total.
  6. A test asserts the scaling and the private opt-out.
- **Data:** none.
- **API and events:** none.
- **UI:** an opt-out action on the goal.
- **Repo placement:** `packages/core/src/goals/membership.ts` (new).
- **Dependencies:** COL-600, COL-601.
- **Acceptance:**
  - [ ] New members scale.
  - [ ] Leavers drop out.
  - [ ] Inactivity counts as not reached.
  - [ ] Opt-out is private.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No goal membership rule exists.
- **Arabic and RTL:** None.

### COL-603 When the deck changes under a goal

- **Parent / sub-features:** parent COL-600, children COL-603.1 to COL-603.2
- **What it does:** States how card changes affect a goal target.
- **Rules and edge cases:**
  1. A percent-learned target is computed on the current card set.
  2. A card added after the goal starts raises the denominator and the goal states the change.
  3. A card removed lowers it, and learned counts for it are dropped from totals.
  4. A target of cards reviewed does not change with the card set.
  5. Each recompute is recorded on the goal with the old and new denominator.
  6. A test asserts the recompute record.
- **Data:** none.
- **API and events:** none.
- **UI:** a note on the goal when the denominator changes.
- **Repo placement:** `packages/core/src/goals/deck-change.ts` (new).
- **Dependencies:** COL-600, HIS-500.
- **Acceptance:**
  - [ ] Percent targets recompute.
  - [ ] Review-count targets stay fixed.
  - [ ] Changes are stated and recorded.
  - [ ] Removed cards drop out of totals.
- **Test plan:** unit tests per target type.
- **Sources:** none external.
- **Baseline:** [ ] No goal recompute exists.
- **Arabic and RTL:** The note is Arabic-ready.

### COL-604 Reminders for a goal

- **Parent / sub-features:** parent COL-600, children COL-604.1 to COL-604.2
- **What it does:** States when members are nudged.
- **Rules and edge cases:**
  1. One reminder goes 2 days before the end date to members who have not reached the target (proposal).
  2. Quiet hours and mute apply (COL-092, COL-099).
  3. Members who opted out get none.
  4. The reminder shows the member's own number, not the group's.
  5. A met goal sends one message to the group and no reminders.
  6. A test asserts the single reminder and the own-number rule.
- **Data:** none.
- **API and events:** notification path; no new event.
- **UI:** none beyond the notification.
- **Repo placement:** `packages/core/src/goals/reminders.ts` (new).
- **Dependencies:** COL-600, COL-092, COL-099.
- **Acceptance:**
  - [ ] One reminder is sent.
  - [ ] Opt-outs get none.
  - [ ] Own numbers are shown.
  - [ ] Met goals stop reminders.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 2-day lead is our proposal.
- **Baseline:** [ ] No goal reminder exists.
- **Arabic and RTL:** Numbers use Western digits.

### COL-605 A goal ends

- **Parent / sub-features:** parent COL-600, children COL-605.1 to COL-605.2
- **What it does:** States what remains after the end date.
- **Rules and edge cases:**
  1. The goal closes at the end date in the creator's zone (COL-540).
  2. A closed goal shows the final total and cannot be extended; a new goal can be created from it.
  3. Opt-in shared progress stays visible only to the group for 30 days (proposal).
  4. After that only the final total remains.
  5. Deleting a goal removes shared progress and keeps personal study records untouched.
  6. A test asserts the closing zone and the 30-day rule.
- **Data:** none.
- **API and events:** event `goal.closed`.
- **UI:** a closed state and a create-from-goal action.
- **Repo placement:** `packages/core/src/goals/close.ts` (new).
- **Dependencies:** COL-600, COL-540.
- **Acceptance:**
  - [ ] Goals close at end date.
  - [ ] No extension exists.
  - [ ] Shared progress clears after 30 days.
  - [ ] Personal records are untouched.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 30-day window is our proposal.
- **Baseline:** [ ] No goal end exists.
- **Arabic and RTL:** Dates follow the calendar setting.
