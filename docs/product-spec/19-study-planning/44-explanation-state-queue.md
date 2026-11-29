# 19.44 Explanation adaptive state and session queue

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elaborative-interrogation/engine.ts` lines 505 to 650 (state schema, `initialState`, `updateState`, `nextStyle`, `buildQueue`, `summarize`): state is kept by the client and sent back, the server is stateless; fields are level 1 to 4, attempts, best and last score, streak, intervalDays up to 365, dueDay and up to 12 styles seen; a good answer is solid or deep, two good answers in a row raise the level and reset the streak, restating or shallow drops one level, the interval is multiplied by 2.2 after a good answer (minimum 1, cap 365), by 0.8 after developing and set to 1 after weak; `nextStyle` rotates through unseen styles at or below the level, taking the last unseen on the ladder, then cycles by attempts; `buildQueue` leaves out facts not yet due, sorts overdue first by most overdue, then new facts by lowest prior knowledge, default limit 10, minimum 1; `summarize` counts facts, attempted, due, mean best, deep (best 80 or more) and the 3 weakest by last score. Finding: `summarize` counts never attempted facts as due.

### PLN-439 State kept on the client

- **Parent / sub-features:** PLN-433.
- **What it does:** Each fact has a small state the client stores and sends back.
- **Rules and edge cases:**
  - 1. 1. Fields are level, attempts, best score, last score, streak, interval days, due day and styles seen.
  - 2. 2. Level is 1 to 4, scores are 0 to 100, interval is up to 365 days.
  - 3. 3. Styles seen keeps at most 12.
  - 4. 4. A new fact starts at its prior knowledge level with all counters at 0.
  - 5. 5. The server keeps no state.
  - 6. 6. Every state is validated by its schema on entry.
  - 7. 7. A bad state is refused with the field named.
  - 8. 8. A test asserts an interval of 366 and a level of 5 are refused.
- **Data:** the state per fact, on the client.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:506` to `:530`.
- **Dependencies:** PLN-433.
- **Acceptance:**
  - [ ] Bounds are exact.
  - [ ] A new state is zeroed.
- **Test plan:** a bounds test; an initial test; a refuse test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:505` to `:526`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** none.

### PLN-440 Level up and down

- **Parent / sub-features:** PLN-439.
- **What it does:** Two good answers in a row raise the level, a weak answer lowers it.
- **Rules and edge cases:**
  - 1. 1. Good means solid or deep.
  - 2. 2. The streak counts good answers and resets on any other band.
  - 3. 3. At a streak of 2 the level rises by 1, up to 4, and the streak returns to 0.
  - 4. 4. Restating or shallow lowers the level by 1, down to 1.
  - 5. 5. Developing leaves the level as it is.
  - 6. 6. Attempts rise by 1, best score keeps the maximum, last score is the new total.
  - 7. 7. The learner sees the level change with its reason.
  - 8. 8. A test runs two deep answers and asserts level plus 1, then a shallow one and asserts level minus 1.
- **Data:** the state.
- **API and events:** none.
- **UI:** a level change note.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:539` to `:564`.
- **Dependencies:** PLN-439.
- **Acceptance:**
  - [ ] The step needs two goods.
  - [ ] The floor and cap hold.
- **Test plan:** a rise test; a drop test; a floor test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:534` to `:564`.
- **Baseline:** `[x]` the rule exists, the note `[ ]`.
- **Arabic and RTL:** The note mirrors.

### PLN-441 Review gap after an attempt

- **Parent / sub-features:** PLN-439.
- **What it does:** Good answers stretch the gap, weak ones bring the fact back tomorrow.
- **Rules and edge cases:**
  - 1. 1. After a good answer the interval is the old interval, or 1 when 0, times 2.2, rounded, at least 1, at most 365.
  - 2. 2. After developing it is the old interval times 0.8, rounded, at least 1.
  - 3. 3. After restating or shallow it is 1.
  - 4. 4. The due day is today plus the interval.
  - 5. 5. Today is an integer day number supplied by the caller.
  - 6. 6. The fixed 2.2 and 0.8 are the engine's own values and are not a claim of optimal spacing.
  - 7. 7. This gap is separate from the card scheduler and does not change card due dates.
  - 8. 8. A test asserts 0 to 2, 2 to 4, and a weak answer to 1.
- **Data:** interval and due day.
- **API and events:** none.
- **UI:** a next review date.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:545` to `:561`.
- **Dependencies:** PLN-439.
- **Acceptance:**
  - [ ] The gap table is exact.
  - [ ] Due is today plus the gap.
- **Test plan:** a good test; a developing test; a weak test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:545` to `:561`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The date uses the user's calendar.

### PLN-442 Choosing the next style

- **Parent / sub-features:** PLN-439.
- **What it does:** Styles rotate through unseen ones at the learner's level first.
- **Rules and edge cases:**
  - 1. 1. Allowed styles are those on the ladder with a level at or below the fact's level.
  - 2. 2. Unseen allowed styles come first, and the last unseen one on the ladder is chosen.
  - 3. 3. When all are seen the style is chosen by attempts modulo the allowed count.
  - 4. 4. A level 1 fact only ever gets why-true.
  - 5. 5. The chosen style is recorded in styles seen.
  - 6. 6. The pick is repeatable for the same state.
  - 7. 7. The learner can ask for another style, `proposal`.
  - 8. 8. A test at level 2 with nothing seen asserts mechanism, then prerequisite, then cycling.
- **Data:** styles seen.
- **API and events:** none.
- **UI:** a change style button.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:571` to `:576`.
- **Dependencies:** PLN-439.
- **Acceptance:**
  - [ ] Only allowed styles are used.
  - [ ] The pick is repeatable.
- **Test plan:** a level 2 test; a level 1 test; a cycle test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:571` to `:576`.
- **Baseline:** `[x]` exists, the button `[ ]`.
- **Arabic and RTL:** The button mirrors.

### PLN-443 Building the session queue

- **Parent / sub-features:** PLN-439.
- **What it does:** A session holds due facts first, then new ones, up to a limit.
- **Rules and edge cases:**
  - 1. 1. A fact with attempts above 0 and a due day after today is left out.
  - 2. 2. Overdue facts come before new facts, most overdue first.
  - 3. 3. New facts are ordered by lowest prior knowledge, then by id.
  - 4. 4. The default limit is 10 and the limit is at least 1.
  - 5. 5. Each item holds the fact, its state, the prompt, overdue days and a new flag.
  - 6. 6. The prompt uses the style chosen for that state.
  - 7. 7. An empty queue says nothing is due.
  - 8. 8. A test with two overdue facts, one new and one not due asserts order and the omission.
- **Data:** none.
- **API and events:** none.
- **UI:** a session queue.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:580` to `:617`.
- **Dependencies:** PLN-439.
- **Acceptance:**
  - [ ] Order is exact.
  - [ ] Not due facts are omitted.
- **Test plan:** an order test; a limit test; an empty test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:580` to `:617`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The queue mirrors.

### PLN-444 Dashboard summary and a finding

- **Parent / sub-features:** PLN-439.
- **What it does:** A summary shows facts, attempted, due, mean best, deep and the 3 weakest.
- **Rules and edge cases:**
  - 1. 1. Attempted counts facts with attempts above 0.
  - 2. 2. Mean best is the rounded mean of best scores over attempted facts, 0 when none.
  - 3. 3. Deep counts best scores of 80 or more.
  - 4. 4. The weakest 3 are by last score, then id.
  - 5. 5. Finding: a never attempted fact is counted as due, so due includes new facts.
  - 6. 6. The screen labels due as due or new to avoid confusion.
  - 7. 7. Weakest is a study aid and never a public rank.
  - 8. 8. A test with one new and one attempted fact asserts due 1 for the new one and attempted 1.
- **Data:** none.
- **API and events:** none.
- **UI:** summary tiles.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:619` to `:650`.
- **Dependencies:** PLN-439.
- **Acceptance:**
  - [ ] The numbers are exact.
  - [ ] The finding is shown to authors.
- **Test plan:** a count test; a weakest test; a new test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:619` to `:650`.
- **Baseline:** `[x]` exists, the label `[ ]`.
- **Arabic and RTL:** Tiles mirror.
