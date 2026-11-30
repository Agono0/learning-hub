# 10.89 Freezing all new cards

Header: repo read at branch head `a4c2420e` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the account-wide intake stop: every deck keeps its reviews and no deck introduces anything new. Per-deck freezing is `55-freezing-new-cards-in-a-deck.md`; vacation mode is `48-vacation-mode-pausing-everything.md`, which pauses reviews too and is the wrong tool for a backlog.

Read in the tree before writing:

- `packages/db/src/schema.ts` (`decks`, line 93) for the settings shape

### FNZ-001 One switch stops new-card intake everywhere while reviews continue

- **Parent / sub-features:** DKC-004. Children FNZ-001.1 (the switch), FNZ-001.2 (the thaw).
- **What it does:** A learner drowning in reviews can freeze all new cards with one switch; every deck behaves as if its new-per-day were zero until the switch lifts.
- **Rules and edge cases:**
  - 1. The switch overrides no setting: each deck's own new-per-day is preserved underneath, and lifting the freeze restores exactly the previous intake, because a panic button must not destroy configuration.
  - 2. Reviews, learning steps and lapses continue normally; only introductions stop, because the backlog is the reviews, and stopping those is vacation mode's job (48's family).
  - 3. The deck list shows the freeze state once, at the top, not a badge per deck, because the point is calm.
  - 4. A per-deck freeze (55's family) under the global freeze is indistinguishable and needs no special display; lifting the global freeze leaves the per-deck freezes as they were.
  - 5. Quick add (65's family) and imports still work; the cards wait as new, because capture must never break and frozen means "not introduced", not "not accepted".
  - 6. The freeze is suggested, not automatic: when the day's review load passes a stated multiple of the plan (SCH-006's family), the app may offer the freeze, once per day, dismissable, and never turns it on alone, because intake choices are the learner's.
  - 7. The streak's day-done counting (PLN-242) treats a frozen day by reviews done, since no new cards were planned; the freeze never reads as a skipped day.
  - 8. The exam-prep planner (XPR-002) plans reviews only and is unaffected; a freeze during prep does not extend the plan.
  - 9. The switch syncs, because intake state is study state, and a freeze set on the phone holds on the web.
- **Data:** a global settings key `new_cards_frozen` with the date set (`new` key in the existing learner settings store, [ ] verify the store's location; no table).
- **API and events:** the settings route; a `new_cards.frozen_changed` event for the planner and streak lanes.
- **UI:** the switch in the study settings; the one-line state on the deck list; the suggestion card when the load rule fires.
- **Repo placement:** the intake check next to the new-per-day enforcement (DKC-004's family, `new` guard); the settings key with the other learner settings.
- **Dependencies:** DKC-004; the families of 48, 55, 65; SCH-006; PLN-242; XPR-002.
- **Acceptance:**
  - [ ] The freeze stops introductions only and lifts cleanly to prior settings.
  - [ ] Capture never breaks; the suggestion never self-activates.
  - [ ] The state syncs and reads as one calm line.
- **Test plan:** a freeze-and-lift settings-preservation test; a quick-add-under-freeze test; a streak-counting test.
- **Sources:** our design; the overwhelm case is the everyday one behind vacation mode misuse.
- **Baseline:** [ ] verify the learner settings store's shape and sync behavior before adding the key.
- **Arabic and RTL:** the switch label and the state line are plain Arabic sentences; the suggestion card mirrors.

### FNZ-002 The freeze has no end date by default, and a gentle review question on a stated rhythm

- **Parent / sub-features:** FNZ-001.
- **What it does:** The freeze stays until lifted, but after each stated span the app asks once whether intake should resume, so a forgotten freeze does not quietly stall a course.
- **Rules and edge cases:**
  - 1. The question comes at most once per stated span (a week by default), as a dismissable card, never a blocking dialog, because the learner's answer can be "still frozen" and that is fine.
  - 2. The card names how long the freeze has run and what the backlog looks like now, so the answer is informed.
  - 3. Dismissing the card never lifts the freeze; lifting is a separate act on the switch.
- **Data:** the last-asked date next to the freeze key (`new` key).
- **API and events:** none.
- **UI:** the review card as stated.
- **Repo placement:** the card with the other suggestion surfaces (`new`).
- **Dependencies:** FNZ-001.
- **Acceptance:**
  - [ ] The question is at most once per span and never blocks.
  - [ ] Dismissal never lifts.
- **Test plan:** a cadence test; a dismiss test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the card renders the span and backlog numbers in locale digits.
