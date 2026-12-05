# 10.97 A leech that recovers

**Status:** reachable - `packages/core/src/fsrs.ts` exists and the import graph reaches it; `packages/core/tests/fsrs-optimizer.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4a94f6b0` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the way back: what happens to a card's leech mark when the card starts succeeding again. Leech detection and its actions are SCH-007's family (`02-scheduling-comparison.md`); the health panel that lists them is DKC-006's family (`06-decks-hierarchy-and-settings.md`).

Read in the tree before writing:

- `02-scheduling-comparison.md` (SCH-007) for the leech mark and its actions
- `packages/core/src/fsrs.ts` (`leechCandidates`, exists) for the detection shape

### LRX-001 A stated run of clean reviews lifts the leech mark, quietly, and the lapse count stays on the record

- **Parent / sub-features:** SCH-007.
- **What it does:** A card marked as a leech sheds the mark after a stated number of consecutive successful reviews (`proposal`: 5); the history keeps its lapses, and only the standing mark lifts.
- **Rules and edge cases:**
  - 1. The run counts Good or Easy grades in a row; an Again resets the run to zero, because recovery means the card stopped failing, not that it failed less often.
  - 2. The lift is quiet: no celebration, no notification, and the card leaves the health panel's leech list on the next view, because a recovered card is an ordinary card and the panel should say so without ceremony.
  - 3. The card's lapse count never decreases; the mark is a state, the lapses are history, because a tool that edits the past cannot be trusted with the present.
  - 4. A card suspended as a leech action (SCH-007.3's family) does not recover while suspended; unsuspending resumes the run where it stood, because a card that is not being reviewed cannot demonstrate anything.
  - 5. An edited card follows SCH-007's own edit rule (the flag resets only when the text changed); a card so edited starts a fresh run with its lapses intact.
  - 6. A card that crosses the lapse threshold again after recovering is marked again, with no memory of the earlier recovery, because the mark always describes the card's recent behavior, not its biography.
  - 7. The leech filter in the browser (CBR-002's family) lists currently marked cards only; recovered cards appear under their ordinary state.
  - 8. A test grades a marked card through the run and asserts the lift, then lapses it once mid-run and asserts the run reset.
- **Data:** the run counter derives from the card's recent `revlog` rows (no new column); the mark itself follows SCH-007's existing storage.
- **API and events:** none; the mark computation reads the log.
- **UI:** the health panel and browser filter simply stop listing the card.
- **Repo placement:** the run check beside `leechCandidates` (`packages/core`, `new` predicate); no new surface.
- **Dependencies:** SCH-007's family; DKC-006's family; CBR-002's family.
- **Acceptance:**
  - [ ] The mark lifts on the run, quietly; lapses stay on the record.
  - [ ] Suspension pauses recovery; a real edit starts a fresh run.
- **Test plan:** the lift test; the mid-run lapse test; a suspended-card test.
- **Sources:** our design; recovery-by-consecutive-success is the natural reading of the leech concept.
- **Baseline:** [ ] verify how the leech mark is stored today (tag vs flag) before deriving the lift.
- **Arabic and RTL:** the health panel's empty-after-recovery state localizes.

### LRX-002 The health panel can show recently recovered cards as a separate, smaller list

- **Parent / sub-features:** LRX-001.
- **What it does:** The deck health surface offers a "recovered this month" line with the count, collapsed by default, so the learner can see that recovery happens without the product turning it into a streak.
- **Rules and edge cases:**
  - 1. The line is a count and a list, never a score, a rate or a comparison, because recovery is hygiene, not achievement.
  - 2. The list shows the card and the day it recovered, nothing about its lapse history, because the card's own history view carries that and the panel is a signpost.
  - 3. The window is the calendar month, stated, and the line hides entirely when the count is zero.
- **Data:** none; derived from the mark-lift events of the window.
- **API and events:** none.
- **UI:** the collapsed line in the health panel.
- **Repo placement:** the derivation with LRX-001's predicate (`new` query).
- **Dependencies:** LRX-001; DKC-006's family.
- **Acceptance:**
  - [ ] The line is a plain count with no scoring; it hides at zero.
- **Test plan:** a window-boundary test; a zero-count test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the line localizes with its count in locale digits.
