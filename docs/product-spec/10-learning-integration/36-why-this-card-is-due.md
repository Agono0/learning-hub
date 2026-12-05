# 10.36 Why this card is due

**Status:** reachable - `packages/core/src/cards/explain.ts` exists and the import graph reaches it; `packages/core/tests/explain-card.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the per-card explanation surface: for any card, a plain answer to "why is this due today", built from the card's real scheduling state. The scheduler is `02-scheduling-comparison.md` (SCH-001 to SCH-013); the decision version stamp is SCH-013; the review log is `04-review-session-and-card-state.md`; the card browser is `17-card-browser-and-search.md` (CBR-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `state`, `due`, `suspended`, `learningStep`; `revlog` holds the grade history with `scheduledDays`, `elapsedDays` and `retrievability`. SCH-013 records the scheduler version and weight set per decision, so the explanation is computed from real rows, not reconstructed vibes.
- SCH-013 owns the version stamp; this file owns rendering it as an explanation, and it never re-derives an interval, only reads.
- Nothing here is a new control: the surface answers a question, and every number on it names its source field.

### DBG-001 Every card can explain its own due date from its real rows

- **Parent / sub-features:** root of 10.36. Children DBG-002 (the explanation's honesty rules), DBG-003 (where the surface lives).
- **What it does:** From the card browser or the review screen, the owner can open an explanation that walks the card's last grade, the interval it produced, and the day boundary, ending at "so it is due today".
- **Rules and edge cases:**
  - 1. The explanation is a short chain of stated steps: the last grade and its date from `revlog`, the interval that grade produced under the stamped scheduler version (SCH-013), the day-boundary rule that placed the due day (TZP-001), and the conclusion.
  - 2. Every number in the chain names its source field, so the surface teaches the model rather than asserting a verdict.
  - 3. A card in a learning step (SCH-005) explains its step state instead: which step it is on, when the step ends, and what graduating will do.
  - 4. A suspended, buried or paused card (SES-005, CFD-001) explains why it is not due, with the state named and the way back linked.
  - 5. A new card explains that it has no history and why it entered the queue when it did (the deck's new-card limit, SCH-006).
  - 6. A test opens the explanation for a reviewed card and asserts the chain's numbers equal the real `revlog` and `cards` fields.
  - 7. A test opens it for a learning-step card, a suspended card and a new card, and asserts each shape.
- **Data:** none new; computed from `cards` and `revlog` on read.
- **API and events:** `GET /api/cards/:id/explanation` (`new`). No new events.
- **UI:** the explanation panel.
- **Repo placement:** core `packages/core/src/cards/explain.ts` (`new`), tests (`new`).
- **Dependencies:** SCH-001, SCH-005, SCH-006, SCH-013, SES-001, TZP-001.
- **Acceptance:**
  - [ ] The chain runs from last grade to due day, each step stated.
  - [ ] Every number names its source field.
  - [ ] Learning, suspended, buried, paused and new cards each get their own shape.
  - [ ] The way back is linked for excluded cards.
- **Test plan:** a chain-accuracy test; a per-state shape test.
- **Sources:** `packages/db/src/schema.ts` read for `cards` and `revlog` fields; SCH-013 read for the version stamp.
- **Baseline:** `[ ]` no explanation surface exists.
- **Arabic and RTL:** The explanation is translated; dates and intervals use the locale's formats.

### DBG-002 The explanation never recomputes, never rounds silently, and says when it cannot know

- **Parent / sub-features:** DBG-001. Children DBG-002.1 (no recompute), DBG-002.2 (the unknowns).
- **What it does:** The explanation reads recorded state only; it never re-runs the scheduler to check the past, and when the record cannot answer, it says so in the chain.
- **Rules and edge cases:**
  - 1. The chain renders the recorded interval and version stamp; it does not re-run the current scheduler against the old grade, because the question is what happened, not what would happen now.
  - 2. When the current scheduler version differs from the stamped one, the chain says so in one line and links SCH-009's no-silent-reschedule statement, so an upgrade never reads as a contradiction.
  - 3. Numbers are shown as recorded, with any display rounding marked, and a date shown in the owner's timezone is labelled with it (TZP-003).
  - 4. Where the record has a gap, such as a grade from an import (IMP-001) with no version stamp, the chain names the gap and shows what is known, never a fabricated step.
  - 5. The surface is read-only and carries no action except the way-back links (DBG-001), because an explanation that also edits is a settings screen wearing a costume.
  - 6. A test stamps an old version, upgrades, and asserts the version line renders with the link.
  - 7. A test opens an imported card and asserts the gap is named with the known parts shown.
  - 8. A test asserts the surface offers no mutation.
- **Data:** none new.
- **API and events:** part of DBG-001. No new events.
- **UI:** the version line and the gap line.
- **Repo placement:** core `packages/core/src/cards/explain.ts` (`new`), tests (`new`).
- **Dependencies:** DBG-001, SCH-009, SCH-013, IMP-001, TZP-003.
- **Acceptance:**
  - [ ] Recorded state only; no re-running the past.
  - [ ] Version differences are stated with the link.
  - [ ] Rounding and timezone labels are visible.
  - [ ] Gaps are named; nothing is fabricated.
  - [ ] No mutations on the surface.
- **Test plan:** a version-difference test; an import-gap test; a read-only test.
- **Sources:** our design.
- **Baseline:** `[ ]` no honesty rules exist for such a surface.
- **Arabic and RTL:** The lines are translated.

### DBG-003 The surface lives one tap from anywhere a due date shows

- **Parent / sub-features:** DBG-001. Children DBG-003.1 (the entry points), DBG-003.2 (the cost rule).
- **What it does:** The explanation opens from the card browser, the review screen and the deck's due list, always the same panel, and it costs one cheap read, never a heavy job.
- **Rules and edge cases:**
  - 1. The entry points are stated: the card browser row (CBR-001), the review screen's card menu (SES-001), and the deck screen's due list (DKC-001); each opens the same panel, so there is one explanation to learn.
  - 2. The panel loads from one indexed read of the card and its last `revlog` rows, with the query shape stated, so opening it mid-session never stalls the queue.
  - 3. Opening the panel during a review does not count as time on the card: the session clock pauses while the panel is open (SES-008's idle rule applies), and the panel says so, because reading about the card is not recalling it.
  - 4. The panel is available offline with the last synced state, marked as of the sync time, because the question "why is this due" comes up exactly when the connection is worst.
  - 5. A test opens the panel from each entry point and asserts the same content.
  - 6. A test opens it mid-review and asserts the session clock pauses.
  - 7. A test opens it offline and asserts the sync-time mark.
- **Data:** none new.
- **API and events:** part of DBG-001. No new events.
- **UI:** the entry points and the offline mark.
- **Repo placement:** core `packages/core/src/cards/explain.ts` (`new`), web panel (`new`), tests (`new`).
- **Dependencies:** DBG-001, CBR-001, SES-001, SES-008, DKC-001.
- **Acceptance:**
  - [ ] One panel, three stated entry points.
  - [ ] One cheap indexed read.
  - [ ] The session clock pauses, and the panel says so.
  - [ ] Offline works with the sync-time mark.
- **Test plan:** an entry-point test; a clock test; an offline test.
- **Sources:** our design.
- **Baseline:** `[ ]` no entry points exist.
- **Arabic and RTL:** The panel mirrors; the clock note is translated.
