# 21.35 Solo boss battle turns

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/boss/index.ts` (129 lines; types and `calculateCombatTurn` read): a pure engine that turns review ratings into combat results with no extra grind; `BossProfile` with key, name, title, max HP, attack power, description, avatar and reward XP; `BOSS_ROSTER`; `ReviewCombatInput` (id, grade 1 to 4, optional time in ms); `calculateCombatTurn(reviews, boss)` at line 73: grade 4 is a critical hit for 35 damage, grade 3 a solid hit for 20, grade 2 a glancing hit for 10, with 5 more for grades 3 and 4 answered under 4000 ms, and grade 1 is a miss and the boss counterattacks for its attack power; `bossBattleStateSchema` at line 120. Damage is a game number with no money value.

### SOC-2467 Damage from ratings

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** Each review rating maps to a fixed amount of damage to the boss.
- **Rules and edge cases:**
  - 1. 1. Grade 4 is a critical hit and deals 35.
  - 2. 2. Grade 3 is a solid hit and deals 20.
  - 3. 3. Grade 2 is a glancing hit and deals 10.
  - 4. 4. Grade 1 is a miss and deals 0.
  - 5. 5. A grade 3 or 4 answered in under 4000 ms adds 5.
  - 6. 6. A grade 2 gets no speed bonus.
  - 7. 7. A missing time adds nothing.
  - 8. 8. A test passes one of each grade and asserts 35, 20, 10, 0, and with 3000 ms asserts 40 and 25.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a turn summary.
- **Repo placement:** `packages/core/src/boss/index.ts:73`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] Damage values are exact.
  - [ ] The bonus is only for grades 3 and 4.
- **Test plan:** a grade test; a speed test; a missing-time test.
- **Sources:** `packages/core/src/boss/index.ts:73` to `:112`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals.

### SOC-2468 The boss hits back on a miss

- **Parent / sub-features:** SOC-2467.
- **What it does:** A miss costs the learner a fixed amount of health and nothing else.
- **Rules and edge cases:**
  - 1. 1. Grade 1 adds the boss's attack power to the damage the player takes.
  - 2. 2. Only grade 1 triggers it.
  - 3. 3. Damage taken is a game number and never affects scheduling or marks.
  - 4. 4. A boss attack power is fixed per boss in the roster.
  - 5. 5. The turn result shows misses, hits and crits as counts.
  - 6. 6. A defeat is stated gently with what was learned.
  - 7. 7. A defeat never locks the next run.
  - 8. 8. A test passes three grade 1 reviews against a boss of power 12 and asserts 36 damage taken and 3 misses.
- **Data:** none.
- **API and events:** none.
- **UI:** a health bar with text.
- **Repo placement:** `packages/core/src/boss/index.ts:106`.
- **Dependencies:** SOC-2467.
- **Acceptance:**
  - [ ] Only grade 1 hurts.
  - [ ] A defeat never locks.
- **Test plan:** a three-miss test; a no-lock test; a count test.
- **Sources:** `packages/core/src/boss/index.ts:101` to `:112`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The bar has a text value.

### SOC-2469 The roster

- **Parent / sub-features:** SOC-2467.
- **What it does:** A boss is a named profile with fixed numbers.
- **Rules and edge cases:**
  - 1. 1. A profile holds key, name, title, max HP, attack power, description, avatar and reward XP.
  - 2. 2. Keys are unique and stable.
  - 3. 3. Max HP and attack power are positive integers.
  - 4. 4. Reward XP is a game number with no money value.
  - 5. 5. The roster is bundled data.
  - 6. 6. A boss description is plain text.
  - 7. 7. A boss is chosen by the learner or by a stated rule.
  - 8. 8. A test asserts unique keys and positive numbers for every boss.
- **Data:** none.
- **API and events:** none.
- **UI:** a boss picker.
- **Repo placement:** `packages/core/src/boss/index.ts:9` and `:20`.
- **Dependencies:** SOC-2467.
- **Acceptance:**
  - [ ] Keys are unique.
  - [ ] Numbers are positive.
- **Test plan:** a key test; a positive test; a bundled test.
- **Sources:** `packages/core/src/boss/index.ts:9` to `:55`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Boss names are English in code, Arabic names are a gap.

### SOC-2470 Battle state that survives a restart

- **Parent / sub-features:** SOC-2467.
- **What it does:** A battle can be saved and restored from a schema.
- **Rules and edge cases:**
  - 1. 1. `bossBattleStateSchema` defines the saved state.
  - 2. 2. A state that fails the schema is dropped and a new battle offered.
  - 3. 3. A restored battle shows the same health values.
  - 4. 4. A battle left for more than 24 hours is closed as left, `proposal`.
  - 5. 5. A closed battle is not a defeat.
  - 6. 6. The state holds no card text.
  - 7. 7. The saved state is local.
  - 8. 8. A test serializes a state, restores it, and asserts equality.
- **Data:** the battle state.
- **API and events:** none.
- **UI:** a resume prompt.
- **Repo placement:** `packages/core/src/boss/index.ts:120`.
- **Dependencies:** SOC-2467.
- **Acceptance:**
  - [ ] A restore is equal.
  - [ ] A bad state is dropped.
- **Test plan:** a round-trip test; a bad-state test; a left-battle test.
- **Sources:** `packages/core/src/boss/index.ts:120`.
- **Baseline:** `[x]` the schema exists, fields `[unverified]`.
- **Arabic and RTL:** The prompt mirrors.

### SOC-2471 Boss battles do not change scheduling

- **Parent / sub-features:** SOC-2467.
- **What it does:** A boss battle reads review ratings and never writes them.
- **Rules and edge cases:**
  - 1. 1. The engine derives combat from review log events.
  - 2. 2. It is pure and does not write a review.
  - 3. 3. A rating given in a boss turn is the learner's real rating, as in a normal review, `[unverified]` flow.
  - 4. 4. A boss turn never changes a rating by game state.
  - 5. 5. XP is a game number and has no effect on intervals.
  - 6. 6. A test runs a battle and asserts the scheduler's output equals that of the same ratings without a battle.
  - 7. 7. A boss never asks for a rating higher than the learner chose.
  - 8. 8. A test asserts no write call from the engine.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/boss/index.ts:1`.
- **Dependencies:** SOC-2467.
- **Acceptance:**
  - [ ] The engine writes nothing.
  - [ ] Scheduling is the same.
- **Test plan:** a no-write test; a scheduler-equality test; a rating test.
- **Sources:** `packages/core/src/boss/index.ts:1` to `:7`.
- **Baseline:** `[x]` pure by the header, the flow is `[unverified]`.
- **Arabic and RTL:** Not applicable.

### SOC-2472 Boss tuning stays testable

- **Parent / sub-features:** SOC-2467.
- **What it does:** Combat numbers are constants with tests so a change is a decision.
- **Rules and edge cases:**
  - 1. 1. 35, 20, 10, 5 and 4000 are the constants of a turn.
  - 2. 2. A change to any of them updates this spec and the test together.
  - 3. 3. Tests import named constants if they are exported later, `proposal`, since they are inline now, a finding.
  - 4. 4. A table test covers every grade with and without speed.
  - 5. 5. A boss with attack power 0 deals no counter damage.
  - 6. 6. An empty review list gives all zero results.
  - 7. 7. A grade outside 1 to 4 is treated as a miss, as the code does, `[unverified]` since the else branch covers it.
  - 8. 8. A test passes grade 7 and asserts a miss.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/boss/index.ts:73`.
- **Dependencies:** SOC-2467.
- **Acceptance:**
  - [ ] The table test exists.
  - [ ] An odd grade is a miss.
- **Test plan:** a table test; an empty test; an odd-grade test.
- **Sources:** `packages/core/src/boss/index.ts:79` to `:109`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.
