# 10.99 Find and replace across cards

Header: repo read at branch head `3ba09add` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the text surgery: replacing a string across many cards' fields from the browser. The browser's bulk actions are `17-card-browser-and-search.md` (CBR-003), whose count-first and undo rules this follows; the change log entry it writes is `52-a-decks-change-log.md` (CHS).

Read in the tree before writing:

- `17-card-browser-and-search.md` (CBR-001, CBR-003) for the selection and the bulk-action discipline
- `52-a-decks-change-log.md` (CHS) for the log line

### FNR-001 A literal string replaces across a stated field of a stated selection, with the count and a sample before it runs

- **Parent / sub-features:** CBR-003. Children FNR-001.1 (the operation), FNR-001.2 (the guardrails).
- **What it does:** From a browser selection, the learner picks a field, types the string to find and its replacement, sees how many cards match and a sample of the changes, and confirms.
- **Rules and edge cases:**
  - 1. The find string is literal, never a pattern: no regex, no wildcards, stated in the dialog, because a pattern engine here turns one typo into five hundred wrong cards and the undo window into the busiest feature we ship (the same restraint as RVK-001's fixed key set).
  - 2. Case sensitivity is one stated toggle, default on, because "us" and "US" are both real strings in a language deck.
  - 3. The preview names the match count and shows the first few cards' before-and-after, and the confirm names the count again, per CBR-003 rule 2's discipline.
  - 4. The replacement runs in one transaction, undoable through the same undo path as the other bulk actions, and the change log (CHS) gains one line naming the field, the count and the strings' lengths, never the strings themselves, because the log is a deck-facing record and the strings may be the card content itself.
  - 5. The operation refuses on media-bearing and generated-content fields, listed plainly, because a string swap inside an image reference or a TTS cache key corrupts links the learner cannot see.
  - 6. Replacement runs on the stored text only; it never touches scheduling, tags, or the note's other cards, and the dialog says so, because find-replace is text surgery, not card surgery.
  - 7. A match inside a cloze or an answer marker (CRD's format rules) is counted and shown but refused at run time with the affected cards listed, because rewriting a cloze index invalidates the card's own structure.
  - 8. Arabic text matches follow the same normalization option as the browser search (CBR-001 rule 6), offered as a stated toggle separate from case, because diacritics and case are different axes in Arabic.
  - 9. A test replaces a string across a hundred cards, asserts the undo restores all of them, and asserts a cloze-containing match was refused and listed.
- **Data:** none; the undo rides CBR-003's existing path.
- **API and events:** `POST /api/cards/bulk-replace` with the selection query, field, strings and toggles (`new`); the undo event rides CBR-003's.
- **UI:** the dialog with the preview; the refused-matches list.
- **Repo placement:** the operation beside CBR-003's bulk runner (`packages/core` cards lane, `new`); the dialog in `apps/web` (`new`).
- **Dependencies:** CBR-001, CBR-003; CHS; CRD's format rules.
- **Acceptance:**
  - [ ] Literal only, count-first, one transaction, undoable, logged by shape not content.
  - [ ] Media and generated fields refuse; cloze matches list and refuse.
- **Test plan:** the undo-round-trip test; the cloze-refusal test; an Arabic normalization test.
- **Sources:** our design; literal-only find-replace with preview is the ordinary safe shape.
- **Baseline:** [ ] verify CBR-003's undo path generalizes to a text mutation before routing through it.
- **Arabic and RTL:** the dialog mirrors; the toggles' labels localize; matching honors the stated normalization.

### FNR-002 The replacement never runs across decks the learner cannot see

- **Parent / sub-features:** FNR-001.
- **What it does:** The operation's selection is the browser's current query, which is already scoped to what the learner may read; the dialog restates the scope in one line.
- **Rules and edge cases:**
  - 1. No "search everywhere" scope exists for replacement beyond the browser's own corpus, because an editor is not a consent surface for decks it cannot show.
  - 2. In a shared or course context (08's family), the learner's own copies are the corpus; the author's originals are unreachable by design, and the scope line says "your cards".
- **Data:** none.
- **API and events:** none.
- **UI:** the scope line in the dialog.
- **Repo placement:** with FNR-001.
- **Dependencies:** FNR-001; 08's family.
- **Acceptance:**
  - [ ] The corpus is the visible one, restated in the dialog.
- **Test plan:** a scope test against a shared deck.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the scope line localizes.
