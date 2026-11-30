# 10.22 Changing a card's format

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens when a card stops being the right kind of card: converting one format into another, splitting one card into two, merging two into one, and doing any of that in bulk. The format set and its validator are `05-card-formats-and-authoring.md` (CRD-001); front variants are CRD-009; the deck merge is `06-decks-hierarchy-and-settings.md` (DKC-005); the scheduler state is `04-review-session-and-card-state.md` (SES-003).

Read in the tree before writing:

- `packages/db/src/schema.ts`: `cards` holds the scheduling state (`state`, `due`, `suspended`) plus a unique `cards_source_key_idx` on `sourceKey`, and `revlog` refers to `cardId`. Review history therefore hangs off a card id, and any operation that changes a card's identity has to say what happens to that history.
- `packages/core/src/...` has no conversion module; the formats are declared and validated by the CRD-001 validator, which is the only thing that can say whether a converted card is valid.
- `06-decks-hierarchy-and-settings.md` DKC-005 already merges decks with overlapping `sourceKey`, so a merge of two cards must not create a `sourceKey` collision.
- Nothing in the tree stores a card revision history, so a conversion is recorded by what it produces, not by keeping the old card body.

### CFM-001 Converting a card keeps its identity and its review history

- **Parent / sub-features:** root of 10.22. Children CFM-002 (bulk), CFM-003 (split and merge).
- **What it does:** A card can be converted from one format to another in place: the same card row keeps its scheduling state and its whole review history, and only the content shape changes.
- **Rules and edge cases:**
  - 1. A conversion is an update to the existing card row, not a delete and create, so `revlog.cardId` stays valid and the card's due date and interval are unchanged.
  - 2. The converted content must pass the CRD-001 validator before it is saved; a conversion that produces an invalid card is refused with the reason, and the card is left exactly as it was.
  - 3. The conversion states what it cannot carry: a cloze card with three deletions converted to a basic card keeps only the text and says that two prompts were dropped, and the confirmation lists every dropped part before saving.
  - 4. Media references survive the conversion where the target format can hold them, and a target that cannot hold an image says so rather than dropping it silently (CRD-010).
  - 5. A card with front variants (CRD-009) converts all of its variants or none; a partial conversion is refused.
  - 6. The card's `sourceKey` is unchanged by a conversion, so a note that still generates this card does not produce a second one.
  - 7. A conversion is recorded with the from and to formats and the time, so a card that reads oddly a year later has an explanation.
  - 8. A test converts each pair of formats the validator allows and asserts the review history and due date are unchanged.
  - 9. A test attempts a conversion that would drop a cloze prompt and asserts the refusal lists the dropped part.
  - 10. A test asserts a conversion never writes a second card with the same `sourceKey`.
- **Data:** `cards` (exists) plus `cards.format`, `cards.converted_at`, `cards.converted_from` (`new` columns), migration number placeholder.
- **API and events:** `POST /api/cards/:id/convert` (`new`). Events `card.converted`.
- **UI:** a convert action on the card editor with the dropped-parts list.
- **Repo placement:** core `packages/core/src/cards/convert.ts` (`new`), tests (`new`).
- **Dependencies:** CRD-001, CRD-009, CRD-010, SES-003.
- **Acceptance:**
  - [ ] A conversion updates the existing row and keeps `revlog` valid.
  - [ ] An invalid conversion is refused and the card is untouched.
  - [ ] Every dropped part is listed before saving.
  - [ ] Front variants convert all or none.
  - [ ] `sourceKey` is unchanged.
- **Test plan:** a pairwise conversion test over the allowed formats; a dropped-part refusal test; a `sourceKey` test; a history-preserved test.
- **Sources:** our design; the card and review-log shapes are read from `packages/db/src/schema.ts`.
- **Baseline:** `[~]` the card table exists; there is no conversion path or format column.
- **Arabic and RTL:** Converted text keeps its own direction; the dropped-parts list is translated and mirrors.

### CFM-002 A bulk conversion previews the loss and can be undone for a stated window

- **Parent / sub-features:** CFM-001. Children CFM-002.1 (preview), CFM-002.2 (undo).
- **What it does:** A learner can convert many cards at once, sees exactly what each conversion would drop or change before it runs, and can undo the whole batch inside a stated window.
- **Rules and edge cases:**
  - 1. The preview is per card and lists what would be dropped, what would be merged and which cards cannot be converted at all, with the reason for each refusal.
  - 2. The batch writes one `batch_id` on every converted card, so an undo is one operation over a known set rather than a guess from timestamps.
  - 3. Undo restores the previous content for every card in the batch and leaves reviews made after the conversion alone, because those reviews happened on a real card.
  - 4. The undo window is stated in hours, and after it the batch is no longer undoable; the preview says the window before the run.
  - 5. A batch is bounded by a stated card count and by a stated time, and a batch over the bound is refused with the bound named rather than run in pieces silently.
  - 6. A batch never converts a card whose conversion would be refused on its own; the whole batch stops at the preview stage until the learner excludes those cards.
  - 7. The batch result reports converted, skipped and failed counts, and each failure names the card and the reason.
  - 8. A test runs a batch, undoes it and asserts every card's content is restored and its reviews are intact.
  - 9. A test asserts a review made after the conversion survives the undo.
  - 10. A test asserts a batch containing one unconvertible card is stopped at preview.
- **Data:** `card_conversion_batches(id, workspace_id, created_by, created_at, window_ends_at, state)` and a `batch_id` on the card row (`new`).
- **API and events:** `POST /api/cards/convert-batch` and `/convert-batch/:id/undo` (`new`). Events `card.batch_converted`, `card.batch_undone`.
- **UI:** the batch preview table and the undo toast.
- **Repo placement:** core `packages/core/src/cards/convert-batch.ts` (`new`), tests (`new`).
- **Dependencies:** CFM-001, CRD-001, SES-004.
- **Acceptance:**
  - [ ] The preview is per card and states every drop and refusal.
  - [ ] A batch carries one id and undoes as a unit.
  - [ ] Undo restores content and keeps later reviews.
  - [ ] The undo window is stated before the run.
  - [ ] A batch with an unconvertible card is stopped at preview.
- **Test plan:** a batch-undo test; a later-review-survives test; a preview-stop test; a bound-refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no batch path exists.
- **Arabic and RTL:** The preview table is translated and mirrors; card text keeps its direction.

### CFM-003 Splitting or merging cards states which card keeps the history

- **Parent / sub-features:** CFM-001. Children CFM-003.1 (split), CFM-003.2 (merge).
- **What it does:** When one card becomes two, or two become one, the app names which card keeps the existing review history and what the other one starts with, instead of letting the answer fall out of implementation order.
- **Rules and edge cases:**
  - 1. A split keeps the history on the original card and creates the second as new, and the confirmation says so in one line.
  - 2. The learner can choose the other way: the history stays on the original id but the original's content becomes the second part, which is offered because the reviewed material may be the part being split off.
  - 3. A merge of two cards keeps the history on the card with more reviews and folds the other card's reviews into it only by re-pointing them, never by copying, so no review is counted twice.
  - 4. A merge that would produce a `sourceKey` already used by another card is refused (DKC-005), because the note that generates both would then be ambiguous.
  - 5. A merge states which content wins, and the losing content is kept in the merge record for the stated undo window rather than discarded.
  - 6. Splitting a card that is suspended or buried carries that state to both parts, and the confirmation states it.
  - 7. A test splits a card and asserts one card keeps every review and the other starts with none.
  - 8. A test merges two cards and asserts the review count equals the sum and no review appears twice.
  - 9. A test asserts a merge with a duplicate `sourceKey` is refused.
- **Data:** `card_split_merge_records(id, kind, from_card_ids, to_card_ids, kept_history_on, created_at)` (`new`).
- **API and events:** `POST /api/cards/:id/split` and `POST /api/cards/merge` (`new`). Events `card.split`, `card.merged`.
- **UI:** split and merge actions with the history statement.
- **Repo placement:** core `packages/core/src/cards/split-merge.ts` (`new`), tests (`new`).
- **Dependencies:** CFM-001, DKC-005, SES-005, CRD-001.
- **Acceptance:**
  - [ ] A split states which card keeps the history and offers the other choice.
  - [ ] A merge re-points reviews and never copies them.
  - [ ] A duplicate `sourceKey` merge is refused.
  - [ ] The losing content is kept for the undo window.
  - [ ] Suspension state carries to both parts of a split.
- **Test plan:** a split-history test; a merge-count test; a duplicate-key refusal test; a suspended-split test.
- **Sources:** our design.
- **Baseline:** `[ ]` no split or merge path exists.
- **Arabic and RTL:** The confirmation sentences are translated; card text keeps its own direction.
