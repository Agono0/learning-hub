# 13.55 Review session settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RWS-001, RWS-002, RWS-003, RWS-004, RWS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RWS-001 Session size cap

- **Parent / sub-features:** SET-004.
- **What it does:** the learner caps a review session at a card count; the queue stops at the cap with a summary even when more cards are due.
- **Rules and edge cases:**
  1. Cap options: 10, 20, 50, unlimited (`proposal`), with unlimited as default.
  2. Reaching the cap shows the session summary with remaining-due count, never a guilt message.
  3. The cap applies per session, not per day; starting another session is always allowed.
  4. The cap syncs per account and shows on the review start screen.
  5. Changing the cap mid-session applies to the next session only.
- **Data:** Cap enum in settings store.
- **API and events:** Review module.
- **UI:** Cap picker; summary.
- **Repo placement:** Settings; review.
- **Dependencies:** SET-004.
- **Acceptance:**
  - [ ] Session ends at cap with summary (unit test).
  - [ ] Cap survives sync round-trip (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (review verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### RWS-002 Answer-button order and labels

- **Parent / sub-features:** RWS-001.
- **What it does:** the four rating buttons keep the FSRS order (again, hard, good, easy) and their labels localize; order is not configurable.
- **Rules and edge cases:**
  1. Intervals shown on buttons come from the verified FSRS formatting (formatInterval), never estimates.
  2. Button labels localize through TWF; the FSRS meaning is fixed and the help text says what each rating does to scheduling.
  3. A compact mode hides intervals for learners who find them noisy; the setting syncs.
  4. Keyboard numbers 1 to 4 map to the buttons in display order (KBD block).
  5. The again button is visually distinct but never punitive in copy.
- **Data:** Compact flag in settings store.
- **API and events:** Review module.
- **UI:** Rating bar.
- **Repo placement:** Review.
- **Dependencies:** KBD-001, RWS-001, SET-039.
- **Acceptance:**
  - [ ] Button intervals match formatInterval output (unit test).
  - [ ] Compact mode hides intervals (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [~] buttons exist; [ ] settings.
- **Arabic and RTL:** Button order mirrors in RTL while rating meaning stays position-mapped to keys.

### RWS-003 Auto-advance and flip behavior

- **Parent / sub-features:** RWS-001.
- **What it does:** the learner sets whether rating a card auto-advances and whether cards start flipped.
- **Rules and edge cases:**
  1. Auto-advance options: immediate, after 300ms, manual (`proposal`); manual is default for accessibility.
  2. Start-flipped is off by default; enabling it applies to the whole session.
  3. The settings preview shows the flow live.
  4. Auto-advance never skips the undo window (RWS-004).
  5. These settings sync per account.
- **Data:** Two enums in settings store.
- **API and events:** Review module.
- **UI:** Behavior pickers; preview.
- **Repo placement:** Settings; review.
- **Dependencies:** RWS-001, RWS-004.
- **Acceptance:**
  - [ ] Manual mode never auto-advances (UI test).
  - [ ] Undo window respected under immediate mode (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (review verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview renders in current direction.

### RWS-004 Undo last rating

- **Parent / sub-features:** RWS-001.
- **What it does:** a 5-second undo window (`proposal`) follows every rating, plus an always-available undo for the last card during the session.
- **Rules and edge cases:**
  1. Undo restores the card's exact prior scheduling state, not a recomputed one.
  2. The window shows as a subtle bar with countdown; after it, the session-level undo still covers the last card only.
  3. Undo is logged as a rating correction, not a deleted review, so stats stay honest (INS block).
  4. Keyboard undo uses one key (KBD block) and announces to screen readers (ACC block).
  5. Offline sessions queue the correction like any write (OFF-005).
- **Data:** Rating rows with correction links.
- **API and events:** Review module.
- **UI:** Undo bar.
- **Repo placement:** Review.
- **Dependencies:** ACC-001, INS-001, KBD-001, OFF-005, RWS-001.
- **Acceptance:**
  - [ ] Restored state equals pre-rating state (unit test).
  - [ ] Corrections keep stats consistent (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (review, fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### RWS-005 Fatigue break suggestions

- **Parent / sub-features:** RWS-001.
- **What it does:** when session fatigue signals fire (verified session-fatigue), the app suggests a break once per session, dismissible permanently.
- **Rules and edge cases:**
  1. The suggestion shows its reason (accuracy dropping, session length) in one line.
  2. Dismissing forever is one toggle; the setting states fatigue tracking continues silently for stats.
  3. Break copy offers pause and resume later, never forced stop.
  4. The suggestion never interrupts mid-answer; it appears between cards.
  5. Focus sessions (FCS block) use their own flow and never stack with this prompt.
- **Data:** Dismissal flag in settings store.
- **API and events:** Session-fatigue module.
- **UI:** Break prompt.
- **Repo placement:** Review; focus.
- **Dependencies:** FCS-001, RWS-001.
- **Acceptance:**
  - [ ] Prompt appears between cards only (UI test).
  - [ ] Permanent dismissal holds across sessions (handler test).
- **Test plan:** UI; handler.
- **Sources:** Repo code (session-fatigue verified).
- **Baseline:** [~] fatigue detection exists; [ ] prompt.
- **Arabic and RTL:** Prompt copy translates through TWF.
