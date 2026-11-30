# 10.63 Pinning a deck to the top

Header: repo read at branch head `1c3903ce` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the learner's own ordering shortcut: pinning a deck so it sits at the top of the deck list. The deck list and hierarchy are `06-decks-hierarchy-and-settings.md` (DKC-001's family); searching the list is `62-searching-the-deck-list.md` (DLS-001's family).

Read in the tree before writing:

- DKC-001's family owns the deck list's structure; a pin is view state with one stated storage rule, never a change to the tree itself.
- DLS-001's filter and pins compose: the filter matches by name regardless of pins, and the pinned group filters like the rest.
- SKC-002's constant-not-a-preference reasoning applies to the pin count bound: list hygiene is a product rule.

### FAV-001 A deck can be pinned, and pinned decks sit above the rest of the list in their own small group

- **Parent / sub-features:** root of 10.63. Children FAV-002 (the pin's bounds), FAV-003 (the honesty rules).
- **What it does:** The learner pins decks from the deck list; pinned decks show in a small group above the unpinned tree, in the order pinned, with their counts and badges intact.
- **Rules and edge cases:**
  - 1. Pinning changes nothing about the deck: no settings, no hierarchy, no sync-visible content, because a pin is the learner's view, not the deck's fact (contrast DKC-001's deck settings, which are the deck's facts).
  - 2. Pinned decks keep every count and due badge the tree rows carry, per DLS-001's preserved-badges rule, because a pin that hides the numbers promotes the deck and blinds the learner at once.
  - 3. A pinned subdeck shows on its own in the pinned group, not inside its parent chain, with its full name visible, because the pin's whole point is skipping the tree.
  - 4. Pins are per device by default, with a stated note, because the phone's pins and the desk's pins serve different moments, and a synced pin list is a preference that argues with itself across screens; a sync option is a stated later addition, marked `[unverified]` here.
  - 5. The pin action lives on the deck row's menu, beside the filter and the deck's own actions, and unpinning is the same gesture, because a pin that is hard to remove becomes a second tree.
  - 6. A test pins and unpins and asserts the group, the order and the badges.
  - 7. A test pins a subdeck and asserts the standalone row with its full name.
  - 8. A test asserts no deck data changes across pin and unpin.
- **Data:** `pinned_decks (deck_id, pinned_at)` (`new` table, device-local), migration number placeholder.
- **API and events:** none; pins are local view state. No new events.
- **UI:** the pinned group above the tree and the row-menu pin action.
- **Repo placement:** `apps/flutter` deck list (`existing`), tests (`new`).
- **Dependencies:** DKC-001, DLS-001.
- **Acceptance:**
  - [ ] No deck data changes.
  - [ ] Badges and counts are preserved.
  - [ ] Pinned subdecks stand alone with full names.
  - [ ] Per-device, stated.
- **Test plan:** a pin test; a subdeck test; a no-data-change test.
- **Sources:** our design; the sync option is `[unverified]`.
- **Baseline:** `[ ]` no pins exist; the tree is the only order.
- **Arabic and RTL:** The group's label is translated; the group mirrors.

### FAV-002 The pinned group is bounded, and the bound is stated when it is reached

- **Parent / sub-features:** FAV-001. Children FAV-002.1 (the bound), FAV-002.2 (the order inside the group).
- **What it does:** The pinned group holds a stated maximum of decks; reaching it names the bound and asks the learner to free a slot, and the group's order is the order pinned, changeable by re-pinning.
- **Rules and edge cases:**
  - 1. The bound is a product constant, stated when reached, per SKC-002's reasoning: a pinned group of forty is a second tree with worse tools, and the group exists to be short.
  - 2. Reaching the bound refuses the new pin with the count and the list of current pins, offering to unpin one, because a refusal without the way out is a wall, not a boundary.
  - 3. The group's order is most-recently-pinned last, and re-pinning a pinned deck moves it to the end, because an order the learner can change only by an undocumented trick is an order they cannot change.
  - 4. Deleting or archiving a pinned deck removes its pin silently, because a pin pointing at a gone deck is a broken promise at the top of the screen every morning.
  - 5. A test reaches the bound and asserts the refusal with its unpin offer.
  - 6. A test re-pins and asserts the reorder.
  - 7. A test deletes a pinned deck and asserts the pin is gone.
- **Data:** the `pinned_at` ordering on the local table (FAV-001).
- **API and events:** none.
- **UI:** the bound's refusal note with the current pins.
- **Repo placement:** `apps/flutter` deck list (`existing`), tests (`new`).
- **Dependencies:** FAV-001.
- **Acceptance:**
  - [ ] A stated constant bound.
  - [ ] Refusals offer the unpin.
  - [ ] Re-pin reorders.
  - [ ] Gone decks lose their pins silently.
- **Test plan:** a bound test; a reorder test; a deletion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin bounds exist.
- **Arabic and RTL:** The refusal is translated.

### FAV-003 Pins never change what is due, and the group says so once

- **Parent / sub-features:** FAV-001. Children FAV-003.1 (the no-effect rule), FAV-003.2 (the group under the filter).
- **What it does:** Pinning never affects scheduling, the due queue or the daily counts; the pinned group carries a one-line note to that effect the first time it appears.
- **Rules and edge cases:**
  - 1. A pinned deck's cards enter the due queue exactly as before (SES-001's family), because a pin that changed priority would be a scheduler input wearing a view's clothes, and the scheduler's inputs are the learner's study facts, not the furniture.
  - 2. The group's one-line note appears the first time a deck is pinned and never again, per the show-once discipline of SUM-001's family's notes, because a permanent disclaimer is furniture, and the group exists to save glances.
  - 3. Under DLS-001's filter, the pinned group filters like any row: a pinned deck that does not match the words does not show, because the filter's contract (names match or they do not) outranks the pin's convenience.
  - 4. The pinned group never shows an aggregate count of its own: each row carries its own numbers and the group adds none, because a summed badge over a hand-picked group reads as a goal the learner never set.
  - 5. A test pins and asserts the queue, the counts and the forecast are untouched.
  - 6. A test filters and asserts non-matching pins hide.
  - 7. A test asserts no aggregate badge exists.
- **Data:** none.
- **API and events:** none.
- **UI:** the first-time note.
- **Repo placement:** `apps/flutter` deck list (`existing`), tests (`new`).
- **Dependencies:** FAV-001, DLS-001, SES-001.
- **Acceptance:**
  - [ ] No scheduling effect of any kind.
  - [ ] The note shows once.
  - [ ] The filter outranks the pin.
  - [ ] No aggregate badge.
- **Test plan:** a no-effect test; a filter test; a badge test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin semantics exist.
- **Arabic and RTL:** The note is translated.
