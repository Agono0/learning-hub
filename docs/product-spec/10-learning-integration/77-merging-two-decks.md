# 10.77 Merging two decks

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns folding one deck into another and retiring the empty shell. Merging two cards is CRD-006's family (MDC's family in 74); duplicating a deck is DUP-001's family; the hierarchy is DKC-001's family.

Read in the tree before writing:

- Decks hold settings (`decks` table, line 93) and cards hold scheduling state (line 120), so a merge is a move of cards plus a decision about settings, never a card-data rewrite.

### MDK-001 Merging moves every card from the source deck into the target with all scheduling state intact, then retires the source

- **Parent / sub-features:** root of 10.77, beside DKC-003 (moving cards). Children MDK-002 (settings and naming), MDK-003 (undo and the audit trail).
- **What it does:** The owner picks a source and a target; all source cards move into the target keeping their states, tags, flags and review history; the source deck is deleted with its empty shell stated.
- **Rules and edge cases:**
  - 1. Cards move with their `revlog` history and FSRS state untouched, per the append-only history rule, because a merge is an organization act and must not rewrite learning history.
  - 2. Duplicate cards across the two decks are not auto-merged: the merge completes and the duplicate finder (CRD-004's family) is offered as the next step, because silently collapsing cards during a deck merge buries a decision the owner should make looking at both cards.
  - 3. The confirm states the counts (cards moved, subdecks affected) and the source's fate, and requires the target name typed when the source has more than a stated threshold of cards, because deck merges are a top-three "I didn't mean that" act and the confirm is the only speed bump.
  - 4. Merging a deck into itself or into its own subdeck is refused with the reason, because cycles in the hierarchy are a corruption class, not a style choice (DKC-001's family).
  - 5. A test merges decks with shared duplicates and asserts the move, the untouched history and the duplicate-finder offer.
- **Data:** `cards.deckId` updates; the source `decks` row is deleted; the act logs to the audit log (PRM-040).
- **API and events:** `deck_merge` mutation with source and target ids. Event `deck.merged` with counts.
- **UI:** the merge dialog with both decks, counts and the confirm.
- **Repo placement:** core `packages/core/src/decks.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-001, DKC-003, CRD-004, PRM-040.
- **Acceptance:**
  - [ ] Cards and history move intact.
  - [ ] Duplicates surfaced, not auto-merged.
  - [ ] Cycles refused.
- **Test plan:** a merge-with-duplicates test; a cycle test.
- **Sources:** our design.
- **Baseline:** `[ ]` no deck merge exists; only card moves (DKC-003).
- **Arabic and RTL:** The dialog is translated and mirrors with the deck names in place.

### MDK-002 The surviving deck keeps its own settings, and the source's settings are shown as retired, not silently inherited

- **Parent / sub-features:** MDK-001. Children MDK-002.1 (the settings rule), MDK-002.2 (naming).
- **What it does:** The target's settings win wholesale; the merge dialog lists the source's differing settings as a retired summary so the owner sees what stops applying.
- **Rules and edge cases:**
  - 1. Target-wins, never a per-setting picker, because a settings matrix inside a merge dialog is a second product hidden in a modal, and the owner can change the target's settings afterwards with the normal screens.
  - 2. The retired summary lists only the differences that matter for scheduling (retention target, new-card caps, leech threshold), because a full diff of two settings objects is noise and the scheduling-relevant ones are what the owner will feel tomorrow.
  - 3. Cards keep their own per-card overrides, because per-card state is the card's, not the deck's, and a merge is not an excuse to flatten it.
  - 4. The target keeps its name; renaming afterwards is the existing rename act, because letting a merge silently rename things chains two acts into one and confuses the audit trail.
  - 5. A test merges decks with differing retention targets and asserts the target's settings hold and the summary lists the difference.
- **Data:** no new storage; the audit entry records the retired settings summary.
- **API and events:** the merge mutation payload.
- **UI:** the retired-settings summary in the dialog.
- **Repo placement:** core `packages/core/src/decks.ts` (`new`), tests (`new`).
- **Dependencies:** MDK-001, DKC-002, SCH-007.
- **Acceptance:**
  - [ ] Target settings win.
  - [ ] Differences shown, not inherited.
  - [ ] Per-card overrides survive.
- **Test plan:** a differing-settings test.
- **Sources:** our design.
- **Baseline:** `[ ]` no merge settings rule exists.
- **Arabic and RTL:** The summary is translated.

### MDK-003 A merge is undoable as one act for a stated window, and the audit log keeps the before and after

- **Parent / sub-features:** MDK-001. Children MDK-003.1 (the undo window), MDK-003.2 (what undo restores).
- **What it does:** For a stated window (days) after the merge, an undo entry in the deck's history restores the source deck with its cards and settings.
- **Rules and edge cases:**
  - 1. Undo restores the source deck shell, moves back exactly the cards the merge moved (tracked by the batch id), and restores the retired settings, because "undo" that returns a differently-shaped deck is not undo.
  - 2. Cards edited or moved after the merge are not yanked back: undo restores the source deck and returns only cards that still sit where the merge put them, listing the ones it leaves alone, per the partial-undo honesty discipline, because time passed and other acts count.
  - 3. After the window the merge stands and the audit entry remains the record, per the audit family's permanence rule, because an eternal undo is a second source of truth.
  - 4. The audit log records the merge with both decks' ids, the counts and the settings summary (PRM-040's rules), because a bulk destructive act without an audit line is how "where did my deck go" tickets are born.
  - 5. A test merges, edits two cards elsewhere, undoes, and asserts the partial restore with its stated exceptions.
- **Data:** the batch record on `bulk_operations`; audit rows.
- **API and events:** `deck_merge_undo` mutation. Event `deck.merge_undone`.
- **UI:** the undo entry in deck history with its window stated.
- **Repo placement:** core `packages/core/src/decks.ts` (`new`), tests (`new`).
- **Dependencies:** MDK-001, FGT-002, PRM-040.
- **Acceptance:**
  - [ ] Undo restores within the window.
  - [ ] Post-merge edits are respected and listed.
  - [ ] Full audit line.
- **Test plan:** a partial-undo test.
- **Sources:** our design.
- **Baseline:** `[ ]` no merge undo exists.
- **Arabic and RTL:** The history entry is translated.
