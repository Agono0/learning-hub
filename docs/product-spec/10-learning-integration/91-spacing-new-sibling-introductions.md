# 10.91 Spacing new-sibling introductions

Header: repo read at branch head `a86d027b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the day-level gap between introducing two cards of the same note: a forward and a reverse card do not both debut on one day. Burying a sibling during a review session is SES-005.1; the introduction queue's order is `90-new-card-introduction-order.md` (NIO-001); the intake cap is DKC-004's family.

Read in the tree before writing:

- `04-review-session-and-card-state.md` (SES-005.1) for the existing bury rule
- `packages/db/src/schema.ts` (`decks`, line 93; `notes`) for the note-card relation

### SNI-001 A note's second card waits a stated number of days after its first, per deck setting

- **Parent / sub-features:** DKC-004. Children SNI-001.1 (the setting), SNI-001.2 (the hold).
- **What it does:** When a note makes more than one card, the deck can hold the later siblings back for a stated number of days after the first sibling is introduced, so one fact does not arrive as two questions on one morning.
- **Rules and edge cases:**
  - 1. The default hold is one day: the first sibling enters by the queue's order (NIO-001), and each further sibling becomes eligible the stated number of day keys after the most recent sibling's introduction, because one new fact a day is the pace that actually separates them in memory.
  - 2. The hold counts introductions, not days since creation: a deck that skips days resumes where it left off, because a calendar hold would silently dump every waiting sibling on the learner's first day back.
  - 3. The setting is off or one-plus days, per deck, default on at one day, because most multi-card notes are direction pairs that need it and single-card notes never feel it.
  - 4. A note whose cards are all held still counts them as new for the deck's counts; the intake cap (DKC-004's family) never sees held cards as a loophole, because the hold is a pacing rule, not a quota dodge.
  - 5. A card placed by hand (51's family) ignores the hold, because a hand decision outranks a pacing heuristic.
  - 6. Resetting a note (49's family (RST-001)) resets its introduction history, so its cards re-enter under the hold, because a reset note is a new fact again.
  - 7. A filtered session over new cards (SCH-006's family) does not pull held siblings, because a study session that breaks the hold teaches the pairing the hold exists to prevent.
  - 8. The hold's day count uses the learner's day key (the same day boundary the streak and bury rules use), so a sibling held tonight is not eligible an hour later at midnight.
  - 9. A test asserts a two-card note introduces one card on day one and the second no earlier than the stated hold.
- **Data:** the hold length on deck settings (`new` column, default 1, migration 093); the last-introduction day key per note, derived from the cards' introduction records (no new table).
- **API and events:** none; the introduction query applies the hold.
- **UI:** the setting in deck options beside the intake cap; a held sibling is invisible, not badged, because it is not information the learner acts on.
- **Repo placement:** the hold check in the new-card eligibility query (`packages/core` study lane, `new` predicate); the setting row in `apps/web` (`new`).
- **Dependencies:** DKC-004; NIO-001; SES-005.1's family; 51's, 26's families; SCH-006.
- **Acceptance:**
  - [ ] Later siblings wait the stated introduction count; hand placement and reset behave as stated.
  - [ ] Held cards never dodge the intake cap and never leak into filtered sessions.
- **Test plan:** a two-day introduction test; a hand-place override test; a filtered-session exclusion test.
- **Sources:** our design; day-level sibling spacing is standard practice in spaced-repetition tooling.
- **Baseline:** [ ] verify the introduction query's current sibling handling before adding the predicate.
- **Arabic and RTL:** the setting label is a plain Arabic sentence; day counts use locale digits.

### SNI-002 The hold never strands a note whose first sibling stopped being studied

- **Parent / sub-features:** SNI-001.
- **What it does:** If the introduced sibling is later deleted or suspended for good, the held siblings become eligible normally, because a pacing hold must not become a lock tied to a card that no longer exists.
- **Rules and edge cases:**
  - 1. Deleting the introduced sibling releases the next held sibling at the next day's queue, because the note still deserves its first introduction.
  - 2. A suspended introduced sibling keeps the hold in place while suspended, because suspension is "not now", and unsuspending resumes the pacing where it stood.
  - 3. A note reduced to one card by deleting the others simply has no hold left to apply.
- **Data:** none; the eligibility query reads the live sibling states.
- **API and events:** none.
- **UI:** none new.
- **Repo placement:** the predicate with SNI-001.
- **Dependencies:** SNI-001; SES-005.2's family.
- **Acceptance:**
  - [ ] Deletion releases; suspension pauses; a single-card note has no hold.
- **Test plan:** a deletion-release test; a suspension-pause test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.
