# 10.57 A review session from a saved search

**Status:** reachable - `packages/core/src/review/search-session.ts` exists and the import graph reaches it; `packages/core/tests/review-search-session.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns starting a practice-style session from a saved search: the browser's filtered set becomes a session's queue. The saved search itself is CBR-004; the browser's filters are CBR-005; the review session and its grading are SES-001's family; practice without scheduling is `56-practising-a-card-without-changing-its-schedule.md` (PRC-001's family).

Read in the tree before writing:

- CBR-004's saved search is a name and a query with nothing that can go stale; this file's session reads the query fresh at start, so the queue is the query's current answer, not a frozen list.
- SES-001's family owns what a session is; a search session is one more source of queue entries, and its grading writes the real log exactly as an ordinary session does.
- The two session modes (counting and not counting) reuse the PRC-001 boundary rather than inventing a third behavior.

### RQS-001 A saved search can start a session, and the learner chooses whether grades count

- **Parent / sub-features:** root of 10.57. Children RQS-002 (the queue's rules), RQS-003 (the honest labeling).
- **What it does:** From any saved search, the learner can start a session over the cards the query returns, choosing up front whether grades write to the real log (a review) or leave no trace (a practice, per PRC-001's rules).
- **Rules and edge cases:**
  - 1. The mode choice is made before the session starts and is shown on every card of the session, because a grade's meaning must be known before it is given, per PRC-002's marker discipline.
  - 2. Counting mode is an ordinary review session whose queue came from the query: grades write the real log (SES-001's family) and the scheduler behaves exactly as if the cards came up due, because a shortcut around the scheduler would corrupt the model.
  - 3. Practice mode applies PRC-001's rules to the whole session: no log rows, no scheduling changes, nothing to sync.
  - 4. A card the query returns that is suspended, buried or retired joins practice mode sessions without question; in counting mode it is excluded and the count of excluded cards is shown, because grading a suspended card as due would be a silent status change (RTD-001's family owns those states).
  - 5. An empty query result says so and offers to widen the search, never starts an empty session, because an empty session screen teaches distrust (CBR-002's bounded-list honesty).
  - 6. A test starts both modes and asserts the log writes in one and not the other.
  - 7. A test queries a set with suspended cards and asserts exclusion with its count in counting mode, inclusion in practice mode.
  - 8. A test starts from an empty result and asserts the honest empty state.
- **Data:** no new tables; the session's source is recorded in memory, and counting sessions write the ordinary review log.
- **API and events:** the session-start path takes a query source. Events `review.session.started` carries a `source: saved_search` label (`new` label value).
- **UI:** a "start session" action on the saved search, with the two modes.
- **Repo placement:** core `packages/core/src/review/search-session.ts` (`new`), tests (`new`).
- **Dependencies:** CBR-004, SES-001, PRC-001, RTD-001.
- **Acceptance:**
  - [ ] The mode is chosen up front and shown throughout.
  - [ ] Counting mode is an ordinary review in every respect.
  - [ ] Practice mode leaves no trace.
  - [ ] Excluded statuses are counted and shown.
- **Test plan:** a both-modes test; an exclusion test; an empty test.
- **Sources:** our design.
- **Baseline:** `[ ]` sessions start only from decks and due queues today.
- **Arabic and RTL:** The mode choice and labels are translated.

### RQS-002 The queue is the query's current answer, bounded, and shuffled by stated rules

- **Parent / sub-features:** RQS-001. Children RQS-002.1 (freshness and bounds), RQS-002.2 (order).
- **What it does:** The session queue is computed from the query at start, capped at a stated size the learner can lower, and ordered by a stated rule with a shuffle choice.
- **Rules and edge cases:**
  - 1. The query runs at session start, never at save time, per CBR-004's nothing-stale rule; a card edited between sessions joins or leaves the next session accordingly.
  - 2. The queue is bounded by a stated cap with the bound visible (CBR-002's discipline), and the learner can lower it for this session only; raising it past the cap is refused with the reason.
  - 3. Order choices are: most stale first (longest since last review), newest cards first, or shuffled; the default is stated, because order is a study decision, not an accident of the query.
  - 4. Cards reviewed or practised during the session do not re-enter it even if they still match the query, because a session that loops its own output never ends.
  - 5. In counting mode, a card that becomes due mid-session still appears at most once; the ordinary due queue and the search session never double-serve a card in the same sitting.
  - 6. A test edits a card between sessions and asserts the queue reflects the query's fresh answer.
  - 7. A test reviews a matching card mid-session and asserts no re-entry.
  - 8. A test asserts each order rule and the cap refusal.
- **Data:** none.
- **API and events:** the queue builder takes the query, the cap and the order. No new events.
- **UI:** the session-start sheet with size and order choices.
- **Repo placement:** core `packages/core/src/review/search-session.ts` (`new`), tests (`new`).
- **Dependencies:** RQS-001, CBR-002, SES-001.
- **Acceptance:**
  - [ ] The query runs at start, fresh.
  - [ ] The cap is visible and lowerable, not raisable.
  - [ ] Three stated orders.
  - [ ] No re-entry within a session.
- **Test plan:** a freshness test; a no-re-entry test; an order test.
- **Sources:** our design.
- **Baseline:** `[ ]` no query-driven queue exists.
- **Arabic and RTL:** The choices are translated.

### RQS-003 The session and its summary say where the cards came from

- **Parent / sub-features:** RQS-001. Children RQS-003.1 (the label), RQS-003.2 (the summary).
- **What it does:** The session screen names the saved search throughout, and the session-end summary (SUM-001's family) states the source, the mode and the counts, so a later reader of the log can tell a search session from a due session.
- **Rules and edge cases:**
  - 1. The session screen carries the search's name in its header, because a learner two hundred cards in should never wonder what they are reviewing.
  - 2. The end summary follows SUM-001's shape and adds the source and mode lines: which search, which mode, how many graded, how many excluded, because a summary that hides the source makes the log unreadable later.
  - 3. Counting-mode sessions appear in stats and history (12's file reads the log) labeled with their source, and the label never changes a chart's math, because provenance is information, not an adjustment.
  - 4. Practice-mode sessions appear nowhere in stats, per PRC-001's no-trace rule, and the summary says so in one line.
  - 5. A test runs both modes and asserts the summary lines and the stats treatment of each.
  - 6. A test reads the history view and asserts the source label on the counting session.
- **Data:** the session label rides the existing log rows' session metadata (`new` field on the session record, not on card rows), migration number placeholder.
- **API and events:** carried by `review.session.started` and the summary. No new events.
- **UI:** the header label and the summary's source lines.
- **Repo placement:** `apps/flutter` session screens (`existing`), tests (`existing`).
- **Dependencies:** RQS-001, SUM-001, PRC-001.
- **Acceptance:**
  - [ ] The search's name is on the screen throughout.
  - [ ] The summary states source, mode and counts.
  - [ ] Stats label the source without changing the math.
  - [ ] Practice sessions leave stats untouched.
- **Test plan:** a summary test; a history-label test.
- **Sources:** our design.
- **Baseline:** `[ ]` no source labels exist on sessions.
- **Arabic and RTL:** The labels are translated.
