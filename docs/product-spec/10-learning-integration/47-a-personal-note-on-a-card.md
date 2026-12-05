# 10.47 A personal note on a card

**Status:** reachable - `packages/core/src/cards/note.ts` exists and the import graph reaches it; `packages/core/tests/card-note.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small margin: a private remark the learner attaches to a card that is never part of the question or the answer. Card content is CRD-001's family; the card browser is CBR-001; search is LCL-002's family. A note is not content, and this file states that boundary everywhere it could blur.

Read in the tree before writing:

- `cards.content` is the JSON the card is made of; a note never enters it, so it rides a `[ ]` new column, migration number placeholder.
- CRP-001's family annotates images; a personal note annotates the card, and the two never mix.
- Search (LCL-002's family) indexes card content; whether notes are searchable is a stated choice, made in PNT-002.

### PNT-001 A card can carry one private note, editable anywhere the card is

- **Parent / sub-features:** root of 10.47. Children PNT-002 (the boundaries), PNT-003 (the lifecycle).
- **What it does:** The editor, the review screen and the browser row each offer a note field; the note is plain text, private to the learner, and shown on demand, never by default.
- **Rules and edge cases:**
  - 1. One note per card, plain text, with a stated length cap, because a note that becomes a second card body is a data model bug in disguise.
  - 2. The note is never rendered during the question phase of a review; it can be opened after answering, because a hint that shows itself is not a note, it is a leak (HNT-001's family owns hints and their rules).
  - 3. A card with a note shows a small mark in the editor and the browser, so the note is discoverable without being loud.
  - 4. The note is the learner's own: in a shared or imported deck (DKC-007), the note is per local card and never travels with a share link, stated where sharing is offered.
  - 5. Editing the note writes no `revlog` row and touches no scheduling state, because a margin note is not a review.
  - 6. A test adds a note from each surface and asserts one stored value.
  - 7. A test asserts the note is absent from the question phase and present on demand after answering.
  - 8. A test shares a deck and asserts notes do not travel.
- **Data:** `cards.note` (`new` column), migration number placeholder.
- **API and events:** `PUT /api/cards/:id/note` (`new`). No events; a note edit is not an event worth a bus slot.
- **UI:** the note field in the editor, the after-answer disclosure in review, the mark in the browser.
- **Repo placement:** core `packages/core/src/cards/note.ts` (`new`), editor and review screens (exist, touched), tests (`new`).
- **Dependencies:** CRD-001, CBR-001, HNT-001.
- **Acceptance:**
  - [ ] One plain-text note with a stated cap.
  - [ ] Never shown before answering.
  - [ ] Marked where the card is listed.
  - [ ] Never travels with a share.
  - [ ] No scheduling side effects.
- **Test plan:** a three-surface test; a question-phase test; a share test.
- **Sources:** our design; the cards schema was read in the tree.
- **Baseline:** `[ ]` no note exists.
- **Arabic and RTL:** The note is user text and renders in its own direction.

### PNT-002 The note is not content: it is not graded, not cloze, and searchable only by choice

- **Parent / sub-features:** PNT-001. Children PNT-002.1 (what the note never does), PNT-002.2 (search).
- **What it does:** The note sits outside every card mechanic: it cannot be clozed, typed-in, graded or read aloud, and it joins search only when the learner turns that on.
- **Rules and edge cases:**
  - 1. No card format reads the note: not cloze, not type-in, not occlusion, not TTS (TTS reads content, and the note is not content), stated in each format's entry where a reader could assume otherwise.
  - 2. The note never affects grading, readiness or any statistic; it is invisible to every computation, per the rule that the margin does not move the numbers.
  - 3. Searching notes is a browser setting, off by default, and the filter (CBR-005's family) marks note-hits distinctly, so a search result never blurs "in the answer" with "in my margin".
  - 4. The note is included in the learner's own data export (XAR-001's family) as the private field it is, and is absent from any shared output.
  - 5. A note survives format changes of the card (22-card-format-changes.md's family), because the margin belongs to the learner, not to the format.
  - 6. A test asserts no format renderer receives the note.
  - 7. A test asserts the search setting and the distinct mark.
  - 8. A test changes the card's format and asserts the note survives.
- **Data:** the note column (PNT-001).
- **API and events:** part of PNT-001's route. No new events.
- **UI:** the search setting and the hit mark.
- **Repo placement:** core `packages/core/src/cards/note.ts` (`new`), browser filter (exists, touched), tests (`new`).
- **Dependencies:** PNT-001, CBR-005, LCL-002, XAR-001.
- **Acceptance:**
  - [ ] No format reads the note.
  - [ ] No computation sees it.
  - [ ] Search is opt-in and hits are marked.
  - [ ] Private export carries it; shared output never does.
  - [ ] Format changes keep it.
- **Test plan:** a format-isolation test; a search test; a format-change test.
- **Sources:** our design.
- **Baseline:** `[ ]` no note semantics exist.
- **Arabic and RTL:** The setting and mark labels are translated.

### PNT-003 The note follows the card's life: copies get it or not by the stated rule, deletes take it

- **Parent / sub-features:** PNT-001. Children PNT-003.1 (copies and moves), PNT-003.2 (deletion).
- **What it does:** Moving a card keeps its note; duplicating a deck offers to keep or drop notes; deleting the card deletes the note with no separate trace.
- **Rules and edge cases:**
  - 1. A move (MVC-001) keeps the note, because the note is the learner's margin and moves with the card.
  - 2. A copy or duplicate (MVC-002, DUP-001) asks once whether notes come along, defaulting to yes for one's own decks, because a variant for a different purpose may want clean margins.
  - 3. A source update or re-import (DKC-007's family) never touches the note; the `sourceKey` path updates content and the margin is not content.
  - 4. Deleting the card deletes the note in the same row, and no export or log keeps a copy, because a margin that outlives its card is a ghost.
  - 5. A test moves, copies and duplicates, and asserts the note rule each time.
  - 6. A test re-imports a source and asserts notes are untouched.
  - 7. A test deletes and asserts no note residue in exports.
- **Data:** the note column (PNT-001).
- **API and events:** part of PNT-001's route and the move/copy routes. No new events.
- **UI:** the keep-notes choice on duplicate.
- **Repo placement:** core `packages/core/src/cards/note.ts` (`new`), tests (`new`).
- **Dependencies:** PNT-001, MVC-001, MVC-002, DUP-001, DKC-007.
- **Acceptance:**
  - [ ] Moves keep the note.
  - [ ] Copies ask once, defaulting to keep.
  - [ ] Re-imports never touch it.
  - [ ] Deletion leaves no trace.
- **Test plan:** a lifecycle test per operation; a deletion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no note lifecycle exists.
- **Arabic and RTL:** The duplicate choice is translated.
