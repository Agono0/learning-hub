# 31.01 XP curve and levels

**Status:** reachable - `packages/core/src/motivation.ts` exists and the import graph reaches it; `packages/core/tests/elo-xp-journal.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Folder note. This folder describes code that has shipped, not an intended design. Where an entry's behaviour contradicts an entry in another area, the entry is labelled AS-BUILT and the divergence is named in its own text instead of being smoothed over. Those divergences stay open for later reconciliation, and the area 19 entries (PLN-240 to PLN-247) remain the intended-design authority until that reconciliation happens. Nothing in this folder proposes real money: the coins and the market are in-app virtual behaviour with no purchase, transfer or cash value anywhere in the code these entries cite.

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/xp.ts` (49 lines) and the level helpers in `packages/core/src/motivation.ts`.

### ECO-101 A level marks a skill milestone, not time spent

- **Parent / sub-features:** area 31. Children ECO-102 (curve), ECO-105 (level info).
- **What it does:** Experience accumulates from named learning events, and a level is a threshold on the total. The curve is deliberately steep, so a level means sustained practice rather than a session count.
- **Rules and edge cases:**
  - 1. The module header states the design intent: levels encode skill milestones and are "overjustification-safe", meaning the reward does not replace the reason to learn.
  - 2. Experience is a single running total per learner. There is no per-skill split in this module.
  - 3. A level is derived from the total, never stored as an independent fact.
  - 4. The total only grows: nothing in the module subtracts experience.
  - 5. Because a level is derived, two learners with the same total always show the same level.
  - 6. The curve is the RuneScape-shaped one, chosen for the shape of its early and late cost, not for its absolute numbers.
- **Data:** the experience total on the experience table.
- **API and events:** none from this module; callers award through the experience writer.
- **UI:** level and progress bars.
- **Repo placement:** `packages/core/src/xp.ts`.
- **Dependencies:** ECO-201.
- **Acceptance:**
  - [ ] A level is computed from the total, not stored separately.
  - [ ] No function in the module subtracts experience.
  - [ ] Two equal totals report equal levels.
- **Test plan:** unit tests on the curve and a check that no negative award path exists.
- **Sources:** repo verified at bc8b076: `packages/core/src/xp.ts`.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** numerals render in the reader's convention; no direction-specific behaviour in the curve.

### ECO-102 The curve is a floored sum of a fractional term

- **Parent / sub-features:** ECO-101.
- **What it does:** The experience needed to reach a level is the sum, over every earlier level, of a quarter of the level number plus three hundred times two raised to the level over seven, floored at each step and floored again at the end.
- **Rules and edge cases:**
  - 1. Level one costs zero, so a new learner is already at level one.
  - 2. The term grows exponentially with the level, which is what makes later levels expensive.
  - 3. The division by four and the floors make the function a staircase, so two nearby totals can sit in the same level.
  - 4. The function is pure and computed on demand; no table of costs is stored.
  - 5. Because it is a sum from level one, the cost of a level is absolute rather than relative to the previous level.
  - 6. The module's own comment describes the shape as reaching roughly thirteen million at level ninety-nine.
- **Data:** none.
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** the curve function.
- **Dependencies:** ECO-101.
- **Acceptance:**
  - [ ] Level one returns zero.
  - [ ] The cost strictly increases with the level.
  - [ ] The function is pure and reads no storage.
- **Test plan:** unit tests pinning the first several level costs.
- **Sources:** repo verified at bc8b076: the curve function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-103 The inverse stops at a cap of fifty levels

- **Parent / sub-features:** ECO-102.
- **What it does:** Converting a total back into a level walks up while the next level's cost is covered, and stops at a default maximum of fifty.
- **Rules and edge cases:**
  - 1. The cap is a parameter with a default of fifty, so a caller can raise it without changing the curve.
  - 2. The walk is a loop over levels rather than a closed-form inverse, which is why the cap also bounds the work.
  - 3. A total beyond the cap's cost still reports the cap, so the interface never shows a level the product does not define.
  - 4. The module's header comment mentions level ninety-nine at about thirteen million experience, while the inverse defaults to fifty. The two statements describe different things, and a reader should not assume ninety-nine is reachable through this function.
  - 5. A total of zero or less reports level one.
  - 6. The inverse agrees with the forward curve by construction, because it compares against the same function.
- **Data:** none.
- **API and events:** none.
- **UI:** the level badge.
- **Repo placement:** the inverse function.
- **Dependencies:** ECO-102.
- **Acceptance:**
  - [ ] A total below the first threshold reports level one.
  - [ ] A total above the cap's cost reports the cap.
  - [ ] Raising the cap parameter changes the reported level.
- **Test plan:** unit tests at zero, at a threshold boundary and beyond the cap.
- **Sources:** repo verified at bc8b076: the inverse function and its default cap.
- **Baseline:** `[x]` implemented; the comment-versus-cap mismatch is a stated limit.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-104 Progress within a level is a fraction, not a count

- **Parent / sub-features:** ECO-103.
- **What it does:** Progress toward the next level is the distance travelled between this level's cost and the next one's, clamped between zero and one.
- **Rules and edge cases:**
  - 1. The value is a fraction, which is what a goal-gradient bar needs.
  - 2. It is clamped at both ends, so a total exactly on a threshold reports zero progress into the new level rather than one.
  - 3. If the next level's cost equals this one's, the function reports full progress rather than dividing by zero.
  - 4. The fraction is computed from the same curve, so it never disagrees with the reported level.
  - 5. It does not report the absolute experience still needed; a caller that needs that figure computes it from the next level's cost.
  - 6. The value is not rounded, so a caller controls its own display precision.
- **Data:** none.
- **API and events:** none.
- **UI:** the progress bar.
- **Repo placement:** the progress function.
- **Dependencies:** ECO-103.
- **Acceptance:**
  - [ ] A total at a threshold reports zero progress.
  - [ ] The value never leaves the zero-to-one range.
  - [ ] A degenerate equal-cost case reports one rather than dividing by zero.
- **Test plan:** unit tests at a threshold, at zero and at a degenerate case.
- **Sources:** repo verified at bc8b076: the progress function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-105 One helper returns level, progress and the next cost

- **Parent / sub-features:** ECO-104.
- **What it does:** A level helper wraps the three functions into one call that returns the level, the progress fraction and the total needed for the next level.
- **Rules and edge cases:**
  - 1. The helper clamps a negative total to zero before computing, so a corrupt read cannot produce a negative level.
  - 2. The next-level figure is the absolute cost of the next level, not the remaining amount.
  - 3. The helper is described in the source as a thin wrapper so callers get the level and the gradient in one call.
  - 4. It returns a plain object with three numbers and no formatting.
  - 5. Because it wraps the same functions, it cannot drift from them.
  - 6. It does not report experience remaining, which a caller must derive if it needs it.
- **Data:** none.
- **API and events:** none.
- **UI:** the level panel.
- **Repo placement:** the level helper in the motivation module.
- **Dependencies:** ECO-104.
- **Acceptance:**
  - [ ] A negative total reports level one with zero progress.
  - [ ] The next-level figure equals the curve's cost for that level.
  - [ ] The helper's level equals the inverse function's result.
- **Test plan:** unit tests comparing the helper against the underlying functions.
- **Sources:** repo verified at bc8b076: the level helper.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-106 A level unlocks nothing by itself

- **Parent / sub-features:** ECO-101, ECO-501.
- **What it does:** Levels are displayed and celebrated, but they do not gate any feature, item or price. Purchases are gated by coins and by unlock lists, not by level.
- **Rules and edge cases:**
  - 1. The market catalogue carries prices in coins and no level requirement.
  - 2. The avatar's unlock lists are arrays of ids, with no level condition.
  - 3. Nothing in the world handlers reads a level.
  - 4. Achievements are evaluated from counters, not from a level.
  - 5. Quests are generated from due counts and habit counts, not from a level.
  - 6. So a level is a progress display and an encouragement, and the spec should not promise more.
- **Data:** none.
- **API and events:** none.
- **UI:** the level badge.
- **Repo placement:** the market, avatar and world handlers.
- **Dependencies:** ECO-501.
- **Acceptance:**
  - [ ] No market item declares a level requirement.
  - [ ] No handler reads a level before granting access.
  - [ ] Achievements do not depend on the level.
- **Test plan:** static check of the catalogue and the handlers.
- **Sources:** repo verified at bc8b076: the catalogue schema and the world handlers.
- **Baseline:** `[x]` levels are display-only.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-107 Experience never goes down, so a level cannot be lost

- **Parent / sub-features:** ECO-101, ECO-201.
- **What it does:** The experience table only receives positive awards, so a total never decreases and a level once reached stays reached.
- **Rules and edge cases:**
  - 1. The award path takes a source and an amount and writes a row; nothing in the economy spends experience.
  - 2. Spending coins does not touch experience, so a purchase cannot cost a level.
  - 3. A missed day costs nothing in experience; streaks are a separate counter.
  - 4. Because totals only grow, the level curve is a one-way ladder.
  - 5. A manual correction to the database would break this, and there is no product path for one.
  - 6. The absence of decay is a design statement worth keeping in the spec, since a decay mechanic is the obvious thing a reader might assume.
- **Data:** the experience table.
- **API and events:** the award path.
- **UI:** the level badge.
- **Repo placement:** the experience writer.
- **Dependencies:** ECO-201.
- **Acceptance:**
  - [ ] No product path writes a negative experience amount.
  - [ ] A coin purchase leaves the experience total unchanged.
  - [ ] No decay job exists.
- **Test plan:** static check of the award call sites.
- **Sources:** repo verified at bc8b076: the award path and the economy writers.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-108 The curve is arithmetic, not a balance system

- **Parent / sub-features:** ECO-102, ECO-107.
- **What it does:** The module computes levels. It holds no balances, writes nothing, and has no opinion about where experience came from.
- **Rules and edge cases:**
  - 1. Every function in the module is pure: input numbers, output numbers.
  - 2. There is no import of a database module in the curve file.
  - 3. The reward table in the same area is a constant, not a policy engine: it names amounts and nothing else.
  - 4. There are no multipliers, no weekend bonuses and no per-source caps inside the curve.
  - 5. A caller that wants a bonus applies it before awarding.
  - 6. This separation is why the curve can be tested against fixed numbers and never needs a fixture database.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the curve module.
- **Dependencies:** ECO-102.
- **Acceptance:**
  - [ ] The module imports no database code.
  - [ ] Every exported function is pure.
  - [ ] No multiplier or cap exists in the curve.
- **Test plan:** unit tests with fixed inputs; a static import check.
- **Sources:** repo verified at bc8b076: the curve module's imports and exports.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.
