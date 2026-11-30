# 10.66 Splitting a deck

Header: repo read at branch head `1476745b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns dividing one deck into two: a stated selection of cards moves to a new deck, with everything they carry intact. Moving and copying cards is `44-moving-and-copying-cards-between-decks.md`; merging and deleting decks is DKC-005 in `06-decks-hierarchy-and-settings.md`; the change log is CHS-001's family.

Read in the tree before writing:

- `packages/core/src/db.ts` `cards.deckId` is the move: a split is a bulk move into a new deck, and 44's move rules (history follows the card) apply to every card.
- DKC-005 owns merge, archive, delete; a split is the fourth deck-level reorganization, and its confirm names the same kind of consequences.
- The selection can be a saved search (CBR-004's family): splitting "everything tagged verbs" is the common case, and this file states that path.

### SDK-001 A deck can be split by moving a stated selection into a new sibling deck, with the count and the rules on the confirm

- **Parent / sub-features:** root of 10.66. Children SDK-002 (what moves with each card), SDK-003 (what stays behind and what the log says).
- **What it does:** From a deck, the owner picks cards (by saved search, by tag or by hand), names the new deck, and confirms; the selected cards move to the new deck in one transaction.
- **Rules and edge cases:**
  - 1. The selection can be a saved search (CBR-004), a tag, or a manual pick in the browser, with the exact count shown on the confirm, per CBR-003's bulk-action discipline that bulk actions preview their count.
  - 2. The new deck is created as a sibling with the source deck's settings copied, stated on the confirm, because a split that silently resets limits and options is a split that changes how the cards will be studied (06's file owns those settings).
  - 3. The move is one transaction: all selected cards move or none do, per CBR-003's one-transaction rule, because a half-split deck is a puzzle nobody posed.
  - 4. The confirm names the count, the new deck's name and that every card keeps its scheduling state, because those are the three things the owner is actually deciding.
  - 5. A split of zero cards is refused with the reason, and a split of the whole deck offers DKC-005's rename or archive instead, because an empty source deck is usually not what the owner meant.
  - 6. A test splits by saved search and asserts the count, the settings copy and the single transaction.
  - 7. A test splits the whole deck and asserts the alternative offer.
  - 8. A test splits zero cards and asserts the refusal.
- **Data:** no new columns; `cards.deckId` updates in one transaction.
- **API and events:** a `decks.split` write (`new`). Events `deck.split` with the source, the target and the count.
- **UI:** the split action on the deck's menu with its selection and confirm.
- **Repo placement:** core `packages/core/src/decks/split.ts` (`new`), tests (`new`).
- **Dependencies:** CBR-003, CBR-004, DKC-005, DKC-001.
- **Acceptance:**
  - [ ] Search, tag or manual selection with a count.
  - [ ] Settings copy, stated.
  - [ ] One transaction.
  - [ ] Zero and whole-deck cases handled.
- **Test plan:** a search-split test; a whole-deck test; a zero test.
- **Sources:** our design.
- **Baseline:** `[ ]` no split exists; 44's move is per-selection without the new-deck flow.
- **Arabic and RTL:** The confirm is translated.

### SDK-002 Every card keeps its scheduling state, its history and its images, per the move rules

- **Parent / sub-features:** SDK-001. Children SDK-002.1 (the card's luggage), SDK-002.2 (the links that follow).
- **What it does:** Moved cards keep every scheduling field, their review history, flags, bookmarks, personal notes and images, exactly as 44's move rules require; links between cards follow their own rules.
- **Rules and edge cases:**
  - 1. Scheduling fields (`due`, `stability`, `state`, the rest) never change in a split, per 44's rule that history follows the card, because a reorganization of shelves must not shuffle the learner's memory work.
  - 2. Flags (29's file), bookmarks (37's file), personal notes (47's file) and mnemonics (53's file) ride with their cards, because they are the card's luggage, not the deck's.
  - 3. Images stay referenced by the same `images` registry rows, per 31's file's sharing rules, because a split that re-uploads media is a storage bug dressed as a feature.
  - 4. A card whose reversed sibling (34's file) stays behind keeps its pairing across decks, and the pair is named on the confirm when a selection separates siblings, because bury rules work across decks and the owner should know the pair survives.
  - 5. Links from notes (LRN-001's family) keep pointing at the card by its id, because the card's identity never moved, only its shelf.
  - 6. A test splits and asserts scheduling fields, history and images are byte-identical.
  - 7. A test separates a reversed pair and asserts the pairing and the confirm's note.
  - 8. A test follows a note link after a split and asserts it resolves.
- **Data:** no changes beyond SDK-001.
- **API and events:** none beyond SDK-001.
- **UI:** the confirm's sibling note when it applies.
- **Repo placement:** core `packages/core/src/decks/split.ts` (`new`), tests (`new`).
- **Dependencies:** SDK-001, RTD-001, MNM-001, PNT-001.
- **Acceptance:**
  - [ ] Scheduling is untouched.
  - [ ] Flags, notes, mnemonics and images ride along.
  - [ ] Separated siblings keep pairing, with a note.
  - [ ] Note links resolve.
- **Test plan:** a state test; a sibling test; a link test.
- **Sources:** our design.
- **Baseline:** `[ ]` no split semantics exist.
- **Arabic and RTL:** The note is translated.

### SDK-003 The source deck and the change log tell the whole story, and an undo window is stated

- **Parent / sub-features:** SDK-001. Children SDK-003.1 (the record), SDK-003.2 (the undo).
- **What it does:** Both decks' change logs record the split, the source deck's screen shows what left, and a stated undo window can move the cards back as one action.
- **Rules and edge cases:**
  - 1. The change log (CHS-001's family) gets one entry per deck: the source records the out-move with the target's name, the target records its creation by split with the source's name, because a deck whose cards vanished without a line in its log is a deck with a hole in its story.
  - 2. The undo window is stated and short: within it, one action moves the same cards back and removes the new deck if it is still empty, because a mis-split is a one-gesture mistake and deserves a one-gesture fix.
  - 3. After the window, undoing means ordinary moves (44's file) and possibly DKC-005's merge, stated in the undo's expiry note, because a permanent silent expiry is how undo windows become traps.
  - 4. Cards edited or reviewed after the split are named in the undo confirm: moving them back keeps their newer state, per SDK-002's rules, because newer work always survives a reorganization.
  - 5. A test asserts both log entries with their cross-references.
  - 6. A test undoes inside the window and asserts the cards return and the empty deck goes.
  - 7. A test undoes after edits and asserts newer state survives.
- **Data:** the split event carries the card id list for the undo window (`new` record, expires), migration number placeholder.
- **API and events:** `decks.split.undo` (`new`). Events `deck.split.undone`.
- **UI:** the undo action on the source deck's screen with its expiry.
- **Repo placement:** core `packages/core/src/decks/split.ts` (`new`), tests (`new`).
- **Dependencies:** SDK-001, SDK-002, CHS-001.
- **Acceptance:**
  - [ ] Both logs record the split, cross-referenced.
  - [ ] A stated undo window, one action.
  - [ ] Expiry names the ordinary paths.
  - [ ] Newer state survives the undo.
- **Test plan:** a log test; an undo test; a newer-state test.
- **Sources:** our design.
- **Baseline:** `[ ]` no split record or undo exists.
- **Arabic and RTL:** The log entries and the undo are translated.
