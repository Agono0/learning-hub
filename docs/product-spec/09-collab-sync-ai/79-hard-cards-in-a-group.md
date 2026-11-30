# 09.79 Hard cards across a group

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (noteBullets with `cardId`) and HIS-471 (who sees a session record). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Editors see which cards many members fail, without seeing any member.

### COL-820 A hard card signal

- **Parent / sub-features:** parent COL-163, children COL-820.1 to COL-820.2
- **What it does:** Marks a card as hard for the group from combined counts.
- **Rules and edge cases:**
  1. A card is hard when at least 5 members (proposal) reviewed it in 30 days and at least half of the reviews were failed.
  2. The signal uses counts only, never member ids in the output.
  3. Below 5 reviewers no signal is computed, to avoid identifying one member.
  4. The signal is recomputed once a day (proposal).
  5. Only editors and owners see it.
  6. A test asserts the 5-member floor.
- **Data:** a daily aggregate per card; new migration, number assigned at implementation.
- **API and events:** `GET /api/decks/:id/hard-cards`.
- **UI:** a hard marker in the editor list.
- **Repo placement:** `packages/core/src/decks/hard-cards.ts` (new).
- **Dependencies:** COL-163, HIS-471
- **Acceptance:**
  - [ ] Floor of 5.
  - [ ] Counts only.
  - [ ] Editors only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No hard card signal exists.
- **Arabic and RTL:** Counts use Western digits.

### COL-821 What editors can do

- **Parent / sub-features:** parent COL-820, children COL-821.1 to COL-821.2
- **What it does:** States actions on a hard card.
- **Rules and edge cases:**
  1. An editor can open the card, add a hint, split it or mark it reviewed.
  2. Marking reviewed hides the signal for 30 days (proposal).
  3. A hint is shown to members as part of the card on request.
  4. Editing the card resets the counts window from the edit time.
  5. Actions link to the card edit row (HIS-500).
  6. A test asserts the window reset.
- **Data:** none.
- **API and events:** none.
- **UI:** action buttons on the list.
- **Repo placement:** `packages/core/src/decks/hard-actions.ts` (new).
- **Dependencies:** COL-820, HIS-500
- **Acceptance:**
  - [ ] Four actions.
  - [ ] Edit resets window.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No hard card actions exist.
- **Arabic and RTL:** Hints keep their direction.

### COL-822 Privacy rules

- **Parent / sub-features:** parent COL-820, children COL-822.1 to COL-822.2
- **What it does:** States what is never shown.
- **Rules and edge cases:**
  1. No member name, count under 5 or per-member rate is ever shown.
  2. Differences between two signals for the same card across days are not shown, so a single member cannot be inferred.
  3. Owners see the same view as editors.
  4. Export of the list carries card ids and rounded shares (to 10 percent).
  5. Members cannot see the signal.
  6. A test asserts the rounding in export.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/decks/hard-privacy.ts` (new).
- **Dependencies:** COL-820
- **Acceptance:**
  - [ ] No names.
  - [ ] Export is rounded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No privacy rule exists.
- **Arabic and RTL:** Percent uses Western digits.

### COL-823 Hard cards in a changed deck

- **Parent / sub-features:** parent COL-820, children COL-823.1 to COL-823.2
- **What it does:** States behavior under change.
- **Rules and edge cases:**
  1. A merged or split deck recomputes signals from card ids (COL-730, COL-740).
  2. A card moved to another workspace starts with no signal.
  3. A deleted card drops its signal.
  4. A restored card gets its signal back on the next computation.
  5. A snapshot never carries a signal.
  6. A test asserts recompute after merge.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/decks/hard-change.ts` (new).
- **Dependencies:** COL-820, COL-730, COL-740
- **Acceptance:**
  - [ ] Recompute follows changes.
  - [ ] Snapshots carry none.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No change rule exists.
- **Arabic and RTL:** None.

### COL-824 Cost and schedule

- **Parent / sub-features:** parent COL-820, children COL-824.1 to COL-824.2
- **What it does:** States how it is computed.
- **Rules and edge cases:**
  1. The aggregate is computed locally on the server with plain counts, no model.
  2. A deck with fewer than 5 active members is skipped.
  3. The job processes at most 1,000 cards per deck per day (proposal).
  4. A skipped deck shows a note to editors that the floor is not met.
  5. The job runs on sync, not in the background (HIS-535 style).
  6. A test asserts the skip.
- **Data:** none.
- **API and events:** none.
- **UI:** a floor note.
- **Repo placement:** `packages/core/src/decks/hard-job.ts` (new).
- **Dependencies:** COL-820
- **Acceptance:**
  - [ ] No model call.
  - [ ] Floor note shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No aggregate job exists.
- **Arabic and RTL:** The note is Arabic-ready.

### COL-825 Opting out

- **Parent / sub-features:** parent COL-820, children COL-825.1 to COL-825.2
- **What it does:** States member control.
- **Rules and edge cases:**
  1. A member can exclude their reviews from group counts for one deck.
  2. Exclusion is private and takes effect on the next computation.
  3. Excluded reviews never affect the 5-member floor.
  4. Leaving the deck removes the member's reviews from counts.
  5. The setting is per deck, default on.
  6. A test asserts that exclusion lowers the floor count.
- **Data:** an exclusion flag per member and deck.
- **API and events:** none.
- **UI:** a toggle in deck settings.
- **Repo placement:** `packages/core/src/decks/hard-optout.ts` (new).
- **Dependencies:** COL-820
- **Acceptance:**
  - [ ] Exclusion is private.
  - [ ] Floor respects it.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No exclusion exists.
- **Arabic and RTL:** None.
