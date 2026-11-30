# 10.49 Resetting progress

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns starting over: wiping the scheduling state of a card, a deck, or a whole account's study history, with the size of the loss stated before it happens. Card state is `04-review-session-and-card-state.md` (SES-001's family); the review log is append-only (`revlog`); retiring is `46-retiring-a-card.md` (RTD-001); deleting is CBR-001's family.

Read in the tree before writing:

- `revlog` is append-only with `revlog_undos` as tombstones; a reset never rewrites history, it changes the card's current state and the reset itself is recorded, per RST-001.
- A fresh card is state `0` (New) with zeroed FSRS fields; the schema's defaults are the target the reset writes.
- Retiring (RTD) and deleting (CBR) are the neighbours; RST-002 keeps the three apart where they are offered.

### RST-001 A reset returns cards to new, keeps history, and says exactly what is lost

- **Parent / sub-features:** root of 10.49. Children RST-002 (scopes and neighbours), RST-003 (the record).
- **What it does:** The owner resets a card, a deck's cards, or a filtered browser selection; each card returns to new with zeroed scheduling state, and the confirm states what is lost and what is kept.
- **Rules and edge cases:**
  - 1. The confirm states it plainly: the cards become new again, every interval and every ease is gone, and the history of past reviews stays on the record.
  - 2. A reset writes each card's state to the schema's new-card defaults and clears `due` to now, `learningStep`, `buryUntil`, flags that imply schedule state, and any snooze, because a half-reset is a bug farm.
  - 3. History is never deleted: `revlog` keeps every past review, and the reset appends a marker row (RST-003), so the log stays the truth of what happened.
  - 4. Content, tags, notes (PNT-001's family) and media are untouched; a reset is about memory state, not about the card.
  - 5. Resetting a reversed twin (RCP-001's family) asks about the pair, because one twin new and the other fluent is a coherent choice only if made on purpose.
  - 6. A test resets a studied card and asserts new-card state, cleared schedule fields and intact history.
  - 7. A test resets a deck and asserts content, tags and notes survive.
  - 8. A test resets one twin and asserts the pair question.
- **Data:** card state writes; `revlog` marker rows (RST-003). No new columns.
- **API and events:** `POST /api/cards/reset` with a scope (`new`). Events `cards.reset` with the scope and count.
- **UI:** the reset action with its loss-stating confirm, on the card menu, the deck menu and the browser selection.
- **Repo placement:** core `packages/core/src/cards/reset.ts` (`new`), tests (`new`).
- **Dependencies:** SES-001, CBR-001, RTD-001, RCP-001.
- **Acceptance:**
  - [ ] The confirm states the loss and the kept history.
  - [ ] Every schedule field returns to new-card defaults.
  - [ ] `revlog` is never rewritten.
  - [ ] Content, tags, notes and media survive.
  - [ ] Twins are asked about.
- **Test plan:** a state test; a survival test; a twin test.
- **Sources:** our design; the schema defaults were read in the tree.
- **Baseline:** `[ ]` no reset exists.
- **Arabic and RTL:** The confirm is translated; its plainness matters in both languages.

### RST-002 The three scopes are card, deck and selection, and reset is never disguised as delete

- **Parent / sub-features:** RST-001. Children RST-002.1 (the scopes), RST-002.2 (the menu boundary).
- **What it does:** Reset is offered at three scopes with the same confirm shape; in every menu it sits apart from delete and retire, with its own gloss.
- **Rules and edge cases:**
  - 1. The scopes are the card, the whole deck, and the browser's filtered selection; each confirm names its count, and the deck scope names the deck.
  - 2. The deck scope asks a second time when the deck holds more than a stated number of studied cards, because wiping a year of three thousand cards deserves one more breath.
  - 3. The menu gloss is "become new again, history kept", beside retire's "I know this" and delete's "this should not exist" (RTD-002's family), so the three are never confused at the moment of choice.
  - 4. A reset is never offered as part of a delete or an import flow; it is a study decision, not a housekeeping one.
  - 5. A card in an exam-prep course (XPR-001's family) resets like any other, and the exam's readiness figures recompute from the new state honestly, never smoothed.
  - 6. A test asserts the three scopes with their counts and the second confirm over the threshold.
  - 7. A test resets inside a course and asserts the readiness figures drop accordingly.
- **Data:** no new data.
- **API and events:** part of RST-001's route. No new events.
- **UI:** the scoped actions and the double confirm.
- **Repo placement:** core `packages/core/src/cards/reset.ts` (`new`), tests (`new`).
- **Dependencies:** RST-001, RTD-002, XPR-001, DKC-001.
- **Acceptance:**
  - [ ] Three scopes, each with a named count.
  - [ ] A second confirm over a stated size.
  - [ ] The menu gloss keeps reset apart from retire and delete.
  - [ ] Readiness figures recompute honestly.
- **Test plan:** a scope test; a threshold test; a course test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scopes exist.
- **Arabic and RTL:** The glosses are translated with the same care as RTD-002's.

### RST-003 Every reset is on the record, and the record is what a later regret reads

- **Parent / sub-features:** RST-001. Children RST-003.1 (the marker), RST-003.2 (no undo).
- **What it does:** A reset appends a marker to the review log with the scope, the count and the state distribution it wiped; there is no undo, and the marker is what remains to explain a deck that forgot everything.
- **Rules and edge cases:**
  - 1. The marker row records the scope, the count, and a compact summary of what was wiped (cards by state), so a later "why is this all new" has a dated answer.
  - 2. The marker rides `revlog`'s append-only discipline: it is a row, never a side table that could be lost, and sync carries it like any other row (20-review-log-sync.md's family).
  - 3. There is no undo: the confirm says so in words, because an undo that restores three thousand cards' memory states is a backup feature pretending to be a button.
  - 4. The real safety net is the backup path (BKP-001's family); the confirm links it once, quietly, for the deck scope.
  - 5. A test resets and asserts the marker's scope, count and summary.
  - 6. A test syncs and asserts the marker travels.
  - 7. A test reads the card's history after a reset and asserts the marker explains the gap.
- **Data:** the marker rows in `revlog` (existing table, new row kind).
- **API and events:** part of RST-001's route. No new events.
- **UI:** the marker in the card's history view and the no-undo line in the confirm.
- **Repo placement:** core `packages/core/src/cards/reset.ts` (`new`), sync (exists, untouched), tests (`new`).
- **Dependencies:** RST-001, SES-003, BKP-001.
- **Acceptance:**
  - [ ] A marker with scope, count and wiped-state summary.
  - [ ] The marker syncs like any log row.
  - [ ] No undo, stated.
  - [ ] The backup path is linked for the deck scope.
- **Test plan:** a marker test; a sync test; a history-view test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reset record exists.
- **Arabic and RTL:** The marker text is translated; dates use the locale's format.
