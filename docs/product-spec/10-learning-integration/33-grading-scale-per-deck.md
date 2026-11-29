# 10.33 Grading scale per deck

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns how many grades a deck asks for: the standard four ratings or a two-rating pass/fail mode, what each choice does to the log, and how the choice can change over a deck's life. The four ratings are `04-review-session-and-card-state.md` (SES-003); the scheduler is `02-scheduling-comparison.md` (SCH-001); deck settings are `06-decks-hierarchy-and-settings.md` (DKC-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` `revlog` holds `rating` 1 to 4, and `decks` holds per-deck settings (`desiredRetention`, `delayedFeedback`, `fsrsWeights`). No grading-scale setting exists, so that row is `[ ]` new with a migration placeholder.
- SES-003 owns the four ratings and what each means; this file owns the choice of scale and states that a two-rating deck still writes the same `revlog` shape, so no reader changes.
- SCH-001 owns the scheduler's inputs; a scale change must never silently rewrite history, and SCH-009's no-silent-reschedule rule applies here in full.

### GRD-001 A deck grades with four ratings or with pass/fail, and the log shape never changes

- **Parent / sub-features:** root of 10.33. Children GRD-002 (changing the scale), GRD-003 (what stats do with a mixed history).
- **What it does:** Each deck picks its grading scale: the four ratings, or pass/fail; the pick changes the buttons, not the data, because both modes write ordinary `revlog` rows.
- **Rules and edge cases:**
  - 1. The default is the four ratings (SES-003); pass/fail is a per-deck setting (DKC-001) chosen by the owner, and the setting screen states in one line what each mode is for.
  - 2. In pass/fail mode the session shows two buttons, and the two ratings map to stated `revlog` values, so every downstream reader, the optimizer included, sees ordinary rows.
  - 3. The mapping is stated on the setting screen and never changes once chosen, because a remapping would rewrite the meaning of every past row.
  - 4. Interval previews (SES-003) work in both modes: the two buttons show their resulting intervals exactly as the four do.
  - 5. Hands-free mode (HFR-002) takes pass/fail by voice with the same repeat-back rule, two words instead of four.
  - 6. A test grades a pass/fail deck and asserts the `revlog` rows carry the stated mapped values and the ordinary shape.
  - 7. A test asserts the interval preview renders in both modes.
  - 8. A test grades by voice in pass/fail and asserts the two-word recognition and repeat-back.
- **Data:** `decks.grading_scale` (`new` column), migration number placeholder.
- **API and events:** the deck settings route gains the field. No new events.
- **UI:** the scale setting and the session buttons.
- **Repo placement:** core `packages/core/src/review/grading-scale.ts` (`new`), tests (`new`).
- **Dependencies:** SES-003, SCH-001, DKC-001, HFR-002.
- **Acceptance:**
  - [ ] Four ratings is the default; pass/fail is per deck.
  - [ ] Both modes write ordinary `revlog` rows with a stated, fixed mapping.
  - [ ] Interval previews work in both modes.
  - [ ] Voice grading works in both modes.
- **Test plan:** a mapping test; a preview test; a voice test.
- **Sources:** `packages/db/src/schema.ts` read for the `revlog` rating range and `decks` settings.
- **Baseline:** `[ ]` no scale setting exists.
- **Arabic and RTL:** The buttons are translated with fixed physical order, as in SES-010's pair.

### GRD-002 Changing the scale is forward-only, stated, and never rewrites a row

- **Parent / sub-features:** GRD-001. Children GRD-002.1 (the change), GRD-002.2 (the warning).
- **What it does:** The owner can change a deck's scale at any time; the change applies to future grades only, and the screen states what it will not do to the past.
- **Rules and edge cases:**
  - 1. The change affects only grades written after it; every existing `revlog` row keeps its rating and its meaning, per the append-only rule.
  - 2. The change screen states the count of grades already written under the old scale and says they stay valid inputs to the scheduler (SCH-001), because mixed histories are normal.
  - 3. The scheduler treats a grade as its numeric rating whatever the scale was, so a scale change needs no reschedule, and the screen says so; SCH-009's rule means no silent interval shifts happen at the change.
  - 4. The change is recorded with its date on the deck's settings history, so a later look at the stats (GRD-003) can explain a visible shift in grade distribution.
  - 5. A deck imported from elsewhere (IMP-001) lands on the four-rating scale regardless of the source's model, and the import report says so.
  - 6. A test changes the scale and asserts existing rows are byte-identical and no card's due date moved.
  - 7. A test asserts the settings history records the change with its date.
  - 8. A test imports a two-state deck and asserts the four-rating default and the report line.
- **Data:** the scale column and the settings history entry (`new`).
- **API and events:** part of the deck settings route. Events `deck.grading_scale.changed`.
- **UI:** the change screen with its count and warning.
- **Repo placement:** core `packages/core/src/review/grading-scale.ts` (`new`), tests (`new`).
- **Dependencies:** GRD-001, SCH-001, SCH-009, IMP-001.
- **Acceptance:**
  - [ ] Future-only; no row is rewritten.
  - [ ] The old-scale grade count is shown and declared valid.
  - [ ] No reschedule at the change, and the screen says so.
  - [ ] The change is recorded with its date.
  - [ ] Imports land on the default scale.
- **Test plan:** a no-rewrite test; a no-reschedule test; a history test; an import test.
- **Sources:** our design.
- **Baseline:** `[ ]` no change flow exists.
- **Arabic and RTL:** The warning is translated; counts use the locale's numerals.

### GRD-003 Stats separate the scales instead of averaging them away

- **Parent / sub-features:** GRD-001. Children GRD-003.1 (the split), GRD-003.2 (the honest average).
- **What it does:** Deck statistics show pass rate or rating distribution according to the scale the grades were written under, and a deck with a mixed history shows both, labelled.
- **Rules and edge cases:**
  - 1. A pure pass/fail history shows a pass rate; a pure four-rating history shows the rating distribution; a mixed history shows both blocks with the change date between them (GRD-002).
  - 2. The deck's accuracy number, where one is shown, is computed per block and never as a single average across a scale change, because a four-rating "good" and a pass are not the same event.
  - 3. Retention and readiness inputs (RDY-001) use the numeric ratings as the scheduler does, and the readiness report notes when a scale change sits inside the window it reads.
  - 4. The exported history (RVX-001) carries the raw ratings and the deck's scale timeline, so an outside analysis can reproduce the split.
  - 5. A test builds a mixed history and asserts both blocks render with the change date.
  - 6. A test asserts no single cross-change average appears anywhere.
  - 7. A test exports and asserts the scale timeline is present.
- **Data:** none new.
- **API and events:** the stats surfaces. No new events.
- **UI:** the per-block stats.
- **Repo placement:** core `packages/core/src/review/grading-scale.ts` (`new`), tests (`new`).
- **Dependencies:** GRD-001, GRD-002, RDY-001, RVX-001.
- **Acceptance:**
  - [ ] Pure histories show their own view; mixed histories show both, labelled.
  - [ ] No average crosses a scale change.
  - [ ] Readiness notes a change inside its window.
  - [ ] The export carries the timeline.
- **Test plan:** a mixed-history test; a no-average test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scale-aware stats exist.
- **Arabic and RTL:** The blocks are translated; distributions lay out per direction.
