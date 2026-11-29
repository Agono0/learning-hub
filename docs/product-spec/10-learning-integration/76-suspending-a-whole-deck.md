# 10.76 Suspending a whole deck

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns pausing every card in a deck with one act and bringing it back. Per-card suspension is SES-005's family; per-tag suspension is TSP-001's family; burying is the `buryUntil` column's family.

Read in the tree before writing:

- `cards.suspended` exists per card (line 120); deck-level suspension is a bulk state change with a reason and a reverse, not a schema invention.

### DPS-001 Suspending a deck marks every card in it suspended as a reversible batch, and the deck says so everywhere it appears

- **Parent / sub-features:** root of 10.76, beside DKC-002 (deck settings). Children DPS-002 (while suspended), DPS-003 (resuming).
- **What it does:** From the deck's overflow menu the owner suspends the deck; every card in it (including subdeck cards, with the scope stated) stops scheduling until the deck is resumed.
- **Rules and edge cases:**
  - 1. The act records one batch suspension with its id and timestamp on each affected card, per the bulk-edit discipline (FGT-002's family), because a bulk act with no record cannot be undone and cannot be explained to the owner later.
  - 2. Subdeck scope is stated on the confirm: "this deck and its N subdecks" or "this deck only", because a silent choice here either strands cards the owner meant to pause or pauses cards they meant to keep.
  - 3. A suspended deck shows its state in the deck list and on its page with the date and the one-line resume path, and never just vanishes, because a deck that disappears from study without a mark reads as data loss.
  - 4. Suspending an already fully suspended deck is a no-op that says so, because double-apply must not double-record.
  - 5. Cards individually suspended before the batch keep their original suspension reason, because resuming the deck must not resurrect a card the owner suspended by hand (SES-005).
  - 6. A test suspends a deck with subdecks and asserts scope, marks and the batch record.
- **Data:** `cards.suspended` plus the batch record (`new` table `bulk_operations`, migration placeholder 060).
- **API and events:** `deck_suspend` mutation. Event `deck.suspended` with the scope and card count.
- **UI:** the menu item, the confirm with scope and count, the deck-list badge.
- **Repo placement:** core `packages/core/src/decks.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-002, SES-005, FGT-002.
- **Acceptance:**
  - [ ] One batch act, recorded and reversible.
  - [ ] Stated subdeck scope.
  - [ ] Hand-suspended cards keep their reason.
- **Test plan:** a scope test; a no-op test.
- **Sources:** our design.
- **Baseline:** `[ ]` no deck-level suspension exists; SES-005 covers single cards only.
- **Arabic and RTL:** The confirm and badge are translated and mirror.

### DPS-002 While a deck is suspended its cards answer to nothing: no queue, no counts, no notifications

- **Parent / sub-features:** DPS-001. Children DPS-002.1 (scheduling exclusion), DPS-002.2 (forecast and counts).
- **What it does:** The session builder skips the deck's cards; today-counts and forecasts exclude them; no reminder includes them.
- **Rules and edge cases:**
  - 1. Exclusion happens in `buildSession` by the suspension flag, not by a copied list, because a list snapshot drifts the moment a card moves decks.
  - 2. Forecasts (DKC-006's family) show the suspended deck's cards as a separate excluded line, per the forecasting honesty rule, because a forecast that silently drops a third of the owner's collection is a forecast that lies.
  - 3. The deck's due cards do not accrue "overdue" pressure anywhere: no red numbers, because punishing a paused deck with a growing overdue badge manufactures guilt the owner chose to avoid.
  - 4. Cards in a suspended deck stay editable and movable, per the everything-stays-editable discipline (DSC-001's family), because suspension is a scheduling state, not a lock.
  - 5. A test suspends a deck mid-day and asserts the queue, counts and forecast lines.
- **Data:** no new storage.
- **API and events:** the session builder and forecast read paths.
- **UI:** the excluded line and the badge states.
- **Repo placement:** core `packages/core/src/scheduler.ts` (`new`), tests (`new`).
- **Dependencies:** DPS-001, DKC-006, DSC-001.
- **Acceptance:**
  - [ ] No queue inclusion.
  - [ ] Honest forecast exclusion.
  - [ ] Still editable.
- **Test plan:** a mid-day exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no deck-suspension scheduling behavior exists.
- **Arabic and RTL:** The excluded line is translated.

### DPS-003 Resuming the deck restores scheduling without a catch-up avalanche, and the card states pick up where they paused

- **Parent / sub-features:** DPS-001. Children DPS-003.1 (state preservation), DPS-003.2 (re-entry pacing).
- **What it does:** Resuming unsuspends the batch's cards; their scheduling states are the ones they had, with due dates that fell in the gap treated like any late review under the scheduler's existing rules.
- **Rules and edge cases:**
  - 1. FSRS state is untouched by the pause, per the no-scheduler-mutation rule in FGT-001's family, because pausing is an owner's choice, not a review outcome, and the memory model must not move for it.
  - 2. Cards that came due during the pause re-enter under the same late-review treatment as any overdue card, because a paused month deserves no special mercy and no special punishment in the math.
  - 3. Cards suspended by hand before the batch stay suspended, per DPS-001 rule 5, and the resume report says how many remain excluded, because an owner who suspended forty cards by hand and pauses the deck deserves to know the deck will not come back "whole".
  - 4. The resume is one act with one confirmation and a plain count, because resuming is the happy path and must not ceremony itself into a wizard.
  - 5. A test pauses a deck, advances time past due dates, resumes, and asserts the states and the re-entry treatment.
- **Data:** the batch record closes out; `cards.suspended` clears for batch cards only.
- **API and events:** `deck_resume` mutation. Event `deck.resumed` with counts.
- **UI:** the resume action with its count and the remaining-excluded note.
- **Repo placement:** core `packages/core/src/decks.ts` (`new`), tests (`new`).
- **Dependencies:** DPS-001, FGT-001, SES-005.
- **Acceptance:**
  - [ ] States untouched by the pause.
  - [ ] Late reviews treated normally.
  - [ ] Hand-suspended cards stay suspended, and the count says so.
- **Test plan:** a pause-advance-resume test.
- **Sources:** our design.
- **Baseline:** `[ ]` no resume behavior exists.
- **Arabic and RTL:** The resume copy is translated.
