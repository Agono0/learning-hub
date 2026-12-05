# 19.32 Habit loops, stacking and stages

**Status:** reachable - `packages/core/src/agenda.ts` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/habits.ts` (161 lines): `validateHabit` at line 30 (a cue, craving, response and reward loop with blocking errors and non-blocking warnings), `stackChainOrder` at line 67, `HabitStage` forming, solidifying, automatic at line 81, `SOLIDIFYING_THRESHOLDS` 21 and 60 at line 95, `solidifying(logDates)` at line 98 (distinct logged days decide the stage and days to the next), `DopamineType` move, create, connect, soothe, `DOPAMINE_MENU` at line 135 and `dopamineSuggestion(date, seedOffset)` at line 155. The header says the DB layer owns persistence in `habits` and `habit_logs`. Stages are counted on distinct logged days, not streaks.

### PLN-368 Validating a habit loop

- **Parent / sub-features:** PLN-362 area 19.
- **What it does:** A habit needs a cue and a response, and gaps are told without blocking.
- **Rules and edge cases:**
  - 1. `validateHabit` returns ok, errors and warnings.
  - 2. A missing cue or response is an error, `[unverified]` which fields block.
  - 3. A missing craving or reward is a warning, `[unverified]`.
  - 4. Warnings do not block creation, per the type comment.
  - 5. Each message names the field and says how to fix it.
  - 6. Blank text counts as missing.
  - 7. Validation is pure.
  - 8. A test passes four combinations and asserts the ok flag and counts.
- **Data:** `habits` row, existing per the header.
- **API and events:** none. Events: `habit.created` (`new`).
- **UI:** a four-field form with inline notes.
- **Repo placement:** `packages/core/src/habits.ts:30`.
- **Dependencies:** PLN-362.
- **Acceptance:**
  - [ ] Warnings do not block.
  - [ ] Messages name the field.
- **Test plan:** a four-combination test; a blank test; a message test.
- **Sources:** `packages/core/src/habits.ts:18` and `:30`.
- **Baseline:** `[x]` exists, blocking fields `[unverified]`.
- **Arabic and RTL:** Field labels are bilingual.

### PLN-369 Stacking habits in order

- **Parent / sub-features:** PLN-368.
- **What it does:** A habit can be attached after another, and the chain order is computed.
- **Rules and edge cases:**
  - 1. `stackChainOrder` returns the habits in chain order.
  - 2. A habit with no anchor starts a chain.
  - 3. A cycle in anchors is detected and refused, `[unverified]` how handled.
  - 4. A missing anchor is shown as a broken link, not dropped.
  - 5. Two habits on one anchor are listed in a stable order.
  - 6. The learner can reorder by changing the anchor.
  - 7. Deleting a habit re-links its followers to its anchor, `proposal`.
  - 8. A test builds a chain of four and a cycle of two and asserts order and refusal.
- **Data:** an anchor reference on the habit (`[unverified]` existing).
- **API and events:** none.
- **UI:** a chain view.
- **Repo placement:** `packages/core/src/habits.ts:67`.
- **Dependencies:** PLN-368.
- **Acceptance:**
  - [ ] A cycle is handled.
  - [ ] A broken link is shown.
- **Test plan:** a chain test; a cycle test; a delete re-link test.
- **Sources:** `packages/core/src/habits.ts:54` and `:67`.
- **Baseline:** `[x]` the function exists, edge rules `[unverified]`.
- **Arabic and RTL:** The chain view mirrors, arrows point to the reading direction.

### PLN-370 Stages by distinct days

- **Parent / sub-features:** PLN-368.
- **What it does:** A habit's stage follows the number of different days it was logged.
- **Rules and edge cases:**
  - 1. Days count distinct dates, trimmed to 10 characters, so two logs on one day count once.
  - 2. 0 to 20 days is forming, 21 to 59 is solidifying, 60 or more is automatic.
  - 3. The result gives days to the next stage, and 0 when automatic.
  - 4. The thresholds 21 and 60 are a rule of thumb and the screen says so, with the 18 to 254 day study range.
  - 5. A missed day never lowers the stage.
  - 6. A missed day never resets the count.
  - 7. The stage is computed, never stored.
  - 8. A test logs 20, 21, 59 and 60 distinct days and asserts the stage and days to next.
- **Data:** `habit_logs`, existing per the header.
- **API and events:** none.
- **UI:** a stage line.
- **Repo placement:** `packages/core/src/habits.ts:95`.
- **Dependencies:** PLN-368.
- **Acceptance:**
  - [ ] Boundaries are exact.
  - [ ] A miss never lowers the stage.
- **Test plan:** a boundary test; a duplicate-day test; a no-reset test.
- **Sources:** `packages/core/src/habits.ts:95` and `:98`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals.

### PLN-371 The dopamine menu

- **Parent / sub-features:** PLN-368.
- **What it does:** A short menu of four kinds of mood repair is offered instead of grabbing the phone.
- **Rules and edge cases:**
  - 1. Types are move, create, connect and soothe.
  - 2. `dopamineSuggestion(date, seedOffset)` picks one item by date, so the same day gives the same pick.
  - 3. A different seed offset gives another pick.
  - 4. The learner can ask for another.
  - 5. The menu is a suggestion list and never a requirement.
  - 6. No item involves money, a purchase or a screen.
  - 7. The learner can edit the menu in place, `proposal`.
  - 8. A test calls twice with the same date and asserts equality, and with offset 1 asserts a different item when the menu has more than one.
- **Data:** the menu is bundled data.
- **API and events:** none.
- **UI:** a menu card.
- **Repo placement:** `packages/core/src/habits.ts:135`.
- **Dependencies:** PLN-368.
- **Acceptance:**
  - [ ] The same day gives the same pick.
  - [ ] The learner can ask for another.
- **Test plan:** a determinism test; an offset test; a no-purchase test.
- **Sources:** `packages/core/src/habits.ts:121` to `:155`.
- **Baseline:** `[x]` exists, the no-screen rule is `[unverified]` against the item list.
- **Arabic and RTL:** The items have Arabic text as a proposal.

### PLN-372 Logging a habit day

- **Parent / sub-features:** PLN-368.
- **What it does:** A learner marks a habit done for a day, and the log is simple and editable.
- **Rules and edge cases:**
  - 1. A log is one habit and one date.
  - 2. Two logs on one date count once, as the stage rule does.
  - 3. A log can be removed.
  - 4. Past days can be logged up to 30 days back, `proposal`.
  - 5. A future date is refused.
  - 6. Dates use the key helper `dateKeyOf`.
  - 7. Logs are local.
  - 8. A test logs the same day twice and asserts one counted day.
- **Data:** `habit_logs`.
- **API and events:** none. Events: `habit.logged` (`new`).
- **UI:** a done action on the Today list.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** PLN-368.
- **Acceptance:**
  - [ ] A future date is refused.
  - [ ] Past logging is bounded.
- **Test plan:** a duplicate test; a future test; a removal test.
- **Sources:** `packages/core/src/habits.ts:7`.
- **Baseline:** `[~]` helpers exist, logging flow is DB layer `[unverified]`.
- **Arabic and RTL:** Dates use the user's calendar.

### PLN-373 Habits and the Today list

- **Parent / sub-features:** PLN-368.
- **What it does:** Habits due today show on the Today list with their cue.
- **Rules and edge cases:**
  - 1. A habit shows with its cue text as the reason.
  - 2. A habit shows once a day.
  - 3. A habit done today is shown as done.
  - 4. A habit with a stage of automatic can be set to show less often, `proposal`.
  - 5. A habit never blocks other items.
  - 6. A habit has no points and no ranking.
  - 7. A habit can be paused with a stated end date.
  - 8. A test builds three habits and asserts the order and the done mark.
- **Data:** none new.
- **API and events:** none.
- **UI:** habit rows on the Today list.
- **Repo placement:** `packages/core/src/agenda.ts` (`[unverified]` integration).
- **Dependencies:** PLN-368.
- **Acceptance:**
  - [ ] The cue is shown.
  - [ ] Habits carry no points.
- **Test plan:** an order test; a done test; a pause test.
- **Sources:** `packages/core/src/habits.ts:10`.
- **Baseline:** `[ ]` no agenda integration read.
- **Arabic and RTL:** The list mirrors.
