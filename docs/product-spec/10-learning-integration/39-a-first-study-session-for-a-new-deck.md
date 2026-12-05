# 10.39 A first study session for a new deck

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the first five minutes with a deck the learner has never studied: the guided first session that teaches the deck's shape and the app's loop without a manual. Session build is `04-review-session-and-card-state.md` (SES-001); deck settings are `06-decks-hierarchy-and-settings.md` (DKC-001); new-card pacing is SCH-005 and SCH-006.

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `state` including `new`; there is no first-run or guidance row, so those here are `[ ]` new with a migration placeholder.
- SES-001 owns building any session from the due queue; the first session is that build with a stated twist, and this file states only the twist.
- The keyboard-mapping hint on a first session is already SES-003's rule 7; this file does not re-own it and references it where it matters.

### FST-001 A deck's first session starts small, with the loop named as it happens

- **Parent / sub-features:** root of 10.39. Children FST-002 (what it teaches), FST-003 (when it ends and never returns).
- **What it does:** The first time a learner studies a deck, the session is a stated small size with a one-line orientation before the first card and a named moment for each part of the loop as it first happens.
- **Rules and edge cases:**
  - 1. The first session is capped at a stated small number of cards, stated on the start screen with the reason: learn the loop, then set the pace.
  - 2. One orientation line shows before the first card, saying what a session is in one sentence; there is no tour, no carousel and no video, and the entry states that as a design rule.
  - 3. Each part of the loop is named the first time it happens: the reveal on the first card, the rating on the first reveal, and the keyboard mapping per SES-003 rule 7; each name appears once and never again.
  - 4. The cards in the first session are the deck's own, chosen by the ordinary new-card order (SCH-006), so the learner meets the real material, never a sample deck.
  - 5. The session ends with one line stating what tomorrow's queue will look like at the deck's current settings (SCH-006), so the habit's shape is set by fact, not promise.
  - 6. A test starts a deck's first session and asserts the cap, the orientation line and the once-only namings.
  - 7. A test asserts the cards are the deck's own in new-card order.
  - 8. A test finishes and asserts the tomorrow line with its number.
- **Data:** `decks.first_session_done_at` (`new` column), migration number placeholder.
- **API and events:** part of the session route. Events `review.first_session.completed`.
- **UI:** the start screen, the namings and the end line.
- **Repo placement:** core `packages/core/src/review/first-session.ts` (`new`), tests (`new`).
- **Dependencies:** SES-001, SES-003, SCH-005, SCH-006, DKC-001.
- **Acceptance:**
  - [ ] A stated small cap with the reason shown.
  - [ ] One orientation line; no tour, stated as a rule.
  - [ ] Each loop part named exactly once.
  - [ ] Real cards in the ordinary new-card order.
  - [ ] The end line states tomorrow's queue.
- **Test plan:** a cap-and-naming test; a real-cards test; an end-line test.
- **Sources:** `packages/db/src/schema.ts` read for the `new` state.
- **Baseline:** `[ ]` no first-session flow exists.
- **Arabic and RTL:** The lines are translated; the namings sit where the direction puts the action.

### FST-002 The first session teaches the deck's own shape, not the app's brochure

- **Parent / sub-features:** FST-001. Children FST-002.1 (the deck's shape), FST-002.2 (no marketing).
- **What it does:** The orientation and the end line are built from the deck's real numbers, its size, its settings and its pace, never from generic feature copy.
- **Rules and edge cases:**
  - 1. The orientation names the deck and its card count, and the end line's tomorrow number is computed from the deck's actual limits (SCH-006), so two decks give two different first sessions.
  - 2. Where the deck has stated settings a learner should know, such as delayed feedback (SES-006) or a pass/fail scale (GRD-001), the orientation says so in one clause, because discovering them mid-card reads as a bug.
  - 3. Nothing in the session sells anything: no plan upsell, no feature tour, no prompt to share, and the entry states that as a rule, because the first session is where trust is set.
  - 4. A shared deck (DKC-001) states its origin in the orientation when the learner did not make it, so they know whose material they are learning.
  - 5. A test builds the orientation for decks with different settings and asserts the clauses match the real settings.
  - 6. A test asserts no upsell, tour or share prompt appears anywhere in the session.
  - 7. A test starts a shared deck's first session and asserts the origin clause.
- **Data:** none new.
- **API and events:** part of FST-001. No new events.
- **UI:** the orientation and end line.
- **Repo placement:** core `packages/core/src/review/first-session.ts` (`new`), tests (`new`).
- **Dependencies:** FST-001, SES-006, GRD-001, SCH-006, DKC-001.
- **Acceptance:**
  - [ ] The numbers come from the deck, not from copy.
  - [ ] Notable settings are stated up front.
  - [ ] Nothing is sold, toured or begged, stated as a rule.
  - [ ] Shared decks name their origin.
- **Test plan:** a settings-clause test; a no-selling test; an origin test.
- **Sources:** our design.
- **Baseline:** `[ ]` no deck-aware orientation exists.
- **Arabic and RTL:** The clauses are translated; numbers use the locale's numerals.

### FST-003 The first session happens once per learner per deck, and its record is quiet

- **Parent / sub-features:** FST-001. Children FST-003.1 (the once rule), FST-003.2 (the reset).
- **What it does:** The guided first session runs once per learner per deck, remembered quietly; afterwards the deck's sessions are ordinary, and there is a stated way to see the orientation again.
- **Rules and edge cases:**
  - 1. The once-rule is per learner per deck: a second member studying the same shared deck gets their own first session, and a learner's second deck gets its own.
  - 2. The record is one timestamp on the learner's deck state, never a flag in `revlog` or the card rows, so history stays clean.
  - 3. The orientation is reachable again from the deck's settings as "about this deck's first session", rendered the same way, for the learner who clicked through too fast.
  - 4. Deleting and re-adding the deck does not re-run the guidance when the same material returns with its settings intact; the rule keys on the learner-and-material, not the row id, stated plainly to avoid a zombie tour.
  - 5. A test finishes the first session and asserts the next session is ordinary.
  - 6. A test opens the orientation from settings and asserts the same render.
  - 7. A test re-adds the same material and asserts no re-run.
- **Data:** the timestamp (FST-001).
- **API and events:** part of the deck route. No new events.
- **UI:** the settings entry.
- **Repo placement:** core `packages/core/src/review/first-session.ts` (`new`), tests (`new`).
- **Dependencies:** FST-001, FST-002, DKC-001.
- **Acceptance:**
  - [ ] Once per learner per deck.
  - [ ] The record is one quiet timestamp.
  - [ ] The orientation is re-reachable from settings.
  - [ ] Re-added material does not re-run the guidance.
- **Test plan:** an ordinary-next test; a settings test; a re-add test.
- **Sources:** our design.
- **Baseline:** `[ ]` no once-record exists.
- **Arabic and RTL:** The settings entry is translated.
