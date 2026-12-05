# 10.55 Freezing new cards in a deck

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the deck-level switch that stops new cards from entering review while due reviews keep coming. Pausing a whole deck until a date is `35-pausing-a-deck-until-a-date.md`; vacation mode is `48-vacation-mode-pausing-everything.md`; the exam-day freeze is XPD-002, which this file generalizes to any day the learner chooses.

Read in the tree before writing:

- `packages/core/src/db.ts` `cards` columns include `state` (0 is new) and `due`; a freeze acts on the selector, not on card rows, so no data changes and no sync churn.
- DKC-001's family owns deck settings; the freeze is one more deck setting with a reason, following the deck-options discipline of 06.
- XPD-002 freezes new cards on the exam day and says why; the same "says why" discipline applies here.

### FRZ-001 A deck can hold its new cards back while reviews keep flowing

- **Parent / sub-features:** root of 10.55. Children FRZ-002 (what the learner sees), FRZ-003 (the thaw).
- **What it does:** A deck setting stops new cards from entering the due queue; due reviews, learning cards and relearning cards are untouched.
- **Rules and edge cases:**
  - 1. The freeze changes what the due-queue selector (`dueQueueSelector`, SES-001's family) returns for that deck: cards in state new are skipped, and every other state flows normally.
  - 2. The freeze is per deck, and a parent deck's freeze covers its subdecks unless a subdeck says otherwise, following the hierarchy rules of 06.
  - 3. A frozen deck keeps counting its backlog: the deck row shows how many new cards are waiting, because a freeze that hides its cost becomes a silent failure (contrast CHK-001's report-what-disagrees discipline).
  - 4. A freeze never changes a card's row, its `due` or its scheduling fields: nothing is edited, so a sync conflict cannot strand a card (20's sync file owns review-log sync).
  - 5. Freezing and unfreezing write to the deck's change log (CHS-001's family), with actor and time.
  - 6. A test freezes a deck and asserts new cards vanish from the queue while a due review still appears.
  - 7. A test freezes a parent and asserts subdeck inheritance and the subdeck override.
  - 8. A test asserts no `cards` row changes across a freeze and an unfreeze.
- **Data:** `decks.new_cards_frozen INTEGER NOT NULL DEFAULT 0` (`new` column), migration number placeholder.
- **API and events:** part of the deck-settings write path (DKC-001's family). Events `deck.new_cards_frozen.changed`.
- **UI:** a deck-option toggle in the deck's settings screen, next to the daily limits of 06.
- **Repo placement:** core `packages/core/src/decks/freeze.ts` (`new`), tests (`new`).
- **Dependencies:** SES-001, DKC-001, CHS-001, XPD-002.
- **Acceptance:**
  - [ ] The freeze is a selector change, never a data change.
  - [ ] Subdeck inheritance with a subdeck override.
  - [ ] The waiting-new count stays visible.
  - [ ] Both directions are on the deck's change log.
- **Test plan:** a queue test; an inheritance test; a no-row-change test.
- **Sources:** our design; the exam-day-only freeze is XPD-002.
- **Baseline:** `[ ]` no general freeze exists; XPD-002 covers the exam day only.
- **Arabic and RTL:** The toggle and its note are translated.

### FRZ-002 The frozen state is visible wherever the deck is, with the reason one tap away

- **Parent / sub-features:** FRZ-001. Children FRZ-002.1 (the marker), FRZ-002.2 (the counts).
- **What it does:** The deck list, the deck's screen and the study screen each say the deck's new cards are frozen, and say what that means.
- **Rules and edge cases:**
  - 1. The deck list marks a frozen deck with a quiet icon and the waiting count, not a warning color, because a freeze the learner chose is not an error.
  - 2. The study screen says when a session ended early because only new cards remained: "reviews are done; new cards are frozen," with the unfreeze action one tap away, following SUM-001's end-of-session honesty.
  - 3. A frozen deck's forecast (STC-002's family) keeps the backlog in the projection and says the projection assumes the freeze lifts, because a chart that silently drops the backlog lies about the future.
  - 4. An exam-date link (07's file) on a frozen deck nags once: the exam screen shows the frozen count as a risk, per XPD-001's one-short-list discipline.
  - 5. A test asserts the marker on the list, the note on the study screen and the forecast caveat.
  - 6. A test opens an exam-linked frozen deck and asserts the single nag.
- **Data:** no new tables; the freeze column and the deck counts (06).
- **API and events:** the deck list read path carries the flag. No new events.
- **UI:** the deck-list marker, the study-screen note, the forecast caveat.
- **Repo placement:** `apps/flutter` deck list and study screens (`existing`), tests (`existing`).
- **Dependencies:** FRZ-001, SUM-001, STC-002, XPD-001.
- **Acceptance:**
  - [ ] The marker is quiet and carries the count.
  - [ ] The study screen offers the thaw.
  - [ ] The forecast keeps the backlog and says so.
- **Test plan:** a list test; a session test; a forecast test.
- **Sources:** our design.
- **Baseline:** `[ ]` no frozen-state surfaces exist.
- **Arabic and RTL:** All strings are translated; the icon is direction-neutral.

### FRZ-003 A thaw can be gradual, so the backlog does not arrive in one wave

- **Parent / sub-features:** FRZ-001. Children FRZ-003.1 (the thaw choices), FRZ-003.2 (the interaction with daily limits).
- **What it does:** Lifting a freeze offers an immediate thaw or a stated number of extra new cards per day until the backlog drains, so the learner is not punished for the pause.
- **Rules and edge cases:**
  - 1. The thaw choices are: all at once (new cards obey only the deck's daily new-card limit from 06) or a stated trickle above the usual limit for a stated number of days.
  - 2. The trickle is bounded: the screen states the bound and the projected drain date, and the learner picks inside it, because an unbounded trickle is a second backlog wearing a helper's coat.
  - 3. A long freeze warns once at a stated threshold of waiting cards, with the count and the thaw choices, because a freeze left for months becomes a deck the learner quietly abandoned.
  - 4. Vacation mode (48's file) pauses everything and ignores the freeze; on return, the freeze is still set and the thaw choice is offered as part of the return summary.
  - 5. The scheduler itself (SCH-001's family) is untouched: the freeze and the trickle both act on what the selector offers, never on intervals.
  - 6. A test thaws all at once and asserts the daily limit still rules.
  - 7. A test sets a trickle and asserts the extra count per day and the projected drain date.
  - 8. A test returns from vacation and asserts the freeze persists and the offer appears.
- **Data:** `decks.thaw_extra_per_day, decks.thaw_until` (`new` columns, nullable), migration number placeholder.
- **API and events:** part of the deck-settings write path. Events `deck.thaw.started`, `deck.thaw.finished`.
- **UI:** the thaw dialog with its two choices and projections.
- **Repo placement:** core `packages/core/src/decks/freeze.ts` (`new`), tests (`new`).
- **Dependencies:** FRZ-001, SCH-001, VAC-001, DKC-001.
- **Acceptance:**
  - [ ] The thaw offers all-at-once or a bounded trickle.
  - [ ] The projection states the drain date.
  - [ ] A long freeze nags once with the count.
  - [ ] Vacation return keeps the freeze and offers the thaw.
- **Test plan:** a limit test; a trickle test; a vacation-return test.
- **Sources:** our design.
- **Baseline:** `[ ]` no thaw behavior exists.
- **Arabic and RTL:** The dialog is translated; dates use the locale's calendar.
