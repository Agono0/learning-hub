# 09.64 Friendly challenges between members

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks) and `apps/worker/src/study-room.ts` (rooms). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Two or more members answer the same cards in a set window. Nothing is ranked publicly and nothing is paid.

### COL-670 Starting a challenge

- **Parent / sub-features:** parent COL-164, children COL-670.1 to COL-670.2
- **What it does:** A member invites others to answer the same cards.
- **Rules and edge cases:**
  1. A challenge names a deck, a card count of 5 to 50 and a window of 1 to 7 days (proposal).
  2. It invites 1 to 10 workspace members (proposal).
  3. The deck must be readable by every invitee.
  4. A member has at most 5 open challenges (proposal).
  5. Cards are chosen at random once and stored for everyone.
  6. A test asserts the card set is fixed at start.
- **Data:** challenge rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/challenges`; event `challenge.created`.
- **UI:** a challenge action on a deck.
- **Repo placement:** `packages/core/src/challenges/model.ts` (new).
- **Dependencies:** COL-164
- **Acceptance:**
  - [ ] Bounds hold.
  - [ ] Cards are fixed.
  - [ ] Readability is checked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No challenge exists; rooms exist in `apps/worker/src/study-room.ts` for live sessions only.
- **Arabic and RTL:** Dates follow the calendar setting.

### COL-671 Accepting and joining

- **Parent / sub-features:** parent COL-670, children COL-671.1 to COL-671.2
- **What it does:** An invitee accepts or ignores.
- **Rules and edge cases:**
  1. An invite expires with the window.
  2. Joining after the start is allowed until the window ends.
  3. A member who declines is not told to others.
  4. A member can leave an open challenge and their answers are removed from totals.
  5. Invites follow notification mute (COL-099).
  6. A test asserts private decline and removal on leave.
- **Data:** participant rows.
- **API and events:** `POST /api/challenges/:id/join`.
- **UI:** accept and decline buttons.
- **Repo placement:** `packages/core/src/challenges/join.ts` (new).
- **Dependencies:** COL-670, COL-099
- **Acceptance:**
  - [ ] Late join works.
  - [ ] Decline is private.
  - [ ] Leaving removes answers.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No join flow exists.
- **Arabic and RTL:** None.

### COL-672 Answering

- **Parent / sub-features:** parent COL-670, children COL-672.1 to COL-672.2
- **What it does:** States how answers are taken.
- **Rules and edge cases:**
  1. Each card can be answered once and graded by the member's own rating.
  2. Answers work offline and sync (HIS-034).
  3. The card text shown is the text at start (the stored set).
  4. A member sees only their own progress during the window.
  5. Answering never changes the member's normal schedule unless they choose to count it.
  6. A test asserts the schedule is untouched by default.
- **Data:** answer rows.
- **API and events:** none.
- **UI:** a progress bar for self.
- **Repo placement:** `packages/core/src/challenges/answer.ts` (new).
- **Dependencies:** COL-670, HIS-034
- **Acceptance:**
  - [ ] One answer per card.
  - [ ] Offline works.
  - [ ] Schedules untouched by default.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No challenge answers exist.
- **Arabic and RTL:** The bar fills from the start side.

### COL-673 Results

- **Parent / sub-features:** parent COL-670, children COL-673.1 to COL-673.2
- **What it does:** States what is shown at the end.
- **Rules and edge cases:**
  1. Results show each participant's correct share and cards done.
  2. Results appear only after the window ends or all finish.
  3. Participants see names only for those who chose to share (COL-601 style opt-in).
  4. No rank number is shown; order is alphabetical.
  5. Results stay 30 days then keep only the creator's totals (proposal).
  6. A test asserts the alphabetical order.
- **Data:** none.
- **API and events:** none.
- **UI:** a results view.
- **Repo placement:** `packages/core/src/challenges/results.ts` (new).
- **Dependencies:** COL-670, COL-601
- **Acceptance:**
  - [ ] Results wait for the end.
  - [ ] No ranks.
  - [ ] Opt-in names.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No results exist.
- **Arabic and RTL:** Alphabetical order follows the locale.

### COL-674 Reminders and limits

- **Parent / sub-features:** parent COL-670, children COL-674.1 to COL-674.2
- **What it does:** States nudges and abuse limits.
- **Rules and edge cases:**
  1. One reminder goes 1 day before the end to those who have not finished (proposal).
  2. Focus and mute hold it (COL-621).
  3. A member can block challenges from one person.
  4. A blocked sender is not told.
  5. A member can start at most 10 challenges per day (proposal).
  6. A test asserts the single reminder and the silent block.
- **Data:** none.
- **API and events:** notification path.
- **UI:** a block action.
- **Repo placement:** `packages/core/src/challenges/limits.ts` (new).
- **Dependencies:** COL-670, COL-621
- **Acceptance:**
  - [ ] One reminder.
  - [ ] Silent block.
  - [ ] Daily cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No limits exist.
- **Arabic and RTL:** The reminder is Arabic-ready.

### COL-675 Challenges in export and copies

- **Parent / sub-features:** parent COL-670, children COL-675.1 to COL-675.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A deck export carries no challenges.
  2. A workspace bundle carries challenge totals only (COL-441).
  3. A copied deck starts with none.
  4. Deleting the deck ends open challenges and tells participants once.
  5. Deleting an account removes its answers (HIS-430).
  6. A test asserts the end on deck delete.
- **Data:** none.
- **API and events:** event `challenge.ended`.
- **UI:** an ended notice.
- **Repo placement:** `packages/core/src/challenges/portability.ts` (new).
- **Dependencies:** COL-670, COL-441, HIS-430
- **Acceptance:**
  - [ ] Bundles carry totals.
  - [ ] Deck delete ends challenges.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No challenge portability exists.
- **Arabic and RTL:** None.
