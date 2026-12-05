# 10.75 Suspending a whole tag

Header: repo read at branch head `45bf663f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the bulk switch on the cross-deck axis: every card under a tag, out of the queue and back. Tags are DKC-009's family; per-card suspension lives in the session and browser rules (SES-005's family, `17-card-browser-and-search.md`); the queue's respect for suspension is `04-review-session-and-card-state.md`.

Read in the tree before writing:

- `cards` carries `suspended` and `tags` (schema line 120), and the session builder already excludes suspended cards and counts the exclusion (04's file). The missing piece is the tag-wide act.

### TSP-001 The learner can suspend every card carrying a tag, across decks, with the count and the decks named on the confirm

- **Parent / sub-features:** root of 10.75. Children TSP-002 (new cards under a suspended tag), TSP-003 (lifting the suspension).
- **What it does:** From the tag list or the browser, the learner suspends a tag; every card with it leaves the queue; the confirm names the card count and each affected deck.
- **Rules and edge cases:**
  - 1. The act is one recorded batch over the tag's cards at confirm time, per FGT-002's frozen-scope discipline, because "whatever has the tag later" is a scope the learner never agreed to.
  - 2. The confirm shows the total and a per-deck breakdown, because a tag is a cross-deck axis (DKC-009) and the learner thinking of one course must see the others it touches.
  - 3. Cards already suspended are skipped and counted as skipped, per the honest-counts discipline, because "500 suspended" that includes 300 already-suspended cards is a padded receipt.
  - 4. The queue's exclusion count (04's family) reflects the change at the next session build, because the learner should see the day's load drop by the same number the confirm promised.
  - 5. A test suspends a tag and asserts the count, the breakdown and the queue exclusion.
  - 6. A test with already-suspended cards asserts the skip count.
- **Data:** writes `cards.suspended`; a batch record (`new`, migration placeholder).
- **API and events:** the card write path. Event `tag.cards_suspended` with the count.
- **UI:** the suspend action on the tag with its confirm.
- **Repo placement:** core `packages/core/src/tags/suspension.ts` (`new`), the tag view, tests (`new`).
- **Dependencies:** DKC-009, FGT-002, SES-005.
- **Acceptance:**
  - [ ] Frozen scope with a per-deck breakdown.
  - [ ] Skips counted honestly.
  - [ ] The queue reflects it next build.
- **Test plan:** a batch test; a skip test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tag-wide suspension exists.
- **Arabic and RTL:** The confirm and its breakdown are translated with localized counts.

### TSP-002 A suspended tag stays a label, not a rule: new cards with the tag are born ordinary, and only the batch's cards are held

- **Parent / sub-features:** TSP-001. Children TSP-002.1 (the semantics), TSP-002.2 (the stated choice).
- **What it does:** Suspending a tag suspends the cards that carried it at that moment; cards created or imported later with the same tag enter the queue normally, and the tag view says so.
- **Rules and edge cases:**
  - 1. The suspension binds card rows, not the tag itself, because a standing rule ("this tag is poison forever") hides inside every future import, and a learner who forgot the rule meets a queue that makes no sense.
  - 2. A card created or imported after the batch with the tag is ordinary: queued, countable, studied, because the learner added it after deciding, and time order is the honest reading.
  - 3. The tag view states the semantics in one line - "suspension froze the cards from <date>; newer ones are normal" - because the difference must be discoverable without reading a spec.
  - 4. A learner who wants the standing effect suspends the tag again; the act is cheap and the confirm shows only the newly affected cards, because the second click is the learner saying "and these too" in the product's own language.
  - 5. A test adds a card after a batch and asserts it queues normally.
  - 6. A test re-suspends and asserts only the new cards are affected.
- **Data:** no new storage beyond TSP-001.
- **API and events:** covered by TSP-001's event.
- **UI:** the tag view's semantics line.
- **Repo placement:** core `packages/core/src/tags/suspension.ts` (`new`), tests (`new`).
- **Dependencies:** TSP-001, DKC-009, CIM-002.
- **Acceptance:**
  - [ ] Row-bound, not rule-bound.
  - [ ] Later cards are ordinary.
  - [ ] The semantics are stated.
- **Test plan:** a later-card test; a re-suspend test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tag suspension semantics exist.
- **Arabic and RTL:** The semantics line is translated.

### TSP-003 Lifting the suspension is one batch back, with the queue's arithmetic shown, and no silent partial restores

- **Parent / sub-features:** TSP-001. Children TSP-003.1 (the lift), TSP-003.2 (the report).
- **What it does:** Unsuspending a tag restores exactly the cards the batch suspended (minus any since deleted or moved), with the report naming restored, skipped and why.
- **Rules and edge cases:**
  - 1. The lift reads the batch record, not the tag, because cards the learner suspended by hand for other reasons must not ride back in on a tag lift they never asked about.
  - 2. Cards deleted since are skipped and counted; cards moved to another deck restore in their current deck, because the card's home is its current row, not its address at suspension time.
  - 3. Restored cards rejoin the queue under the ordinary rules (due cards become due, per 04's family), stated in the report, because a lift that dumps three hundred due cards on today needs a warning, and the report is it.
  - 4. The batch record closes on lift, keeping both directions on the record, per the append-only discipline, because "when did the Arabic verbs come back" is a real question.
  - 5. A test lifts and asserts restored and skipped counts with reasons.
  - 6. A test asserts hand-suspended cards from outside the batch stay suspended.
- **Data:** the batch record (TSP-001).
- **API and events:** the card write path. Event `tag.cards_unsuspended` with the counts.
- **UI:** the lift action with its report.
- **Repo placement:** core `packages/core/src/tags/suspension.ts` (`new`), tests (`new`).
- **Dependencies:** TSP-001, TSP-002, SES-005.
- **Acceptance:**
  - [ ] The batch defines the lift.
  - [ ] Moved and deleted cards handled honestly.
  - [ ] Due-load warning in the report.
- **Test plan:** a lift test; an outsider test.
- **Sources:** our design.
- **Baseline:** `[ ]` no lift path exists.
- **Arabic and RTL:** The report is translated with localized counts.
