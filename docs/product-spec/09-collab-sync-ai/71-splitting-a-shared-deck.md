# 09.71 Splitting a shared deck

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks, noteBullets with `cardId`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. An owner moves part of a deck into a new deck. COL-730 combines; this separates.

### COL-740 Selecting cards to split

- **Parent / sub-features:** parent COL-163, children COL-740.1 to COL-740.2
- **What it does:** An owner selects cards to move to a new deck.
- **Rules and edge cases:**
  1. Selection can be by hand, by tag (COL-550) or by search result.
  2. At least 1 and at most 5,000 cards can move (proposal).
  3. The new deck gets a name and the same members by default.
  4. The source keeps the cards that are not moved.
  5. The selection is stored until confirm and then dropped.
  6. A test asserts the card bounds.
- **Data:** none beyond a short-lived selection.
- **API and events:** `POST /api/decks/:id/split`; event `deck.split_started`.
- **UI:** a split action in selection mode.
- **Repo placement:** `packages/core/src/decks/split-plan.ts` (new).
- **Dependencies:** COL-163, COL-550
- **Acceptance:**
  - [ ] Bounds hold.
  - [ ] Three selection ways.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No split exists.
- **Arabic and RTL:** Selection counts use Western digits.

### COL-741 What moves with a card

- **Parent / sub-features:** parent COL-740, children COL-741.1 to COL-741.2
- **What it does:** States per-card state on a split.
- **Rules and edge cases:**
  1. Member schedules move with the cards (HIS-533).
  2. Comments on a card move with it.
  3. Flags and proposals move with it (COL-590, COL-650).
  4. Tags stay on the card.
  5. Voice notes move with the card (COL-690).
  6. A test asserts that comments and schedules move.
- **Data:** none.
- **API and events:** none.
- **UI:** a list of what moves.
- **Repo placement:** `packages/core/src/decks/split-state.ts` (new).
- **Dependencies:** COL-740, HIS-533
- **Acceptance:**
  - [ ] Schedules move.
  - [ ] Comments move.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No split rule exists.
- **Arabic and RTL:** None.

### COL-742 What stays with the deck

- **Parent / sub-features:** parent COL-740, children COL-742.1 to COL-742.2
- **What it does:** States deck-level state.
- **Rules and edge cases:**
  1. Ratings, goals and snapshots stay with the source (COL-610, COL-600, COL-630).
  2. The new deck starts with none of them.
  3. A goal that targets moved cards shows a recompute (COL-603).
  4. Group membership follows the choice made at split.
  5. Links to the source deck keep working.
  6. A test asserts that deck-level state stays.
- **Data:** none.
- **API and events:** none.
- **UI:** a note in the preview.
- **Repo placement:** `packages/core/src/decks/split-deck-state.ts` (new).
- **Dependencies:** COL-740, COL-603
- **Acceptance:**
  - [ ] Ratings stay.
  - [ ] Goals recompute.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rule exists.
- **Arabic and RTL:** None.

### COL-743 Running and undoing

- **Parent / sub-features:** parent COL-740, children COL-743.1 to COL-743.2
- **What it does:** States atomic run and undo.
- **Rules and edge cases:**
  1. The split runs as one job: all cards move or none.
  2. The edit rows record the move with both deck ids (HIS-500).
  3. Undo within 14 days (proposal) returns the cards that are still in the new deck.
  4. Cards deleted in the new deck stay deleted after undo.
  5. Undo is refused after the new deck is itself merged or split.
  6. A test asserts the refusal after a second change.
- **Data:** a split job row.
- **API and events:** events `deck.split_done`, `deck.split_failed`.
- **UI:** progress and undo.
- **Repo placement:** `packages/core/src/decks/split-run.ts` (new).
- **Dependencies:** COL-740, HIS-500
- **Acceptance:**
  - [ ] Atomic.
  - [ ] Undo has limits.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No split job exists.
- **Arabic and RTL:** None.

### COL-744 Notifications

- **Parent / sub-features:** parent COL-740, children COL-744.1 to COL-744.2
- **What it does:** States who is told.
- **Rules and edge cases:**
  1. Members of both decks get one notice with counts.
  2. Mute and focus hold it (COL-099, COL-621).
  3. The notice names the owner as text, no mention.
  4. A member with no access to the new deck is told only about the source change.
  5. No notice carries card text.
  6. A test asserts no card text.
- **Data:** none.
- **API and events:** notification path.
- **UI:** none.
- **Repo placement:** `packages/core/src/decks/split-notify.ts` (new).
- **Dependencies:** COL-740, COL-099
- **Acceptance:**
  - [ ] One notice.
  - [ ] No card text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No split notice exists.
- **Arabic and RTL:** The notice is Arabic-ready.

### COL-745 Splitting and offline members

- **Parent / sub-features:** parent COL-740, children COL-745.1 to COL-745.2
- **What it does:** States what offline members see.
- **Rules and edge cases:**
  1. Reviews made offline on moved cards apply to the card id and survive (HIS-533).
  2. A member opening the old deck offline sees the old cards until sync.
  3. After sync, moved cards show in the new deck and the member is told once.
  4. A member with no access to the new deck loses the cards from view but keeps the schedule.
  5. The count of such hidden cards is shown to the member.
  6. A test asserts survival of offline reviews.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a hidden count.
- **Repo placement:** `packages/core/src/decks/split-offline.ts` (new).
- **Dependencies:** COL-740, HIS-530
- **Acceptance:**
  - [ ] Offline reviews survive.
  - [ ] Hidden count is shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No split offline rule exists.
- **Arabic and RTL:** The count line is Arabic-ready.
