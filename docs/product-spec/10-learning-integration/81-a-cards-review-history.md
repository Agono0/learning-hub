# 10.81 A card's review history

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the per-card view of its own `revlog`: every answer, what it did, and nothing hidden. The browser is 17's family; `revlog` is append-only (line 122's family); undo records are `revlog_undos`' family.

Read in the tree before writing:

- `revlog` holds every review with `rating, confidence, retrievability, timeTakenMs`; `revlog_undos` holds undos. The card browser filters on history but nothing shows one card's story end to end.

### CRH-001 Every card has a history view listing each review in order: when, the rating, and what it did to the schedule

- **Parent / sub-features:** root of 10.81, beside 17 (card browser). Children CRH-002 (undos and forgets in the story), CRH-003 (the figures shown).
- **What it does:** From the card's page, a history section lists every `revlog` row newest-first: date, rating, the interval it produced, and the state transition.
- **Rules and edge cases:**
  - 1. The list derives from `revlog` for the card, never from a cached summary, per the append-only-history discipline, because the history view is where the owner checks whether the machine's story matches memory, and a cached version of that is a story about a story.
  - 2. Each row shows the rating in the product's words (again, hard, good, easy), the interval it set, and the state change (new to learning, learning to review), because raw enum values are the machine's dialect, not the owner's.
  - 3. Early reviews (SAH-001's family) and cram-session reviews carry their mode marker, because a history that hides which reviews were out-of-band makes the intervals unreadable.
  - 4. The view paginates for long histories with the count stated, because a card with three thousand reviews renders as a wall otherwise.
  - 5. A test seeds a card through learning, review, early and cram reviews and asserts the rows with their markers.
- **Data:** reads only.
- **API and events:** the card read path with a history page parameter.
- **UI:** the history section on the card page.
- **Repo placement:** the card view beside 17's family (`new`), tests (`new`).
- **Dependencies:** SCH-003, SAH-001.
- **Acceptance:**
  - [ ] Derived from `revlog`.
  - [ ] Product words, intervals, transitions.
  - [ ] Mode markers shown.
- **Test plan:** a mixed-history test.
- **Sources:** our design.
- **Baseline:** `[ ]` no per-card history view exists.
- **Arabic and RTL:** The rows mirror with the rating words translated.

### CRH-002 Undos, forgets and manual due-date changes appear in the story as acts, so the history never reads as if the machine moved on its own

- **Parent / sub-features:** CRH-001. Children CRH-002.1 (the act rows), CRH-002.2 (the pairing rule).
- **What it does:** Undo events, forget acts (FGT-001's family) and manual due-date sets (the set-due family's) appear as their own rows in the history, interleaved by time with the reviews they affected.
- **Rules and edge cases:**
  - 1. An undo row names what it undid and pairs visually with the review it reversed, per the `revlog_undos` discipline, because an unexplained reversal in the middle of a history reads as corruption to anyone auditing their own card.
  - 2. A forget act shows as one row with its scope, because forgetting is a real scheduling event and hiding it makes the next interval look like the scheduler went soft.
  - 3. A manual due-date set shows as one row with the old and new dates, per the set-due family's audit rule, because a hand-moved date with no trace is how "the scheduler is broken" myths start.
  - 4. Act rows are visually distinct from review rows (an act, not an answer), because the owner's eye must separate "I did this" from "the machine did this" at a glance.
  - 5. A test performs an undo, a forget and a date set on one card and asserts the three act rows in place.
- **Data:** reads across `revlog`, `revlog_undos` and the act records.
- **API and events:** the card read path.
- **UI:** the act rows in the history list.
- **Repo placement:** the card view (`new`), tests (`new`).
- **Dependencies:** CRH-001, FGT-001, SCH-003.
- **Acceptance:**
  - [ ] Undos paired with their review.
  - [ ] Forgets and date sets listed.
  - [ ] Acts visually distinct.
- **Test plan:** an acts test.
- **Sources:** our design.
- **Baseline:** `[ ]` no act rows exist (no history view exists).
- **Arabic and RTL:** The act rows are translated.

### CRH-003 The history's figures are the recorded ones, never recomputed, and a stability-retrievability sparkline rides along without pretending to be the record

- **Parent / sub-features:** CRH-001. Children CRH-003.1 (the figures rule), CRH-003.2 (the chart).
- **What it does:** Each row's retrievability and timing come from the stored `revlog` values; an optional small chart shows retrievability over time as a visual aid, labeled as derived.
- **Rules and edge cases:**
  - 1. Stored values only: the history never recomputes what a review "would" have done, per the no-recomputation discipline, because the moment the display disagrees with the log, the log stops being the record.
  - 2. The sparkline derives from the same stored rows and labels itself as a visualization, because a chart that looks like the record invites arguments the record already settled.
  - 3. Missing values (rows from before a field existed) render as a plain dash, never as an estimate, because invented history is the one thing a history view must never show.
  - 4. A test asserts the chart's points equal the stored rows and that missing values render as dashes.
- **Data:** reads only.
- **API and events:** none.
- **UI:** the sparkline and the dash states.
- **Repo placement:** the card view (`new`), tests (`new`).
- **Dependencies:** CRH-001, SCH-003.
- **Acceptance:**
  - [ ] Stored values only.
  - [ ] Chart labeled as derived.
  - [ ] Missing values are dashes.
- **Test plan:** a chart-equals-log test.
- **Sources:** our design.
- **Baseline:** `[ ]` no history figures or chart exist.
- **Arabic and RTL:** The chart mirrors; figures follow the locale's numerals.
