# 10.110 A daily goal per deck

Header: repo read at branch head `e26b4c79` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the aspirational number: a learner-set daily review target per deck, shown as gentle progress, never as a debt. The hard ceiling is `96-a-daily-review-limit.md` (DRL-001's family), which a goal never overrides; streaks are `34-streaks-and-consistency.md`'s family, which goals never feed; the queue's composition is SCH-006's family.

Read in the tree before writing:

- `96-a-daily-review-limit.md` (the cap the goal must stay honest beside)

### DGT-001 A deck can carry a daily review goal, shown as progress toward a number the learner chose

- **Parent / sub-features:** SCH-006's family.
- **What it does:** A deck's settings hold an optional daily goal (a count of reviews); the deck's row and the session summary show today's progress against it.
- **Rules and edge cases:**
  - 1. The goal is aspirational and the copy says so: missing it changes nothing - no streak break, no warning, no catch-up queue - because a target that punishes is a cap wearing friendlier clothes, and DRL-001 owns caps.
  - 2. The goal never raises the day's work: the queue still follows SCH-006's limits and DRL-001's cap, and a goal above them reads as met when the real queue is done, with a line saying the cap decided, because showing 60% against a goal the learner was never allowed to reach is a lie that discourages.
  - 3. Progress counts reviews done in any session on that deck - ordinary, custom (CSM-001) or ahead (61's family) - because a review is a review and two ledgers for one act is how numbers stop matching.
  - 4. The goal is per deck and personal; it never travels with a shared deck (DKC-007's settings rule) and never appears to anyone but its setter (LPM-001's stance).
  - 5. A deck with no goal shows none: no empty ring, no "set a goal" nag more than once, because a quiet learner is not an engagement problem (RRM's spirit).
  - 6. A test covers progress across session kinds, the cap-below-goal honesty and the no-goal absence.
- **Data:** `decks` gains `dailyGoal` in a new migration `0113_deck_daily_goal`.
- **API and events:** none new; the deck row's query carries today's count.
- **UI:** the setting row, the progress on the deck row and the summary line.
- **Repo placement:** the deck settings (`apps/web`, `edit`), the progress read with the deck list query (`edit`), the migration with the others.
- **Dependencies:** SCH-006's family; DRL-001's family; CSM-001; 61's family; 34's family.
- **Acceptance:**
  - [ ] Missing the goal changes nothing; a cap below the goal reads honestly; no goal means no chrome.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** [ ] no goal field exists on decks.
- **Arabic and RTL:** the progress and summary localize; counts use the learner's digits.

### DGT-002 The goal suggests, and the learner's own history sizes the suggestion

- **Parent / sub-features:** DGT-001.
- **What it does:** When the learner opens the goal field without a number in mind, the sheet offers a suggestion drawn from the deck's recent actual throughput, named as such.
- **Rules and edge cases:**
  - 1. The suggestion is the deck's median daily reviews over a stated recent window, rounded to a kind number, with the window named, because a suggestion without its arithmetic is an authority act, not a hint.
  - 2. A new deck with no history suggests nothing and says the number is the learner's to pick, because inventing a target for a deck nobody has studied is flattery, not help.
  - 3. The suggestion never raises itself over time; a learner who beats the goal hears about it in the summary, not as a ratchet, because goals that grow on their own are the engagement treadmill this product refuses (RRM's spirit again).
  - 4. A test covers the median suggestion and the no-history case.
- **Data:** none.
- **API and events:** none.
- **UI:** the suggestion line in the goal sheet.
- **Repo placement:** with DGT-001.
- **Dependencies:** DGT-001.
- **Acceptance:**
  - [ ] The suggestion names its window; no history means no number; no ratchet.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the suggestion localizes.
