# 10.86 Retiring a deck

Header: repo read at branch head `94339805` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the end state of a deck that is done growing: no new cards, the remaining queue drains, and the deck reads as finished rather than abandoned. Pausing is `35-comfort-and-focus-during-reviews.md` (CFD-001) and suspending is `76-suspending-a-deck.md` (DPS-001); deleting is the data lanes.

Read in the tree before writing:

- `packages/db/src/schema.ts` (`decks`, `cards`) for the state fields
- `packages/db/migrations/` for the migration placeholder

### RDK-001 A deck can be retired: no new cards, reviews drain to zero, and the deck shows as finished

- **Parent / sub-features:** DPS-001. Children RDK-001.1 (the act), RDK-001.2 (the drain).
- **What it does:** Retiring a deck stops all new-card introductions forever while its due reviews continue normally, so a learner can finish a course's deck without deleting the record of the work.
- **Rules and edge cases:**
  - 1. Retire is one action with a confirmation that says what changes: new cards stop, due reviews continue, nothing is deleted.
  - 2. A retired deck's due reviews still schedule and still count toward the day, because retirement is a promise to finish, not to forget.
  - 3. When a retired deck's queue reaches zero the deck shows a finished marker, and that marker is the same day-done counting the streak uses (PLN-242 in `../19-study-planning/15-goals-motivation-and-streaks.md`), so the day does not depend on a dead deck.
  - 4. New cards can never be added to a retired deck from anywhere: import, move, and create refuse it with the reason and an offer to unretire, because a retired deck that quietly grows is not retired.
  - 5. Unretire is one action and restores normal new-card behavior; there is no cool-down, because the learner's change of mind is legitimate.
  - 6. Retiring a deck does not touch its cards' scheduling state, unlike suspend (DPS-001) which freezes due dates; a retired card that is due today is still due today.
  - 7. A parent deck's retirement does not cascade to children; each deck is retired on its own, because a finished chapter does not mean a finished course.
  - 8. The deck list can filter to retired decks, and retired decks are excluded from the default new-card counts everywhere they appear.
  - 9. A retired deck still syncs, exports, and backs up normally; retirement is a study state, not a data state.
  - 10. The browser (CBR family in `17-card-browser-and-search.md`) marks cards of a retired deck with the deck's state, so a search result does not look like live study material.
- **Data:** `decks.settings jsonb` gains `retired boolean` plus `retired_at` (`new` keys); no migration beyond the settings note here, since the column is jsonb.
- **API and events:** a `deck_retired` event with the deck id, consumed by the streak and planning lanes.
- **UI:** Retire under the deck menu with the stated confirmation; a Finished badge on drained decks; the deck list filter.
- **Repo placement:** the retirement check next to the new-card introduction code (`new` module); the badge in the deck list component.
- **Dependencies:** DPS-001 for the suspend contrast; PLN-242 for the streak's day-done counting; the deck-hierarchy rules of `06-decks-hierarchy-and-settings.md`.
- **Acceptance:**
  - [ ] Retired decks introduce no new cards from any path and keep scheduling due reviews.
  - [ ] The finished marker matches the day-done counting in PLN-242.
  - [ ] Unretire restores normal behavior in one action.
- **Test plan:** an import-refusal test; a drain-to-finished test; an unretire test.
- **Sources:** our design; Anki's community treats deck completion as a real state.
- **Baseline:** [ ] verify no other lane already owns a deck done state; PLN-242 owns the streak's day counting, not the deck lifecycle.
- **Arabic and RTL:** the Finished badge is an Arabic word, not a checkmark alone, because a bare check reads as selected.

### RDK-002 Retirement is recorded so the learner can see when each deck was finished

- **Parent / sub-features:** RDK-001.
- **What it does:** The retire and unretire acts land in the deck's history with their dates, and the finished moment is part of the deck's record.
- **Rules and edge cases:**
  - 1. The history entry records the act, the date, and the queue size at that moment, because "retired with 400 left" and "retired finished" are different stories.
  - 2. The finished date is the day the queue drained, not the retire date, and the deck page shows both when they differ.
  - 3. History entries sync with the deck and survive export, because a learner's completion record is theirs to keep.
  - 4. Deleting a retired deck follows the normal deletion path; retirement is not a protection and never claimed to be one.
- **Data:** the history uses the existing deck event stream (`new` event kinds), no new table.
- **API and events:** the retire, unretire, and finished events as stated.
- **UI:** a short history list on the deck page, three entries shown with a expander.
- **Repo placement:** the history next to the deck page (`new` component).
- **Dependencies:** RDK-001; sync rules of `26-sync-and-offline-first-behavior.md`.
- **Acceptance:**
  - [ ] Retire, unretire and finished events carry the stated fields and sync.
  - [ ] The finished date is the drain date, not the retire date.
- **Test plan:** an event-content test; a two-date display test.
- **Sources:** our design.
- **Baseline:** [ ] verify the deck event stream exists as the sync lanes describe before relying on it.
- **Arabic and RTL:** the history dates render in the learner's locale with Arabic-Indic digits where set.
