# 10.87 Ordering the deck list

Header: repo read at branch head `007f66b7` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the order decks appear in on the deck list: the stated orderings, the manual one, and what pinning does to all of them. Searching the list is `62-searching-the-deck-list.md`; pinning is `63-pinning-a-deck-to-the-top.md`; session order is SES-009's, a different thing.

Read in the tree before writing:

- the deck list screen (`apps/web/app/decks`) for where ordering applies

### DLO-001 The deck list orders by due pressure by default, with name and manual order as the alternatives

- **Parent / sub-features:** DKC-001. Children DLO-001.1 (orderings), DLO-001.2 (manual).
- **What it does:** The learner picks how the deck list is ordered: most due first (default), alphabetical, or their own manual arrangement, and the choice sticks per device.
- **Rules and edge cases:**
  - 1. The default is due pressure: decks with more due now sort above quieter decks, because the list is a work queue before it is a library.
  - 2. Alphabetical order uses the locale-aware collation of `40-locale-aware-sorting-and-search.md`, so Arabic and Latin deck names interleave by the learner's rules, not by byte value.
  - 3. Manual order is drag or move-to-position, stored per deck as a position value, and new decks land at the end of it, because a new deck jumping the queue is a surprise.
  - 4. Pinned decks (63's family) sit above the ordering in their pinned group, which keeps its own ordering; pinning never changes the stored order beneath.
  - 5. The choice is a view setting, kept per device, and never syncs, because the phone's short list and the desktop's wide one are different furniture.
  - 6. Retired decks (RDK-001) sort by the same rule but show their finished marker; a manual order keeps them where the learner put them.
  - 7. Child decks follow their parent in every ordering, per the hierarchy rules (DKC family), and ordering applies within a parent's children.
  - 8. A filtered or searched list (62's family) keeps the active ordering within the results; search does not silently reorder by relevance.
- **Data:** the manual position on the deck row (`new` column, [ ] verify `decks` has no position column yet, migration placeholder if absent); the view choice in local device settings, no migration.
- **API and events:** none; the list reads the column.
- **UI:** an order control on the deck list with the three choices; drag handles in manual mode.
- **Repo placement:** the ordering in the deck list query (`new` sort keys); manual positions in a deck-list module (`new`).
- **Dependencies:** DKC family for hierarchy; 63 for pinning; 40 for collation; RDK-001 for retired decks.
- **Acceptance:**
  - [ ] The three orderings behave as stated and pinning sits above them.
  - [ ] Manual order persists per device and never syncs.
  - [ ] Child decks follow parents in every ordering.
- **Test plan:** a due-pressure order test; a collation test with mixed Arabic and Latin names; a manual-position test; a no-sync test.
- **Sources:** our design; the locale collation rules come from 40.
- **Baseline:** [ ] verify whether `decks` already carries a position or ordering column before adding one.
- **Arabic and RTL:** the order control mirrors; drag handles sit on the reading-end side.

### DLO-002 The ordering never hides an overdue deck

- **Parent / sub-features:** DLO-001.
- **What it does:** Whatever ordering is active, a deck whose due count passed the day's plan still shows its count plainly; ordering changes sequence, never emphasis.
- **Rules and edge cases:**
  - 1. Due counts render on every deck row in every ordering, because an alphabetical list that mutes a deck with 200 due is a trap.
  - 2. The due-pressure tie-break within any ordering keeps heavier decks above lighter ones at equal names or positions, where the two rules collide.
  - 3. Manual mode shows a subtle hint when a low-placed deck's due count passes a stated threshold, without reordering, because the learner's arrangement stands but the debt should not hide.
- **Data:** none new.
- **API and events:** none.
- **UI:** the due counts and the hint as stated.
- **Repo placement:** the deck list row component (`new` hint logic).
- **Dependencies:** DLO-001; the day-plan figures of SCH-006's family.
- **Acceptance:**
  - [ ] Due counts are visible in every ordering.
  - [ ] The manual-mode hint informs without reordering.
- **Test plan:** a count-visibility test; a hint-without-reorder test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the hint is a localized sentence, not an icon alone.
