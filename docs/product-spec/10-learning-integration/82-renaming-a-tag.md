# 10.82 Renaming a tag

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns changing a tag's name everywhere it hangs: the mechanics, the collisions, and the record. Tags live on `cards.tags` (line 122's family); tag suspension is TSP-001's family; the browser's tag filter is 17's family.

Read in the tree before writing:

- Tags are strings on cards, not rows in a table, so a rename is a bulk edit with all the honesty a bulk edit owes: a count, a record, a reverse.

### RTG-001 Renaming a tag rewrites every card that carries it in one recorded batch, with the count stated before it happens

- **Parent / sub-features:** root of 10.82, beside 17 (browser). Children RTG-002 (collisions and normalization), RTG-003 (undo and the record).
- **What it does:** From the tag list or the browser, the owner renames a tag; the confirm states how many cards carry it; one batch updates them all.
- **Rules and edge cases:**
  - 1. The confirm shows the affected card count and the decks they span, per the bulk-act discipline (FGT-002's family), because renaming "exam2" is trivial and renaming "biology" touches a semester, and the owner deserves to know which before committing.
  - 2. The batch records itself with old and new names, card count and timestamp, per the bulk-record rule, because a mass rewrite with no record is unanswerable the day a card looks wrong.
  - 3. Cards carry the new name exactly once: a card holding both spellings from earlier drift ends with one, because rename must heal duplicates, not multiply them.
  - 4. Suspended and buried cards are renamed too, per the everything-in-scope rule, because a tag rename that skips sleeping cards leaves a fossil that resurfaces on resume.
  - 5. A test renames a tag across decks and card states and asserts the rewrite, the dedup and the record.
- **Data:** `cards.tags` updates; the batch rides `bulk_operations` (migration placeholder 060's family).
- **API and events:** `tag_rename` mutation. Event `tag.renamed` with old, new and count.
- **UI:** the rename action with its count confirm.
- **Repo placement:** core `packages/core/src/cards.ts` (`new`), tests (`new`).
- **Dependencies:** FGT-002, PRM-040.
- **Acceptance:**
  - [ ] Count and decks stated before.
  - [ ] One batch, recorded.
  - [ ] All card states in scope.
- **Test plan:** a cross-deck test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tag rename exists; tags are per-card strings only.
- **Arabic and RTL:** The confirm is translated; tag text keeps its own direction.

### RTG-002 Renaming to an existing tag merges them, stated plainly, and normalization prevents twins the eye cannot tell apart

- **Parent / sub-features:** RTG-001. Children RTG-002.1 (the merge case), RTG-002.2 (normalization).
- **What it does:** Renaming onto an existing tag name merges the two tags into one; leading and trailing whitespace and case-only variants normalize before comparison.
- **Rules and edge cases:**
  - 1. The merge case is stated at the confirm ("this merges two tags into one") with both counts, because merging is a different act from renaming and the owner must know which one they are doing.
  - 2. Case-only differences normalize: "Biology" and "biology" are one tag, because case-sensitive tags are two tags to the eye and one to the intent, and the split only ever shows up as missing cards in a filter.
  - 3. Whitespace and invisible characters normalize at save, because a tag with a trailing space is a duplicate the browser cannot explain.
  - 4. Tag suspension settings (TSP-001's family) on either tag are stated at the merge with the surviving rule (the target tag's settings win), because silently dropping a suspension the owner set is a scheduling change smuggled inside a rename.
  - 5. A test merges a suspended tag into an unsuspended one and asserts the stated surviving setting and the confirm's warning.
- **Data:** no new storage; the batch record carries the merge fact.
- **API and events:** the rename mutation with a merge flag in the result.
- **UI:** the merge warning in the confirm.
- **Repo placement:** core `packages/core/src/cards.ts` (`new`), tests (`new`).
- **Dependencies:** RTG-001, TSP-001.
- **Acceptance:**
  - [ ] Merge stated with both counts.
  - [ ] Case and whitespace normalized.
  - [ ] Suspension rules stated, target wins.
- **Test plan:** a merge test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tag merge or normalization rules exist.
- **Arabic and RTL:** The warning is translated.

### RTG-003 A rename is undoable as one act inside the bulk-undo window, and the audit line names both spellings

- **Parent / sub-features:** RTG-001. Children RTG-003.1 (the undo), RTG-003.2 (the audit line).
- **What it does:** The rename rides the bulk family's undo window; undo restores the old name on exactly the cards the batch touched.
- **Rules and edge cases:**
  - 1. Undo restores by the batch record, per the bulk-undo discipline (FGT-002's family), including splitting a merge back into two tags, because an undo that cannot reverse a merge is a merge with no brakes.
  - 2. Cards edited after the rename keep their edits; undo returns only the tag name, per the partial-undo honesty rule, because time passed and other acts count.
  - 3. The audit log records the rename with old and new names, count and actor (PRM-040's rules), because a mass content rewrite is exactly the class of act the audit log exists for.
  - 4. After the window the rename stands and the audit line is the record, per the window discipline.
  - 5. A test renames, edits a card, undoes, and asserts the name restore with the edit preserved.
- **Data:** the batch record and audit rows.
- **API and events:** `tag_rename_undo` mutation. Event `tag.rename_undone`.
- **UI:** the undo affordance in the deck history.
- **Repo placement:** core `packages/core/src/cards.ts` (`new`), tests (`new`).
- **Dependencies:** RTG-001, FGT-002, PRM-040.
- **Acceptance:**
  - [ ] Undo restores, merges split back.
  - [ ] Later edits survive.
  - [ ] Audited both spellings.
- **Test plan:** a partial-undo test.
- **Sources:** our design.
- **Baseline:** `[ ]` no rename undo exists.
- **Arabic and RTL:** The history entry is translated.
