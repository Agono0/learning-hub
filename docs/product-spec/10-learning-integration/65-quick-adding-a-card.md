# 10.65 Quick-adding a card

Header: repo read at branch head `5d3fef7d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the fastest path from thought to card: one small entry point, front and back, done. Card formats and the full editor are `05-card-formats-and-authoring.md` (CRD-001's family); note-to-card conversion is `01-notes-to-learning.md` (LRN-001's family); importing is 13's and 23's files.

Read in the tree before writing:

- CRD-001's family owns what a card is per type; the quick add creates the default type's card with front and back, and every editor rule (validation, normalization, the duplicate warning of DCW-001's family) applies unchanged.
- LRN-001's note-to-card path is the deliberate route from notes; the quick add is for the card that was never a note, and the two never pretend to be each other.
- `packages/core/src/db.ts` `cards` requires a deck: the quick add's target deck is chosen once and remembered, per this file's rules.

### QAD-001 A card can be added from a small always-reachable form: front, back, a remembered deck, save

- **Parent / sub-features:** root of 10.65. Children QAD-002 (what the form does and does not offer), QAD-003 (the record and the honesty rules).
- **What it does:** A quick-add entry point on the deck list and the main screens opens a small form with front and back fields and the last-used deck pre-selected; saving creates the card and keeps the form open for the next one.
- **Rules and edge cases:**
  - 1. The form asks for front, back and deck, nothing else: no type picker, no tags, no scheduling, because a quick path that grows options stops being quick, and the full editor (CRD-001's family) is one tap away for everything else.
  - 2. The deck defaults to the last-used quick-add deck, changeable in the form, because the common case is a run of cards for one deck, and re-picking per card is the friction this feature exists to remove.
  - 3. Saving keeps the form open, emptied, with the deck kept and a quiet confirmation naming the saved card's deck, because the flow is "another one," and a confirmation that blocks the next thought is friction wearing a badge.
  - 4. The created card is an ordinary new card in every respect: default type, due under the deck's own new-card rules (06's file), validated and normalized exactly as the editor validates (CRD-001's family), because a quick card with special rules is a second card kind, and there is one kind of card.
  - 5. The duplicate warning (DCW-001's family) runs on save exactly as in the editor, because a quick path that skips the warning becomes the duplicate factory.
  - 6. A test quick-adds three cards and asserts the kept deck, the quiet confirmations and ordinary new-card state.
  - 7. A test asserts validation and the duplicate warning run identically to the editor's.
  - 8. A test changes the deck mid-run and asserts the new default sticks.
- **Data:** no new columns; the last-used deck rides the device's local view state (`new` local key).
- **API and events:** the ordinary card create path (CRD-001's family). No new events.
- **UI:** the quick-add entry points and the small form.
- **Repo placement:** `apps/flutter` quick-add sheet (`new`), core card create (`existing`), tests (`new`).
- **Dependencies:** CRD-001, DCW-001, LRN-001.
- **Acceptance:**
  - [ ] Three fields only.
  - [ ] The deck is remembered per device.
  - [ ] Save keeps the form open with a quiet confirmation.
  - [ ] Cards are ordinary new cards.
- **Test plan:** a flow test; a validation test; a deck-default test.
- **Sources:** our design.
- **Baseline:** `[ ]` no quick add exists; the full editor is the only path.
- **Arabic and RTL:** The form and the confirmation are translated.

### QAD-002 What the form never does: no types, no scheduling, no batch paste

- **Parent / sub-features:** QAD-001. Children QAD-002.1 (the exclusions), QAD-002.2 (the escape hatches).
- **What it does:** The quick-add form deliberately excludes type selection, scheduling fields and multi-card entry; each exclusion names where the real path lives.
- **Rules and edge cases:**
  - 1. There is no type picker: the card takes the deck's or the app's default type, and changing type means the full editor or CFM-001's conversion, because a type picker in the quick path re-opens every type's required-field complexity the form exists to avoid.
  - 2. There are no scheduling fields: no due date, no steps, no interval, because hand-scheduling has its own file (RSC-001's family) with its own consequence statements, and a quick date field would import none of them.
  - 3. There is no paste-a-list batch mode: a run of cards is the open form's own flow, and bulk text import belongs to 23's importing file, because a half-parser for pasted text in a quick form is where mangled cards come from.
  - 4. Each exclusion is one tap from its real path: the form links the full editor with the current front and back carried over, because a quick path that traps text is a quick path people stop using.
  - 5. A test opens the editor from quick add and asserts the text carries over.
  - 6. A test asserts no scheduling control exists in the form.
- **Data:** none.
- **API and events:** none.
- **UI:** the editor link with carry-over.
- **Repo placement:** `apps/flutter` quick-add sheet (`new`), tests (`new`).
- **Dependencies:** QAD-001, CRD-001, CFM-001, RSC-001.
- **Acceptance:**
  - [ ] No type picker; default type.
  - [ ] No scheduling fields.
  - [ ] No batch paste.
  - [ ] Editor handoff carries the text.
- **Test plan:** a carry-over test; an exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such exclusions exist.
- **Arabic and RTL:** The links are translated.

### QAD-003 Quick-added cards are indistinguishable afterwards, and the count of a run is shown at the end

- **Parent / sub-features:** QAD-001. Children QAD-003.1 (no special marking), QAD-003.2 (the run summary).
- **What it does:** A quick-added card carries no mark of its origin; closing the form after a run shows a one-line count of cards added and where they went.
- **Rules and edge cases:**
  - 1. The card's `source` field stays as the editor would leave it: no "quick" provenance, because origin is not a fact about the card, and a provenance column is how filters and exports grow special cases (XAR-001's stated-contents discipline).
  - 2. The change log (CHS-001's family) records each created card as an ordinary creation, because the deck's history is about what changed, not which door it came through.
  - 3. Closing the form after adding cards shows one line: how many were added and to which deck or decks, because a run of fifteen saves with fifteen quiet toasts leaves the learner unsure the last one landed.
  - 4. An interrupted run (app closed mid-form) loses only the unsaved front and back: saved cards are saved, stated on reopen, because a quick path that loses committed work is not quick, it is risky.
  - 5. A test adds cards and asserts no origin marks anywhere: card fields, change log, exports.
  - 6. A test closes after a run and asserts the one-line count.
  - 7. A test kills the app mid-form and asserts only the unsaved text is gone.
- **Data:** none.
- **API and events:** none.
- **UI:** the closing line.
- **Repo placement:** `apps/flutter` quick-add sheet (`new`), tests (`new`).
- **Dependencies:** QAD-001, CHS-001, XAR-001.
- **Acceptance:**
  - [ ] No provenance marks anywhere.
  - [ ] Ordinary change-log entries.
  - [ ] A one-line run count on close.
  - [ ] Interruptions lose only unsaved text.
- **Test plan:** a no-mark test; a count test; an interruption test.
- **Sources:** our design.
- **Baseline:** `[ ]` no run accounting exists.
- **Arabic and RTL:** The closing line is translated.
