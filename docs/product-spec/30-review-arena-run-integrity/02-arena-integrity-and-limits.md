# 30.02 Arena integrity and limits

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/arena/index.ts` (715 lines), the arena repo (560), migrations 036 and 037, and `docs/ARENA-3D.md` (62). Boundary: peer-match envelopes and replay protection are area 21's (SOC-208). This file covers what the local run protects and what it does not.

### ARN-201 The guardian is the queue, so victory is clearing it

- **Parent / sub-features:** area 30. Children ARN-202 (defeat), ARN-205 (tuning).
- **What it does:** The guardian's health is session progress. Clearing the queue is victory regardless of the damage arithmetic, and the health bar is a presentation of how much is left.
- **Rules and edge cases:**
  - 1. The simulation's status is victory when no challenges remain, and defeat only when the learner's health reaches zero first.
  - 2. An empty queue starts as a victory, which is a degenerate case the engine handles rather than crashing.
  - 3. Guardian archetypes tune the combat numbers and never the rewards, so a harder guardian changes how a run feels and not what it pays.
  - 4. Three archetypes rotate deterministically by run count, so a player meets each in turn.
  - 5. The boss flag is set from the queue's length, at fifteen challenges or more.
  - 6. Because victory is queue exhaustion, a player who clears every card wins even with a sloppy run, which is the stated design.
- **Data:** the run's status and the queue.
- **API and events:** the settlement recompute.
- **UI:** the guardian health bar and the HUD progress.
- **Repo placement:** the arena engine's status derivation.
- **Dependencies:** ARN-105.
- **Acceptance:**
  - [ ] Clearing every card yields victory whatever the damage taken.
  - [ ] An empty queue yields victory rather than an error.
  - [ ] A guardian's tuning changes no coin or experience amount.
- **Test plan:** engine tests on a cleared run, an empty queue and each archetype.
- **Sources:** repo verified at e248f30: the status derivation and the guardian profiles.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** guardian names and taglines are translated strings.

### ARN-202 Defeat needs repeated weak grades, and learner health is the only cut

- **Parent / sub-features:** ARN-201.
- **What it does:** The learner has sixty health, and only counters reduce it. A run is cut short when health reaches zero, which takes repeated again grades rather than a single mistake.
- **Rules and edge cases:**
  - 1. The default counter for an again grade is twelve damage and for a hard grade four, so three again grades can end a full-health run.
  - 2. Shields absorb counters before health, with three shield charges by default and a repair cadence tied to combos.
  - 3. The guardian's tuning can raise or lower the counters, which is how the harder archetypes punish misses.
  - 4. A defeated run submits a log shorter than its queue, which is why the recompute needs the queue's length.
  - 5. Nothing else ends a run: there is no timer, no abandonment penalty and no forfeit path.
  - 6. Health is never restored mid-run, so a long run only gets harder.
- **Data:** the run's health and status.
- **API and events:** the settlement recompute.
- **UI:** the HUD's health and shield.
- **Repo placement:** the arena engine's damage and counter functions.
- **Dependencies:** ARN-201.
- **Acceptance:**
  - [ ] Three again grades end a full-health run at the default counters.
  - [ ] Shields absorb damage before health.
  - [ ] A defeat produces a log shorter than the queue.
- **Test plan:** engine tests on counters, shields and a defeated run.
- **Sources:** repo verified at e248f30: the defaults and the grade application.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-203 A guessed answer halves damage and can never crit

- **Parent / sub-features:** ARN-202.
- **What it does:** Confidence is a two-value field: zero means guessed, one means knew it. A guessed answer halves its strike damage and cannot land a critical, so honest self-reporting costs less than pretending.
- **Rules and edge cases:**
  - 1. A critical requires a grade of at least three, a confidence of one and an elapsed time inside the crit window, which is four seconds by default.
  - 2. A guessed answer's damage is halved and rounded down before armour is applied.
  - 3. The confidence convention matches the review route's, so the two surfaces record the same thing.
  - 4. Confidence is part of the grade log and therefore part of the settlement comparison, so a replay with a different confidence is a different log.
  - 5. The engine notes that confidence feeds the same hypercorrection tracking as the review queue.
  - 6. Nothing forces a learner to answer honestly; the rule only makes honesty cheaper, which is a nudge rather than a control.
- **Data:** the confidence per exchange.
- **API and events:** the settlement log.
- **UI:** the grade controls carry the confidence choice.
- **Repo placement:** the strike function and the confidence schema.
- **Dependencies:** ARN-202.
- **Acceptance:**
  - [ ] A guessed answer never crits, even on a fast correct grade.
  - [ ] A guessed answer's damage is half of the same answer at full confidence.
  - [ ] Changing only the confidence changes the grade log.
- **Test plan:** engine tests on the crit condition and the halving.
- **Sources:** repo verified at e248f30: the strike function's crit and halving rules.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-204 Coins and experience come from retrieval, and coins are capped

- **Parent / sub-features:** ARN-201, ARN-107.
- **What it does:** Coins are correct answers plus a victory bonus of five plus half the best combo, capped at the round count plus eight. Experience is five per correct answer plus fifteen for victory.
- **Rules and edge cases:**
  - 1. The cap is what stops a combo from inflating the payout: however long the combo, the award cannot exceed the rounds plus eight.
  - 2. Both amounts come from retrieval, so combat numbers never change the pay.
  - 3. Experience lands as a distinct arena source, and per-grade review experience flows separately through the reviews.
  - 4. The bonus coin award is skipped entirely when the recomputed amount is zero.
  - 5. The run record stores the coins actually awarded, the experience and the score, so an audit can compare the engine's figures with the ledger.
  - 6. The formulas are stated in the repository's own documentation, which is why they can be quoted here without inference.
- **Data:** the run record's coin and experience columns.
- **API and events:** the settlement transaction.
- **UI:** the results screen.
- **Repo placement:** the summary builder.
- **Dependencies:** ARN-107.
- **Acceptance:**
  - [ ] A long combo cannot push coins past the round count plus eight.
  - [ ] A victory adds exactly fifteen experience.
  - [ ] A zero-coin run writes no ledger row.
- **Test plan:** engine tests at and beyond the cap.
- **Sources:** repo verified at e248f30: the summary builder and the arena documentation.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-205 Guardian tuning and the daily modifier change the feel, not the pay

- **Parent / sub-features:** ARN-201, ARN-206.
- **What it does:** Four daily modifiers and three guardian archetypes adjust the combat numbers. None of them touches coins or experience.
- **Rules and edge cases:**
  - 1. The four modifiers are a wider crit window, one less shield with later repair, harder counters with a weaker base strike, and faster combo growth with a tighter crit window.
  - 2. The day's modifier is chosen by a hash of the date, and the source states plainly that this selection is a convenience and not an integrity proof.
  - 3. The modifier active when a run was issued is stored on the run and reapplied at settlement, so a run spanning midnight keeps its own rules.
  - 4. A client cannot pick a friendlier modifier at settlement time, because the recompute reads the stored value.
  - 5. The guardian is stored on the run for the same reason, and the rotation is deterministic from the run count.
  - 6. Because neither affects rewards, the worst a wrong modifier can do is change how hard a run felt.
- **Data:** the run's modifier and archetype columns.
- **API and events:** the issue call and the settlement recompute.
- **UI:** the setup screen names the modifier and the guardian.
- **Repo placement:** the modifier functions and the guardian configuration.
- **Dependencies:** ARN-206.
- **Acceptance:**
  - [ ] No modifier changes a coin or experience amount.
  - [ ] The stored modifier is the one applied at settlement.
  - [ ] The guardian rotation follows the run count.
- **Test plan:** engine tests applying each modifier to a fixed log and comparing rewards.
- **Sources:** repo verified at e248f30: the modifier table and the apply function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** modifier names and descriptions are translated strings.

### ARN-206 Modifier and drill lineage are columns on the run

- **Parent / sub-features:** ARN-205.
- **What it does:** Two additive migrations record the run's modifier and, for a drill, the settled run it rematches.
- **Rules and edge cases:**
  - 1. Migration thirty-six adds the modifier column, nullable, so a run without one reads as no modifier.
  - 2. Migration thirty-seven adds the drill lineage column, nullable, so a normal run reads as not a drill.
  - 3. Both are described in their own headers as additive and backfill-safe.
  - 4. The drill lineage is set by the server from the rematch parameter after the source run's ownership and settled state are checked. The client never sends it.
  - 5. At settlement, a drill run compares each re-graded card with its original grade and reports improved, steady and slipped counts. The comparison is informational and awards nothing extra.
  - 6. A nemesis drill has no source run, so it records no lineage.
- **Data:** two nullable columns on the session table.
- **API and events:** the issue call and the settlement response.
- **UI:** the results screen shows the drill comparison when present.
- **Repo placement:** the two migrations and the session creation function.
- **Dependencies:** ARN-201.
- **Acceptance:**
  - [ ] A run without a modifier stores null.
  - [ ] A drill run stores the source run id.
  - [ ] The drill comparison reports three counts and awards nothing.
- **Test plan:** repo tests on the two columns and the drill comparison.
- **Sources:** repo verified at e248f30: migrations 036 and 037, and the drill block.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-207 What settlement does not protect against

- **Parent / sub-features:** ARN-103, ARN-108.
- **What it does:** Settlement is exactly-once and consistent within this local-first app. It is not an anti-cheat guarantee against a modified client.
- **Rules and edge cases:**
  - 1. The handler's own header states the limit: graded reviews still run on the honor system, as in the normal review queue.
  - 2. The app is single-tenant today, with one owner context for coins, experience and arena history, so the ownership check is structural preparation rather than live multi-user authorization.
  - 3. Possessing a run id is explicitly not authorization, which is why a run belonging to another owner reports not-found.
  - 4. A modified client can still claim to have known answers it guessed, because the grade and confidence are self-reported.
  - 5. What the server does control is everything downstream of the log: which cards, in what order, with which tuning, and what the log pays.
  - 6. The two-minute claim timeout means a crashed settlement can be retried, which is a liveness trade-off rather than a security hole.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the handler's scope note and the claim function.
- **Dependencies:** ARN-103.
- **Acceptance:**
  - [ ] The honor-system limit is stated in this spec.
  - [ ] A run owned by another context reports not-found.
  - [ ] A stale claim is reclaimable after the timeout.
- **Test plan:** handler test on the cross-owner case; the limit itself is documented rather than tested.
- **Sources:** repo verified at e248f30: the handler's scope note.
- **Baseline:** `[x]` implemented; the honor-system limit is a stated, deliberate boundary.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-208 The arena is never the default review path

- **Parent / sub-features:** ARN-207, ARN-105.
- **What it does:** The arena is a presentation layer over the review queue. It is not the default way to review, and its motivational benefit is a hypothesis rather than a claim.
- **Rules and edge cases:**
  - 1. The repository's documentation says the arena never invents its own learning economy and never becomes the default review path.
  - 2. It states that the motivational effect is a product hypothesis, and that no evidence yet shows the combat layer improves retention.
  - 3. Every grade is a real review settled through the canonical path, so a learner who uses the arena is still doing retrieval practice.
  - 4. Daily quest progress picks the arena's reviews up automatically because quest progress is evaluated from the review log, not from the arena.
  - 5. The 3D scene is decorative and never mounts under reduced motion, with the interface carrying the whole session.
  - 6. Because the learning claim is unproven, the honest position is that the arena is an optional surface and the review queue remains the reference path.
- **Data:** none.
- **API and events:** none.
- **UI:** the arena page.
- **Repo placement:** the arena documentation's posture section.
- **Dependencies:** ARN-105.
- **Acceptance:**
  - [ ] The documentation's hypothesis wording is preserved in this spec.
  - [ ] The arena is not the default route for review.
  - [ ] Quests pick up arena reviews from the review log.
- **Test plan:** review against the documentation's posture section.
- **Sources:** repo verified at e248f30: the arena documentation.
- **Baseline:** `[x]` posture stated.
- **Arabic and RTL:** no direction-specific behaviour.
