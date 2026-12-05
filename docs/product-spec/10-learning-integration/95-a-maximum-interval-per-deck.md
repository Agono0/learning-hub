# 10.95 A maximum interval per deck

**Status:** reachable - `packages/core/src/fsrs.ts` exists and the import graph reaches it; `packages/core/tests/fsrs-optimizer.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `ba045468` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the ceiling: a deck can say no card in it may ever be scheduled further out than a stated number of days. The scheduler is SCH-001; the retention target and its forecast split are DKC-005's family; exam planning is XPR-002.

Read in the tree before writing:

- `packages/core/src/fsrs.ts` (`[x]` exists) for the scheduler's output shape
- `06-decks-hierarchy-and-settings.md` (DKC-005) for per-deck settings discipline

### MXI-001 A deck can cap how far out any of its cards is ever scheduled, and the cap clamps, never distorts

- **Parent / sub-features:** DKC-005. Children MXI-001.1 (the setting), MXI-001.2 (the clamp).
- **What it does:** Deck settings gain a maximum interval in days; any computed interval above it is clamped to it, and the cap is visible wherever the interval is shown.
- **Rules and edge cases:**
  - 1. The cap is off by default and set in days, with a stated floor (`proposal`: 4 days, so it cannot fight the learning steps) and no ceiling on the setting itself, because a five-year cap is a fair choice for a language deck.
  - 2. The clamp applies to the scheduled interval only: the card's stability and difficulty keep their computed values, because stability is the memory estimate and the cap is a policy about risk; conflating them corrupts the optimizer's input (SCH-002's family).
  - 3. The cap is stated next to the retention target with one honest line: capping raises workload and raises recall, because a learner choosing a 30-day cap should read the trade before making it.
  - 4. The exam planner (XPR-002) may suggest a cap that keeps every card inside the runway; the suggestion names the number and stays a suggestion, per the planner's own discipline.
  - 5. Changing the cap applies to future scheduling only; already-scheduled cards keep their dates until their next review, with a stated reason, because a setting change that silently rewrites five thousand due dates is a queue avalanche (the same avalanche discipline as 51's family).
  - 6. A deck whose cap is below some cards' current intervals shows a one-line note on the deck settings row, because the learner should know part of the deck currently lives beyond their ceiling.
  - 7. The forecast (DKC-006's family) computes with the cap applied, so the projected workload is the truth under the cap, not the uncapped ideal.
  - 8. The cap syncs as deck settings do, and a clamp applied on one device reads identically on another.
  - 9. A test asserts a card whose computed interval exceeds the cap lands at the cap with its stability unchanged.
- **Data:** a `max_interval_days` nullable integer on deck settings (`new` column, migration 099).
- **API and events:** none; the scheduling path applies the clamp.
- **UI:** the setting beside the retention target; the note when live intervals exceed it.
- **Repo placement:** the clamp at the scheduling write (`packages/core` study lane, `new` clamp); the setting row in `apps/web` (`new`).
- **Dependencies:** SCH-001, SCH-002's family; DKC-005, DKC-006's family; XPR-002; 51's family.
- **Acceptance:**
  - [ ] The clamp caps the interval only; memory values stay computed.
  - [ ] Changes apply forward; the forecast respects the cap.
- **Test plan:** the clamp-preserves-stability test; a forward-only change test; a forecast test under a cap.
- **Sources:** our design; a maximum-interval setting is ordinary flashcard practice, adopted as a shape.
- **Baseline:** [x] the scheduler and the deck settings exist; [ ] no cap exists today.
- **Arabic and RTL:** the setting label and the trade line are plain Arabic; day counts use locale digits.

### MXI-002 The cap never fights a hand-placed date

- **Parent / sub-features:** MXI-001.
- **What it does:** A card the learner scheduled by hand past the cap keeps its date, because the hand decision outranks the deck policy, exactly as it outranks the sibling hold (SNI-001 rule 5).
- **Rules and edge cases:**
  - 1. The hand-placed date stands and the card's next computed interval respects the cap again from there, because the exception is the act, not a new normal.
  - 2. The deck settings note (MXI-001 rule 6) counts hand-placed outliers separately, so the learner can tell policy tension from a choice they made.
- **Data:** none.
- **API and events:** none.
- **UI:** the note's split count.
- **Repo placement:** the count split with MXI-001's note.
- **Dependencies:** MXI-001; 51's family; SNI-001.
- **Acceptance:**
  - [ ] Hand placement wins; the note splits policy tension from hand choices.
- **Test plan:** a hand-place-over-cap test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the split labels localize.
