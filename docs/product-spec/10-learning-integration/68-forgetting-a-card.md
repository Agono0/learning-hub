# 10.68 Forgetting a card

Header: repo read at branch head `eb818542` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the deliberate reset: the learner tells the app to treat a card as never learned. Hand-moving a due date is `51-setting-a-cards-due-date-by-hand.md` (RSC-001's family); the card model is CRD-001's family in `05-card-formats-and-authoring.md`; scheduler parameters are SPC-001's family (folder 13).

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` carries `state`, `due`, `learningStep` and `source`; a reset touches exactly the scheduling columns and never the content, per CRD-001's separation of content and state.
- RSC-001 lets a hand set a due date and says so on the confirm; forgetting is the stronger act and must be the louder one, because it throws away evidence, not just a date.
- The scheduler (SPC-001's family) must accept the reset card as new input, not as a zero-interval edge case.

### FGT-001 The learner can forget one card: its scheduling state returns to new, its content is untouched, and the confirm says what is lost

- **Parent / sub-features:** root of 10.68. Children FGT-002 (forgetting many cards), FGT-003 (the record and the undo).
- **What it does:** From the card browser or a review session, the learner forgets a card; the card re-enters the new queue with no memory of its past intervals, and the confirm names the review count being discarded.
- **Rules and edge cases:**
  - 1. The confirm states the card's review count and current interval before the act, because "forget" is the only scheduling act that destroys evidence, and the learner should see what they are discarding in one number.
  - 2. The reset clears `state` to new, clears `learningStep`, and removes the card from the due queue until the new-card intake (DKC-004) picks it up, because a forgotten card that stays due today has not been forgotten at all.
  - 3. The content columns are never touched: front, back, media, tags and `source` survive exactly, per CRD-001's content-state separation, because the learner is discarding their memory of the card, not the card.
  - 4. The card's review history rows are kept, marked as before the reset, because erasing history corrupts the deck's statistics (DKC-006's family) and the reset itself is a fact worth keeping.
  - 5. Forgetting is not available mid-answer in a session: the act lives on the card's menu, not under the grade buttons, because a grade is a judgment about memory and a reset is a decision about the future, and the two must never sit one mis-tap apart.
  - 6. A test forgets a card and asserts the state, the queue membership and the untouched content.
  - 7. A test asserts the history rows survive with their pre-reset mark.
  - 8. A test asserts the confirm shows the review count.
- **Data:** existing `cards` columns; a `scheduling_reset_at` timestamp column (`new`, nullable, migration placeholder) so later stats can split eras.
- **API and events:** the card write path. Event `card.forgotten`.
- **UI:** the forget action with its confirm on the card menu in the browser and in the session's card menu.
- **Repo placement:** core `packages/core/src/scheduling/forget.ts` (`new`), card menu items, tests (`new`).
- **Dependencies:** CRD-001, RSC-001, DKC-004, SPC-001.
- **Acceptance:**
  - [ ] The confirm names what is lost.
  - [ ] State resets; content and history survive.
  - [ ] The card re-enters through new-card intake.
- **Test plan:** a reset test; a history test; a confirm test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reset path exists on the card menu.
- **Arabic and RTL:** The confirm and the menu item are translated, and the review count renders in the learner's digits.

### FGT-002 Forgetting many cards at once is a stated batch with a count, a filter and no silent scope creep

- **Parent / sub-features:** FGT-001. Children FGT-002.1 (the batch), FGT-002.2 (the bounds).
- **What it does:** In the card browser, the learner can forget the current selection or filter result; the confirm names the exact count and the filter, and the batch runs as one recorded act.
- **Rules and edge cases:**
  - 1. The batch acts on the selection or the stated filter at confirm time, never on "whatever matches later", because a filter re-evaluated after the confirm is a scope the learner never agreed to.
  - 2. The confirm names the count and shows the first few cards, with a typed-count confirmation over a stated threshold, per the bulk-destructive discipline used across the deck lanes, because a hundred forgotten cards is one mis-click with a wide blast radius.
  - 3. The batch writes one summary record with the count and the filter text, plus the per-card reset marks of FGT-001, because the learner needs both the receipt and the per-card facts.
  - 4. Cards already new are skipped and reported as skipped, because resetting a new card is a no-op and counting it as done inflates the receipt.
  - 5. The batch respects deck boundaries shown in the browser: a selection spanning decks lists the per-deck counts on the confirm, because a learner thinking of one deck should not reset three.
  - 6. A test forgets a filtered set and asserts the count, the skips and the summary record.
  - 7. A test crosses the typed-confirm threshold and asserts the gate.
- **Data:** the batch summary row (`new`, migration placeholder); per-card columns as FGT-001.
- **API and events:** the card write path. Event `deck.cards_forgotten` with the count.
- **UI:** the browser's bulk action with its confirm and per-deck breakdown.
- **Repo placement:** core `packages/core/src/scheduling/forget.ts` (`new`), browser bulk action, tests (`new`).
- **Dependencies:** FGT-001, DKC-005, DKC-006.
- **Acceptance:**
  - [ ] Frozen-at-confirm scope.
  - [ ] Count, sample and typed gate.
  - [ ] Skips reported honestly.
- **Test plan:** a batch test; a threshold test.
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk reset exists.
- **Arabic and RTL:** The confirm, the counts and the per-deck breakdown are translated and mirrored.

### FGT-003 A forget can be undone within the same window as other destructive acts, and the record keeps both directions

- **Parent / sub-features:** FGT-001. Children FGT-003.1 (the undo), FGT-003.2 (the visible record).
- **What it does:** A forget, single or batch, carries the same undo window discipline as a deck delete (DKC-005's family); undoing restores the prior scheduling state, and the card's record shows the reset and the restore.
- **Rules and edge cases:**
  - 1. The undo restores the exact prior `state`, `due` and `learningStep` captured at the reset, because "approximately put back" for a schedule is just a second, quieter reset.
  - 2. The window matches the deck-delete undo window and says its seconds on the toast, per DKC-005's discipline, because one undo vocabulary across the learning lanes is how a learner trusts any of them.
  - 3. After the window, the reset is permanent and the record says so: the card's history shows the reset, the pre-reset era and whether an undo followed, because a learner auditing their own progress deserves the true sequence.
  - 4. A batch undo restores the whole batch or reports the few it could not, never a silent partial, because a half-restored batch that reads as whole is the worst of both.
  - 5. A test forgets, undoes inside the window and asserts the restored columns.
  - 6. A test undoes after the window and asserts the refusal and the record.
- **Data:** the undo snapshot held per the existing undo discipline (DKC-005's family); no new columns beyond FGT-001.
- **API and events:** the undo write path. Event `card.forget_undone`.
- **UI:** the undo toast with its countdown.
- **Repo placement:** core `packages/core/src/scheduling/forget.ts` (`new`), tests (`new`).
- **Dependencies:** FGT-001, FGT-002, DKC-005.
- **Acceptance:**
  - [ ] Exact restore inside the window.
  - [ ] Refusal and record after it.
  - [ ] Batch undo is all-or-reported.
- **Test plan:** an undo test; an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reset undo exists.
- **Arabic and RTL:** The toast and its countdown are translated with the learner's digits.
