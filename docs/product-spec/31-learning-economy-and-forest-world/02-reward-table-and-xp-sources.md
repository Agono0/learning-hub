# 31.02 Reward table and experience sources

**Status:** reachable - `apps/web/src/server/handlers/dialectic/arena/route.ts` exists and the import graph reaches it; `packages/core/tests/elo-xp-journal.test.ts` imports it; not driven in a browser.

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `XP_REWARDS` in `packages/core/src/xp.ts`, the award call sites in the arena handler and the quest handler, and the experience writer.

### ECO-201 Fourteen named sources, each with a fixed amount

- **Parent / sub-features:** area 31. Children ECO-202 (learning sources), ECO-205 (cross-area sources).
- **What it does:** One constant names every way a learner earns experience and the amount each pays. A caller picks a source rather than inventing an amount.
- **Rules and edge cases:**
  - 1. The fourteen sources are review, review recall, lesson, teachback, focus session, quest, habit, journal, idea capture, idea evolve, course complete, achievement, debate and league round win.
  - 2. The amounts run from two for a completed review to five hundred for a completed course.
  - 3. The table is a frozen constant, so a caller cannot change an amount at runtime.
  - 4. Each source is named, which is what lets an audit separate a lesson's experience from a debate's.
  - 5. The table is the only place an amount is written; no handler carries its own number.
  - 6. A source that is not in the table has no amount, and the spec should not imply one.
- **Data:** the constant.
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** the reward constant.
- **Dependencies:** ECO-206.
- **Acceptance:**
  - [ ] The table holds exactly fourteen entries.
  - [ ] Every amount is a positive integer.
  - [ ] No handler declares an experience amount of its own.
- **Test plan:** unit test on the constant's shape; a static search for numeric awards outside the table.
- **Sources:** repo verified at bc8b076: the reward constant.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-202 A review pays two, and a confident correct recall pays five more

- **Parent / sub-features:** ECO-201.
- **What it does:** Completing a review earns two experience. A confident correct answer on a recalled card earns an extra five.
- **Rules and edge cases:**
  - 1. The review award is the smallest in the table, which is deliberate: reviews are frequent and the curve must not be trivialised.
  - 2. The recall bonus is larger than the base award, so confidence-weighted success is worth more than volume.
  - 3. The bonus is described as applying to a confident correct answer on a good or easy grade.
  - 4. Both amounts are per review, so a session of twenty reviews pays forty plus any bonuses.
  - 5. The arena's per-grade experience flows through the same review path, so an arena review pays exactly what a queue review pays.
  - 6. Nothing in the reward table distinguishes a first review from a repeat.
- **Data:** the experience rows written per review.
- **API and events:** the review path.
- **UI:** the session summary.
- **Repo placement:** the reward table and the review writer.
- **Dependencies:** ECO-203.
- **Acceptance:**
  - [ ] A plain review awards two.
  - [ ] A confident correct recall awards seven in total.
  - [ ] An arena review awards the same as a queue review.
- **Test plan:** review tests on both grades; a comparison test between the two surfaces.
- **Sources:** repo verified at bc8b076: the reward table and the review writer.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-203 Lessons, teachbacks, focus blocks, quests and habits

- **Parent / sub-features:** ECO-201.
- **What it does:** A lesson pays thirty, a teachback sixty, a completed focus block forty, a completed quest set fifty, a habit check-in ten.
- **Rules and edge cases:**
  - 1. A teachback pays double a lesson, which reflects the deeper processing the product is asking for.
  - 2. A focus block pays more than a lesson but less than a teachback.
  - 3. The quest amount is paid for completing all of a day's quests, not per item.
  - 4. A habit pays ten, the smallest of this group.
  - 5. Each of these sources is written with its own name, so a total can be broken down by activity.
  - 6. None of these amounts is scaled by duration, so a long focus block and a short one pay the same.
- **Data:** the experience rows per event.
- **API and events:** the lesson, focus, quest and habit paths.
- **UI:** the summary panels.
- **Repo placement:** the reward table.
- **Dependencies:** ECO-701.
- **Acceptance:**
  - [ ] A teachback pays sixty and a lesson thirty.
  - [ ] Quest experience is paid once per completed day.
  - [ ] Focus pay does not vary with duration.
- **Test plan:** unit tests on each source and a quest test on the once-only payment.
- **Sources:** repo verified at bc8b076: the reward table and the quest handler.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-204 Journals, idea capture, idea evolution, courses and achievements

- **Parent / sub-features:** ECO-201.
- **What it does:** AS-BUILT: the table declares fifteen for a journal entry, ten for an idea capture, twenty-five for an idea evolve, five hundred for a completed course and one hundred for an unlocked achievement. One of those five has no payment path. The idea-capture amount appears only in the table: no call site awards it, and the experience source map in `packages/db/src/repos/xp.ts` maps the idea action to idea evolve alone. So in shipped code an idea capture pays nothing, and the divergence between the declared amount and the shipped behaviour stays open. This was found while comparing folder 32's IDE-115 against this entry, and the correction is theirs.
- **Rules and edge cases:**
  - 1. A completed course is the largest single award in the table, which makes finishing a course the biggest event in the economy.
  - 2. An achievement pays a hundred, five times a lesson, so milestones are worth more than a day's work.
  - 3. The declared evolve amount is two and a half times the declared capture amount; only evolve has a payment path.
  - 4. The declared journal amount exceeds the declared capture amount; this is a table comparison, not evidence that capture pays.
  - 5. Each source in the table has its own name, but naming is not payment: the idea-capture source has no caller, while the journal, evolve, course and achievement amounts are awarded where their features complete.
  - 6. Nothing in the table caps how many times a source can pay in a day.
- **Data:** the experience rows.
- **API and events:** the journal, idea, course and achievement paths.
- **UI:** the summary panels.
- **Repo placement:** the reward table.
- **Dependencies:** ECO-805.
- **Acceptance:**
  - [ ] A course completion awards five hundred.
  - [ ] No call site awards the idea-capture amount, which is the stated gap.
  - [ ] An achievement awards one hundred.
  - [ ] Evolving an idea awards more than capturing one.
- **Test plan:** unit tests on each amount.
- **Sources:** repo verified at bc8b076: the reward table.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-205 The debate and league sources belong to other areas

- **Parent / sub-features:** ECO-201, ECO-206.
- **What it does:** AS-BUILT against APT-603 (`39-analogy-and-apprenticeship/06-protege-and-studio-boundary.md`): a judged debate ruling pays thirty-five under the debate source, and only when the verdict score reaches the threshold of 40 and only for the first verdict per debate (`apps/web/src/server/handlers/dialectic/arena/route.ts`, `submit_verdict`). A protege explanation pays nothing in this tree: the `protege_explain` case at lines 196 to 205 of that route returns the peer reply and never calls `awardXp`, although a comment in `packages/core/src/xp.ts` says the debate source covers it. The divergence stays open for area 28. Topping a division when a league round closes pays seventy-five. Both amounts live in this table and both events belong to other areas.
- **Rules and edge cases:**
  - 1. The debate source is the one area 28's studio uses for a ruling. The protege path does not use it today (see the AS-BUILT note above).
  - 2. The league source is the one area 21's league rounds use at close.
  - 3. The amounts are declared here so that all experience in the product comes from one table.
  - 4. This area does not restate how a ruling is scored or how a league round is won; it only names the amount.
  - 5. The arena's own bonus experience is separate: five per correct retrieval plus fifteen for victory, awarded under an arena source by the settlement path in area 30.
  - 6. A reader looking for the scoring rules should go to 28 and 21, and a reader looking for the amounts is in the right file.
- **Data:** the table.
- **API and events:** none here.
- **UI:** none here.
- **Repo placement:** the reward table.
- **Dependencies:** ECO-201.
- **Acceptance:**
  - [ ] The debate amount is thirty-five for a passing verdict, and a protege explanation awards no experience until area 28 decides otherwise.
  - [ ] The league round amount is seventy-five.
  - [ ] This area does not restate the scoring rules of areas 21 or 28.
- **Test plan:** unit test on the two amounts; a review against the other areas' entries.
- **Sources:** repo verified at bc8b076: the reward table.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-206 An award names its source and carries metadata

- **Parent / sub-features:** ECO-201.
- **What it does:** The experience writer takes a source name, an amount and an optional metadata object, and writes one row.
- **Rules and edge cases:**
  - 1. The writer is called with the transaction handle where the award must be atomic with other writes, which is how the arena settlement pays inside its own transaction.
  - 2. The metadata is free-form: the arena passes the run reference, the result, the rounds, the accuracy and the best combo.
  - 3. The source is a string, so a new source does not need a schema change.
  - 4. The amount is a number passed by the caller, which is why the table exists to keep callers honest.
  - 5. The writer does not compute levels; it only records the award.
  - 6. Because the source is recorded per row, a total can be attributed back to activities without a separate audit table.
- **Data:** the experience table.
- **API and events:** none.
- **UI:** the total and the level badge.
- **Repo placement:** the experience writer.
- **Dependencies:** ECO-207.
- **Acceptance:**
  - [ ] An award row records its source.
  - [ ] The writer accepts a transaction handle.
  - [ ] Metadata is stored without a schema change.
- **Test plan:** repository tests on the award row and the transactional form.
- **Sources:** repo verified at bc8b076: the experience writer's signature and a call site.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-207 Separate sources are what make an economy audit possible

- **Parent / sub-features:** ECO-206.
- **What it does:** Because every award names its source, an audit can add up experience by activity and compare it with the events that should have produced it.
- **Rules and edge cases:**
  - 1. The arena documentation makes the same point for its own bonus: it lands as a distinct source so audits can separate it from per-grade review experience.
  - 2. A single anonymous source would make that comparison impossible.
  - 3. The sources also let a future change target one activity's amount without touching the others.
  - 4. The attribution is per row, so a mis-award can be found by source and by timestamp.
  - 5. The table does not enforce that a caller uses the right source; that is a review matter.
  - 6. Nothing joins experience rows to the events that caused them beyond the source and the metadata, so a strict audit needs the metadata too.
- **Data:** the experience rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the reward table and the writer.
- **Dependencies:** ECO-206.
- **Acceptance:**
  - [ ] Experience can be summed by source.
  - [ ] Arena bonus experience is separable from review experience.
  - [ ] A row carries a timestamp for time-bounded audits.
- **Test plan:** a query test summing by source over a fixture.
- **Sources:** repo verified at bc8b076: the writer and the arena documentation.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-208 Spending coins earns no experience

- **Parent / sub-features:** ECO-201, ECO-501.
- **What it does:** AS-BUILT: a purchase writes a coin transaction and unlocks an item. It writes no experience row and cannot pay a source. PLN-244 in area 19 states that no reward has a balance that can be spent; the repository has one, and this entry records the shipped separation of the two currencies rather than the intended rule.
- **Rules and edge cases:**
  - 1. The market purchase path writes a coin transaction with a purchase reason and updates the avatar.
  - 2. No experience source corresponds to a purchase.
  - 3. So the two currencies are one-way: coins are earned by learning and spent on cosmetics, experience is earned by learning and never spent.
  - 4. A learner cannot convert experience into coins or the reverse.
  - 5. The separation is what keeps a level from being buyable.
  - 6. A future exchange would need its own source and its own entry, and none exists.
- **Data:** the coin ledger and the experience table.
- **API and events:** the purchase action.
- **UI:** the market.
- **Repo placement:** the purchase function and the reward table.
- **Dependencies:** ECO-505.
- **Acceptance:**
  - [ ] A purchase writes no experience row.
  - [ ] No source corresponds to a purchase.
  - [ ] No conversion path exists between the two currencies.
- **Test plan:** a purchase test asserting no experience row; a static check for a conversion path.
- **Sources:** repo verified at bc8b076: the purchase function and the reward table.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-209 The table has no multipliers, caps or decay

- **Parent / sub-features:** ECO-201, ECO-108.
- **What it does:** The table names fixed amounts. There is no streak multiplier, no weekend bonus, no daily cap and no decay.
- **Rules and edge cases:**
  - 1. A caller that wants a bonus must apply it itself, and no caller in the economy does.
  - 2. The only cap in the earning path is on coins, not experience: review coins are limited to thirty-five per five minutes.
  - 3. Because there is no cap, a very long review session keeps paying per review.
  - 4. Because there is no decay, an inactive learner keeps their total and their level.
  - 5. The absence of multipliers keeps an audit simple: the amount for a source is always the same number.
  - 6. A reader should not expect the product to reward a streak with extra experience; the streak is its own counter.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the reward table.
- **Dependencies:** ECO-403.
- **Acceptance:**
  - [ ] No multiplier exists in the award path.
  - [ ] The only earning cap is the coin cap.
  - [ ] An inactive learner's total is unchanged.
- **Test plan:** static check of the award call sites; a test that a gap in activity changes no total.
- **Sources:** repo verified at bc8b076: the reward table and the verification constants.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.
