# 10.74 Merging two cards

Header: repo read at branch head `45bf663f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the cleanup act for duplicate cards: two cards become one, with content and history handled honestly. The card model is CRD-001's family; the card browser is `17-card-browser-and-search.md`; deck deletion discipline is DKC-005's family.

Read in the tree before writing:

- Duplicates arrive through imports (CIM-001's family), templates and haste. Nothing in the lane merges cards today; splitting a deck (66's file) moves cards, it never combines them.

### MRC-001 The learner picks two cards, chooses the surviving content field by field, and both histories attach to the survivor

- **Parent / sub-features:** root of 10.74. Children MRC-002 (scheduling after the merge), MRC-003 (the record and the undo).
- **What it does:** From the browser, the learner marks two cards and merges them; a field-by-field chooser shows both contents side by side, and the survivor keeps the chosen fields with both cards' review histories.
- **Rules and edge cases:**
  - 1. The chooser shows every field of both cards side by side with a pick per field, defaulting to the card with more reviews, because "merge" with an automatic content choice is a coin flip over the learner's data.
  - 2. Tags union, never intersect, with duplicates folded, because a tag lost in a merge is a filing decision nobody made.
  - 3. Both cards' `revlog` rows attach to the survivor unchanged, per the append-only history discipline, because the past reviews happened and the merged card inherits all of them.
  - 4. The loser's row is removed under DKC-005's deletion discipline with the merge named as the reason, because a deleted-looking card with no explanation is a data-loss report waiting to be filed.
  - 5. Cards from different decks merge into the survivor's deck, with the loser's deck named on the confirm, because cross-deck merges are the common duplicate case and the destination must be explicit.
  - 6. A test merges and asserts the chosen fields, the unioned tags and both histories.
  - 7. A test merges across decks and asserts the destination.
- **Data:** reads and writes `cards` and `revlog`; a merge record (`new` table, migration placeholder).
- **API and events:** the card write path. Event `cards.merged` with both ids.
- **UI:** the two-pick flow in the browser and the field chooser.
- **Repo placement:** core `packages/core/src/cards/merge.ts` (`new`), the browser action, tests (`new`).
- **Dependencies:** CRD-001, DKC-005.
- **Acceptance:**
  - [ ] Field-by-field choice, no auto-pick.
  - [ ] Tags union; histories attach.
  - [ ] Cross-deck destination named.
- **Test plan:** a merge test; a cross-deck test.
- **Sources:** our design.
- **Baseline:** `[ ]` no merge path exists.
- **Arabic and RTL:** The chooser mirrors with both fields in their own direction, and the confirms are translated.

### MRC-002 The survivor's scheduling is the stronger of the two, stated before the merge, never an average

- **Parent / sub-features:** MRC-001. Children MRC-002.1 (the rule), MRC-002.2 (the statement).
- **What it does:** The merged card keeps the scheduling state of whichever card is further along (more mature by the stated measure); the confirm shows both states and the one that survives.
- **Rules and edge cases:**
  - 1. The surviving schedule is the stronger card's - the one further from new by the stated ordering (learningStep, then interval, then review count) - because averaging two memories into one fictitious interval is a number with no brain behind it.
  - 2. The confirm shows both cards' states and names the survivor's, because the learner is trading one card's schedule away and deserves to see the price.
  - 3. A card that is due keeps its due date; the merged card is due when the surviving schedule says, per the scheduler's rules (SPC-001's family), because a merge must not smuggle in a snooze.
  - 4. When the weaker card was due today, the confirm says that schedule is discarded, because "I reviewed it this morning" is exactly the fact a tired learner forgets they are giving up.
  - 5. A test merges a new card into a mature one and asserts the mature state survives.
  - 6. A test merges two due cards and asserts the due behavior and the confirm's words.
- **Data:** the survivor's existing scheduling columns; no new ones.
- **API and events:** covered by MRC-001's event.
- **UI:** the confirm's scheduling panel.
- **Repo placement:** core `packages/core/src/cards/merge.ts` (`new`), tests (`new`).
- **Dependencies:** MRC-001, SPC-001, CRD-001.
- **Acceptance:**
  - [ ] Stronger schedule survives, by a stated ordering.
  - [ ] Both states shown before the act.
  - [ ] No smuggled snooze.
- **Test plan:** a survival test; a due test.
- **Sources:** our design.
- **Baseline:** `[ ]` no merge scheduling rule exists.
- **Arabic and RTL:** The panel and its intervals are translated with localized units.

### MRC-003 The merge is recorded and undoable inside the window, and re-import never resurrects the loser silently

- **Parent / sub-features:** MRC-001. Children MRC-003.1 (the undo), MRC-003.2 (the re-import rule).
- **What it does:** The merge carries DKC-005's undo window; after it, the record keeps both card ids and the choices made; a later import that would recreate the loser's `sourceKey` is reported, not silent.
- **Rules and edge cases:**
  - 1. The undo restores both cards exactly - content, tags, scheduling and histories - because a merge touches four kinds of data and a partial undo is a corruption with good intentions.
  - 2. After the window, the merge record keeps both ids, the field choices and the actor, because "these two became one" is the answer to "where did my card go" forever after.
  - 3. A re-import matching the loser's `sourceKey` (CRD-001 rule 4) updates the survivor instead of recreating the loser, with the merge record consulted, because a duplicate that returns on the next sync is a merge that never happened.
  - 4. The browser can find merges by either id, because the learner remembers the card they deleted, not the one they kept.
  - 5. A test merges, undoes inside the window and asserts the exact restoration.
  - 6. A test re-imports the loser's source and asserts the survivor updates and the report says so.
- **Data:** the merge record (MRC-001); the undo snapshot per DKC-005's discipline.
- **API and events:** the undo path and the import lane's events. Event `cards.merge_undone`.
- **UI:** the undo toast and the merge record in the browser.
- **Repo placement:** core `packages/core/src/cards/merge.ts` (`new`), tests (`new`).
- **Dependencies:** MRC-001, MRC-002, DKC-005, CRD-001, CIM-003.
- **Acceptance:**
  - [ ] Exact two-card undo.
  - [ ] Permanent record, searchable by either id.
  - [ ] Re-import updates the survivor.
- **Test plan:** an undo test; a re-import test.
- **Sources:** our design.
- **Baseline:** `[ ]` no merge record exists.
- **Arabic and RTL:** The toast and record words are translated.
