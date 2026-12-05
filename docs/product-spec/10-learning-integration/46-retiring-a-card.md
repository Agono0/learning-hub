# 10.46 Retiring a card

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the fourth way a card leaves the daily pile: not deleted, not suspended, not buried, but retired, because the learner simply knows it. Suspending is SES-004's family; deleting is the card browser's (CBR-001); pausing a deck is SZN-001's family. Retirement is permanent, stated, and reversible only by an explicit unretire.

Read in the tree before writing:

- `cards` has `suspended` and `buryUntil` but no retired state; the column is `[ ]` new, migration number placeholder.
- `buildSession` excludes suspended cards; a retired card needs the same exclusion in every queue builder, and RTD-001 states the list of places that must agree.
- Deck health signals (DKC-006's family) count suspended cards; retired cards join that family of counts rather than disappearing from the record.

### RTD-001 Retiring removes a card from every queue, forever, with the reason on the card

- **Parent / sub-features:** root of 10.46. Children RTD-002 (the difference from suspend and delete), RTD-003 (the record and the undo path).
- **What it does:** From the card menu or the browser selection, the owner retires a card; it leaves every session mode, every forecast and every due count, and the card carries a retired mark with the date.
- **Rules and edge cases:**
  - 1. A retired card is absent from normal, pretest and cram sessions, from forecasts (DKC-006's family) and from due counts, exactly as a suspended card is, and the builders' tests pin this.
  - 2. Retirement asks once, with the stated consequence in the confirm: the card keeps its history but never comes due again unless unretired.
  - 3. An optional one-line reason rides the mark, because "why did I drop this" is a question that arrives months later.
  - 4. A retired card stays in the browser under a stated filter, next to suspended and buried (CBR-005's family), so retiring is never a hiding place.
  - 5. Retiring a reversed twin (RCP-001's family) offers to retire the pair, because drilling one direction of a fact the learner knows is still drilling it.
  - 6. A test retires and asserts absence from every session mode and forecast.
  - 7. A test finds the card under the retired filter with its reason and date.
  - 8. A test retires one twin and asserts the pair offer.
- **Data:** `cards.retired_at, cards.retire_reason` (`new` columns), migration number placeholder.
- **API and events:** `POST /api/cards/:id/retire`, `POST /api/cards/:id/unretire` (`new`). Events `card.retired`, `card.unretired`.
- **UI:** the retire action on the card menu and the browser selection, and the retired filter.
- **Repo placement:** core `packages/core/src/cards/retire.ts` (`new`), queue builders (exist, touched), tests (`new`).
- **Dependencies:** CBR-001, SES-001, DKC-006.
- **Acceptance:**
  - [ ] Absent from every queue and forecast.
  - [ ] One confirm with the consequence stated.
  - [ ] Optional reason on the mark.
  - [ ] Visible under its own browser filter.
  - [ ] Twin pair offered, never forced.
- **Test plan:** a queue-exclusion test per mode; a filter test; a twin test.
- **Sources:** our design; the queue builder was read in the tree.
- **Baseline:** `[ ]` no retired state exists.
- **Arabic and RTL:** The confirm and filter labels are translated; dates use the locale's format.

### RTD-002 Retire is not suspend and not delete, and the UI keeps the three apart

- **Parent / sub-features:** RTD-001. Children RTD-002.1 (the distinctions), RTD-002.2 (the menu shape).
- **What it does:** The three ways a card leaves circulation are stated side by side where they are offered, so the owner picks the one they mean.
- **Rules and edge cases:**
  - 1. Suspend means "not now", retire means "I know this", delete means "this should not exist"; the menu shows the three with those glosses, because the difference lives in the owner's head, not in the data.
  - 2. Suspend is the default suggestion for a struggling card and retire is never auto-suggested, because the app does not get to decide what the learner knows.
  - 3. Delete stays a separate confirm naming the count (CBR-001's rule); retire never asks the delete question and never appears as a softer delete.
  - 4. A retired card's history stays in `revlog` and in every stat derived from it, because what was studied was studied; retiring changes the future only.
  - 5. Retirement never feeds readiness or grade curves as a signal; a retired card is excluded from denominators, stated in the stats entries that count them.
  - 6. A test asserts the menu glosses and the separate confirms.
  - 7. A test retires a studied card and asserts its history still counts in past stats and not in future denominators.
- **Data:** the retired columns (RTD-001).
- **API and events:** part of RTD-001's routes. No new events.
- **UI:** the three-way menu with glosses.
- **Repo placement:** core `packages/core/src/cards/retire.ts` (`new`), card menu (exists, touched), tests (`new`).
- **Dependencies:** RTD-001, SES-004, CBR-001.
- **Acceptance:**
  - [ ] The three options carry their one-line glosses.
  - [ ] Retire is never auto-suggested.
  - [ ] History survives; denominators exclude the retired.
  - [ ] Delete keeps its own confirm.
- **Test plan:** a menu test; a stats test.
- **Sources:** our design.
- **Baseline:** `[ ]` no distinction exists because no retire exists.
- **Arabic and RTL:** The glosses are translated with care, since the three words must stay distinct in Arabic too.

### RTD-003 Unretiring is explicit and the card comes back where its memory says it belongs

- **Parent / sub-features:** RTD-001. Children RTD-003.1 (the return), RTD-003.2 (the bulk case).
- **What it does:** Unretire returns the card to circulation with its FSRS state intact; the scheduler places it by its real memory state, not as a new card.
- **Rules and edge cases:**
  - 1. Unretiring restores the card's state exactly: a card retired with two years of stability comes back as a review card due per its own schedule, because retirement froze nothing.
  - 2. A card whose `due` passed during retirement comes due at once, stated in the unretire confirm, so the owner is not surprised by an instant pile.
  - 3. Bulk retire and unretire from the browser selection follow the browser's count-naming confirm (CBR-001's rule), and each bulk action reports its count.
  - 4. The deck's retired count is visible beside suspended and buried counts in the deck's health signals (DKC-006's family), so a deck with half its cards retired reads as such.
  - 5. A retired card is exported with its deck like any other (DKC-007), marked retired, and an import preserves the mark, because a backup that resurrects retired cards is a small betrayal.
  - 6. A test unretires and asserts state and immediate due-ness where applicable.
  - 7. A test bulk-retires and asserts the confirm count and the report.
  - 8. A test round-trips an export and asserts the mark survives.
- **Data:** the retired columns (RTD-001).
- **API and events:** part of RTD-001's routes. No new events.
- **UI:** the unretire action and the deck's retired count.
- **Repo placement:** core `packages/core/src/cards/retire.ts` (`new`), tests (`new`).
- **Dependencies:** RTD-001, DKC-006, DKC-007.
- **Acceptance:**
  - [ ] Unretire restores exact FSRS state.
  - [ ] Overdue-on-return is stated in the confirm.
  - [ ] Bulk actions name and report counts.
  - [ ] The deck shows its retired count.
  - [ ] Exports carry the mark both ways.
- **Test plan:** a return test; a bulk test; an export round trip.
- **Sources:** our design.
- **Baseline:** `[ ]` no unretire exists.
- **Arabic and RTL:** The actions and counts are translated.
