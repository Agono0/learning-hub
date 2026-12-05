# 10.58 A duplicate warning when saving a card

Header: repo read at branch head `aed0a1e3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the save-time check that tells an author the card they are writing looks like one that already exists. Within-card duplicate answers and variants are `05-card-formats-and-authoring.md`; import-time duplicates are `13-anki-import.md`; the on-demand health check that finds duplicate `sourceKey` claims is `25-card-data-health-check.md` (CHK-001's family); note-to-card idempotency is LRN-001's family. This file is the moment of authoring, and none of those cover it.

Read in the tree before writing:

- `packages/core/src/db.ts` `cards.content` is the JSON payload per type; the comparison reads the same normalized text the editor validates, so the check and the save see the same value.
- CHK-001's discipline applies: the warning reports and never blocks, because a deliberate near-duplicate (a minimal pair, a reversed pair per 34's file) is legitimate content.
- The check is local and cheap: it runs against the target deck first, because that is where accidents happen, and widens only by the author's choice.

### DCW-001 Saving a card warns when its normalized text matches an existing card's, and never blocks the save

- **Parent / sub-features:** root of 10.58. Children DCW-002 (what "matches" means), DCW-003 (the warning's actions).
- **What it does:** When the author saves a card, the editor compares its normalized text against existing cards and, on a match, shows a warning naming the matches; the save always remains possible.
- **Rules and edge cases:**
  - 1. The warning is advisory and the save button never disappears, per CHK-001's report-not-block discipline, because minimal pairs and reversed pairs (34's file) are near-duplicates on purpose.
  - 2. The check runs against the target deck and its subdecks by default, with a one-tap widening to the whole library, because the common accident is re-adding a card to the deck it already lives in.
  - 3. The comparison uses the normalized text the save validates (trimmed, case-folded, markup-stripped), so "the same card with different spacing" matches and "a different card with the same word count" does not.
  - 4. A card being edited is never compared against itself, and its previous saved text is excluded from the match set, because the common save is a small fix, not a new duplicate.
  - 5. The warning names each match with its deck and a one-line preview, and opens the match in place, because "a duplicate exists" without the card is a riddle, not a warning.
  - 6. A test saves a true duplicate and asserts the warning names it with deck and preview.
  - 7. A test saves a near-miss (same length, different content) and asserts no warning.
  - 8. A test edits a card's typo and asserts no self-match fires.
- **Data:** no new tables; the check reads `cards` with a normalized-text comparison (`new` index or computed key, placeholder), migration number placeholder.
- **API and events:** a `cards.duplicateCheck` read (`new`). No new events.
- **UI:** the editor's save-time warning row with its matches.
- **Repo placement:** core `packages/core/src/cards/duplicate-check.ts` (`new`), `apps/flutter` card editor (`existing`), tests (`new`).
- **Dependencies:** CHK-001, CRD-001.
- **Acceptance:**
  - [ ] Advisory only; the save never blocks.
  - [ ] Deck-first scope with a library widening.
  - [ ] Normalized comparison, not raw text.
  - [ ] Self and previous text are excluded.
- **Test plan:** a true-duplicate test; a near-miss test; a self-exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no save-time check exists; CHK-001's check runs on demand only.
- **Arabic and RTL:** The warning is translated; previews keep their direction.

### DCW-002 "Matches" means the front side matches; differing backs are still named as matches with the difference shown

- **Parent / sub-features:** DCW-001. Children DCW-002.1 (the rule), DCW-002.2 (the reversed-pair exemption).
- **What it does:** The match rule compares the card's front (the prompt side per its type); a front match with a different back is still reported, with the difference visible, because that is the most instructive near-duplicate.
- **Rules and edge cases:**
  - 1. The front side per the card's type (CRD-001's family owns type shapes) is the compared text, because the prompt is what makes two cards the same question.
  - 2. A front match with a different back is reported with both backs shown side by side, because the author deciding between "duplicate" and "improvement" needs the difference, not a verdict.
  - 3. A card in a reversed pair (34's file) never warns against its own sibling, because that pair is one authored unit by design, and warning about it would teach authors to dismiss the warning.
  - 4. Suspended, buried and retired cards join the match set and are labeled with their state, because a retired card (RTD-001's family) re-added by accident is exactly the accident this warning exists for.
  - 5. A test asserts front-match-with-different-back shows both backs.
  - 6. A test asserts a reversed sibling never warns.
  - 7. A test asserts a retired match is labeled.
- **Data:** none.
- **API and events:** the `cards.duplicateCheck` read. No new events.
- **UI:** the match rows with their back comparison.
- **Repo placement:** core `packages/core/src/cards/duplicate-check.ts` (`new`), tests (`new`).
- **Dependencies:** DCW-001, CRD-001, RTD-001.
- **Acceptance:**
  - [ ] The front is the compared side.
  - [ ] Different backs are shown, not judged.
  - [ ] Reversed siblings are exempt.
  - [ ] Retired matches are labeled.
- **Test plan:** a difference test; a sibling test; a retired test.
- **Sources:** our design.
- **Baseline:** `[ ]` no match rule exists.
- **Arabic and RTL:** The comparison view mirrors for RTL text.

### DCW-003 The warning's actions are: save anyway, open the match, or merge by editing the match

- **Parent / sub-features:** DCW-001. Children DCW-003.1 (the actions), DCW-003.2 (the quiet list).
- **What it does:** From the warning, the author can save anyway, jump to the matching card, or discard the draft and edit the match instead; an author who regularly saves anyway can quiet the warning per deck.
- **Rules and edge cases:**
  - 1. The three actions are exactly: save anyway (the draft saves unchanged), open the match (the draft stays pending), and edit the match instead (the draft discards with a stated confirm), because a fourth path is where drafts get lost.
  - 2. Merging is never automatic: the author improves the existing card by editing it, because an automatic merge of two texts produces a third text nobody wrote (contrast CFM-003's stated split-merge rules for existing cards).
  - 3. The warning can be quieted per deck by an author choice, recorded in the deck's settings, and the quiet state is visible in those settings, because vocabulary drilling decks legitimately hold near-identical cards and a warning that always fires becomes wallpaper.
  - 4. The quiet list never affects the on-demand health check (CHK-001's family), because the author's editing convenience is not a data-quality policy.
  - 5. A test saves anyway and asserts the duplicate exists with both texts intact.
  - 6. A test quiets a deck and asserts the warning stops there and nowhere else.
  - 7. A test runs the health check and asserts quieted decks still report.
- **Data:** `decks.duplicate_warning_quiet INTEGER NOT NULL DEFAULT 0` (`new` column), migration number placeholder.
- **API and events:** the deck-settings write path. No new events.
- **UI:** the warning's three actions and the deck setting.
- **Repo placement:** core `packages/core/src/cards/duplicate-check.ts` (`new`), tests (`new`).
- **Dependencies:** DCW-001, CHK-001, CFM-003, DKC-001.
- **Acceptance:**
  - [ ] Three actions, no automatic merge.
  - [ ] Quiet is per deck and visible.
  - [ ] The health check ignores the quiet list.
- **Test plan:** a save-anyway test; a quiet test; a health-check test.
- **Sources:** our design.
- **Baseline:** `[ ]` no warning actions exist.
- **Arabic and RTL:** The actions are translated.
