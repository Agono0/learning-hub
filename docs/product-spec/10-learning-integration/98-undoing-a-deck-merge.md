# 10.98 Undoing a deck merge

Header: repo read at branch head `8c605897` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the seam DKC-005 leaves open: merging deck A into deck B moves the cards and deletes the source, and the delete's undo window restores an empty deck unless this rule says otherwise. The merge is DKC-005.2 (`06-decks-hierarchy-and-settings.md`); the card-merge precedent is `74-merging-two-cards.md` (MRC-003), which already treats the window as covering the whole act.

Read in the tree before writing:

- `06-decks-hierarchy-and-settings.md` (DKC-005) for the merge and the delete window
- `74-merging-two-cards.md` (MRC-003) for the window semantics at card level

### UMG-001 Inside the delete window, undoing the merge restores the source deck with its cards back in it

- **Parent / sub-features:** DKC-005.2.
- **What it does:** The undo that the delete window offers after a merge undoes the whole act: the source deck returns, and every card the merge moved returns with it, with ids and history intact.
- **Rules and edge cases:**
  - 1. The merge writes a merge record before moving anything: source deck id, target deck id, the moved card ids, the detached-list from the sourceKey clash rule, and the actor, because an undo without that list is a guess and the record answers "where did my cards go" forever after (MRC-003 rule 2's discipline at deck scale).
  - 2. Undo inside the window moves the recorded cards back to the restored source, and the sourceKey clashes resolve in reverse: the detached incoming rows return to the source exactly as they stood, because the merge report promised them, not dropped them.
  - 3. A card that was edited, suspended or reviewed in the target between merge and undo still moves back with its new state, because the card is the same row and the window is too short for intent to have changed.
  - 4. A card deleted outright in the target during the window stays deleted, and the undo report names it, because undo restores the merge, not every act since.
  - 5. After the window the merge is final, the record stays readable from the target deck's settings, and the record is what a late regret reads, because the product's answer to "I merged the wrong deck last week" is a map, not a time machine.
  - 6. The undo is one act offered on the merge's own toast, separate from any other delete undo, labeled with both deck names, because a generic "undo delete" that silently unmoves three thousand cards is a surprise in the other direction.
  - 7. A test merges two decks with a sourceKey clash, undoes inside the window, and asserts both decks' exact prior membership.
- **Data:** `deck_merges(id, source_deck_id, target_deck_id, moved_card_ids JSON, detached_card_ids JSON, actor, created_at)` (`new` table, migration 103); the delete window reuses DKC-005.4's soft-delete mechanism.
- **API and events:** `POST /api/decks/:id/merge-undo` inside the window (`new`); events `deck.merged` (exists) and `deck.merge_undone` (`new`).
- **UI:** the merge toast's undo, labeled with both names; the merge record link in the target's settings.
- **Repo placement:** the record write and the undo transaction beside the merge (`packages/core` decks lane, `new`); the toast in `apps/web` (`new`).
- **Dependencies:** DKC-005.2, DKC-005.4; MRC-003.
- **Acceptance:**
  - [ ] Undo inside the window restores exact membership both directions, clash rows included.
  - [ ] After the window the record persists and answers the regret.
- **Test plan:** the clash-round-trip test; a deleted-mid-window card test.
- **Sources:** our design; the record-then-act shape follows MRC-003's precedent.
- **Baseline:** [ ] verify the merge's transaction today writes no record, as DKC-005's baseline implies.
- **Arabic and RTL:** the toast names both decks in the reader's language direction; the record screen localizes.

### UMG-002 A merge of a deck that was itself merged into reads plainly in the record chain

- **Parent / sub-features:** UMG-001.
- **What it does:** When a deck holding earlier merge records is itself merged away, its records move to the new target, so the "where did my cards go" chain never breaks at a middle deck that no longer exists.
- **Rules and edge cases:**
  - 1. The records are re-pointed, not copied, and the settings screen of the newest target shows the whole chain oldest first, because the question is always one question however many merges deep it goes.
  - 2. An undo of the latest merge moves back only that merge's cards; earlier merges stay settled, because the window closed on them and the record is their answer.
- **Data:** the re-point is a `target_deck_id` update on the carried records.
- **API and events:** none new.
- **UI:** the chain view in settings.
- **Repo placement:** with UMG-001.
- **Dependencies:** UMG-001.
- **Acceptance:**
  - [ ] The chain survives intermediate merges; undo scope stays the latest merge.
- **Test plan:** a two-merge chain test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the chain view localizes with dates in the reader's locale.
