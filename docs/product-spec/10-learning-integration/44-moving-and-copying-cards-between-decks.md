# 10.44 Moving and copying cards between decks

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the everyday reshuffle: cards that were made in the wrong deck, or that belong in two. The card browser is `17-card-browser-and-search.md` (CBR-001); decks and their settings are `06-decks-hierarchy-and-settings.md` (DKC-001, DKC-004); import's sourceKey scoping precedent is DKC-007 rule 7.

Read in the tree before writing:

- `cards.deckId` references `decks.id` with `onDelete: 'cascade'`; moving a card is a `deckId` update, and copying is an insert, both needing the uniqueness rules below.
- `cards.sourceKey` is unique with `cards_source_key_idx`; a copy must rewrite it, reusing DKC-007 rule 7's import-scope pattern, or the insert fails.
- DKC-004 owns intake order (`decks.intakeOrder`, `cards.intakePosition`); a moved or copied card lands in the target deck's intake order by that deck's own rule.

### MVC-001 Moving cards is one transaction that says what moved and what it changed

- **Parent / sub-features:** root of 10.44. Children MVC-002 (copying), MVC-003 (the undo and the report).
- **What it does:** From the card browser's selection, the owner moves cards to another deck; the move keeps each card's scheduling state and says, before it happens, what the target deck's settings will change.
- **Rules and edge cases:**
  - 1. Move acts on the browser's selection (CBR-001), from one card to a filtered set, with a confirmation that names the count and the target deck.
  - 2. A moved card keeps its FSRS state, its `revlog` history, its tags and its flags (FLG-001's family): the memory belongs to the learner, not to the deck, so moving a card never resets it.
  - 3. What can change is stated in the confirmation: the target deck's settings now apply (new-card intake per DKC-004, grading scale per GRD-001's family, pause state per SZN-001's family), and a card that was due stays due.
  - 4. A card whose type the target context cannot render still moves, because types belong to the card, not the deck; nothing about the move re-validates content.
  - 5. Moving into a deck where an identical `sourceKey` exists is refused for just those cards, with the conflicting cards listed, and the rest of the selection moves, because one duplicate should not block ninety clean moves.
  - 6. The move is one transaction: a failure moves nothing, and the error says so.
  - 7. A test moves a mixed selection and asserts state, history, tags and flags survive and due cards stay due.
  - 8. A test moves with one `sourceKey` conflict and asserts the partial move with the conflict list.
  - 9. A test forces a mid-move failure and asserts nothing moved.
- **Data:** no new tables; `cards.deckId` updates only.
- **API and events:** `POST /api/decks/:id/cards/move` (`new`). Events `cards.moved` with the ids and the two deck ids.
- **UI:** the move action on the browser selection with its confirmation.
- **Repo placement:** core `packages/core/src/cards/move.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** CBR-001, DKC-001, DKC-004.
- **Acceptance:**
  - [ ] The confirmation names count, target and what changes.
  - [ ] Scheduling state, history, tags and flags survive.
  - [ ] `sourceKey` conflicts refuse only the conflicting cards, listed.
  - [ ] One transaction; failure moves nothing.
- **Test plan:** a state-survival test; a partial-conflict test; an atomicity test.
- **Sources:** our design; the cards schema was read in the tree.
- **Baseline:** `[ ]` no move exists.
- **Arabic and RTL:** The confirmation is translated; deck names render in their own direction.

### MVC-002 Copying cards makes new cards with rewritten keys and fresh state

- **Parent / sub-features:** MVC-001. Children MVC-002.1 (the copy), MVC-002.2 (what does not copy).
- **What it does:** Copy duplicates the selection into another deck as new cards: content and tags come along, scheduling state starts fresh, and `sourceKey` values are rewritten so the copies are independent.
- **Rules and edge cases:**
  - 1. The confirmation says the copies start as new cards, because a copied card with three years of history would poison the target deck's forecast (DKC-006's family) with memory the learner never built there.
  - 2. Copied cards carry content, tags and media references; they do not carry `revlog` history, flags, bookmarks (BKM-001's family), snoozes (SZN's family) or bury state, all of which belong to the original's study life.
  - 3. `sourceKey` is rewritten with a copy-scope prefix per DKC-007 rule 7's pattern, so a later re-import of the original source updates the originals, never the copies, and the copies never collide.
  - 4. Media is referenced, not duplicated (CRD's store-once rule), so a copy adds no bytes.
  - 5. A copy into the same deck is allowed and lands in intake order by that deck's rule (DKC-004), because duplicating within a deck is how template-like cards get reused.
  - 6. The two card sets are independent after the copy: editing one never touches the other, and no link row pretends otherwise.
  - 7. A test copies and asserts fresh state, kept content and tags, and rewritten keys.
  - 8. A test re-imports the source and asserts originals update and copies do not.
  - 9. A test asserts media rows are shared, not duplicated.
- **Data:** no new tables; new `cards` rows with rewritten `sourceKey`.
- **API and events:** `POST /api/decks/:id/cards/copy` (`new`). Events `cards.copied` with source and copy ids.
- **UI:** the copy action beside move, with its own confirmation.
- **Repo placement:** core `packages/core/src/cards/move.ts` (`new`), tests (`new`).
- **Dependencies:** MVC-001, DKC-004, DKC-007, BKM-001.
- **Acceptance:**
  - [ ] Copies start new; the confirmation says so.
  - [ ] Content, tags and media come; history, flags and snoozes do not.
  - [ ] `sourceKey` rewritten with the copy scope.
  - [ ] Media referenced, not duplicated.
  - [ ] Copies are fully independent.
- **Test plan:** a fresh-state test; a re-import isolation test; a media-sharing test.
- **Sources:** our design; the `sourceKey` pattern follows DKC-007 rule 7.
- **Baseline:** `[ ]` no copy exists.
- **Arabic and RTL:** The confirmation is translated.

### MVC-003 Every move and copy is reported and the last one can be undone

- **Parent / sub-features:** MVC-001. Children MVC-003.1 (the report), MVC-003.2 (the undo).
- **What it does:** After a move or copy, a report lists what landed where; the last move, and only the last, offers an undo that returns the cards to their deck with their state intact.
- **Rules and edge cases:**
  - 1. The report names the target deck, the count moved or copied, and any refused cards with their reason, and it is reachable from the deck's activity until the owner navigates away, because a silent reshuffle is how cards get lost.
  - 2. Undo covers a move only: the cards return to their original deck with their exact prior state, which is why a move stores nothing extra, the state never changed hands.
  - 3. A copy has no undo button in the report; removing copies is a delete from the browser, stated as such, because an undo that deletes could eat cards the owner has since edited.
  - 4. Undo is offered until the next move, copy or browser edit, and the report says when it has lapsed, because an undo that silently stopped being valid is a trap.
  - 5. A move of cards into a deck that is then deleted follows the deck-deletion rules (cascade), and the undo lapses with the deck gone, stated in the report.
  - 6. A test moves, undoes, and asserts the cards are back with identical state.
  - 7. A test asserts a copy report has no undo and the lapse note appears after the next edit.
- **Data:** no new tables; the report is built from the event payload (MVC-001).
- **API and events:** `POST /api/decks/:id/cards/move/undo` (`new`). Events `cards.move.undone`.
- **UI:** the report card with the undo action.
- **Repo placement:** core `packages/core/src/cards/move.ts` (`new`), tests (`new`).
- **Dependencies:** MVC-001, MVC-002, CBR-001.
- **Acceptance:**
  - [ ] The report names deck, count and refusals.
  - [ ] Move undo restores identical state.
  - [ ] Copies are removed by delete, stated.
  - [ ] Undo lapses are stated and shown.
- **Test plan:** an undo round trip; a lapse test; a copy-no-undo test.
- **Sources:** our design.
- **Baseline:** `[ ]` no report or undo exists.
- **Arabic and RTL:** The report is translated; counts use the locale's digits.
