# 05.70 Error and state detail for adaptive assessment, fringes, structure audit and calibrated decks

Per state and per error detail that deepens KNW-106, KNW-107, KNW-108 and KNW-109. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-01-core-model.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-106, 107, 108 and 109 give the main rules; pause, limit and refusal states are not written out.

### KNW-860 [ ] Assessment item selection

- **Parent / sub-features:** deepens KNW-106. Children .1 rules, .2 states, .3 errors.
- **What it does:** The next item maximizes information gain and ties go to the earlier item in curriculum order, per KNW-106 rule 1.
- **Rules and edge cases:**
  1. The next item maximizes information gain and ties go to the earlier item in curriculum order, per KNW-106 rule 1.
  2. The session never repeats an item and a skipped item is recorded as skipped, per rule 5.
  3. I do not know has its own likelihood and is not counted wrong, per rule 4.
  4. The stop rule is a concentration threshold or a maximum count, both stated at the start, per rule 2.
  5. When the item pool is exhausted the session ends with the reason.
  6. Skipping every item ends the session with no result.
  7. The same belief and pool always give the same next item.
  8. The maximum item count is a labeled proposal of 30.
- **Data:** none new.
- **API and events:** assessment endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/next-item.ts` (new).
- **Dependencies:** KNW-106
- **Acceptance:**
  - [ ] Tie goes to earlier item.
  - [ ] IDK differs from wrong.
  - [ ] Skip recorded.
- **Test plan:** selection tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-861 [ ] Assessment session lifecycle

- **Parent / sub-features:** deepens KNW-106. Children .1 rules, .2 states, .3 errors.
- **What it does:** A session can pause and resume with belief and history, per KNW-106 rule 3.
- **Rules and edge cases:**
  1. A session can pause and resume with belief and history, per KNW-106 rule 3.
  2. Fewer than five answered items gives a provisional result and the studio says so, per rule 6.
  3. Every session stores item order and answers so the result can be recomputed, per rule 7.
  4. The user can stop at any time and gets the current result.
  5. A session idle over 30 days is marked abandoned and kept read only.
  6. Recompute from stored answers must equal the stored belief.
  7. A mismatch on recompute flags the session for audit.
  8. The table is a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** assessment endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/session.ts` (new).
- **Dependencies:** KNW-106
- **Acceptance:**
  - [ ] Provisional under five.
  - [ ] Resume keeps belief.
  - [ ] Recompute matches.
- **Test plan:** session tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-862 [ ] Fringe computation

- **Parent / sub-features:** deepens KNW-107. Children .1 rules, .2 states, .3 errors.
- **What it does:** The fringe comes from the surmise relation and an item appears only when prerequisites are believed known, per KNW-107 rule 1.
- **Rules and edge cases:**
  1. The fringe comes from the surmise relation and an item appears only when prerequisites are believed known, per KNW-107 rule 1.
  2. Each item states the prerequisite that made it ready and low confidence shows as a weaker reason, per rule 2.
  3. A learner with no known items gets the minimal states as fringe with an explanation, per rule 4.
  4. A mastered item is excluded unless belief dropped below the band, then labeled refresh, per rule 6.
  5. Recording a result recomputes the fringe at once, per rule 7.
  6. The belief threshold for known is a labeled proposal of 0.7.
  7. An item with a cycle in the relation is reported as invalid space.
  8. The fringe is deterministic.
- **Data:** none new.
- **API and events:** derived data.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/fringe.ts` (new).
- **Dependencies:** KNW-107
- **Acceptance:**
  - [ ] Prerequisites gate items.
  - [ ] Minimal states at start.
  - [ ] Refresh labeled.
- **Test plan:** fringe tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-863 [ ] Fringe display

- **Parent / sub-features:** deepens KNW-107. Children .1 rules, .2 states, .3 errors.
- **What it does:** The fringe is capped at ten with a show all action ordered by expected learning gain, per KNW-107 rule 3.
- **Rules and edge cases:**
  1. The fringe is capped at ten with a show all action ordered by expected learning gain, per KNW-107 rule 3.
  2. An item practiced today is deprioritized with a chip and not removed, per rule 5.
  3. An empty fringe says the space is complete or no item is ready and names which.
  4. Reasons are text, not color only.
  5. Show all is paginated at 50.
  6. Selecting an item opens its practice surface.
  7. The list refreshes after a recorded result without a full reload.
  8. A failure to compute shows retry and keeps the last list marked stale.
- **Data:** none new.
- **API and events:** derived data.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/Fringe.tsx` (new).
- **Dependencies:** KNW-107
- **Acceptance:**
  - [ ] Cap ten.
  - [ ] Practiced chip shown.
  - [ ] Empty explains.
- **Test plan:** display tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-864 [ ] Audit execution

- **Parent / sub-features:** deepens KNW-108. Children .1 rules, .2 states, .3 errors.
- **What it does:** A violation names the two states and the missing intermediate step, per KNW-108 rule 1.
- **Rules and edge cases:**
  1. A violation names the two states and the missing intermediate step, per KNW-108 rule 1.
  2. The audit runs on a copy and is advisory with a warning at session start, per rule 2.
  3. Over 10,000 states is refused with the count, per rule 3.
  4. Coverage is reported as a percentage of state pairs, per rule 4.
  5. The audit has a time limit of 20 seconds and reports a timeout without a verdict.
  6. A timeout never marks the space as passed.
  7. The audit never mutates the space.
  8. Violations list is capped at 200 with the total count.
- **Data:** none new.
- **API and events:** audit endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/audit.ts` (new).
- **Dependencies:** KNW-108
- **Acceptance:**
  - [ ] Violation names pair.
  - [ ] Over 10,000 refused.
  - [ ] Timeout no verdict.
- **Test plan:** audit tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-865 [ ] Audit results and history

- **Parent / sub-features:** deepens KNW-108. Children .1 rules, .2 states, .3 errors.
- **What it does:** Re-running replaces the previous result and keeps the last five runs, per KNW-108 rule 5.
- **Rules and edge cases:**
  1. Re-running replaces the previous result and keeps the last five runs, per KNW-108 rule 5.
  2. The curriculum audit runs separately and is never merged, per rule 6.
  3. A pass is stated plainly as well graded and not pedagogically good, per rule 7.
  4. The sixth run drops the oldest.
  5. Results show the date and the space version audited.
  6. An edit after an audit marks the result outdated.
  7. Audit rows are a new migration, number assigned at implementation if not yet created.
  8. History is visible to space editors only.
- **Data:** none new.
- **API and events:** audit endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/space-audits.ts` (new).
- **Dependencies:** KNW-108
- **Acceptance:**
  - [ ] Last five kept.
  - [ ] Outdated marked.
  - [ ] Pass wording plain.
- **Test plan:** history tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-866 [ ] Deck generation rules

- **Parent / sub-features:** deepens KNW-109. Children .1 rules, .2 states, .3 errors.
- **What it does:** Generation makes one deck per session named by space and date and never adds to an existing deck silently, per KNW-109 rule 1.
- **Rules and edge cases:**
  1. Generation makes one deck per session named by space and date and never adds to an existing deck silently, per KNW-109 rule 1.
  2. The mix of fringe and prerequisites is stated before creating, per rule 2.
  3. A deck over 200 cards asks for confirmation with the count, per rule 3.
  4. An item with no card content is skipped and listed, per rule 4.
  5. The mix weights the fringe at 70 percent as a labeled proposal.
  6. An empty fringe creates no deck and says why.
  7. Deck names are unique per user with a numeric suffix.
  8. Generation is one undo entry.
- **Data:** none new.
- **API and events:** generation endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/deck-generate.ts` (new).
- **Dependencies:** KNW-109
- **Acceptance:**
  - [ ] No silent add.
  - [ ] Over 200 confirms.
  - [ ] Skipped listed.
- **Test plan:** generation tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-867 [ ] Deck regeneration and ownership

- **Parent / sub-features:** deepens KNW-109. Children .1 rules, .2 states, .3 errors.
- **What it does:** Regenerating updates cards by item id and never duplicates, per KNW-109 rule 5.
- **Rules and edge cases:**
  1. Regenerating updates cards by item id and never duplicates, per KNW-109 rule 5.
  2. The deck carries a marker linking back to the space, per rule 6.
  3. Deleting the session keeps the deck, per rule 7.
  4. A card the learner edited is not overwritten on regeneration and is listed.
  5. A deleted card is re-created only after confirmation.
  6. Items removed from the fringe stay in the deck.
  7. The link row is a new migration, number assigned at implementation if not yet created.
  8. The marker survives deck export.
- **Data:** none new.
- **API and events:** generation endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/deck-regen.ts` (new).
- **Dependencies:** KNW-109
- **Acceptance:**
  - [ ] No duplicates on regen.
  - [ ] Edited card kept.
  - [ ] Session delete keeps deck.
- **Test plan:** regen tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
