# 10.53 A mnemonic on a card

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the memory hook: a short aid the learner keeps on a card and can call up when the answer will not come. Hints and worked examples are `26-hints-and-worked-examples.md` (HNT-001's family); a personal note is `47-a-personal-note-on-a-card.md` (PNT-001). The boundary is stated in MNM-002 and held everywhere: a hint explains the content, a note is the learner's margin, a mnemonic is a retrieval hook.

Read in the tree before writing:

- Like the note, the mnemonic rides a `[ ]` new column on `cards`, migration number placeholder; it never enters `cards.content`.
- HNT-001's family owns the request-a-hint flow and its recording; a mnemonic that appears during review follows the same on-request discipline, stated in MNM-001.
- Memory palaces exist in the schema (`palaces` table) and belong to their own area; this file references them as a place a mnemonic can point to, and defines nothing about them.

### MNM-001 A card can carry one mnemonic, shown on request during review

- **Parent / sub-features:** root of 10.53. Children MNM-002 (the three-way boundary), MNM-003 (the lifecycle).
- **What it does:** The editor holds a mnemonic field; during review, after an attempt, the learner can reveal it, and it is one tap from the answer, never before the attempt.
- **Rules and edge cases:**
  - 1. One mnemonic per card, plain text with a stated cap, optional, because a hook that needs a paragraph is a second card.
  - 2. The reveal is available only after the learner has attempted an answer, following HNT-001's on-request discipline; the mnemonic never shows itself.
  - 3. A mnemonic may point at a palace (`palaces` exist) by name as plain text; no structural link is kept, so palace changes never break cards.
  - 4. Cards with mnemonics carry a small mark in the editor and browser, discoverable but quiet, matching PNT-001's mark rule.
  - 5. Revealing a mnemonic is recorded on the review's `revlog` row the way hint use is (11's file records hint use), because a learner reviewing their own technique deserves the data.
  - 6. A test adds a mnemonic, reviews, and asserts the reveal is available after attempt only.
  - 7. A test reveals and asserts the use is on the log row.
  - 8. A test asserts the mark in editor and browser.
- **Data:** `cards.mnemonic` (`new` column), migration number placeholder.
- **API and events:** `PUT /api/cards/:id/mnemonic` (`new`). No new events; the reveal rides the review row.
- **UI:** the editor field, the after-attempt reveal, the browser mark.
- **Repo placement:** core `packages/core/src/cards/mnemonic.ts` (`new`), review screen (exists, touched), tests (`new`).
- **Dependencies:** CRD-001, HNT-001, CBR-001.
- **Acceptance:**
  - [ ] One plain-text mnemonic with a cap.
  - [ ] Reveal after attempt only.
  - [ ] Palace references are plain text.
  - [ ] Marked where the card is listed.
  - [ ] Reveals are recorded on the log row.
- **Test plan:** a reveal-timing test; a recording test; a mark test.
- **Sources:** our design; the `palaces` table was read in the schema.
- **Baseline:** `[ ]` no mnemonic exists.
- **Arabic and RTL:** The mnemonic is user text in its own direction; the reveal label is translated.

### MNM-002 Hint, note and mnemonic stay three things, and the editor says which is which

- **Parent / sub-features:** MNM-001. Children MNM-002.1 (the glosses), MNM-002.2 (what a mnemonic never does).
- **What it does:** The editor groups hint, mnemonic and note with one-line glosses, and the mnemonic is kept out of grading, search defaults and shared output by stated rule.
- **Rules and edge cases:**
  - 1. The glosses: a hint explains the content, a mnemonic is your hook for recalling it, a note is your margin; the three fields sit together so the learner picks the right shelf.
  - 2. A mnemonic never changes a grade, a schedule or a readiness figure, and its reveal is a recorded technique datum, not an outcome input, per the rule that aids inform the learner's reflection, not the algorithm.
  - 3. Like the note (PNT-002), the mnemonic is excluded from search by default and marked distinctly when the learner opts notes and mnemonics into search.
  - 4. A mnemonic never travels with a share link or an Anki export (DKC-007's family), because hooks are personal to the point of being private.
  - 5. The learner's own lossless export (XAR-001's family) carries it, as their data.
  - 6. A test asserts the three glosses render and the fields stay separate in storage.
  - 7. A test shares and exports and asserts the mnemonic is absent from shared output and present in the own export.
- **Data:** the mnemonic column (MNM-001).
- **API and events:** part of MNM-001's route. No new events.
- **UI:** the grouped editor fields with glosses.
- **Repo placement:** core `packages/core/src/cards/mnemonic.ts` (`new`), tests (`new`).
- **Dependencies:** MNM-001, PNT-002, HNT-001, DKC-007, XAR-001.
- **Acceptance:**
  - [ ] Three fields, three glosses, one group.
  - [ ] No outcome input, ever.
  - [ ] Search opt-in with distinct marks.
  - [ ] Absent from shared output; present in own export.
- **Test plan:** a gloss test; an outcome-isolation test; a share-export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mnemonic semantics exist.
- **Arabic and RTL:** The glosses are translated so the three words stay distinct in Arabic.

### MNM-003 The mnemonic follows the card's life exactly like the note

- **Parent / sub-features:** MNM-001. Children MNM-003.1 (copies and moves), MNM-003.2 (deletion and reset).
- **What it does:** Moves keep the mnemonic; copies follow the same keep-or-drop choice as notes; deletes and resets take it with the card's private layer.
- **Rules and edge cases:**
  - 1. The lifecycle mirrors the note's (PNT-003) so the learner learns one rule for the card's private layer: moves keep, copies ask once, re-imports never touch, deletes take.
  - 2. A reset (RST-001) keeps the mnemonic, because resetting memory state is not clearing the learner's hooks; the reset confirm lists the mnemonic among what survives.
  - 3. Retiring (RTD-001) keeps it, and an unretired card comes back with its hook intact.
  - 4. Deleting the card deletes the mnemonic in the same row with no residue, in any export or log.
  - 5. A test runs move, copy, re-import, reset, retire and delete, asserting the rule each time.
- **Data:** the mnemonic column (MNM-001).
- **API and events:** part of the owning operations' routes. No new events.
- **UI:** the reset confirm's survival list.
- **Repo placement:** core `packages/core/src/cards/mnemonic.ts` (`new`), tests (`new`).
- **Dependencies:** MNM-001, PNT-003, RST-001, RTD-001, DKC-007.
- **Acceptance:**
  - [ ] One rule for the private layer: moves keep, copies ask, re-imports skip, deletes take.
  - [ ] Resets and retires keep it, stated in the confirm.
  - [ ] Deletion leaves no residue.
- **Test plan:** the six-operation lifecycle test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mnemonic lifecycle exists.
- **Arabic and RTL:** The confirm's survival list is translated.
