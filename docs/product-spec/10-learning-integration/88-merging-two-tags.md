# 10.88 Merging two tags

Header: repo read at branch head `a00bf9d9` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the collision case the tag rules leave open: renaming a tag onto a name that already exists, which is a merge of two tags. Tag rules are `06-decks-hierarchy-and-settings.md` (DKC-009); renaming alone is DKC-009 rule 5; a tag's note is `83-a-note-on-a-tag.md` (TGN-001); suspending a tag is `75-suspending-a-whole-tag.md` (TSP-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards.tags` (line 135's family) for the storage

### TMG-001 Renaming a tag onto an existing tag merges them, with the counts named before it happens

- **Parent / sub-features:** DKC-009. Children TMG-001.1 (the merge), TMG-001.2 (what combines).
- **What it does:** When a rename's target is an existing tag, the action becomes a merge: every card carrying the source tag carries the target instead, and the source tag is gone.
- **Rules and edge cases:**
  - 1. The merge is offered, not silent: renaming onto an existing name opens a confirmation that says "merge A into B" with both card counts and the union count, because a rename that quietly swallows a tag is a filing accident.
  - 2. The merge runs in one transaction like a rename (DKC-009 rule 5), and a card carrying both tags ends with the target once, never twice.
  - 3. Normalization applies before the collision check (DKC-009 rule 2): renaming `Cells` onto `cells` is a merge, not a new tag, and the stored spelling is the target's.
  - 4. A merge into a hierarchical tag (`a::b`) places every source card under that exact node; the source's own children are not re-homed automatically, and the confirmation lists them, because re-rooting a subtree is a separate decision.
  - 5. The source tag's note (TGN-001) is offered for the target: kept as the target's note when the target has none, shown side by side for the learner to resolve when both have one, and never silently discarded.
  - 6. A suspended source tag (TSP-001) merges its suspension into the target's: cards suspended by the source stay suspended, and the target's ordinary cards stay ordinary, because the hold belongs to the batch, not the name.
  - 7. The merge lands in the deck change log (52's family) as one entry naming source, target and counts, so a surprise merge can be traced.
  - 8. Undo restores both tags with their cards as they were, using the same undo path as other bulk card changes (CBR-003's family), because merges are the bulk edit people regret.
  - 9. The merge is refused while the source or target name violates the tag rules (DKC-009 rule 3), with the rule named.
- **Data:** none new; merges write `cards.tags` only.
- **API and events:** the rename route gains the merge outcome (`new` response kind); a `tags.merged` event with source, target and counts.
- **UI:** the merge confirmation naming both counts; the note-resolution step when both tags have notes.
- **Repo placement:** the merge path next to the rename code (`new` branch); the confirmation in the tag editing surface. No schema change; the work is the collision branch and the log entry.
- **Dependencies:** DKC-009; TGN-001; TSP-001; CBR-003 for the undo path; 52's family for the change log.
- **Acceptance:**
  - [ ] Rename onto an existing tag offers the merge with all three counts.
  - [ ] Cards carrying both end with one; notes and suspensions combine as stated.
  - [ ] The merge is logged and undoable.
- **Test plan:** a merge-count test; a both-tags dedupe test; a note-resolution test; an undo test.
- **Sources:** our design; DKC-009 owns the underlying rename mechanics.
- **Baseline:** [ ] verify the bulk-undo path covers tag writes before promising rule 8.
- **Arabic and RTL:** tag names keep their script through the merge; the confirmation renders both names in their own direction with the counts in locale digits.

### TMG-002 A merge never changes what a filtered session means mid-session

- **Parent / sub-features:** TMG-001.
- **What it does:** A session already built on a tag filter keeps its card list; the merge applies to the next build, so a study session never rewrites its own queue.
- **Rules and edge cases:**
  - 1. A session in progress is untouched; its cards were chosen at build time (SES-009), and the queue is a snapshot.
  - 2. A saved search (57's family) naming the source tag is flagged on next open: the tag no longer exists, and the search offers the target instead, per the missing-tag handling the search surface already states ([ ] verify 57's missing-tag rule; if none exists, this file's rule stands as the stated behavior).
  - 3. The merge does not touch scheduling: no due date, state or interval changes, because tags are filing, not timing.
- **Data:** none.
- **API and events:** none.
- **UI:** the saved-search flag as stated.
- **Repo placement:** the flag in the saved-search surface (`new` check).
- **Dependencies:** SES-009; 57's family.
- **Acceptance:**
  - [ ] An in-progress session is untouched by a merge.
  - [ ] A saved search on the source tag is flagged and offered the target.
- **Test plan:** a session-snapshot test; a saved-search flag test.
- **Sources:** our design.
- **Baseline:** [ ] verify the missing-tag rule in 57 as noted in rule 2.
- **Arabic and RTL:** the flag text is localized with the tag names in their own script.
