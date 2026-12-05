# 31.09 Streaks, day buckets and economy limits

**Status:** reachable - `packages/core/src/streaks.ts` exists and the import graph reaches it; `packages/core/tests/streaks-zone.test.ts` imports it; not driven in a browser.

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/streaks.ts` (105 lines), the quest route's offset handling, and the limits in `world/verification.ts` and the ledger reads.

Boundary with area 19: PLN-242 owns the planner-facing streak rules (what a day counts, the freeze count shown before use, no path that buys or grants a freeze, no public comparison). This file documents the streak functions and the numeric limits of the economy, and cites PLN-242 rather than restating those rules.

### ECO-901 A streak is five fields and a forgiveness policy

- **Parent / sub-features:** area 31. Children ECO-902 (day keys), ECO-903 (recording).
- **What it does:** The streak state is five fields, and the module that owns them states why they exist: streaks plus freezes retain learners, while an unforgiving streak creates guilt, which the product avoids. PLN-242 inventories the same fields for the planner surface; this entry adds the module's stated rationale and the arithmetic in ECO-903 to ECO-905.
- **Rules and edge cases:**
  - 1. The design intent is written in the module itself: streaks plus freezes retain learners, while an unforgiving streak creates guilt, which the product avoids.
  - 2. The best count is kept separately so a broken streak does not erase the record.
  - 3. The last active day is a date string, not a timestamp.
  - 4. Freezes are a count of one-day repairs available.
  - 5. The weekend amulet is a single flag rather than a count.
  - 6. The state is pure data; the database layer applies the functions.
- **Data:** the streak state on the learner's row.
- **API and events:** none from this module.
- **UI:** the streak counter.
- **Repo placement:** the streaks module.
- **Dependencies:** ECO-902.
- **Acceptance:**
  - [ ] The state has the five stated fields.
  - [ ] The best count survives a break.
  - [ ] The functions are pure.
- **Test plan:** unit tests on the state shape and a break case.
- **Sources:** repo verified at bc8b076: the streaks module.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the counter renders in the reader's convention.

### ECO-902 A day key follows the client's offset, and the default is UTC

- **Parent / sub-features:** ECO-901.
- **What it does:** A day key is the date part of a timestamp shifted by a client-supplied offset, following the browser convention of minutes to add to local time to reach UTC.
- **Rules and edge cases:**
  - 1. The offset is the value the browser reports for the current date, so it is negative east of UTC: minus one hundred and twenty for two hours ahead.
  - 2. A default of zero gives the UTC day bucket, which the module notes is the behaviour every call site had before the offset was introduced.
  - 3. The offset is per call, so a learner travelling changes buckets as their device does.
  - 4. Because the bucket is a date string, two timestamps on one local day share it.
  - 5. The quest route takes the same offset from the query string, so quests and streaks agree on the day.
  - 6. Nothing validates the offset's range at the streak level; the quest route validates its own parameter.
- **Data:** none.
- **API and events:** the quest route's offset parameter.
- **UI:** the streak counter.
- **Repo placement:** the streaks module and the quest route.
- **Dependencies:** ECO-702.
- **Acceptance:**
  - [ ] A zero offset gives the UTC day.
  - [ ] An offset of minus one hundred and twenty shifts the bucket two hours east.
  - [ ] The quest route accepts the same convention.
- **Test plan:** unit tests around midnight with two offsets.
- **Sources:** repo verified at bc8b076: the day-key functions and the quest route's parameter.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the bucket follows the client offset, so the local day is correct for the reader.

### ECO-903 Consecutive days extend the streak, and a repeat day does nothing

- **Parent / sub-features:** ECO-901.
- **What it does:** Recording activity on the next day increments the current count and raises the best if needed. Recording on a day already counted returns the state unchanged.
- **Rules and edge cases:**
  - 1. The guard compares day keys as strings, so a key at or before the last active day is ignored.
  - 2. The first ever activity starts the streak at one.
  - 3. A gap of exactly one day goes to the forgiveness branch, described in ECO-904.
  - 4. Any larger gap resets the current count to one and keeps the best.
  - 5. The reset is framed as a fresh start rather than a penalty, which the module says explicitly.
  - 6. The function returns a new state and never mutates the input.
- **Data:** the streak state.
- **API and events:** none.
- **UI:** the streak counter.
- **Repo placement:** the streaks module.
- **Dependencies:** ECO-902.
- **Acceptance:**
  - [ ] The next day increments the count.
  - [ ] A repeat day returns the same state.
  - [ ] A two-day gap resets to one and keeps the best.
- **Test plan:** unit tests for consecutive, repeat, one-day gap and multi-day gap.
- **Sources:** repo verified at bc8b076: the recording function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-904 One missed day is repaired by a freeze first, then the weekend amulet

- **Parent / sub-features:** ECO-903.
- **What it does:** AS-BUILT: a gap of exactly one day consumes a freeze if any are left. With no freezes, the weekend amulet saves the streak, but only when the current day is a weekend day. This is a named divergence from PLN-242 in area 19, which describes the amulet as covering the weekend days that were missed; the shipped check reads the day of return, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The freeze is consumed before the amulet is consulted, so the amulet only matters when the freeze count is zero.
  - 2. The amulet test checks whether today is Saturday or Sunday, not whether the missed day was. A learner who missed a Wednesday and returns on a Saturday is saved; one who missed a Saturday and returns on a Monday is not.
  - 3. That asymmetry is a defect in the rule as written and is stated here rather than glossed.
  - 4. If neither protection applies, the streak resets to one.
  - 5. The module does not grant freezes; it only spends them, so the grant path is outside this file.
  - 6. The repaired day still counts as a day of activity for the last-active field.
- **Data:** the streak state.
- **API and events:** none.
- **UI:** the streak counter and a freeze badge.
- **Repo placement:** the streaks module.
- **Dependencies:** ECO-903.
- **Acceptance:**
  - [ ] A freeze is consumed on a one-day gap.
  - [ ] The amulet is only consulted with no freezes.
  - [ ] The amulet tests the current day's weekend status.
- **Test plan:** unit tests for freeze, amulet and neither.
- **Sources:** repo verified at bc8b076: the forgiveness branch.
- **Baseline:** `[~]` the amulet tests the wrong day; no freeze-granting path is in this module.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-905 The live streak reads zero once the gap cannot be bridged

- **Parent / sub-features:** ECO-904.
- **What it does:** The displayed streak is the stored count while the streak is still alive under the same rules, and zero once the gap can no longer be bridged.
- **Rules and edge cases:**
  - 1. A state with no last-active day or a non-positive count reads zero.
  - 2. If today's key is at or before the last active day, the stored count is returned.
  - 3. Otherwise the function simulates today's recording and returns the stored count only when that simulation would extend it.
  - 4. A learner who has not opened the app for three days therefore sees zero before any write happens, which is the point of the function.
  - 5. The simulation uses the same forgiveness rules, so a freeze shows as a live streak without being spent.
  - 6. Nothing writes the zero back; the stored count is repaired on the next activity.
- **Data:** the streak state.
- **API and events:** none.
- **UI:** the streak counter.
- **Repo placement:** the streaks module.
- **Dependencies:** ECO-904.
- **Acceptance:**
  - [ ] A three-day gap reads zero without a write.
  - [ ] A freeze keeps the streak live.
  - [ ] The stored count is unchanged by the read.
- **Test plan:** unit tests at zero, one and three days of gap.
- **Sources:** repo verified at bc8b076: the live-streak function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-906 An emergency review counts as activity

- **Parent / sub-features:** ECO-903.
- **What it does:** A single-card emergency review is exported as the same function as recording activity, so it extends or repairs a streak exactly as a normal day would.
- **Rules and edge cases:**
  - 1. The alias is one line, which is the clearest possible statement that the rules are identical.
  - 2. A learner can therefore keep a streak with one card on a busy day.
  - 3. The emergency path still has to satisfy the review duration floor for coins, but the streak does not depend on the coin.
  - 4. The alias takes the same offset, so the day bucket is the learner's.
  - 5. Nothing marks a day as an emergency day in the state, so a repaired streak looks like any other.
  - 6. The module's own comment states that an emergency card counts.
- **Data:** the streak state.
- **API and events:** none.
- **UI:** the emergency review action.
- **Repo placement:** the streaks module.
- **Dependencies:** ECO-903.
- **Acceptance:**
  - [ ] The emergency export is the recording function.
  - [ ] One card extends the streak.
  - [ ] No emergency marker is stored.
- **Test plan:** a unit test calling the alias.
- **Sources:** repo verified at bc8b076: the export.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-907 Streak badges read both the best and the current count

- **Parent / sub-features:** ECO-804, ECO-905.
- **What it does:** The seven-day and thirty-day badges read the streak counters in the achievement stats, which carry both the best and the current value.
- **Rules and edge cases:**
  - 1. The stats object has a current and a best streak.
  - 2. The predicates use those counters, so a badge survives a break because the best is preserved.
  - 3. A learner whose current streak is zero but whose best is thirty keeps the thirty-day badge.
  - 4. The badge does not consult the live-streak function, so it can unlock on a stored best that the live display would not show.
  - 5. Nothing in the streak module awards a badge directly.
  - 6. The two counters are the only link between the streak module and the achievement catalogue.
- **Data:** the streak state and the stats object.
- **API and events:** the unlock check.
- **UI:** the achievements panel.
- **Repo placement:** the streaks module and the motivation module.
- **Dependencies:** ECO-804.
- **Acceptance:**
  - [ ] The stats object carries both counters.
  - [ ] A best of thirty keeps the badge with a current of zero.
  - [ ] The streak module awards no badge.
- **Test plan:** a test with current zero and best thirty.
- **Sources:** repo verified at bc8b076: the stats interface and the streak predicates.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-908 The economy's only hard limits are the review cap and the balance floor

- **Parent / sub-features:** ECO-403, ECO-506.
- **What it does:** AS-BUILT: two limits bound the economy: reviews pay at most thirty-five coins per five minutes, and a ledger write cannot take a balance below zero. There is no daily cap, no weekly cap and no decay. This entry is the record of the divergence from PLN-244 in area 19, which states that no reward has a wallet or a spendable balance; the repository has both.
- **Rules and edge cases:**
  - 1. The review cap is a sliding five-minute window, so it bounds bursts rather than daily totals.
  - 2. The focus payout has no cap, only the completion checks.
  - 3. The balance floor is enforced by the writer, which is what makes an unaffordable purchase fail.
  - 4. Experience has no cap and no decay.
  - 5. Coins have no expiry and no maintenance fee.
  - 6. A learner who stops using the product keeps their coins, their items, their level and their badges.
  - 7. Area 19's PLN-244 states that no reward has a price, a wallet or a balance that can be spent. The repository has all three (ECO-301, ECO-501, ECO-503). Both statements cannot describe one product, so this area records what the code does and leaves the ruling to the spec owner; it does not silently drop either side.
- **Data:** the ledger, the verification constants and the experience table.
- **API and events:** both verify routes and the purchase.
- **UI:** the coin balance.
- **Repo placement:** the verification module and the ledger writer.
- **Dependencies:** ECO-403, ECO-506.
- **Acceptance:**
  - [ ] No daily coin cap exists.
  - [ ] A negative balance is impossible through the writer.
  - [ ] No expiry or fee path exists.
- **Test plan:** static check of the limits and a purchase test at the floor.
- **Sources:** repo verified at bc8b076: the verification constants, the ledger guard and the reward table.
- **Baseline:** `[x]` the two limits exist; the absence of the others is stated.
- **Arabic and RTL:** no direction-specific behaviour.
