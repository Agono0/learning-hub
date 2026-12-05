# 10.60 Skipping a card within a session

Header: repo read at branch head `d24e5a05` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the smallest deferral there is: not now, but later in this same sitting. Burying until tomorrow is the `buryUntil` mechanism (34's file uses it); snoozing until a date is `38-snoozing-a-card-until-a-date.md` (SZN-001's family); setting a date by hand is `51-setting-a-cards-due-date-by-hand.md` (RSC-001's family). A skip touches none of those: it writes nothing and changes no date.

Read in the tree before writing:

- SES-001's family owns the session and its queue; a skip is a queue operation inside the session, never a scheduling write, so the review log (20's file) has nothing to carry.
- RSC-002's separation rule applies: skip lives one menu apart from snooze and bury, because the four deferrals differ only in how far they push, and the UI must never blur them.
- The session-end summary (SUM-001's family) counts skipped-and-returned cards honestly, per this file's rules.

### SKC-001 A card can be skipped to the back of the session's queue, with no record and no schedule change

- **Parent / sub-features:** root of 10.60. Children SKC-002 (the bounds that keep a session finite), SKC-003 (the honesty rules).
- **What it does:** During a review, the learner can skip the current card; it returns near the end of the same session's queue, unanswered, and nothing is written to the log or the card.
- **Rules and edge cases:**
  - 1. A skip writes nothing: no review-log row, no `due` or `buryUntil` change, no flag, per this file's root rule that a skip is a queue move, because a deferral that touches the schedule is a snooze wearing a skip's name (SZN-001 owns that one).
  - 2. The skipped card returns near the end of the current queue, behind every card not yet seen, because "later" means after the fresh work, not three cards from now.
  - 3. A card can be skipped a stated number of times per session, after which the skip action names the bound and offers the real deferrals (bury, snooze) instead, because a card skipped forever is a session that never ends and a card that never gets answered.
  - 4. Skipping works in every session kind, including search sessions (RQS-001's family) and practice runs, because the queue operation means the same thing everywhere.
  - 5. A skipped card that the session never reaches is simply not answered: the session ends normally, the card keeps whatever due state it had, and nothing needs undoing, because a skip that outlives its session evaporates with it.
  - 6. A test skips and asserts no writes and the card's return near the end.
  - 7. A test hits the skip bound and asserts the named alternatives.
  - 8. A test ends a session with an unreached skipped card and asserts its due state is untouched.
- **Data:** no new tables; the skip count lives in the session's memory only.
- **API and events:** none; the skip is a local queue operation. The absence of a log row is the contract.
- **UI:** a skip action on the review screen, one menu apart from snooze and bury per RSC-002's discipline.
- **Repo placement:** `apps/flutter` review screen (`existing`), core session queue (`existing`), tests (`new`).
- **Dependencies:** SES-001, SZN-001, RSC-002.
- **Acceptance:**
  - [ ] No writes of any kind.
  - [ ] Return is near the end, behind unseen cards.
  - [ ] A stated per-session skip bound with named alternatives.
  - [ ] Unreached skips evaporate cleanly.
- **Test plan:** a no-write test; a bound test; an unreached test.
- **Sources:** our design.
- **Baseline:** `[ ]` no within-session skip exists; bury and snooze are the only deferrals.
- **Arabic and RTL:** The action and the bound note are translated.

### SKC-002 The skip bound and the queue position keep one skipped card from eating a session

- **Parent / sub-features:** SKC-001. Children SKC-002.1 (the position rule), SKC-002.2 (the second-skip rule).
- **What it does:** A skipped card lands behind all unseen cards and behind already-skipped ones on their first return; a card returning from its last allowed skip is marked, so the learner meets it with the choice made for them.
- **Rules and edge cases:**
  - 1. Position is deterministic: unseen cards first, then first-return skips in the order skipped, then later returns, because a shuffle among skips would hide how often a card has been deferred.
  - 2. A card on its final allowed return carries a small stated mark ("last skip used" in the learner's words), because the bound should never surprise the person it governs.
  - 3. The bound counts per card per session, and the session's other cards are unaffected, because one hard card should not tighten the rules for the rest.
  - 4. The bound is a product constant, stated in the session's help, not a per-deck setting, because a deferral bound is a study-hygiene rule, not a preference (contrast the deck options of 06, which are content rules).
  - 5. A test asserts the deterministic order across mixed unseen, first-return and final-return cards.
  - 6. A test asserts the final-return mark.
- **Data:** none.
- **API and events:** none.
- **UI:** the final-return mark on the card.
- **Repo placement:** `apps/flutter` review screen (`existing`), tests (`new`).
- **Dependencies:** SKC-001.
- **Acceptance:**
  - [ ] Deterministic skip ordering.
  - [ ] The final return is marked.
  - [ ] The bound is per card, per session, and constant.
- **Test plan:** an order test; a mark test.
- **Sources:** our design.
- **Baseline:** `[ ]` no skip ordering exists.
- **Arabic and RTL:** The mark is translated.

### SKC-003 The summary counts skips as skips, and stats never see them

- **Parent / sub-features:** SKC-001. Children SKC-003.1 (the summary line), SKC-003.2 (the stats boundary).
- **What it does:** The session-end summary (SUM-001's family) shows how many cards were skipped and how many of those returned and were graded; stats, streaks and forecasts never count a skip as anything.
- **Rules and edge cases:**
  - 1. The summary states skips as their own small line: skipped count, returned-and-graded count, and unreached count when the session ended early, because a learner who skipped twelve cards and graded four deserves to see that shape, per SUM-001's honesty rules.
  - 2. Skips never enter the review log, so 12's forecasts, 24's adherence and every streak rule are unaffected by construction, per SKC-001's no-write contract: there is nothing to exclude, because nothing was recorded.
  - 3. A card skipped every session for many sessions surfaces nowhere as a problem; the honest path is the leech view (CBR-005's family), which reads grades, not skips, because a skip pattern is a feeling, and the spec does not turn feelings into penalties.
  - 4. A test runs a session with skips and asserts the summary's three numbers.
  - 5. A test asserts the log and stats are identical to a session without skips.
- **Data:** none.
- **API and events:** none.
- **UI:** the summary's skip line.
- **Repo placement:** `apps/flutter` summary screen (`existing`), tests (`new`).
- **Dependencies:** SKC-001, SUM-001, CBR-005.
- **Acceptance:**
  - [ ] The summary shows skipped, returned, unreached.
  - [ ] Stats are unaffected by construction.
  - [ ] No skip-based penalties anywhere.
- **Test plan:** a summary test; a stats-equivalence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no skip accounting exists.
- **Arabic and RTL:** The summary line is translated.
